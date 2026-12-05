import { WEBHOOK_TOLERANCE_MS } from "@luanmonteiro/contract-api";
import type { Dependencies } from "../dependencies";
import { domainError } from "./errors";
import { suppressAddress } from "./newsletter";
import type { NormalizedEvent } from "./ports";
import { record } from "./log";

export async function processWebhook(
  deps: Dependencies,
  input: { provider: string; eventId: string; timestamp?: string; events: readonly NormalizedEvent[] },
): Promise<void> {
  if (!input.eventId) throw domainError("invalid_input", "The request has invalid fields.");
  if (await deps.subscribers.eventProcessed(input.provider, input.eventId)) return;
  if (input.timestamp) {
    const timestamp = Date.parse(input.timestamp);
    if (Number.isNaN(timestamp) || Math.abs(deps.now().getTime() - timestamp) > WEBHOOK_TOLERANCE_MS) {
      throw domainError("unauthorized", "Missing or invalid credential.");
    }
  }
  let skipped = 0;
  for (const event of input.events) {
    if (event.type === "ignored") continue;
    const applied = await suppressAddress(deps, event.email, event.type);
    if (!applied) skipped += 1;
  }
  if (skipped > 0) record("webhook_invalid_email", { quantity: skipped });
  await deps.subscribers.recordEvent(input.provider, input.eventId, deps.now().toISOString());
}
