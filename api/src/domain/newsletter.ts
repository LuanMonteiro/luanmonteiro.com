import { CONFIRMATION_WINDOW_MS, RATE_WINDOW_MS } from "@luanmonteiro/contract-api";
import type { Dependencies } from "../dependencies";
import {
  decodeBase64Url,
  emailHmac,
  normalizeEmail,
  randomToken,
  rateLimitKey,
  secondsUntil,
  sha256Hex,
  verifyUnsubscribeToken,
} from "./crypto";
import { domainError } from "./errors";
import { confirmationMessage } from "./messages";
import type { Subscriber, SuppressionReason } from "./ports";

export interface NormalizedSubscription {
  email: string;
  consent: string;
  website: string;
  ip: string;
}

async function consumeLimit(deps: Dependencies, scope: string, ip: string): Promise<void> {
  const now = deps.now();
  const key = await rateLimitKey(deps.rateLimitSecret, scope, ip, now);
  const expires = new Date(now.getTime() + RATE_WINDOW_MS).toISOString();
  const limit = scope === "votes" ? deps.votesPerHour : deps.subscriptionsPerHour;
  const usage = await deps.limiter.consume(key, limit, now.toISOString(), expires);
  if (!usage.allowed) {
    throw domainError(
      "rate_limited",
      "Too many subscriptions in this period. Try again later.",
      secondsUntil(usage.expiresAt, now),
    );
  }
}

async function sendConfirmation(deps: Dependencies, subscriber: Subscriber, token: string): Promise<void> {
  const message = await confirmationMessage({
    origin: deps.origin,
    emailSecret: deps.emailSecret,
    subscriberId: subscriber.id,
    recipient: subscriber.email,
    token,
  });
  let results;
  try {
    results = await deps.sender.send([message]);
  } catch {
    await deps.subscribers.replacePending({
      ...subscriber,
      confirmationExpiresAt: deps.now().toISOString(),
    });
    throw domainError("internal_error", "The confirmation could not be prepared.");
  }
  if (!results[0]?.accepted) {
    await deps.subscribers.replacePending({
      ...subscriber,
      confirmationExpiresAt: deps.now().toISOString(),
    });
    throw domainError("internal_error", "The confirmation could not be prepared.");
  }
}

export async function subscribe(deps: Dependencies, request: NormalizedSubscription): Promise<void> {
  const email = normalizeEmail(request.email);
  if (!email) throw domainError("invalid_input", "The request has invalid fields.");
  if (!request.consent.trim()) throw domainError("invalid_input", "The request has invalid fields.");
  await consumeLimit(deps, "subscriptions", request.ip);
  if (request.website.trim() !== "") return;

  const hmac = await emailHmac(deps.emailSecret, email);
  const suppression = await deps.subscribers.findSuppression(hmac);
  if (suppression && suppression.reason !== "unsubscribe") return;

  const now = deps.now();
  const existing = await deps.subscribers.findByEmail(email);
  if (existing?.status === "active") return;
  if (
    existing?.status === "pending" &&
    existing.confirmationExpiresAt &&
    existing.confirmationExpiresAt > now.toISOString()
  ) {
    return;
  }

  const token = randomToken();
  const bytes = decodeBase64Url(token);
  if (!bytes) throw domainError("internal_error", "The confirmation could not be prepared.");
  const hash = await sha256Hex(bytes);
  const subscriber: Subscriber = {
    id: existing?.id ?? crypto.randomUUID(),
    email,
    status: "pending",
    confirmationHash: hash,
    confirmationExpiresAt: new Date(now.getTime() + CONFIRMATION_WINDOW_MS).toISOString(),
    consentVersion: request.consent.trim(),
    createdAt: existing?.createdAt ?? now.toISOString(),
    confirmedAt: null,
  };

  if (existing) {
    await deps.subscribers.replacePending(subscriber);
  } else {
    const inserted = await deps.subscribers.insert(subscriber);
    if (inserted === "duplicate_email") return;
  }
  await sendConfirmation(deps, subscriber, token);
}

export async function confirm(deps: Dependencies, token: string): Promise<void> {
  const bytes = decodeBase64Url(token);
  if (!bytes || bytes.byteLength !== 32) throw domainError("not_found", "Token not found.");
  const subscriber = await deps.subscribers.findByConfirmation(await sha256Hex(bytes));
  if (!subscriber) throw domainError("not_found", "Token not found.");
  if (subscriber.status === "active") return;
  const now = deps.now();
  if (!subscriber.confirmationExpiresAt || subscriber.confirmationExpiresAt <= now.toISOString()) {
    throw domainError("expired", "The confirmation window has expired.");
  }
  await deps.subscribers.confirm(subscriber.id, now.toISOString());
  await deps.subscribers.removeUnsubscribeSuppression(await emailHmac(deps.emailSecret, subscriber.email));
}

export async function unsubscribe(deps: Dependencies, token: string): Promise<void> {
  const id = await verifyUnsubscribeToken(deps.emailSecret, token);
  if (!id) throw domainError("not_found", "Token not found.");
  const subscriber = await deps.subscribers.findById(id);
  if (!subscriber) return;
  const when = deps.now().toISOString();
  await deps.subscribers.suppress(await emailHmac(deps.emailSecret, subscriber.email), "unsubscribe", when);
  await deps.subscribers.remove(subscriber.id);
}

export async function suppressAddress(
  deps: Dependencies,
  email: string,
  reason: Exclude<SuppressionReason, "unsubscribe">,
): Promise<boolean> {
  const normalized = normalizeEmail(email);
  if (!normalized) return false;
  const when = deps.now().toISOString();
  await deps.subscribers.suppress(await emailHmac(deps.emailSecret, normalized), reason, when);
  const subscriber = await deps.subscribers.findByEmail(normalized);
  if (subscriber) await deps.subscribers.remove(subscriber.id);
  return true;
}
