import {
  IDENTIFIER_PATTERN,
  INTERNAL_BODY_LIMIT_BYTES,
  PUBLIC_BODY_LIMIT_BYTES,
  type ErrorResponse,
} from "@luanmonteiro/contract-api";
import type { Dependencies } from "../dependencies";
import { secretsEqual } from "../domain/crypto";
import { DomainError, domainError } from "../domain/errors";

interface Schema<T> {
  safeParse(value: unknown): { success: true; data: T } | { success: false };
}

export function contentIdFrom(collection: string | undefined, slug: string | undefined): string | null {
  if (!collection || !slug) return null;
  const identifier = `${collection}/${slug}`;
  return IDENTIFIER_PATTERN.test(identifier) ? identifier : null;
}

export function originAllowed(request: Request, origins: readonly string[]): boolean {
  const site = request.headers.get("sec-fetch-site")?.trim().toLowerCase() ?? "";
  if (site === "cross-site" || site === "cross-origin") return false;
  if (site === "same-origin") return true;
  const origin = request.headers.get("origin")?.trim() ?? "";
  if (!origin) return false;
  return origins.includes(origin);
}

export function requireOrigin(request: Request, origins: readonly string[]): void {
  if (!originAllowed(request, origins)) {
    throw domainError("invalid_origin", "Origin not allowed.");
  }
}

export async function requireInternal(request: Request, deps: Dependencies): Promise<void> {
  if (!deps.internalToken) {
    throw domainError("unauthorized", "Missing or invalid credential.");
  }
  const received = request.headers.get("authorization") ?? "";
  const matches = await secretsEqual(received, `Bearer ${deps.internalToken}`);
  if (!matches) throw domainError("unauthorized", "Missing or invalid credential.");
}

export function parseInput<T>(schema: Schema<T>, value: unknown): T {
  const result = schema.safeParse(value);
  if (!result.success) throw domainError("invalid_input", "The request has invalid fields.");
  return result.data;
}

export async function readLimitedBody(request: Request, limit: number): Promise<Uint8Array> {
  const declared = request.headers.get("content-length");
  if (declared !== null && (!/^\d{1,8}$/.test(declared) || Number(declared) > limit)) {
    throw domainError("payload_too_large", "The request exceeds the allowed size.");
  }
  if (!request.body) return new Uint8Array();
  const reader = request.body.getReader();
  const parts: Uint8Array[] = [];
  let total = 0;
  try {
    while (true) {
      const chunk = await reader.read();
      if (chunk.done) break;
      const block = chunk.value;
      if (!block) continue;
      total += block.byteLength;
      if (total > limit) {
        throw domainError("payload_too_large", "The request exceeds the allowed size.");
      }
      parts.push(block);
    }
  } finally {
    reader.releaseLock();
  }
  const output = new Uint8Array(total);
  let offset = 0;
  for (const part of parts) {
    output.set(part, offset);
    offset += part.byteLength;
  }
  return output;
}

export function decodeUtf8(bytes: Uint8Array): string {
  try {
    return new TextDecoder("utf-8", { fatal: true, ignoreBOM: false }).decode(bytes);
  } catch {
    throw domainError("invalid_input", "The request has invalid fields.");
  }
}

export function jsonFromRequest(text: string): unknown {
  try {
    return JSON.parse(text) as unknown;
  } catch {
    throw domainError("invalid_input", "The request has invalid fields.");
  }
}

export function formFromRequest(text: string): Record<string, string> {
  const parameters = new URLSearchParams(text);
  const output: Record<string, string> = {};
  for (const [key, value] of parameters) {
    if (output[key] === undefined) output[key] = value;
  }
  return output;
}

export type BodyKind = "json" | "form" | "empty" | "unknown";

export function bodyKind(request: Request): BodyKind {
  const raw = request.headers.get("content-type") ?? "";
  const kind = raw.split(";")[0]?.trim().toLowerCase() ?? "";
  if (kind === "application/json") return "json";
  if (kind === "application/x-www-form-urlencoded") return "form";
  if (kind === "") return "empty";
  return "unknown";
}

export async function publicBody(request: Request): Promise<string> {
  return decodeUtf8(await readLimitedBody(request, PUBLIC_BODY_LIMIT_BYTES));
}

export async function internalBody(request: Request): Promise<string> {
  return decodeUtf8(await readLimitedBody(request, INTERNAL_BODY_LIMIT_BYTES));
}

export function json(data: unknown, status: number, extra?: Record<string, string>): Response {
  const headers = new Headers({
    "content-type": "application/json; charset=utf-8",
    "cache-control": "no-store",
  });
  if (extra) {
    for (const [key, value] of Object.entries(extra)) headers.set(key, value);
  }
  return new Response(JSON.stringify(data), { status, headers });
}

export function empty(status: number, extra?: Record<string, string>): Response {
  const headers = new Headers({ "cache-control": "no-store" });
  if (extra) {
    for (const [key, value] of Object.entries(extra)) headers.set(key, value);
  }
  return new Response(null, { status, headers });
}

export function errorResponse(error: DomainError): Response {
  const headers = new Headers({
    "content-type": "application/json; charset=utf-8",
    "cache-control": "no-store",
  });
  if (error.status === 429 && error.retryAfter !== undefined) {
    headers.set("retry-after", String(error.retryAfter));
  }
  const body: ErrorResponse = { error: { code: error.code, message: error.message } };
  return new Response(JSON.stringify(body), { status: error.status, headers });
}

export function unexpectedResponse(): Response {
  return errorResponse(domainError("internal_error", "The operation could not be completed."));
}
