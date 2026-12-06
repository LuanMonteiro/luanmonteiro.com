import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { describe, expect, it } from "bun:test";
import { apiDecision } from "../scripts/api/publish";
import { portOf, upstreamOf, upstreamPath } from "../scripts/dev/proxy";
import { D1_PLACEHOLDER_ID, D1_PREVIEW_ID, decidePublication, readJsonc } from "../scripts/lib/publication";
import { confirmAudience, readEdition, repeatUntilComplete } from "../scripts/newsletter/send";
import { brokenLinks, pathCandidates } from "../scripts/site/links";
import { editorialFetchSpec } from "../scripts/site/checkout-content";
import { decideTipPublication } from "../scripts/site/publication-guard";
import { assertRevision, recordedRevisionsMatch } from "../scripts/site/revisions";
import { sendManifest } from "../scripts/site/sync-content";
import { hasAstroConfig } from "../scripts/site/verify";
import { violationsInText, violationsInTree } from "../scripts/check-boundaries";

const root = path.resolve(import.meta.dirname, "..");

describe("boundaries", () => {
  it("flags sample violations and accepts the current tree", () => {
    expect(violationsInText("api/src/domain/example.ts", 'import { Hono } from "hono";\n')).toHaveLength(1);
    expect(violationsInText("api/src/adapters/sql/example.ts", 'import type { X } from "../../platform/network";\n')).toHaveLength(1);
    expect(violationsInText("site/src/page.ts", 'import { Hono } from "hono";\nMath.random();\n')).toHaveLength(2);
    expect(violationsInText("api/src/domain/log.ts", "console.log(JSON.stringify({ event }));\n")).toHaveLength(0);
    expect(violationsInText("api/src/routes/http.ts", 'const ip = request.headers.get("cf-connecting-ip");\n')).toHaveLength(0);
    expect(violationsInTree(root)).toEqual([]);
  });
});

describe("publication", () => {
  it("blocks without authorization, token, account, or with a D1 placeholder", () => {
    expect(
      decidePublication({ authorized: undefined, token: "t", account: "c", requiresAccount: true, requiresDatabase: false })
        .publish,
    ).toBe(false);
    expect(
      decidePublication({ authorized: "1", token: " ", account: "c", requiresAccount: true, requiresDatabase: false }).reason,
    ).toContain("token is missing");
    expect(
      decidePublication({ authorized: "1", token: "t", account: "", requiresAccount: true, requiresDatabase: false }).reason,
    ).toContain("CLOUDFLARE_ACCOUNT_ID");
    expect(
      decidePublication({
        authorized: "1",
        token: "t",
        account: "c",
        databaseId: D1_PLACEHOLDER_ID,
        requiresAccount: true,
        requiresDatabase: true,
      }).publish,
    ).toBe(false);
    expect(
      decidePublication({
        authorized: "1",
        token: "t",
        account: "c",
        databaseId: D1_PREVIEW_ID,
        requiresAccount: true,
        requiresDatabase: true,
      }).publish,
    ).toBe(false);
    expect(
      decidePublication({
        authorized: "1",
        token: "t",
        account: "c",
        databaseId: "22222222-2222-2222-2222-222222222222",
        requiresAccount: true,
        requiresDatabase: true,
      }).publish,
    ).toBe(true);

    const real = apiDecision(readFileSync(path.join(root, "api/wrangler.jsonc"), "utf8"), {
      PUBLISH_AUTHORIZED: "1",
      CLOUDFLARE_API_TOKEN: "test-token",
      CLOUDFLARE_ACCOUNT_ID: "test-account",
    });
    expect(real.publish).toBe(false);
    expect(real.reason).toContain("database_id");
  });

  it("ignores JSONC comments", () => {
    const value = readJsonc('{\n  // comment\n  "name": "api"\n}\n');
    expect(value).toEqual({ name: "api" });
  });
});

