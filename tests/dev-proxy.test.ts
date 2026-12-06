import { gzipSync } from "node:zlib";
import { describe, expect, it } from "bun:test";
import { startDevProxy, upstreamPath } from "../scripts/dev/proxy";

describe("dev proxy tunnel", () => {
  it("forwards HTTP to the selected upstream and completes a WebSocket handshake", async () => {
    const site = Bun.serve({
      hostname: "127.0.0.1",
      port: 0,
      idleTimeout: 0,
      fetch(request, server) {
        const url = new URL(request.url);
        if (request.headers.get("upgrade")?.toLowerCase() === "websocket") {
          if (!server.upgrade(request)) return new Response("no", { status: 400 });
          return undefined;
        }
        if (request.method === "POST") return new Response(request.body, { status: 201 });
        return new Response(`${request.method} ${url.pathname}${url.search}`, { status: 200 });
      },
      websocket: {
        open(ws) {
          ws.send("connected");
        },
        message(ws, message) {
          ws.send(`echo:${message}`);
        },
      },
    });
    const api = Bun.serve({
      hostname: "127.0.0.1",
      port: 0,
      async fetch(request) {
        if (request.method === "POST") return new Response(await request.text(), { status: 201 });
        const body = `api ${new URL(request.url).pathname}`;
        return new Response(gzipSync(body), {
          headers: { "content-encoding": "gzip", "content-type": "text/plain; charset=utf-8" },
        });
      },
    });
    if (site.port === undefined || api.port === undefined) throw new Error("Upstream did not bind a port.");
    const proxy = startDevProxy({ proxy: 0, site: site.port, api: api.port });
    const closedProbe = Bun.serve({ hostname: "127.0.0.1", port: 0, fetch: () => new Response("x") });
    if (closedProbe.port === undefined) throw new Error("Closed probe did not bind a port.");
    const closedPort = closedProbe.port;
    closedProbe.stop(true);
    const down = startDevProxy({ proxy: 0, site: closedPort, api: closedPort });
    try {
      const image = await fetch(`http://127.0.0.1:${proxy.port}/publicacoes/otcc-001/images/capa.svg`);
      expect(image.status).toBe(200);
      expect(await image.text()).toBe("GET /publicacoes/otcc-001/images/capa.svg");

      const listing = await fetch(`http://127.0.0.1:${proxy.port}/publicacoes/?q=1`);
      expect(await listing.text()).toBe(`GET ${upstreamPath("/publicacoes/?q=1")}`);

      const posted = await fetch(`http://127.0.0.1:${proxy.port}/api/ratings/publications/dev-probe`, {
        method: "POST",
        body: "rating",
      });
      expect(posted.status).toBe(201);
      expect(await posted.text()).toBe("rating");
      const compressed = await fetch(`http://127.0.0.1:${proxy.port}/api/ratings/publications/dev-probe`);
      expect(compressed.status).toBe(200);
      expect(compressed.headers.get("content-encoding")).toBeNull();
      expect(await compressed.text()).toBe("api /api/ratings/publications/dev-probe");

      const missing = await fetch(`http://127.0.0.1:${down.port}/publicacoes/otcc-001/images/capa.svg`);
      expect(missing.status).toBe(502);
      expect(await missing.text()).toBe("Local service unavailable.");

      for (let attempt = 0; attempt < 8; attempt += 1) {
        const socket = new WebSocket(`ws://127.0.0.1:${proxy.port}/?token=attempt-${attempt}`, ["vite-hmr"]);
        const first = await new Promise<string>((resolve, reject) => {
          const timer = setTimeout(() => reject(new Error("upgrade timed out")), 2000);
          socket.addEventListener("message", (event) => {
            clearTimeout(timer);
            resolve(String(event.data));
          });
          socket.addEventListener("error", () => {
            clearTimeout(timer);
            reject(new Error("upgrade failed"));
          });
        });
        expect(first).toBe("connected");
        socket.send("ping");
        const echoed = await new Promise<string>((resolve) => {
          socket.addEventListener("message", (event) => resolve(String(event.data)), { once: true });
        });
        expect(echoed).toBe("echo:ping");
        socket.close();
      }

      const after = await fetch(`http://127.0.0.1:${proxy.port}/favicon.svg`);
      expect(after.status).toBe(200);
    } finally {
      proxy.stop();
      down.stop();
      site.stop(true);
      api.stop(true);
    }
  });
});
