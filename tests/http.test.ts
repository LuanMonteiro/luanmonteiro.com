import { describe, expect, it } from "bun:test";
import { createApplication } from "../api/src/application";
import { randomToken } from "../api/src/domain/crypto";
import type { Dependencies } from "../api/src/dependencies";
import { requestIp } from "../api/src/platform/network";
import { createMemoryContext, createSqliteContext, type Context } from "./support/factory";
import type { EmailRecorder } from "./support/memory";

const ORIGIN = "https://luanmonteiro.com";
const BASE = "http://127.0.0.1";

function applicationOf(ctx: Context) {
  return { app: createApplication(ctx.deps), ctx };
}

async function body(response: Response): Promise<unknown> {
  const text = await response.text();
  return text ? (JSON.parse(text) as unknown) : null;
}

describe("HTTP", () => {
  it("reads a rating, records a vote, and requires an origin on public writes", async () => {
    const { app, ctx } = applicationOf(createMemoryContext());
    const sync = await app.request(`${BASE}/api/internal/content`, {
      method: "PUT",
      headers: {
        authorization: "Bearer internal-test-token",
        "content-type": "application/json",
      },
      body: JSON.stringify({
        version: "abc1234",
        contents: [{ id: "publications/otcc-001", rateable: true }],
      }),
    });
    expect(sync.status).toBe(204);
    expect(await sync.text()).toBe("");

    const read = await app.request(`${BASE}/api/ratings/publications/otcc-001`);
    expect(read.status).toBe(200);
    expect(read.headers.get("cache-control")).toBe("public, max-age=60");
    expect(await body(read)).toEqual({ content: "publications/otcc-001", average: null, total: 0 });

    const slash = await app.request(`${BASE}/api/ratings/publications/otcc-001/`);
    expect(slash.status).toBe(404);

    const withoutOrigin = await app.request(`${BASE}/api/ratings/publications/otcc-001`, {
      method: "PUT",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ score: 5, reader: randomToken() }),
    });
    expect(withoutOrigin.status).toBe(403);
    expect(withoutOrigin.headers.get("cache-control")).toBe("no-store");

    const crossSite = await app.request(`${BASE}/api/ratings/publications/otcc-001`, {
      method: "PUT",
      headers: {
        origin: ORIGIN,
        "sec-fetch-site": "cross-site",
        "content-type": "application/json",
      },
      body: JSON.stringify({ score: 5, reader: randomToken() }),
    });
    expect(crossSite.status).toBe(403);

    const sameSite = await app.request(`${BASE}/api/ratings/publications/otcc-001`, {
      method: "PUT",
      headers: { "sec-fetch-site": "same-site", "content-type": "application/json" },
      body: JSON.stringify({ score: 5, reader: randomToken() }),
    });
    expect(sameSite.status).toBe(403);

    const cast = await app.request(`${BASE}/api/ratings/publications/otcc-001`, {
      method: "PUT",
      headers: {
        origin: "http://127.0.0.1:8080",
        "content-type": "application/json",
      },
      body: JSON.stringify({ score: 4, reader: randomToken() }),
    });
    expect(cast.status).toBe(200);
    expect(cast.headers.get("cache-control")).toBe("no-store");
    expect(await body(cast)).toEqual({ content: "publications/otcc-001", average: 4, total: 1 });

    const sameOrigin = await app.request(`${BASE}/api/ratings/publications/otcc-001`, {
      method: "PUT",
      headers: { "sec-fetch-site": "same-origin", "content-type": "application/json" },
      body: JSON.stringify({ score: 5, reader: randomToken() }),
    });
    expect(sameOrigin.status).toBe(200);
    expect((await body(sameOrigin)) as { total: number }).toMatchObject({ total: 2 });

    ctx.deps.votesPerHour = 2;
    const limited = await app.request(`${BASE}/api/ratings/publications/otcc-001`, {
      method: "PUT",
      headers: { origin: ORIGIN, "content-type": "application/json" },
      body: JSON.stringify({ score: 1, reader: randomToken() }),
    });
    expect(limited.status).toBe(429);
    expect(limited.headers.get("retry-after")).toBeTruthy();
    const error = (await body(limited)) as { error: { code: string; message: string } };
    expect(error.error.code).toBe("rate_limited");
    expect(error.error.message).not.toContain("203.0.113");
  });

  it("answers subscriptions uniformly and does not confirm on GET", async () => {
    const { app, ctx } = applicationOf(createMemoryContext());
    const form = await app.request(`${BASE}/api/newsletter/subscriptions`, {
      method: "POST",
      headers: { origin: ORIGIN, "content-type": "application/x-www-form-urlencoded" },
      body: "email=Person@Example.com&consent=v1&website=",
    });
    expect(form.status).toBe(303);
    expect(form.headers.get("location")).toBe("/newsletter/verifique-seu-email");
    expect(ctx.recorder.messages).toHaveLength(1);

    const json = await app.request(`${BASE}/api/newsletter/subscriptions`, {
      method: "POST",
      headers: { origin: ORIGIN, "content-type": "application/json" },
      body: JSON.stringify({ email: "person@example.com", consent: "v1" }),
    });
    expect(json.status).toBe(202);
    expect(await json.text()).toBe("");
    expect(ctx.recorder.messages).toHaveLength(1);

    const trap = await app.request(`${BASE}/api/newsletter/subscriptions`, {
      method: "POST",
      headers: { origin: ORIGIN, "content-type": "application/json" },
      body: JSON.stringify({ email: "other@example.com", consent: "v1", website: "filled" }),
    });
    expect(trap.status).toBe(202);
    expect(await ctx.deps.subscribers.findByEmail("other@example.com")).toBeNull();

    const open = await app.request(`${BASE}/newsletter/confirmar?token=abc`);
    expect(open.status).toBe(404);

    const token = confirmToken(ctx.recorder.messages[0]?.text ?? "");
    const confirmation = await app.request(`${BASE}/api/newsletter/confirmation`, {
      method: "POST",
      headers: { origin: ORIGIN, "content-type": "application/json" },
      body: JSON.stringify({ token }),
    });
    expect(confirmation.status).toBe(200);
    expect(await confirmation.text()).toBe("");

    const leave = leaveToken(ctx.recorder.messages[0]!);
    const unsubscribe = await app.request(`${BASE}/api/newsletter/unsubscribe?token=${encodeURIComponent(leave)}`, {
      method: "POST",
      headers: { "content-type": "application/x-www-form-urlencoded" },
      body: "List-Unsubscribe=One-Click",
    });
    expect(unsubscribe.status).toBe(200);
    const repeated = await app.request(`${BASE}/api/newsletter/unsubscribe?token=${encodeURIComponent(leave)}`, {
      method: "POST",
    });
    expect(repeated.status).toBe(200);
  });

  it("limits the body, hides internal failures, and protects internal routes", async () => {
    const ctx = createMemoryContext();
    const app = createApplication(ctx.deps);
    const large = await app.request(`${BASE}/api/newsletter/subscriptions`, {
      method: "POST",
      headers: { origin: ORIGIN, "content-type": "application/json" },
      body: JSON.stringify({ email: "a@example.com", consent: "v1", extra: "x".repeat(3000) }),
    });
    expect(large.status).toBe(413);
    const largeError = await large.text();
    expect(largeError).toContain("payload_too_large");
    expect(largeError).not.toContain("xxxx");

    const invalid = await app.request(`${BASE}/api/newsletter/confirmation`, {
      method: "POST",
      headers: { origin: ORIGIN, "content-type": "application/json" },
      body: "{",
    });
    expect(invalid.status).toBe(400);

    ctx.deps.catalog = {
      async get() {
        throw new Error("leaks person@example.com token-super-secret");
      },
      async replace() {},
    };
    const lines: string[] = [];
    const original = console.log;
    console.log = (line?: unknown) => {
      lines.push(String(line));
    };
    let text = "";
    try {
      const failure = await app.request(`${BASE}/api/ratings/publications/otcc-001`);
      text = await failure.text();
      expect(failure.status).toBe(500);
    } finally {
      console.log = original;
    }
    expect(text).not.toContain("person@example.com");
    expect(text).not.toContain("token-super-secret");
    expect(lines.join("\n")).not.toContain("person@example.com");

    const withoutToken = await app.request(`${BASE}/api/internal/content`, {
      method: "PUT",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ version: "abc1234", contents: [] }),
    });
    expect(withoutToken.status).toBe(401);
    ctx.deps.internalToken = "";
    const closed = await app.request(`${BASE}/api/internal/content`, {
      method: "PUT",
      headers: { authorization: "Bearer internal-test-token", "content-type": "application/json" },
      body: JSON.stringify({ version: "abc1234", contents: [] }),
    });
    expect(closed.status).toBe(401);
  });

  it("dispatches an internal edition and answers 404 for the log adapter webhook", async () => {
    const { app, ctx } = applicationOf(createMemoryContext());
    const send = await app.request(`${BASE}/api/internal/newsletter/sends`, {
      method: "POST",
      headers: {
        authorization: "Bearer internal-test-token",
        "content-type": "application/json",
      },
      body: JSON.stringify({
        edition: "2026-12-001",
        subject: "Test",
        html: "<p>Hello</p>",
        text: "Hello",
        audience: "test",
      }),
    });
    expect(send.status).toBe(200);
    expect(await body(send)).toEqual({ edition: "2026-12-001", status: "completed", sent: 1, pending: 0 });
    expect(ctx.recorder.messages[0]?.headers).toEqual({});

    const webhook = await app.request(`${BASE}/api/newsletter/webhooks/log`, { method: "POST", body: "{}" });
    expect(webhook.status).toBe(404);

    ctx.deps.sender = senderOfEvent(ctx.recorder);
    const accepted = await app.request(`${BASE}/api/newsletter/webhooks/memory`, {
      method: "POST",
      body: "{}",
    });
    expect(accepted.status).toBe(204);
    const repeated = await app.request(`${BASE}/api/newsletter/webhooks/memory`, { method: "POST", body: "{}" });
    expect(repeated.status).toBe(204);
  });

  it("persists a vote through SQLite and HTTP", async () => {
    const ctx = createSqliteContext();
    try {
      const app = createApplication(ctx.deps);
      const sync = await app.request(`${BASE}/api/internal/content`, {
        method: "PUT",
        headers: { authorization: "Bearer internal-test-token", "content-type": "application/json" },
        body: JSON.stringify({
          version: "abc1234",
          contents: [{ id: "publications/otcc-001", rateable: true }],
        }),
      });
      expect(sync.status).toBe(204);
      const cast = await app.request(`${BASE}/api/ratings/publications/otcc-001`, {
        method: "PUT",
        headers: { origin: ORIGIN, "content-type": "application/json" },
        body: JSON.stringify({ score: 5, reader: randomToken() }),
      });
      expect(await body(cast)).toEqual({ content: "publications/otcc-001", average: 5, total: 1 });
    } finally {
      ctx.close();
    }
  });
});