describe("links and proxy", () => {
  it("resolves listings with a slash and content without one", () => {
    expect(pathCandidates("/publicacoes/")).toEqual(["publicacoes/index.html"]);
    expect(pathCandidates("/publicacoes/otcc-001")).toEqual([
      "publicacoes/otcc-001.html",
      "publicacoes/otcc-001/index.html",
    ]);
    expect(pathCandidates("/rss.xml")).toEqual(["rss.xml"]);
    expect(pathCandidates("/api/ratings/publications/otcc-001")).toBe("ignored");
    expect(pathCandidates("https://example.com/x")).toBe("external");

    const files = [
      { path: "index.html", html: '<a href="/publicacoes/">List</a><a href="/publicacoes/otcc-001">Item</a><img src="/_astro/site.css"><img src="/images/cover.svg">' },
      { path: "publicacoes/index.html", html: '<a href="/api/ratings/publications/otcc-001">API</a>' },
      { path: "publicacoes/otcc-001.html", html: '<a href="https://example.com">Out</a>' },
    ];
    const existing = new Set([...files.map((file) => file.path), "_astro/site.css", "images/cover.svg"]);
    expect(brokenLinks(files, (pathname) => existing.has(pathname))).toEqual([]);
    expect(brokenLinks([{ path: "index.html", html: '<a href="/missing">x</a>' }], () => false)).toHaveLength(1);
  });

  it("sends /api to the API and the rest to the site", () => {
    expect(upstreamOf("/api")).toBe("api");
    expect(upstreamOf("/api/")).toBe("api");
    expect(upstreamOf("/api/ratings/publications/otcc-001?x=1")).toBe("api");
    expect(upstreamOf("/apidoc")).toBe("site");
    expect(upstreamOf("/")).toBe("site");
    expect(portOf("/")).toBe(8786);
    expect(portOf("/api/newsletter/subscriptions")).toBe(8787);
    expect(upstreamPath("/publicacoes/?q=1")).toBe("/publicacoes?q=1");
    expect(upstreamPath("/publicacoes/otcc-001")).toBe("/publicacoes/otcc-001");
    expect(upstreamPath("/recursos/")).toBe("/recursos/");
    expect(upstreamPath("/publicacoes/serie/images/capa.svg")).toBe("/publicacoes/serie/images/capa.svg");
    expect(upstreamPath("/api/ratings/publications/otcc-001")).toBe("/api/ratings/publications/otcc-001");
  });

  it("recognizes the Astro config after frontend integration", () => {
    expect(hasAstroConfig(path.join(root, "site"))).toBe(true);
  });
});

describe("newsletter and sync", () => {
  it("requires the exact confirmation for subscribers and repeats until complete", async () => {
    expect(confirmAudience("test", undefined)).toBeNull();
    expect(confirmAudience("subscribers", "send")).toBeNull();
    expect(confirmAudience("subscribers", "yes")).toContain("send");
    expect(confirmAudience("other", "send")).toContain("Invalid");

    const steps = [
      { edition: "2026-12-001", status: "in_progress" as const, sent: 1, pending: 2 },
      { edition: "2026-12-001", status: "in_progress" as const, sent: 2, pending: 1 },
      { edition: "2026-12-001", status: "completed" as const, sent: 3, pending: 0 },
    ];
    let index = 0;
    const summary = await repeatUntilComplete(async () => {
      const current = steps[index];
      index += 1;
      if (!current) throw new Error("missing step");
      return current;
    });
    expect(summary.status).toBe("completed");
    await expect(
      repeatUntilComplete(async () => ({ edition: "2026-12-001", status: "in_progress", sent: 1, pending: 1 })),
    ).rejects.toThrow("did not advance");

    const directory = mkdtempSync(path.join(tmpdir(), "luanmonteiro-edition-"));
    try {
      const edition = path.join(directory, "2026-12-001");
      const { mkdirSync } = await import("node:fs");
      mkdirSync(edition);
      writeFileSync(path.join(edition, "subject.txt"), " Subject \n");
      writeFileSync(path.join(edition, "html.html"), "<p>Body</p>\n");
      writeFileSync(path.join(edition, "text.txt"), "Body\n");
      expect(readEdition(directory, "2026-12-001").subject).toBe("Subject");
    } finally {
      rmSync(directory, { recursive: true, force: true });
    }
  });

  it("sends the manifest without inventing content", async () => {
    let authorization = "";
    let body = "";
    const status = await sendManifest({
      origin: "https://luanmonteiro.com/",
      token: "test-token",
      manifest: { version: "abc1234", contents: [{ id: "publications/otcc-001", rateable: true }] },
      fetch: async (url, init) => {
        authorization = new Headers(init?.headers).get("authorization") ?? "";
        body = String(init?.body ?? "");
        expect(String(url)).toBe("https://luanmonteiro.com/api/internal/content");
        return new Response(null, { status: 204 });
      },
    });
    expect(status).toBe(204);
    expect(authorization).toBe("Bearer test-token");
    expect(JSON.parse(body)).toEqual({
      version: "abc1234",
      contents: [{ id: "publications/otcc-001", rateable: true }],
    });
  });
});

