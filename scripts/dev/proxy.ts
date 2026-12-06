import { DEFAULT_LOCALE } from "@luanmonteiro/contract-api";
import { request as forward, createServer } from "node:http";
import type { IncomingMessage, ServerResponse } from "node:http";
import publicRoutes from "../../site/src/data/public-routes.json" with { type: "json" };

export const LOCAL_PORTS = { api: 8787, site: 8786, proxy: 8080 } as const;
const PORTS = LOCAL_PORTS;
const collectionPaths = new Set(
  Object.values(publicRoutes[DEFAULT_LOCALE].collections)
    .filter(Boolean)
    .map((segment) => `/${segment}/`),
);

export function upstreamOf(path: string): "api" | "site" {
  const pathname = path.split("?")[0] ?? path;
  if (pathname === "/api" || pathname.startsWith("/api/")) return "api";
  return "site";
}

export function portOf(path: string): number {
  return PORTS[upstreamOf(path)];
}

export function upstreamPath(path: string): string {
  const queryAt = path.indexOf("?");
  const pathname = queryAt < 0 ? path : path.slice(0, queryAt);
  if (portOf(path) !== PORTS.site || !collectionPaths.has(pathname)) return path;
  return `${pathname.slice(0, -1)}${queryAt < 0 ? "" : path.slice(queryAt)}`;
}

function forwardRequest(req: IncomingMessage, res: ServerResponse): void {
  const targetPath = upstreamPath(req.url ?? "/");
  const target = forward(
    {
      hostname: "127.0.0.1",
      port: portOf(targetPath),
      path: targetPath,
      method: req.method,
      headers: req.headers,
    },
    (response) => {
      res.writeHead(response.statusCode ?? 502, response.headers);
      response.pipe(res);
    },
  );
  target.on("error", () => {
    if (!res.headersSent) {
      res.writeHead(502, { "content-type": "text/plain; charset=utf-8", "cache-control": "no-store" });
    }
    res.end("Local service unavailable.");
  });
  req.pipe(target);
}

if (import.meta.main) {
  const port = LOCAL_PORTS.proxy;
  const server = createServer(forwardRequest);
  server.on("error", (error: NodeJS.ErrnoException) => {
    if (error.code === "EADDRINUSE") {
      console.error(`Port ${port} is already in use (proxy). Stop the process listening on 127.0.0.1:${port}.`);
    } else {
      console.error(error.message);
    }
    process.exit(1);
  });
  server.listen(port, "127.0.0.1", () => {
    console.log(`Local proxy at http://127.0.0.1:${port} (site ${PORTS.site}, api ${PORTS.api}).`);
  });
}
