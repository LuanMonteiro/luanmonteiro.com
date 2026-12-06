import { readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "bun:test";
import { LOCAL_PORTS } from "../scripts/dev/proxy";
import {
  availableLines,
  devVarProblems,
  inspectLocalDev,
  migrationIsLocal,
  portAccepts,
  probesToRequest,
  readRepositoryDev,
  signalProcessGroup,
  type LocalDevInspection,
} from "../scripts/dev/serve";

const root = path.resolve(import.meta.dirname, "..");

function inspection(overrides: Partial<LocalDevInspection> = {}): LocalDevInspection {
  const repository = readRepositoryDev(root);
  return {
    ...repository,
    present: {
      wrangler: true,
      astro: true,
      astroConfig: true,
      wranglerConfig: true,
      migrations: true,
      content: true,
      devVars: true,
    },
    devVarsText: readFileSync(path.join(root, "api/.dev.vars.example"), "utf8"),
    busyPorts: [],
    ...overrides,
  };
}

describe("local dev command", () => {
  it("accepts the existing scripts, ports, and example dev vars", () => {
    expect(LOCAL_PORTS).toEqual({ api: 8787, site: 8786, proxy: 8080 });
    expect(inspectLocalDev(inspection())).toEqual([]);
    expect(availableLines()[0]).toBe("Local environment is available at http://127.0.0.1:8080");
    const rootScripts = JSON.parse(readFileSync(path.join(root, "package.json"), "utf8")) as { scripts: Record<string, string> };
    expect(rootScripts.scripts.dev).toBe("bun scripts/dev/serve.ts");
    expect(rootScripts.scripts["site:dev"]).toBe("bun run --filter @luanmonteiro/site dev");
    expect(rootScripts.scripts["api:dev"]).toBe("bun run --filter @luanmonteiro/api dev");
    expect(rootScripts.scripts["dev:proxy"]).toBe("bun scripts/dev/proxy.ts");
  });

  it("refuses a remote migration and reports occupied ports and missing configuration", () => {
    expect(migrationIsLocal("wrangler d1 migrations apply luanmonteiro --local -y")).toBe(true);
    expect(migrationIsLocal("wrangler d1 migrations apply luanmonteiro --remote")).toBe(false);
    expect(migrationIsLocal("wrangler d1 migrations apply luanmonteiro --local --remote")).toBe(false);
    expect(migrationIsLocal("wrangler d1 migrations apply luanmonteiro -y")).toBe(false);

    const remote = inspectLocalDev(inspection({ migrateScript: "wrangler d1 migrations apply luanmonteiro --remote -y" }));
    expect(remote.some((error) => error.includes("local database"))).toBe(true);

    const busy = inspectLocalDev(inspection({ busyPorts: [{ name: "api", port: 8787 }] }));
    expect(busy).toEqual([
      "Port 8787 is already in use (api). Stop the process listening on 127.0.0.1:8787 and run bun run dev again.",
    ]);

    const missing = inspectLocalDev(
      inspection({
        present: {
          wrangler: false,
          astro: false,
          astroConfig: false,
          wranglerConfig: true,
          migrations: true,
          content: false,
          devVars: false,
        },
      }),
    );
    expect(missing.some((error) => error.includes("bun install"))).toBe(true);
    expect(missing.some((error) => error.includes("astro.config.mjs"))).toBe(true);
    expect(missing.some((error) => error.includes("Editorial source"))).toBe(true);
    expect(missing.some((error) => error.includes(".dev.vars.example"))).toBe(true);
    expect(devVarProblems("ALLOWED_ORIGINS=http://localhost:8080\n")).toContain(
      "api/.dev.vars ALLOWED_ORIGINS must include http://127.0.0.1:8080.",
    );
  });

  it("does not repeat a readiness probe that already succeeded", () => {
    const site = "http://127.0.0.1:8786/";
    const api = "http://127.0.0.1:8787/api/ratings/publications/dev-probe";
    const proxy = "http://127.0.0.1:8080/";
    const proxyApi = "http://127.0.0.1:8080/api/ratings/publications/dev-probe";
    const probes = [
      { name: "site", url: site },
      { name: "api", url: api },
      { name: "proxy", url: proxy },
      { name: "proxy", url: proxyApi },
    ];
    const remaining = probesToRequest(probes, new Set([api, proxyApi]));
    expect(remaining.map((probe) => probe.url)).toEqual([site, proxy]);
    expect(remaining.some((probe) => probe.url.includes("dev-probe"))).toBe(false);
  });

  it("detects a listening port and stops a detached process group", async () => {
    const server = Bun.serve({
      hostname: "127.0.0.1",
      port: 0,
      fetch() {
        return new Response("ok");
      },
    });
    const port = server.port ?? 0;
    expect(port).toBeGreaterThan(0);
    try {
      expect(await portAccepts(port)).toBe(true);
    } finally {
      server.stop(true);
    }
    expect(await portAccepts(port)).toBe(false);

    const child = Bun.spawn({
      cmd: ["sleep", "30"],
      detached: true,
      stdin: "ignore",
      stdout: "ignore",
      stderr: "ignore",
    });
    try {
      signalProcessGroup(child.pid, "SIGTERM");
      const code = await Promise.race([child.exited, Bun.sleep(3_000).then(() => null)]);
      expect(code).not.toBeNull();
    } finally {
      signalProcessGroup(child.pid, "SIGKILL");
    }
  });
});
