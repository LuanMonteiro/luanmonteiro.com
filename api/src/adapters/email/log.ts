import { record } from "../../domain/log";
import type { EmailSender, MessageResult } from "../../domain/ports";

export function createLogSender(): EmailSender {
  return {
    name: "log",
    capabilities: {
      maxBatchSize: 50,
      nativeIdempotency: false,
    },
    async send(messages): Promise<readonly MessageResult[]> {
      let withKey = 0;
      for (const message of messages) {
        if (message.idempotencyKey !== undefined) withKey += 1;
      }
      record("email_log", { quantity: messages.length, withKey });
      return messages.map(() => ({
        accepted: true,
        providerId: `log-${crypto.randomUUID()}`,
      }));
    },
    async interpretWebhook() {
      return { type: "unsupported" };
    },
  };
}
