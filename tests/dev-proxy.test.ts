import { gzipSync } from "node:zlib";
import { describe, expect, it } from "bun:test";
import { accessPath, formatAccessArrival, formatAccessResult, startDevProxy, upstreamPath } from "../scripts/dev/proxy";

describe("dev proxy access log", () => {
  it("keeps the path and drops tokens, cookies, and addresses", () => {
    expect(accessPath("/publicacoes/otcc-001/images/capa.svg")).toBe("/publicacoes/otcc-001/images/capa.svg");
    expect(accessPath("/publicacoes/?q=1")).toBe("/publicacoes/?q=1");
    expect(accessPath("/?token=dcgPezAAH3oS&q=1")).toBe("/?q=1");
    expect(accessPath("/api/ratings?cookie=session&email=reader@example.com")).toBe("/api/ratings");
    expect(formatAccessArrival("GET", "/favicon.svg")).toBe("→ GET /favicon.svg");
    expect(formatAccessResult("GET", "/favicon.svg?token=secret", "200", 3.2)).toBe("← GET /favicon.svg 200 3ms");
    expect(formatAccessResult("GET", "/capa.svg", "cancelled", 12)).toBe("← GET /capa.svg cancelled 12ms");
    expect(formatAccessResult("GET", "/capa.svg", "failed", 4)).toBe("← GET /capa.svg failed 4ms");
    expect(formatAccessResult("GET", "/capa.svg", "timeout", 8)).toBe("← GET /capa.svg timeout 8ms");
  });

  it("records arrival before a finished, failed, or cancelled response", async () => {
    const lines: string[] = [];
    const site = Bun.serve({
      hostname: "127.0.0.1",
      port: 0,
      async fetch(request) {
        const url = new URL(request.url);
        if (url.pathname === "/slow.svg") {
          await new Promise((resolve) => setTimeout(resolve, 2000));
          return new Response("late");
        }
        return new Response("image-bytes", { headers: { "content-type": "image/svg+xml" } });
      },
    });
    if (site.port === undefined) throw new Error("Upstream did not bind a port.");
    const proxy = startDevProxy({ proxy: 0, site: site.port, api: site.port }, (line) => lines.push(line));
    const probe = Bun.serve({ hostname: "127.0.0.1", port: 0, fetch: () => new Response("x") });
    if (probe.port === undefined) throw new Error("Probe did not bind a port.");
    const closedPort = probe.port;
    probe.stop(true);
    const closed = startDevProxy({ proxy: 0, site: closedPort, api: closedPort }, (line) => lines.push(line));
    try {
      const image = await fetch(`http://127.0.0.1:${proxy.port}/publicacoes/otcc-001/images/capa.svg?token=dcgPezAAH3oS`);
      expect(await image.text()).toBe("image-bytes");
      const imageLines = lines.filter((line) => line.includes("/publicacoes/otcc-001/images/capa.svg"));
      expect(imageLines[0]).toBe("→ GET /publicacoes/otcc-001/images/capa.svg");
      expect(imageLines[1]).toMatch(/^← GET \/publicacoes\/otcc-001\/images\/capa\.svg 200 \d+ms$/);
      expect(lines.join("\n")).not.toContain("dcgPezAAH3oS");

      const missing = await fetch(`http://127.0.0.1:${closed.port}/assets/missing.svg`);
      expect(missing.status).toBe(502);
      const failed = lines.filter((line) => line.includes("/assets/missing.svg"));
      expect(failed[0]).toBe("→ GET /assets/missing.svg");
      expect(failed[1]).toMatch(/^← GET \/assets\/missing\.svg failed \d+ms$/);

      const controller = new AbortController();
      const pending = fetch(`http://127.0.0.1:${proxy.port}/slow.svg`, { signal: controller.signal });
      const arrived = Date.now();
      while (!lines.some((line) => line === "→ GET /slow.svg") && Date.now() - arrived < 1000) {
        await new Promise((resolve) => setTimeout(resolve, 10));
      }
      controller.abort();
      await pending.catch(() => undefined);
      const deadline = Date.now() + 500;
      while (!lines.some((line) => /^← GET \/slow\.svg cancelled \d+ms$/.test(line)) && Date.now() < deadline) {
        await new Promise((resolve) => setTimeout(resolve, 10));
      }
      const slow = lines.filter((line) => line.includes("/slow.svg"));
      expect(slow[0]).toBe("→ GET /slow.svg");
      expect(slow.some((line) => /^← GET \/slow\.svg cancelled \d+ms$/.test(line))).toBe(true);
    } finally {
      proxy.stop();
      closed.stop();
      site.stop(true);
    }
  });
});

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
