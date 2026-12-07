import { DEFAULT_LOCALE } from "@luanmonteiro/contract-api";
import type { ServerWebSocket } from "bun";
import publicRoutes from "../../site/src/data/public-routes.json" with { type: "json" };

export const LOCAL_PORTS = { api: 8787, site: 8786, proxy: 8080 } as const;

export interface ProxyEndpoints {
  api: number;
  site: number;
  proxy: number;
}

const PORTS = LOCAL_PORTS;
const collectionPaths = new Set(
  Object.values(publicRoutes[DEFAULT_LOCALE].collections)
    .filter(Boolean)
    .map((segment) => `/${segment}/`),
);
const HOP_BY_HOP = new Set([
  "connection",
  "keep-alive",
  "proxy-authenticate",
  "proxy-authorization",
  "proxy-connection",
  "te",
  "trailer",
  "transfer-encoding",
  "upgrade",
]);

export function upstreamOf(path: string): "api" | "site" {
  const pathname = path.split("?")[0] ?? path;
  if (pathname === "/api" || pathname.startsWith("/api/")) return "api";
  return "site";
}

export function portOf(path: string, endpoints: ProxyEndpoints = PORTS): number {
  return endpoints[upstreamOf(path)];
}

export function upstreamPath(path: string): string {
  const queryAt = path.indexOf("?");
  const pathname = queryAt < 0 ? path : path.slice(0, queryAt);
  if (portOf(path) !== PORTS.site || !collectionPaths.has(pathname)) return path;
  return `${pathname.slice(0, -1)}${queryAt < 0 ? "" : path.slice(queryAt)}`;
}

const SENSITIVE_QUERY = /(?:^|_)(?:token|secret|password|passwd|credential|cookie|authorization|auth|email|code|api_key)$/;

export function accessPath(path: string): string {
  const cleaned = path.replaceAll(/[\r\n]/g, "");
  const queryAt = cleaned.indexOf("?");
  const pathname = queryAt < 0 ? cleaned : cleaned.slice(0, queryAt);
  const safePath = pathname || "/";
  if (queryAt < 0) return safePath;
  const kept: string[] = [];
  for (const [name, value] of new URLSearchParams(cleaned.slice(queryAt + 1))) {
    const normalized = name.toLowerCase().replaceAll("-", "_");
    if (SENSITIVE_QUERY.test(normalized) || value.includes("@")) continue;
    kept.push(`${name}=${value}`);
  }
  return kept.length === 0 ? safePath : `${safePath}?${kept.join("&")}`;
}

export function formatAccessArrival(method: string, path: string): string {
  return `→ ${method} ${accessPath(path)}`;
}

export function formatAccessResult(method: string, path: string, outcome: string, elapsedMs: number): string {
  return `← ${method} ${accessPath(path)} ${outcome} ${Math.max(0, Math.round(elapsedMs))}ms`;
}

type SocketMessage = string | Uint8Array;

interface Tunnel {
  upstreamPort: number;
  target: string;
  protocols: string[];
  remote?: WebSocket;
  pending: SocketMessage[];
  closed: boolean;
}

function asBytes(payload: ArrayBuffer | ArrayBufferView): Uint8Array {
  if (payload instanceof ArrayBuffer) return new Uint8Array(payload);
  return new Uint8Array(payload.buffer, payload.byteOffset, payload.byteLength);
}

function unavailable(): Response {
  return new Response("Local service unavailable.", {
    status: 502,
    headers: { "content-type": "text/plain; charset=utf-8", "cache-control": "no-store" },
  });
}

function copyHeaders(source: Headers, host?: string): Headers {
  const headers = new Headers();
  const cookies = source.getSetCookie();
  source.forEach((value, name) => {
    const lower = name.toLowerCase();
    if (HOP_BY_HOP.has(lower) || lower === "host" || lower === "accept-encoding" || lower === "set-cookie") return;
    if (!host && (lower === "content-encoding" || lower === "content-length")) return;
    headers.append(name, value);
  });
  for (const cookie of cookies) headers.append("set-cookie", cookie);
  if (host) headers.set("host", host);
  return headers;
}

function relay(ws: ServerWebSocket<Tunnel>): void {
  const tunnel = ws.data;
  const remote = tunnel.protocols.length > 0
    ? new WebSocket(`ws://127.0.0.1:${tunnel.upstreamPort}${tunnel.target}`, tunnel.protocols)
    : new WebSocket(`ws://127.0.0.1:${tunnel.upstreamPort}${tunnel.target}`);
  tunnel.remote = remote;
  const finish = () => {
    if (tunnel.closed) return;
    tunnel.closed = true;
    if (remote.readyState === WebSocket.CONNECTING || remote.readyState === WebSocket.OPEN) remote.close();
    ws.close();
  };
  remote.addEventListener("open", () => {
    if (tunnel.closed) {
      remote.close();
      return;
    }
    for (const message of tunnel.pending) remote.send(message);
    tunnel.pending = [];
  });
  remote.addEventListener("message", (event) => {
    if (tunnel.closed) return;
    const payload = event.data;
    if (typeof payload === "string") ws.send(payload);
    else if (payload instanceof ArrayBuffer || ArrayBuffer.isView(payload)) ws.send(asBytes(payload));
    else void payload.arrayBuffer().then((buffer: ArrayBuffer) => {
      if (!tunnel.closed) ws.send(asBytes(buffer));
    });
  });
  remote.addEventListener("close", finish);
  remote.addEventListener("error", finish);
}

