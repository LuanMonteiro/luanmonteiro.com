import { describe, expect, it } from "bun:test";
import {
  ratingResponseSchema,
  sendRequestSchema,
  subscriptionRequestSchema,
  syncRequestSchema,
  voteRequestSchema,
} from "@luanmonteiro/contract-api";
import { randomToken } from "../api/src/domain/crypto";

describe("contract", () => {
  it("accepts the expected bodies and rejects unknown fields", () => {
    expect(voteRequestSchema.safeParse({ score: 4, reader: "A".repeat(43) }).success).toBe(true);
    expect(voteRequestSchema.safeParse({ score: 4, reader: "A".repeat(43), extra: true }).success).toBe(false);
    expect(voteRequestSchema.safeParse({ score: 0, reader: "A".repeat(43) }).success).toBe(false);
    expect(voteRequestSchema.safeParse({ score: 5, reader: randomToken() }).success).toBe(true);

    const withoutWebsite = subscriptionRequestSchema.safeParse({ email: "person@example.com", consent: " v1 " });
    expect(withoutWebsite.success).toBe(true);
    if (withoutWebsite.success) expect(withoutWebsite.data.website).toBe("");
    expect(
      subscriptionRequestSchema.safeParse({ email: "person@example.com", consent: "v1\u0001", website: "" }).success,
    ).toBe(false);

    expect(
      syncRequestSchema.safeParse({
        version: "abc1234",
        contents: [{ id: "publications/otcc-001", rateable: true }],
      }).success,
    ).toBe(true);
    expect(syncRequestSchema.safeParse({ version: "short", contents: [] }).success).toBe(false);

    const send = sendRequestSchema.safeParse({
      edition: "2026-12-001",
      subject: " Hello ",
      html: "<p>x</p>",
      text: "x",
      audience: "test",
    });
    expect(send.success).toBe(true);
    if (send.success) expect(send.data.subject).toBe("Hello");

    expect(ratingResponseSchema.safeParse({ content: "publications/otcc-001", average: null, total: 0 }).success).toBe(
      true,
    );
    expect(ratingResponseSchema.safeParse({ content: "public", average: 1, total: 1 }).success).toBe(false);
  });
});
