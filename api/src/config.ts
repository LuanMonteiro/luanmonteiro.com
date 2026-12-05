import {
  DEFAULT_BATCH_SIZE,
  DEFAULT_SUBSCRIPTIONS_PER_HOUR,
  DEFAULT_VOTES_PER_HOUR,
} from "@luanmonteiro/contract-api";
import { normalizeEmail } from "./domain/crypto";

export interface Config {
  origin: string;
  origins: readonly string[];
  votesPerHour: number;
  subscriptionsPerHour: number;
  batchSize: number;
  internalToken: string;
  rateLimitSecret: string;
  emailSecret: string;
  authorEmail: string | null;
  emailProvider: string;
}

export interface EnvironmentVariables {
  EMAIL_PROVIDER?: string;
  ORIGIN?: string;
  ALLOWED_ORIGINS?: string;
  VOTES_PER_HOUR?: string;
  SUBSCRIPTIONS_PER_HOUR?: string;
  BATCH_SIZE?: string;
  INTERNAL_TOKEN?: string;
  RATE_LIMIT_SECRET?: string;
  EMAIL_SECRET?: string;
  AUTHOR_EMAIL?: string;
}

export function readConfig(env: EnvironmentVariables): Config {
  const origin = requireOrigin(env.ORIGIN);
  const extras = (env.ALLOWED_ORIGINS ?? origin)
    .split(",")
    .map((item) => item.trim())
    .filter((item) => item.length > 0);
  return {
    origin,
    origins: [...new Set([origin, ...extras])],
    votesPerHour: integer(env.VOTES_PER_HOUR, DEFAULT_VOTES_PER_HOUR),
    subscriptionsPerHour: integer(env.SUBSCRIPTIONS_PER_HOUR, DEFAULT_SUBSCRIPTIONS_PER_HOUR),
    batchSize: integer(env.BATCH_SIZE, DEFAULT_BATCH_SIZE),
    internalToken: env.INTERNAL_TOKEN?.trim() ?? "",
    rateLimitSecret: env.RATE_LIMIT_SECRET?.trim() ?? "",
    emailSecret: env.EMAIL_SECRET?.trim() ?? "",
    authorEmail: env.AUTHOR_EMAIL ? normalizeEmail(env.AUTHOR_EMAIL) : null,
    emailProvider: env.EMAIL_PROVIDER?.trim() || "log",
  };
}

function requireOrigin(value: string | undefined): string {
  if (!value || !/^https?:\/\/[^\s/]+$/i.test(value)) {
    throw new Error("Origin is not configured.");
  }
  return value.replace(/\/+$/g, "");
}

function integer(value: string | undefined, fallback: number): number {
  if (value === undefined || value.trim() === "") return fallback;
  const number = Number(value);
  if (!Number.isInteger(number) || number < 1 || number > 10_000) {
    throw new Error("Invalid numeric configuration.");
  }
  return number;
}
