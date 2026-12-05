import { afterEach, beforeEach, describe, expect, it } from "bun:test";
import { openSqlite } from "./support/sqlite";
import { createMemoryContext, createSqliteContext, type Context } from "./support/factory";
import { createRecorder } from "./support/memory";
import type { Dependencies } from "../api/src/dependencies";
import { onSchedule } from "../api/src/scheduling";
import { syncContent } from "../api/src/domain/content";
import { emailHmac, randomToken } from "../api/src/domain/crypto";
import { cleanup } from "../api/src/domain/cleanup";
import { confirm, subscribe, suppressAddress, unsubscribe } from "../api/src/domain/newsletter";
import type { EmailMessage } from "../api/src/domain/ports";
import { readRating, vote } from "../api/src/domain/ratings";
import { dispatchSend } from "../api/src/domain/sends";
import { processWebhook } from "../api/src/domain/webhooks";

const VERSION = "abc1234";

function both(title: string, cases: (get: () => Context) => void): void {
  describe(`${title} / memory`, () => {
    let context: Context;
    beforeEach(() => {
      context = createMemoryContext();
    });
    afterEach(() => context.close());
    cases(() => context);
  });

  describe(`${title} / sqlite`, () => {
    let context: Context;
    beforeEach(() => {
      context = createSqliteContext();
    });
    afterEach(() => context.close());
    cases(() => context);
  });
}

async function catalog(deps: Dependencies): Promise<void> {
  await syncContent(deps, {
    version: VERSION,
    contents: [
      { id: "publications/otcc-001", rateable: true },
      { id: "projects/operon", rateable: true },
      { id: "pages/sobre", rateable: false },
    ],
  });
}

function confirmToken(message: EmailMessage): string {
  const found = message.text.match(/\/newsletter\/confirmar\?token=([^\s]+)/);
  if (!found?.[1]) throw new Error("Confirmation token is missing.");
  return decodeURIComponent(found[1]);
}

function leaveToken(message: EmailMessage): string {
  const header = message.headers["List-Unsubscribe"] ?? "";
  const found = header.match(/token=([^>]+)/);
  if (!found?.[1]) throw new Error("Unsubscribe token is missing.");
  return decodeURIComponent(found[1]);
}

async function subscribeEmail(deps: Dependencies, email: string, website = ""): Promise<void> {
  await subscribe(deps, { email, consent: "v1", website, ip: "203.0.113.10" });
}

both("ratings", (get) => {
  it("rejects missing, inactive, or non-rateable content", async () => {
    const { deps } = get();
    await expect(readRating(deps, "publications/otcc-001")).rejects.toMatchObject({ code: "not_found" });
    await catalog(deps);
    await expect(readRating(deps, "pages/sobre")).rejects.toMatchObject({ code: "not_found" });
    await syncContent(deps, { version: "abc1235", contents: [] });
    await expect(readRating(deps, "publications/otcc-001")).rejects.toMatchObject({ code: "not_found" });
  });

  it("rounds the average and replaces the same reader's vote", async () => {
    const { deps } = get();
    await catalog(deps);
    const empty = await readRating(deps, "publications/otcc-001");
    expect(empty).toEqual({ content: "publications/otcc-001", average: null, total: 0 });

    const scores = [5, 4, 4];
    for (const score of scores) {
      await vote(deps, { id: "publications/otcc-001", score, reader: randomToken(), ip: "203.0.113.10" });
    }
    expect(await readRating(deps, "publications/otcc-001")).toEqual({
      content: "publications/otcc-001",
      average: 4.3,
      total: 3,
    });

    const reader = randomToken();
    await vote(deps, { id: "projects/operon", score: 3, reader, ip: "203.0.113.11" });
    await vote(deps, { id: "projects/operon", score: 2, reader: randomToken(), ip: "203.0.113.11" });
    expect((await readRating(deps, "projects/operon")).average).toBe(2.5);
    await vote(deps, { id: "projects/operon", score: 5, reader, ip: "203.0.113.11" });
    expect(await readRating(deps, "projects/operon")).toEqual({
      content: "projects/operon",
      average: 3.5,
      total: 2,
    });

    const three = [3, 3, 2];
    for (const score of three) {
      await vote(deps, { id: "publications/otcc-001", score, reader: randomToken(), ip: "203.0.113.12" });
    }
    const aggregate = await deps.ratings.aggregate("publications/otcc-001");
    expect(aggregate.sum).toBe(13 + 8);
  });

  it("keeps votes for deactivated content and shares the limit across content", async () => {
    const { deps } = get();
    await catalog(deps);
    deps.votesPerHour = 2;
    const reader = randomToken();
    await vote(deps, { id: "publications/otcc-001", score: 5, reader, ip: "203.0.113.20" });
    await vote(deps, { id: "projects/operon", score: 4, reader: randomToken(), ip: "203.0.113.20" });
    await expect(
      vote(deps, { id: "publications/otcc-001", score: 1, reader: randomToken(), ip: "203.0.113.20" }),
    ).rejects.toMatchObject({ code: "rate_limited", status: 429 });

    await syncContent(deps, { version: "abc1236", contents: [] });
    await syncContent(deps, {
      version: "abc1237",
      contents: [{ id: "publications/otcc-001", rateable: true }],
    });
    expect(await readRating(deps, "publications/otcc-001")).toEqual({
      content: "publications/otcc-001",
      average: 5,
      total: 1,
    });
  });

  it("rejects a reader token that is not 32 bytes", async () => {
    const { deps } = get();
    await catalog(deps);
    await expect(
      vote(deps, { id: "publications/otcc-001", score: 5, reader: "abc", ip: "203.0.113.10" }),
    ).rejects.toMatchObject({ code: "invalid_input" });
  });
});