describe("IP", () => {
  it("uses only CF-Connecting-IP", () => {
    const bothHeaders = new Request(`${BASE}/api/ratings/publications/otcc-001`, {
      headers: { "x-forwarded-for": "198.51.100.20", "cf-connecting-ip": " 203.0.113.9 " },
    });
    expect(requestIp(bothHeaders)).toBe("203.0.113.9");
    const forwardedOnly = new Request(`${BASE}/api`, { headers: { "x-forwarded-for": "198.51.100.20" } });
    expect(requestIp(forwardedOnly)).toBe("unknown");
  });
});

function confirmToken(text: string): string {
  const found = text.match(/token=([^\s]+)/);
  if (!found?.[1]) throw new Error("Token is missing.");
  return decodeURIComponent(found[1]);
}

function leaveToken(message: { headers: Readonly<Record<string, string>> }): string {
  const found = (message.headers["List-Unsubscribe"] ?? "").match(/token=([^>]+)/);
  if (!found?.[1]) throw new Error("Token is missing.");
  return decodeURIComponent(found[1]);
}

function senderOfEvent(recorder: EmailRecorder): Dependencies["sender"] {
  return {
    ...recorder,
    name: "memory",
    async interpretWebhook() {
      return {
        type: "events" as const,
        eventId: "evt-http",
        events: [{ type: "ignored" as const }],
      };
    },
  };
}
