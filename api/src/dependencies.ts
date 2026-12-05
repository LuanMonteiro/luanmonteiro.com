import type { ContentCatalog, EmailSender, RateLimiter, RatingStore, SubscriberStore } from "./domain/ports";

export interface Dependencies {
  now: () => Date;
  origin: string;
  origins: readonly string[];
  votesPerHour: number;
  subscriptionsPerHour: number;
  batchSize: number;
  internalToken: string;
  rateLimitSecret: string;
  emailSecret: string;
  authorEmail: string | null;
  ipOf: (request: Request) => string;
  catalog: ContentCatalog;
  ratings: RatingStore;
  limiter: RateLimiter;
  subscribers: SubscriberStore;
  sender: EmailSender;
}
