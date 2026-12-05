export const D1_PLACEHOLDER_ID = "00000000-0000-0000-0000-000000000000";
export const D1_PREVIEW_ID = "11111111-1111-1111-1111-111111111111";

export interface PublicationDecision {
  publish: boolean;
  reason: string;
}

export interface PublicationInput {
  authorized: string | undefined;
  token: string | undefined;
  account?: string | undefined;
  databaseId?: string | undefined;
  requiresAccount: boolean;
  requiresDatabase: boolean;
}

export function readJsonc(text: string): unknown {
  const withoutBlock = text.replace(/\/\*[\s\S]*?\*\//g, "");
  const withoutLine = withoutBlock
    .split("\n")
    .map((line) => (line.trim().startsWith("//") ? "" : line))
    .join("\n");
  return JSON.parse(withoutLine) as unknown;
}

export function productionDatabaseId(config: unknown): string | undefined {
  if (!config || typeof config !== "object") return undefined;
  const environment = (config as { env?: { production?: { d1_databases?: unknown } } }).env?.production;
  const databases = environment?.d1_databases;
  if (!Array.isArray(databases) || databases.length === 0) return undefined;
  const first = databases[0];
  if (!first || typeof first !== "object") return undefined;
  const id = (first as { database_id?: unknown }).database_id;
  return typeof id === "string" ? id : undefined;
}

export function decidePublication(input: PublicationInput): PublicationDecision {
  if (input.authorized !== "1") {
    return {
      publish: false,
      reason: "BLOCKED: publication is not authorized. Set PUBLISH_AUTHORIZED=1 only with an explicit order.",
    };
  }
  if (!input.token?.trim()) {
    return {
      publish: false,
      reason: "BLOCKED: token is missing. Nothing was published.",
    };
  }
  if (input.requiresAccount && !input.account?.trim()) {
    return {
      publish: false,
      reason: "BLOCKED: CLOUDFLARE_ACCOUNT_ID is missing. Nothing was published.",
    };
  }
  if (input.requiresDatabase) {
    const id = input.databaseId?.trim() ?? "";
    if (!id || id === D1_PLACEHOLDER_ID || id === D1_PREVIEW_ID) {
      return {
        publish: false,
        reason: "BLOCKED: the production database_id is still a placeholder. The remote D1 database was not created.",
      };
    }
  }
  return { publish: true, reason: "Publication authorized." };
}
