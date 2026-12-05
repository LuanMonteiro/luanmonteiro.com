import type { Dependencies } from "./dependencies";
import { cleanup } from "./domain/cleanup";
import { record } from "./domain/log";

export async function onSchedule(deps: Dependencies): Promise<void> {
  const summary = await cleanup(deps, deps.now());
  record("cleanup", {
    limits: summary.limits,
    pending: summary.pending,
    deliveries: summary.deliveries,
    events: summary.events,
  });
}
