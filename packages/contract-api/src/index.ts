import { z } from "zod";

export const ERROR_CODES = [
  "invalid_input",
  "unauthorized",
  "invalid_origin",
  "not_found",
  "conflict",
  "expired",
  "payload_too_large",
  "rate_limited",
  "internal_error",
] as const;

export type ErrorCode = (typeof ERROR_CODES)[number];

export const COLLECTIONS = ["publications", "projects", "ventures", "resources", "pages"] as const;

export type Collection = (typeof COLLECTIONS)[number];

const SLUG = "[a-z0-9]+(?:-[a-z0-9]+)*";
export const SLUG_PATTERN = new RegExp(`^${SLUG}$`);
export const IDENTIFIER_PATTERN = new RegExp(`^(?:${COLLECTIONS.join("|")})/${SLUG}$`);
export const EDITION_PATTERN = /^[a-z0-9][a-z0-9-]{0,62}$/;
export const READER_PATTERN = /^[A-Za-z0-9_-]{43}$/;
export const VERSION_PATTERN = /^[0-9a-f]{7,64}$/;

export const PUBLIC_BODY_LIMIT_BYTES = 2048;
export const INTERNAL_BODY_LIMIT_BYTES = 1_048_576;
export const RATE_WINDOW_MS = 60 * 60 * 1000;
export const CONFIRMATION_WINDOW_MS = 48 * 60 * 60 * 1000;
export const WEBHOOK_TOLERANCE_MS = 5 * 60 * 1000;
export const DELIVERY_RETENTION_DAYS = 90;
export const EVENT_RETENTION_DAYS = 30;
export const DEFAULT_VOTES_PER_HOUR = 10;
export const DEFAULT_SUBSCRIPTIONS_PER_HOUR = 5;
export const DEFAULT_BATCH_SIZE = 50;
export const MAX_SYNCED_CONTENT = 2000;
export const RATING_CACHE_SECONDS = 60;

export const DEFAULT_LOCALE = "pt-BR" as const;
export const EMAIL_CHECK_PATH = "/newsletter/verifique-seu-email";
export const CONFIRM_PAGE_PATH = "/newsletter/confirmar";
export const UNSUBSCRIBE_PAGE_PATH = "/newsletter/descadastrar";
export const UNSUBSCRIBE_API_PATH = "/api/newsletter/unsubscribe";

export const errorSchema = z.strictObject({
  error: z.strictObject({
    code: z.enum(ERROR_CODES),
    message: z.string().min(1),
  }),
});

export type ErrorResponse = z.infer<typeof errorSchema>;

export const ratingResponseSchema = z.strictObject({
  content: z.string().regex(IDENTIFIER_PATTERN),
  average: z.number().nullable(),
  total: z.number().int().nonnegative(),
});

export type RatingResponse = z.infer<typeof ratingResponseSchema>;

export const voteRequestSchema = z.strictObject({
  score: z.number().int().min(1).max(5),
  reader: z.string().regex(READER_PATTERN),
});

export type VoteRequest = z.infer<typeof voteRequestSchema>;

export const subscriptionRequestSchema = z.strictObject({
  email: z.string().max(254),
  consent: z
    .string()
    .trim()
    .min(1)
    .max(64)
    .regex(/^[^\u0000-\u001f]+$/),
  website: z.string().max(200).optional().default(""),
});

export type SubscriptionRequest = z.infer<typeof subscriptionRequestSchema>;

export const confirmationRequestSchema = z.strictObject({
  token: z.string().min(1).max(200),
});

export type ConfirmationRequest = z.infer<typeof confirmationRequestSchema>;

export const syncedContentSchema = z.strictObject({
  id: z.string().regex(IDENTIFIER_PATTERN),
  rateable: z.boolean(),
});

export const syncRequestSchema = z.strictObject({
  version: z.string().regex(VERSION_PATTERN),
  contents: z.array(syncedContentSchema).max(MAX_SYNCED_CONTENT),
});

export type SyncRequest = z.infer<typeof syncRequestSchema>;

export const sendRequestSchema = z.strictObject({
  edition: z.string().regex(EDITION_PATTERN),
  subject: z.string().trim().min(1).max(200),
  html: z.string().min(1).max(700_000),
  text: z.string().min(1).max(200_000),
  audience: z.enum(["test", "subscribers"]),
});

export type SendRequest = z.infer<typeof sendRequestSchema>;

export const sendResponseSchema = z.strictObject({
  edition: z.string(),
  status: z.enum(["in_progress", "completed"]),
  sent: z.number().int().nonnegative(),
  pending: z.number().int().nonnegative(),
});

export type SendResponse = z.infer<typeof sendResponseSchema>;
