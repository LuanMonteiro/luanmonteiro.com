import { DELIVERY_RETENTION_DAYS, EVENT_RETENTION_DAYS } from "@luanmonteiro/contract-api";
import type { Dependencies } from "../dependencies";
import { isoDaysAgo } from "./crypto";

export interface CleanupSummary {
  limits: number;
  pending: number;
  deliveries: number;
  events: number;
}

export async function cleanup(deps: Dependencies, now: Date): Promise<CleanupSummary> {
  const iso = now.toISOString();
  const limits = await deps.limiter.removeExpired(iso);
  const pending = await deps.subscribers.removeExpiredPending(iso);
  const deliveries = await deps.subscribers.removeDeliveriesBefore(isoDaysAgo(now, DELIVERY_RETENTION_DAYS));
  const events = await deps.subscribers.removeEventsBefore(isoDaysAgo(now, EVENT_RETENTION_DAYS));
  return { limits, pending, deliveries, events };
}
