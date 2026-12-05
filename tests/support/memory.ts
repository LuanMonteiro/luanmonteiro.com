import type {
  ContentCatalog,
  DeliveryStatus,
  EmailMessage,
  EmailSender,
  RateLimiter,
  RatingStore,
  RegisteredContent,
  Send,
  Subscriber,
  SubscriberStore,
  Suppression,
  SuppressionReason,
  WebhookRequest,
  WebhookResult,
} from "../../api/src/domain/ports";

export function createMemoryCatalog(): ContentCatalog {
  const items = new Map<string, RegisteredContent>();
  return {
    async get(id) {
      return items.get(id) ?? null;
    },
    async replace(_version, contents) {
      for (const item of items.values()) item.active = false;
      for (const content of contents) {
        items.set(content.id, { id: content.id, rateable: content.rateable, active: true });
      }
    },
  };
}

export function createMemoryRatings(): RatingStore {
  const votes = new Map<string, number>();
  return {
    async save(contentId, readerHash, score) {
      votes.set(`${contentId}\u0000${readerHash}`, score);
    },
    async aggregate(contentId) {
      let sum = 0;
      let total = 0;
      for (const [key, score] of votes) {
        if (!key.startsWith(`${contentId}\u0000`)) continue;
        sum += score;
        total += 1;
      }
      return { sum, total };
    },
  };
}

export function createMemoryLimiter(): RateLimiter {
  const counters = new Map<string, { hits: number; expiresAt: string }>();
  return {
    async consume(key, limit, now, expiresAt) {
      const current = counters.get(key);
      if (!current || current.expiresAt <= now) {
        counters.set(key, { hits: 1, expiresAt });
        return { allowed: 1 <= limit, expiresAt };
      }
      current.hits += 1;
      return { allowed: current.hits <= limit, expiresAt: current.expiresAt };
    },
    async removeExpired(now) {
      let removed = 0;
      for (const [key, value] of counters) {
        if (value.expiresAt <= now) {
          counters.delete(key);
          removed += 1;
        }
      }
      return removed;
    },
  };
}

