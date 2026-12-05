import type { SyncRequest } from "@luanmonteiro/contract-api";
import type { Dependencies } from "../dependencies";
import { domainError } from "./errors";

export async function syncContent(deps: Dependencies, request: SyncRequest): Promise<void> {
  const seen = new Set<string>();
  for (const content of request.contents) {
    if (seen.has(content.id)) {
      throw domainError("invalid_input", "The request has invalid fields.");
    }
    seen.add(content.id);
  }
  await deps.catalog.replace(request.version, request.contents, deps.now().toISOString());
}
