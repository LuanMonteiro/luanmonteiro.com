import { RATE_WINDOW_MS } from "@luanmonteiro/contract-api";
import type { Dependencies } from "../dependencies";
import { decodeBase64Url, rateLimitKey, roundedAverage, secondsUntil, sha256Hex } from "./crypto";
import { domainError } from "./errors";

export interface PublicRating {
  content: string;
  average: number | null;
  total: number;
}

async function requireRateable(deps: Dependencies, id: string): Promise<void> {
  const content = await deps.catalog.get(id);
  if (!content || !content.active || !content.rateable) {
    throw domainError("not_found", "Content not found.");
  }
}

export async function readRating(deps: Dependencies, id: string): Promise<PublicRating> {
  await requireRateable(deps, id);
  const aggregate = await deps.ratings.aggregate(id);
  return {
    content: id,
    average: roundedAverage(aggregate.sum, aggregate.total),
    total: aggregate.total,
  };
}

export async function vote(
  deps: Dependencies,
  input: { id: string; score: number; reader: string; ip: string },
): Promise<PublicRating> {
  await requireRateable(deps, input.id);
  const bytes = decodeBase64Url(input.reader);
  if (!bytes || bytes.byteLength !== 32) {
    throw domainError("invalid_input", "The request has invalid fields.");
  }
  const now = deps.now();
  const key = await rateLimitKey(deps.rateLimitSecret, "votes", input.ip, now);
  const expires = new Date(now.getTime() + RATE_WINDOW_MS).toISOString();
  const usage = await deps.limiter.consume(key, deps.votesPerHour, now.toISOString(), expires);
  if (!usage.allowed) {
    throw domainError(
      "rate_limited",
      "Too many ratings in this period. Try again later.",
      secondsUntil(usage.expiresAt, now),
    );
  }
  await deps.ratings.save(input.id, await sha256Hex(bytes), input.score, now.toISOString());
  const aggregate = await deps.ratings.aggregate(input.id);
  return {
    content: input.id,
    average: roundedAverage(aggregate.sum, aggregate.total),
    total: aggregate.total,
  };
}