export function createMemorySubscribers(): SubscriberStore {
  const byId = new Map<string, Subscriber>();
  const suppressions = new Map<string, Suppression>();
  const sends = new Map<string, Send>();
  const deliveries = new Map<string, { status: DeliveryStatus; providerId: string | null; updatedAt: string }>();
  const events = new Map<string, string>();

  const deliveryKey = (edition: string, subscriberId: string) => `${edition}\u0000${subscriberId}`;

  return {
    async findByEmail(email) {
      for (const subscriber of byId.values()) if (subscriber.email === email) return { ...subscriber };
      return null;
    },
    async findById(id) {
      const subscriber = byId.get(id);
      return subscriber ? { ...subscriber } : null;
    },
    async findByConfirmation(hash) {
      for (const subscriber of byId.values()) if (subscriber.confirmationHash === hash) return { ...subscriber };
      return null;
    },
    async insert(subscriber) {
      for (const existing of byId.values()) if (existing.email === subscriber.email) return "duplicate_email";
      byId.set(subscriber.id, { ...subscriber });
      return "ok";
    },
    async replacePending(subscriber) {
      byId.set(subscriber.id, { ...subscriber, status: "pending", confirmedAt: null });
    },
    async confirm(id, when) {
      const subscriber = byId.get(id);
      if (!subscriber) return;
      subscriber.status = "active";
      subscriber.confirmedAt = when;
    },
    async remove(id) {
      byId.delete(id);
    },
    async findSuppression(hmac) {
      const suppression = suppressions.get(hmac);
      return suppression ? { ...suppression } : null;
    },
    async suppress(hmac, reason, when) {
      const current = suppressions.get(hmac);
      if (current && (current.reason === "hard_bounce" || current.reason === "complaint")) return;
      const next: Suppression = { reason: reason as SuppressionReason, createdAt: current?.createdAt ?? when };
      suppressions.set(hmac, next);
    },
    async removeUnsubscribeSuppression(hmac) {
      if (suppressions.get(hmac)?.reason === "unsubscribe") suppressions.delete(hmac);
    },
    async findSend(edition) {
      const send = sends.get(edition);
      return send ? { ...send } : null;
    },
    async createSend(send) {
      if (sends.has(send.edition)) return "existing";
      sends.set(send.edition, { ...send });
      return "ok";
    },
    async updateSend(send) {
      const current = sends.get(send.edition);
      if (!current) return;
      current.status = send.status;
      current.total = send.total;
      current.sent = send.sent;
      current.completedAt = send.completedAt;
    },
    async ensureSending(edition, subscriberId, when) {
      const key = deliveryKey(edition, subscriberId);
      const current = deliveries.get(key);
      if (!current) {
        deliveries.set(key, { status: "sending", providerId: null, updatedAt: when });
        return;
      }
      if (current.status === "sending") current.updatedAt = when;
    },
    async updateDelivery(edition, subscriberId, status, providerId, when) {
      const current = deliveries.get(deliveryKey(edition, subscriberId));
      if (!current) return;
      current.status = status;
      current.providerId = providerId;
      current.updatedAt = when;
    },
    async markSendingForReview(edition, when) {
      for (const [key, delivery] of deliveries) {
        if (!key.startsWith(`${edition}\u0000`)) continue;
        if (delivery.status === "sending") {
          delivery.status = "review";
          delivery.updatedAt = when;
        }
      }
    },
    async listForSend(edition, limit) {
      return [...byId.values()]
        .filter((subscriber) => subscriber.status === "active")
        .sort((a, b) => (a.id < b.id ? -1 : a.id > b.id ? 1 : 0))
        .filter((subscriber) => {
          const delivery = deliveries.get(deliveryKey(edition, subscriber.id));
          return !delivery || delivery.status === "sending";
        })
        .slice(0, limit)
        .map((subscriber) => ({ id: subscriber.id, email: subscriber.email }));
    },
    async countSent(edition) {
      let total = 0;
      for (const [key, delivery] of deliveries) {
        if (key.startsWith(`${edition}\u0000`) && delivery.status === "sent") total += 1;
      }
      return total;
    },
    async countPending(edition) {
      let total = 0;
      for (const subscriber of byId.values()) {
        if (subscriber.status !== "active") continue;
        const delivery = deliveries.get(deliveryKey(edition, subscriber.id));
        if (!delivery || delivery.status === "sending") total += 1;
      }
      return total;
    },
    async countActive() {
      let total = 0;
      for (const subscriber of byId.values()) if (subscriber.status === "active") total += 1;
      return total;
    },
    async eventProcessed(provider, eventId) {
      return events.has(`${provider}\u0000${eventId}`);
    },
    async recordEvent(provider, eventId, when) {
      const key = `${provider}\u0000${eventId}`;
      if (events.has(key)) return "duplicate";
      events.set(key, when);
      return "ok";
    },
    async removeExpiredPending(now) {
      let removed = 0;
      for (const [id, subscriber] of byId) {
        if (subscriber.status === "pending" && subscriber.confirmationExpiresAt && subscriber.confirmationExpiresAt <= now) {
          byId.delete(id);
          removed += 1;
        }
      }
      return removed;
    },
    async removeDeliveriesBefore(limitIso) {
      let removed = 0;
      for (const [edition, send] of sends) {
        if (send.status !== "completed" || !send.completedAt || send.completedAt > limitIso) continue;
        for (const key of [...deliveries.keys()]) {
          if (!key.startsWith(`${edition}\u0000`)) continue;
          deliveries.delete(key);
          removed += 1;
        }
      }
      return removed;
    },
    async removeEventsBefore(limitIso) {
      let removed = 0;
      for (const [key, when] of events) {
        if (when <= limitIso) {
          events.delete(key);
          removed += 1;
        }
      }
      return removed;
    },
  };
}

export interface EmailRecorder extends EmailSender {
  messages: EmailMessage[];
  failuresLeft: number;
  accept: boolean;
  onInterpret: (request: WebhookRequest) => Promise<WebhookResult>;
}

export function createRecorder(options?: { nativeIdempotency?: boolean; batch?: number; name?: string }): EmailRecorder {
  const messages: EmailMessage[] = [];
  const recorder: EmailRecorder = {
    name: options?.name ?? "memory",
    capabilities: {
      maxBatchSize: options?.batch ?? 50,
      nativeIdempotency: options?.nativeIdempotency ?? false,
    },
    messages,
    failuresLeft: 0,
    accept: true,
    onInterpret: async () => ({ type: "unsupported" }),
    async send(batch) {
      if (recorder.failuresLeft > 0) {
        recorder.failuresLeft -= 1;
        throw new Error("provider failure");
      }
      messages.push(...batch);
      return batch.map((_, index) => ({
        accepted: recorder.accept,
        providerId: recorder.accept ? `memory-${messages.length - batch.length + index + 1}` : null,
      }));
    },
    async interpretWebhook(request) {
      return recorder.onInterpret(request);
    },
  };
  return recorder;
}
