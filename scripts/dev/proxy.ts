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

export function startDevProxy(endpoints: ProxyEndpoints = LOCAL_PORTS): { port: number; stop: () => void } {
  // node:http on Bun 1.3 accepts an Upgrade and then discards the 101 response.
  // Firefox keeps that handshake open, and six of them block every later request.
  const server = Bun.serve<Tunnel>({
    hostname: "127.0.0.1",
    port: endpoints.proxy,
    idleTimeout: 0,
    async fetch(request, proxy) {
      const url = new URL(request.url);
      const target = upstreamPath(`${url.pathname}${url.search}`);
      const upstreamPort = portOf(target, endpoints);
      if (request.headers.get("upgrade")?.toLowerCase() === "websocket") {
        const protocols = (request.headers.get("sec-websocket-protocol") ?? "")
          .split(",")
          .map((item) => item.trim())
          .filter(Boolean);
        const upgraded = proxy.upgrade(request, {
          data: { upstreamPort, target, protocols, pending: [], closed: false },
        });
        if (!upgraded) return new Response("Upgrade failed.", { status: 502, headers: { "cache-control": "no-store" } });
        return undefined;
      }
      try {
        const response = await fetch(`http://127.0.0.1:${upstreamPort}${target}`, {
          method: request.method,
          headers: copyHeaders(request.headers, `127.0.0.1:${upstreamPort}`),
          body: request.method === "GET" || request.method === "HEAD" ? undefined : request.body,
          redirect: "manual",
        });
        return new Response(response.body, {
          status: response.status,
          statusText: response.statusText,
          headers: copyHeaders(response.headers),
        });
      } catch {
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