both("newsletter", (get) => {
  it("confirms, does not resend inside the window, and handles suppression without revealing the address", async () => {
    const { deps, recorder } = get();
    await expect(subscribeEmail(deps, "invalid")).rejects.toMatchObject({ code: "invalid_input" });
    expect(recorder.messages).toHaveLength(0);

    await subscribeEmail(deps, "Person@Example.com", "http://trap.example");
    expect(recorder.messages).toHaveLength(0);
    expect(await deps.subscribers.findByEmail("person@example.com")).toBeNull();

    await subscribeEmail(deps, "Person@Example.com");
    expect(recorder.messages).toHaveLength(1);
    expect(recorder.messages[0]?.headers["List-Unsubscribe"]).toContain("/api/newsletter/unsubscribe?token=");
    expect(recorder.messages[0]?.subject).toBe("Confirme sua inscrição");
    expect(recorder.messages[0]?.text).toContain("/newsletter/confirmar?token=");
    expect(recorder.messages[0]?.text).toContain("/newsletter/descadastrar?token=");
    await subscribeEmail(deps, "person@example.com");
    expect(recorder.messages).toHaveLength(1);

    const token = confirmToken(recorder.messages[0]!);
    await confirm(deps, token);
    await confirm(deps, token);
    expect((await deps.subscribers.findByEmail("person@example.com"))?.status).toBe("active");
    await subscribeEmail(deps, "person@example.com");
    expect(recorder.messages).toHaveLength(1);

    const leave = leaveToken(recorder.messages[0]!);
    await unsubscribe(deps, leave);
    expect(await deps.subscribers.findByEmail("person@example.com")).toBeNull();
    await unsubscribe(deps, leave);

    await subscribeEmail(deps, "person@example.com");
    expect(recorder.messages).toHaveLength(2);
    await confirm(deps, confirmToken(recorder.messages[1]!));
    expect(await deps.subscribers.findSuppression(await hmacOf(deps, "person@example.com"))).toBeNull();
  });

  it("does not downgrade a bounce or a complaint, and confirmation does not remove that suppression", async () => {
    const { deps, recorder } = get();
    await subscribeEmail(deps, "person@example.com");
    const hmac = await hmacOf(deps, "person@example.com");
    await deps.subscribers.suppress(hmac, "complaint", deps.now().toISOString());
    await deps.subscribers.suppress(hmac, "unsubscribe", deps.now().toISOString());
    expect((await deps.subscribers.findSuppression(hmac))?.reason).toBe("complaint");
    await confirm(deps, confirmToken(recorder.messages[0]!));
    expect((await deps.subscribers.findSuppression(hmac))?.reason).toBe("complaint");

    await suppressAddress(deps, "other@example.com", "hard_bounce");
    await subscribeEmail(deps, "other@example.com");
    expect(await deps.subscribers.findByEmail("other@example.com")).toBeNull();
    expect(recorder.messages).toHaveLength(1);
  });

  it("expires the confirmation when sending fails and accepts a new request", async () => {
    const { deps, recorder, clock } = get();
    recorder.failuresLeft = 1;
    await expect(subscribeEmail(deps, "person@example.com")).rejects.toMatchObject({ code: "internal_error" });
    const pending = await deps.subscribers.findByEmail("person@example.com");
    expect(pending?.confirmationExpiresAt).toBe(clock.current.toISOString());
    await subscribeEmail(deps, "person@example.com");
    expect(recorder.messages).toHaveLength(1);
  });

  it("rejects an invalid or expired confirmation", async () => {
    const { deps, recorder, clock } = get();
    await expect(confirm(deps, randomToken())).rejects.toMatchObject({ code: "not_found" });
    await subscribeEmail(deps, "person@example.com");
    clock.current = new Date(clock.current.getTime() + 49 * 60 * 60 * 1000);
    await expect(confirm(deps, confirmToken(recorder.messages[0]!))).rejects.toMatchObject({
      code: "expired",
      status: 410,
    });
    await expect(unsubscribe(deps, "not-a-token")).rejects.toMatchObject({ code: "not_found" });
  });
});

