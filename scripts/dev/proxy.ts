import { request as forward, createServer } from "node:http";
import type { IncomingMessage, ServerResponse } from "node:http";

const PORTS = { api: 8787, site: 8786 } as const;

export function upstreamOf(path: string): "api" | "site" {
  const pathname = path.split("?")[0] ?? path;
  if (pathname === "/api" || pathname.startsWith("/api/")) return "api";
  return "site";
}

export function portOf(path: string): number {
  return PORTS[upstreamOf(path)];
}

function forwardRequest(req: IncomingMessage, res: ServerResponse): void {
  const targetPath = req.url ?? "/";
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
  const port = 8080;
  createServer(forwardRequest).listen(port, "127.0.0.1", () => {
    console.log(`Local proxy at http://127.0.0.1:${port} (site ${PORTS.site}, api ${PORTS.api}).`);
  });
}
