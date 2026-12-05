import type { SendRequest, SendResponse } from "@luanmonteiro/contract-api";
import type { Dependencies } from "../dependencies";
import { normalizeEmail, sha256Hex } from "./crypto";
import { domainError } from "./errors";
import { editionMessage } from "./messages";
import type { DeliveryStatus } from "./ports";

async function contentHash(request: Pick<SendRequest, "subject" | "html" | "text">): Promise<string> {
  return sha256Hex(JSON.stringify({ subject: request.subject, html: request.html, text: request.text }));
}

function summarize(edition: string, status: SendResponse["status"], sent: number, pending: number): SendResponse {
  return { edition, status, sent, pending };
}

async function sendTest(deps: Dependencies, request: SendRequest): Promise<SendResponse> {
  const email = deps.authorEmail ? normalizeEmail(deps.authorEmail) : null;
  if (!email) throw domainError("internal_error", "Test address is not configured.");
  const message = await editionMessage({
    origin: deps.origin,
    emailSecret: deps.emailSecret,
    subscriberId: null,
    recipient: email,
    subject: request.subject,
    html: request.html,
    text: request.text,
  });
  const results = await deps.sender.send([message]);
  if (!results[0]?.accepted) throw domainError("internal_error", "The test send could not be prepared.");
  return summarize(request.edition, "completed", 1, 0);
}

export async function dispatchSend(deps: Dependencies, request: SendRequest): Promise<SendResponse> {
  if (request.audience === "test") return sendTest(deps, request);

  const hash = await contentHash(request);
  const now = deps.now().toISOString();
  let send = await deps.subscribers.findSend(request.edition);
  if (send && send.contentHash !== hash) {
    throw domainError("conflict", "The edition was already started with different content.");
  }
  if (send?.status === "completed") return summarize(request.edition, "completed", send.sent, 0);
  if (!send) {
    const created = await deps.subscribers.createSend({
      edition: request.edition,
      contentHash: hash,
      status: "in_progress",
      total: 0,
      sent: 0,
      createdAt: now,
      completedAt: null,
    });
    if (created === "existing") {
      send = await deps.subscribers.findSend(request.edition);
      if (!send) throw domainError("internal_error", "The send could not be prepared.");
      if (send.contentHash !== hash) throw domainError("conflict", "The edition was already started with different content.");
      if (send.status === "completed") return summarize(request.edition, "completed", send.sent, 0);
    }
  }

  if (!deps.sender.capabilities.nativeIdempotency) {
    await deps.subscribers.markSendingForReview(request.edition, now);
  }

  const size = Math.max(1, Math.min(deps.batchSize, deps.sender.capabilities.maxBatchSize));
  const batch = await deps.subscribers.listForSend(request.edition, size);
  if (batch.length > 0) {
    for (const subscriber of batch) {
      await deps.subscribers.ensureSending(request.edition, subscriber.id, deps.now().toISOString());
    }
    const messages = await Promise.all(
      batch.map((subscriber) =>
        editionMessage({
          origin: deps.origin,
          emailSecret: deps.emailSecret,
          subscriberId: subscriber.id,
          recipient: subscriber.email,
          subject: request.subject,
          html: request.html,
          text: request.text,
          ...(deps.sender.capabilities.nativeIdempotency
            ? { idempotencyKey: `${request.edition}:${subscriber.id}` }
            : {}),
        }),
      ),
    );
    let results;
    try {
      results = await deps.sender.send(messages);
    } catch {
      throw domainError("internal_error", "The send could not be prepared.");
    }
    if (results.length !== batch.length) throw domainError("internal_error", "The send could not be prepared.");
    for (let index = 0; index < batch.length; index += 1) {
      const subscriber = batch[index];
      const result = results[index];
      if (!subscriber || !result) throw domainError("internal_error", "The send could not be prepared.");
      const status: DeliveryStatus = result.accepted ? "sent" : "failed";
      await deps.subscribers.updateDelivery(
        request.edition,
        subscriber.id,
        status,
        result.providerId,
        deps.now().toISOString(),
      );
    }
  }

  const sent = await deps.subscribers.countSent(request.edition);
  const pending = await deps.subscribers.countPending(request.edition);
  const status = pending === 0 ? "completed" : "in_progress";
  await deps.subscribers.updateSend({
    edition: request.edition,
    status,
    total: await deps.subscribers.countActive(),
    sent,
    completedAt: status === "completed" ? deps.now().toISOString() : null,
  });
  return summarize(request.edition, status, sent, pending);
}