function isTimeout(error: unknown): boolean {
  return typeof error === "object" && error !== null && "name" in error && error.name === "TimeoutError";
}

function observeBody(
  body: ReadableStream<Uint8Array> | null,
  signal: AbortSignal,
  onEnd: () => void,
  onStop: (outcome: "cancelled" | "failed") => void,
): ReadableStream<Uint8Array> | null {
  if (!body) {
    onEnd();
    return null;
  }
  const reader = body.getReader();
  const stop = (outcome: "cancelled" | "failed") => onStop(signal.aborted ? "cancelled" : outcome);
  return new ReadableStream({
    async pull(controller) {
      try {
        const chunk = await reader.read();
        if (chunk.done) {
          onEnd();
          controller.close();
          return;
        }
        controller.enqueue(chunk.value);
      } catch {
        stop("failed");
        controller.close();
      }
    },
    cancel() {
      stop("cancelled");
      void reader.cancel().catch(() => undefined);
    },
  });
}

export function startDevProxy(
  endpoints: ProxyEndpoints = LOCAL_PORTS,
  log: (line: string) => void = (line) => console.log(line),
): { port: number; stop: () => void } {
  // node:http on Bun 1.3 accepts an Upgrade and then discards the 101 response.
  // Firefox keeps that handshake open, and six of them block every later request.
  const server = Bun.serve<Tunnel>({
    hostname: "127.0.0.1",
    port: endpoints.proxy,
    idleTimeout: 0,
    async fetch(request, proxy) {
      const url = new URL(request.url);
      const requested = `${url.pathname}${url.search}`;
      const target = upstreamPath(requested);
      const upstreamPort = portOf(target, endpoints);
      const started = performance.now();
      let settled = false;
      const finish = (outcome: string) => {
        if (settled) return;
        settled = true;
        log(formatAccessResult(request.method, requested, outcome, performance.now() - started));
      };
      // Arrival is recorded before forwarding. A line with no result is a request that reached the proxy and did not finish.
      log(formatAccessArrival(request.method, requested));
      if (request.headers.get("upgrade")?.toLowerCase() === "websocket") {
        const protocols = (request.headers.get("sec-websocket-protocol") ?? "")
          .split(",")
          .map((item) => item.trim())
          .filter(Boolean);
        const upgraded = proxy.upgrade(request, {
          data: { upstreamPort, target, protocols, pending: [], closed: false },
        });
        finish(upgraded ? "101" : "failed");
        if (!upgraded) return new Response("Upgrade failed.", { status: 502, headers: { "cache-control": "no-store" } });
        return undefined;
      }
      try {
        const response = await fetch(`http://127.0.0.1:${upstreamPort}${target}`, {
          method: request.method,
          headers: copyHeaders(request.headers, `127.0.0.1:${upstreamPort}`),
          body: request.method === "GET" || request.method === "HEAD" ? undefined : request.body,
          redirect: "manual",
          signal: request.signal,
        });
        const body = observeBody(
          response.body,
          request.signal,
          () => finish(String(response.status)),
          (outcome) => finish(outcome),
        );
        return new Response(body, {
          status: response.status,
          statusText: response.statusText,
          headers: copyHeaders(response.headers),
        });
      } catch (error) {
        if (request.signal.aborted) finish("cancelled");
        else if (isTimeout(error)) finish("timeout");
        else finish("failed");
        return unavailable();
      }
    },
    websocket: {
      open: relay,
      message(ws, message) {
        const tunnel = ws.data;
        if (tunnel.closed) return;
        const encoded = typeof message === "string" ? message : asBytes(message);
        if (!tunnel.remote || tunnel.remote.readyState !== WebSocket.OPEN) {
          tunnel.pending.push(encoded);
          return;
        }
        tunnel.remote.send(encoded);
      },
      close(ws) {
        const tunnel = ws.data;
        if (tunnel.closed) return;
        tunnel.closed = true;
        tunnel.remote?.close();
      },
    },
  });
  if (server.port === undefined) throw new Error("Proxy did not bind a port.");
  const port = server.port;
  return {
    port,
    stop() {
      void server.stop(true);
    },
  };
}

if (import.meta.main) {
  const port = LOCAL_PORTS.proxy;
  try {
    startDevProxy();
    console.log(`Local proxy at http://127.0.0.1:${port} (site ${PORTS.site}, api ${PORTS.api}).`);
  } catch (error) {
    const code = typeof error === "object" && error !== null && "code" in error ? String(error.code) : "";
    if (code === "EADDRINUSE") {
      console.error(`Port ${port} is already in use (proxy). Stop the process listening on 127.0.0.1:${port}.`);
    } else {
      console.error(error instanceof Error ? error.message : "Proxy failed to start.");
    }
    process.exit(1);
  }
}
