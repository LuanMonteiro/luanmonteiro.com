import { describe, expect, it } from "bun:test";
import { createLogSender } from "../api/src/adapters/email/log";
import {
  randomToken,
  roundedAverage,
  secretsEqual,
  unsubscribeToken,
  verifyUnsubscribeToken,
} from "../api/src/domain/crypto";
import { record } from "../api/src/domain/log";

describe("crypto", () => {
  it("rounds half away from zero", () => {
    expect(roundedAverage(0, 0)).toBeNull();
    expect(roundedAverage(13, 3)).toBe(4.3);
    expect(roundedAverage(8, 3)).toBe(2.7);
    expect(roundedAverage(5, 2)).toBe(2.5);
  });

  it("compares secrets in constant time and validates the unsubscribe token", async () => {
    expect(await secretsEqual("abc", "abc")).toBe(true);
    expect(await secretsEqual("abc", "abcd")).toBe(false);
    const token = await unsubscribeToken("secret", "123e4567-e89b-12d3-a456-426614174000");
    expect(await verifyUnsubscribeToken("secret", token)).toBe("123e4567-e89b-12d3-a456-426614174000");
    expect(await verifyUnsubscribeToken("other", token)).toBeNull();
    expect(randomToken()).toHaveLength(43);
  });
});

describe("log", () => {
  it("rejects sensitive fields and does not store an address or a token", async () => {
    expect(() => record("bad", { email: "person@example.com" })).toThrow("Forbidden log field.");
    expect(() => record("bad", { readerHash: "abc" })).toThrow("Forbidden log field.");

    const lines: string[] = [];
    const original = console.log;
    console.log = (line?: unknown) => {
      lines.push(String(line));
    };
    try {
      await createLogSender().send([
        {
          recipient: "person@example.com",
          subject: "Subject",
          html: "<p>token-super-secret</p>",
          text: "token-super-secret",
          headers: { "List-Unsubscribe": "<https://luanmonteiro.com/api/newsletter/unsubscribe?token=secret>" },
        },
      ]);
    } finally {
      console.log = original;
    }
    const text = lines.join("\n");
    expect(text).toContain('"event":"email_log"');
    expect(text).toContain('"quantity":1');
    expect(text).not.toContain("person@example.com");
    expect(text).not.toContain("token-super-secret");
    expect(text).not.toContain("unsubscribe");
  });
});
