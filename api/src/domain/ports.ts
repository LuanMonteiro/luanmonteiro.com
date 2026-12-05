export interface RegisteredContent {
  id: string;
  rateable: boolean;
  active: boolean;
}

export interface ContentCatalog {
  get(id: string): Promise<RegisteredContent | null>;
  replace(version: string, contents: readonly { id: string; rateable: boolean }[], when: string): Promise<void>;
}

export interface RatingStore {
  save(contentId: string, readerHash: string, score: number, when: string): Promise<void>;
  aggregate(contentId: string): Promise<{ sum: number; total: number }>;
}

export interface RateLimiter {
  consume(key: string, limit: number, now: string, expiresAt: string): Promise<{ allowed: boolean; expiresAt: string }>;
  removeExpired(now: string): Promise<number>;
}

export interface Subscriber {
  id: string;
  email: string;
  status: "pending" | "active";
  confirmationHash: string | null;
  confirmationExpiresAt: string | null;
  consentVersion: string;
  createdAt: string;
  confirmedAt: string | null;
}

export type SuppressionReason = "unsubscribe" | "hard_bounce" | "complaint";

export interface Suppression {
  reason: SuppressionReason;
  createdAt: string;
}

export interface Send {
  edition: string;
  contentHash: string;
  status: "in_progress" | "completed";
  total: number;
  sent: number;
  createdAt: string;
  completedAt: string | null;
}

export type DeliveryStatus = "sending" | "sent" | "review" | "failed";

export interface SubscriberStore {
  findByEmail(email: string): Promise<Subscriber | null>;
  findById(id: string): Promise<Subscriber | null>;
  findByConfirmation(hash: string): Promise<Subscriber | null>;
  insert(subscriber: Subscriber): Promise<"ok" | "duplicate_email">;
  replacePending(subscriber: Subscriber): Promise<void>;
  confirm(id: string, when: string): Promise<void>;
  remove(id: string): Promise<void>;
  findSuppression(hmac: string): Promise<Suppression | null>;
  suppress(hmac: string, reason: SuppressionReason, when: string): Promise<void>;
  removeUnsubscribeSuppression(hmac: string): Promise<void>;
  findSend(edition: string): Promise<Send | null>;
  createSend(send: Send): Promise<"ok" | "existing">;
  updateSend(send: Pick<Send, "edition" | "status" | "total" | "sent" | "completedAt">): Promise<void>;
  ensureSending(edition: string, subscriberId: string, when: string): Promise<void>;
  updateDelivery(
    edition: string,
    subscriberId: string,
    status: DeliveryStatus,
    providerId: string | null,
    when: string,
  ): Promise<void>;
  markSendingForReview(edition: string, when: string): Promise<void>;
  listForSend(edition: string, limit: number): Promise<readonly { id: string; email: string }[]>;
  countSent(edition: string): Promise<number>;
  countPending(edition: string): Promise<number>;
  countActive(): Promise<number>;
  eventProcessed(provider: string, eventId: string): Promise<boolean>;
  recordEvent(provider: string, eventId: string, when: string): Promise<"ok" | "duplicate">;
  removeExpiredPending(now: string): Promise<number>;
  removeDeliveriesBefore(limitIso: string): Promise<number>;
  removeEventsBefore(limitIso: string): Promise<number>;
}

export interface EmailMessage {
  recipient: string;
  subject: string;
  html: string;
  text: string;
  headers: Readonly<Record<string, string>>;
  idempotencyKey?: string;
}

export interface MessageResult {
  accepted: boolean;
  providerId: string | null;
}

export interface EmailCapabilities {
  maxBatchSize: number;
  nativeIdempotency: boolean;
}

export interface WebhookRequest {
  body: string;
  headers: Headers;
  now: Date;
}

export type NormalizedEvent =
  | { type: "hard_bounce"; email: string }
  | { type: "complaint"; email: string }
  | { type: "ignored" };

export type WebhookResult =
  | { type: "unauthenticated" }
  | { type: "unsupported" }
  | { type: "events"; eventId: string; timestamp?: string; events: readonly NormalizedEvent[] };

export interface EmailSender {
  readonly name: string;
  readonly capabilities: EmailCapabilities;
  send(messages: readonly EmailMessage[]): Promise<readonly MessageResult[]>;
  interpretWebhook(request: WebhookRequest): Promise<WebhookResult>;
}