both("sends", (get) => {
  const request = {
    edition: "2026-12-001",
    subject: "News",
    html: "<p>Hello</p>",
    text: "Hello",
    audience: "subscribers" as const,
  };

  it("completes an edition with no subscribers and rejects different content", async () => {
    const { deps, recorder } = get();
    const summary = await dispatchSend(deps, request);
    expect(summary).toEqual({ edition: request.edition, status: "completed", sent: 0, pending: 0 });
    expect(recorder.messages).toHaveLength(0);
    expect((await deps.subscribers.findSend(request.edition))?.status).toBe("completed");
    await expect(dispatchSend(deps, { ...request, subject: "Other" })).rejects.toMatchObject({ code: "conflict" });
    const repeated = await dispatchSend(deps, request);
    expect(repeated.status).toBe("completed");
    expect(recorder.messages).toHaveLength(0);
  });

  it("sends a test without a send record and without unsubscribe headers", async () => {
    const { deps, recorder } = get();
    await dispatchSend(deps, { ...request, audience: "test" });
    await dispatchSend(deps, { ...request, audience: "test" });
    expect(recorder.messages).toHaveLength(2);
    expect(recorder.messages[0]?.headers).toEqual({});
    expect(recorder.messages[0]?.recipient).toBe("author@example.com");
    expect(await deps.subscribers.findSend(request.edition)).toBeNull();
    deps.authorEmail = null;
    await expect(dispatchSend(deps, { ...request, audience: "test" })).rejects.toMatchObject({
      code: "internal_error",
    });
  });

  it("processes one batch at a time", async () => {
    const { deps, recorder } = get();
    await subscribeEmail(deps, "a@example.com");
    await subscribeEmail(deps, "b@example.com");
    await confirm(deps, confirmToken(recorder.messages[0]!));
    await confirm(deps, confirmToken(recorder.messages[1]!));
    recorder.messages.length = 0;
    deps.batchSize = 1;
    const first = await dispatchSend(deps, request);
    expect(first).toMatchObject({ status: "in_progress", sent: 1, pending: 1 });
    const second = await dispatchSend(deps, request);
    expect(second).toMatchObject({ status: "completed", sent: 2, pending: 0 });
    expect(recorder.messages[0]?.headers["List-Unsubscribe-Post"]).toBe("List-Unsubscribe=One-Click");
    await dispatchSend(deps, request);
    expect(recorder.messages).toHaveLength(2);
  });

  it("marks an interrupted delivery for review and does not resend it", async () => {
    const { deps, recorder } = get();
    await subscribeEmail(deps, "a@example.com");
    await confirm(deps, confirmToken(recorder.messages[0]!));
    recorder.messages.length = 0;
    recorder.failuresLeft = 1;
    await expect(dispatchSend(deps, request)).rejects.toMatchObject({ code: "internal_error" });
    expect(await deps.subscribers.countPending(request.edition)).toBe(1);
    const summary = await dispatchSend(deps, request);
    expect(summary).toMatchObject({ status: "completed", sent: 0, pending: 0 });
    expect(recorder.messages).toHaveLength(0);
  });

  it("retries with a key when the adapter has native idempotency", async () => {
    const ctx = get();
    await subscribeEmail(ctx.deps, "a@example.com");
    await confirm(ctx.deps, confirmToken(ctx.recorder.messages[0]!));
    const idempotent = createRecorder({ nativeIdempotency: true, name: "idempotent" });
    ctx.deps.sender = idempotent;
    idempotent.failuresLeft = 1;
    await expect(dispatchSend(ctx.deps, request)).rejects.toMatchObject({ code: "internal_error" });
    const summary = await dispatchSend(ctx.deps, request);
    expect(summary).toMatchObject({ status: "completed", sent: 1, pending: 0 });
    const subscriber = await ctx.deps.subscribers.findByEmail("a@example.com");
    expect(idempotent.messages[0]?.idempotencyKey).toBe(`${request.edition}:${subscriber?.id}`);
  });
});