describe("editorial revisions", () => {
  const app = "a".repeat(40);
  const content = "b".repeat(40);
  const newer = "c".repeat(40);

  it("accepts recorded commits and rejects a missing revision", () => {
    expect(assertRevision("APP_REVISION", app)).toBe(app);
    expect(assertRevision("APP_REVISION", app.toUpperCase())).toBe(app);
    expect(() => assertRevision("CONTENT_REVISION", "")).toThrow("CONTENT_REVISION");
    expect(() => assertRevision("CONTENT_REVISION", "main")).toThrow("missing or invalid");
    expect(recordedRevisionsMatch({ appRevision: app, contentRevision: content }, { version: content }, app, content)).toBeNull();
    expect(recordedRevisionsMatch({ appRevision: newer, contentRevision: content }, { version: content }, app, content)).toContain("appRevision");
    expect(recordedRevisionsMatch({ appRevision: app, contentRevision: content }, { version: newer }, app, content)).toContain("version");
  });

  it("publishes only when the build is still both main tips", () => {
    expect(
      decideTipPublication({
        requested: true,
        applicationRevision: app,
        applicationMain: app,
        contentRevision: content,
        contentMain: content,
      }).publish,
    ).toBe(true);
    expect(
      decideTipPublication({
        requested: false,
        applicationRevision: app,
        applicationMain: app,
        contentRevision: content,
        contentMain: content,
      }).publish,
    ).toBe(false);
    const stale = decideTipPublication({
      requested: true,
      applicationRevision: app,
      applicationMain: app,
      contentRevision: content,
      contentMain: newer,
    });
    expect(stale.publish).toBe(false);
    expect(stale.failure).toBe("skip");
    expect(stale.reason).toContain(newer);
    expect(
      decideTipPublication({
        requested: true,
        applicationRevision: app,
        applicationMain: null,
        contentRevision: content,
        contentMain: content,
      }).reason,
    ).toContain("no main");
    expect(
      decideTipPublication({
        requested: true,
        applicationRevision: "not-a-commit",
        applicationMain: app,
        contentRevision: content,
        contentMain: content,
      }).failure,
    ).toBe("blocked");
  });

  it("fetches one editorial ref and rejects a ref that would list the private repository", () => {
    const sha = "d".repeat(40);
    expect(editorialFetchSpec(sha)).toBe(sha);
    expect(editorialFetchSpec("main")).toBe("refs/heads/main:refs/remotes/origin/main");
    expect(editorialFetchSpec("validacao/prova")).toBe(
      "refs/heads/validacao/prova:refs/remotes/origin/validacao/prova",
    );
    expect(() => editorialFetchSpec("*")).toThrow("invalid");
    expect(() => editorialFetchSpec("refs/heads/*")).toThrow("invalid");
    expect(() => editorialFetchSpec("..")).toThrow("invalid");
    expect(() => editorialFetchSpec("-main")).toThrow("invalid");
  });
});

describe("wrangler", () => {
  it("keeps the static site separate from the API route", () => {
    const site = readJsonc(readFileSync(path.join(root, "site/wrangler.jsonc"), "utf8")) as {
      main?: string;
      workers_dev: boolean;
      assets: { directory: string; html_handling: string; not_found_handling: string };
      env: {
        production: { routes: { pattern: string; custom_domain: boolean; previews_enabled: boolean }[] };
        preview: { workers_dev: boolean; name: string };
      };
    };
    expect(site.main).toBeUndefined();
    expect(site.workers_dev).toBe(false);
    expect(site.assets.html_handling).toBe("auto-trailing-slash");
    expect(site.assets.not_found_handling).toBe("404-page");
    expect(site.env.production.routes[0]).toMatchObject({
      pattern: "luanmonteiro.com",
      custom_domain: true,
      previews_enabled: false,
    });
    expect(site.env.preview.workers_dev).toBe(true);
    expect(site.env.preview.name).toBe("luanmonteiro-site-preview");

    const api = readJsonc(readFileSync(path.join(root, "api/wrangler.jsonc"), "utf8")) as {
      main: string;
      compatibility_date: string;
      routes?: unknown;
      triggers: { crons: string[] };
      observability: {
        redact_query_string: boolean;
        issues: { enabled: boolean };
        logs: { invocation_logs: boolean };
        traces: { enabled: boolean };
      };
      env: {
        production: {
          routes: { pattern: string; zone_name: string }[];
          d1_databases: { database_id: string; database_name: string }[];
        };
        preview: { d1_databases: { database_id: string; database_name: string }[]; workers_dev: boolean };
      };
    };
    expect(api.main).toBe("src/index.ts");
    expect(api.compatibility_date).toBe("2026-12-03");
    expect(api.routes).toBeUndefined();
    expect(api.triggers.crons).toEqual(["15 4 * * *"]);
    expect(api.observability.redact_query_string).toBe(true);
    expect(api.observability.logs.invocation_logs).toBe(false);
    expect(api.observability.traces.enabled).toBe(false);
    expect(api.observability.issues.enabled).toBe(false);
    expect(api.env.production.routes[0]).toEqual({
      pattern: "luanmonteiro.com/api/*",
      zone_name: "luanmonteiro.com",
    });
    expect(api.env.production.d1_databases[0]?.database_id).toBe(D1_PLACEHOLDER_ID);
    expect(api.env.preview.d1_databases[0]).toMatchObject({
      database_name: "luanmonteiro-preview",
      database_id: D1_PREVIEW_ID,
    });
    expect(api.env.preview.workers_dev).toBe(true);
  });
});