both("cleanup and webhooks", (get) => {
  it("removes limits, pending rows, old deliveries, and events, and keeps ratings", async () => {
    const { deps, recorder, clock } = get();
    await catalog(deps);
    await vote(deps, { id: "publications/otcc-001", score: 4, reader: randomToken(), ip: "203.0.113.30" });
    await subscribeEmail(deps, "pending@example.com");
    await subscribeEmail(deps, "active@example.com");
    await confirm(deps, confirmToken(recorder.messages[1]!));
    recorder.messages.length = 0;
    await dispatchSend(deps, {
      edition: "2026-12-002",
      subject: "Edition",
      html: "<p>Body</p>",
      text: "Body",
      audience: "subscribers",
    });
    const send = await deps.subscribers.findSend("2026-12-002");
    if (!send) throw new Error("Send is missing.");
    await deps.subscribers.updateSend({
      ...send,
      completedAt: new Date(clock.current.getTime() - 100 * 24 * 60 * 60 * 1000).toISOString(),
    });

    clock.current = new Date("2026-11-01T15:00:00.000Z");
    await processWebhook(deps, {
      provider: "memory",
      eventId: "evt-old",
      events: [{ type: "ignored" }],
    });
    clock.current = new Date("2026-12-03T17:00:00.000Z");
    const first = await cleanup(deps, clock.current);
    expect(first.limits).toBe(2);
    expect(first.pending).toBe(0);
    expect(first.deliveries).toBe(1);
    expect(await deps.ratings.aggregate("publications/otcc-001")).toEqual({ sum: 4, total: 1 });
    expect(await deps.subscribers.findSend("2026-12-002")).not.toBeNull();

    clock.current = new Date("2026-12-06T15:00:00.000Z");
    const second = await cleanup(deps, clock.current);
    expect(second.pending).toBe(1);
    expect(await deps.subscribers.findByEmail("pending@example.com")).toBeNull();
    expect(await deps.subscribers.eventProcessed("memory", "evt-old")).toBe(false);
  });

  it("ignores a repeated event, rejects a stale timestamp, and does not record an invalid email", async () => {
    const { deps, clock } = get();
    let suppressions = 0;
    const suppress = deps.subscribers.suppress.bind(deps.subscribers);
    deps.subscribers.suppress = async (...args) => {
      suppressions += 1;
      return suppress(...args);
    };
    const input = {
      provider: "memory",
      eventId: "evt-1",
      events: [{ type: "hard_bounce" as const, email: "person@example.com" }],
    };
    await expect(
      processWebhook(deps, {
        ...input,
        timestamp: new Date(clock.current.getTime() - 10 * 60 * 1000).toISOString(),
      }),
    ).rejects.toMatchObject({ code: "unauthorized" });
    expect(await deps.subscribers.eventProcessed("memory", "evt-1")).toBe(false);

    await processWebhook(deps, input);
    await processWebhook(deps, input);
    expect(suppressions).toBe(1);
    expect(await deps.subscribers.findByEmail("person@example.com")).toBeNull();

    await processWebhook(deps, {
      provider: "memory",
      eventId: "evt-2",
      events: [{ type: "complaint", email: "not-an-email" }],
    });
    expect(await deps.subscribers.eventProcessed("memory", "evt-2")).toBe(true);
    expect(suppressions).toBe(1);
  });
});

function hmacOf(deps: Dependencies, email: string): Promise<string> {
  return emailHmac(deps.emailSecret, email);
}

describe("schedule", () => {
  it("records only the cleanup counts", async () => {
    const ctx = createMemoryContext();
    ctx.deps.limiter = {
      async consume() {
        return { allowed: true, expiresAt: ctx.clock.current.toISOString() };
      },
      async removeExpired() {
        return 3;
      },
    };
    const lines: string[] = [];
    const original = console.log;
    console.log = (line?: unknown) => {
      lines.push(String(line));
    };
    try {
      await onSchedule(ctx.deps);
    } finally {
      console.log = original;
    }
    expect(lines.join("\n")).toContain('"event":"cleanup"');
    expect(lines.join("\n")).not.toContain("@");
  });
});

describe("sqlite", () => {
  it("applies the initial migration and accepts an empty batch", async () => {
    const opened = openSqlite();
    try {
      const tables = opened.db.query("SELECT name FROM sqlite_master WHERE type = 'table'").all() as { name: string }[];
      const names = tables.map((table) => table.name);
      for (const name of ["contents", "ratings", "rate_limits", "subscribers", "suppressions", "sends", "deliveries", "webhook_events"]) {
        expect(names).toContain(name);
      }
      await opened.executor.batch([]);
    } finally {
      opened.close();
    }
  });
});
