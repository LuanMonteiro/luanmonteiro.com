import { domainError } from "./errors";

export function utcDay(now: Date): string {
  return now.toISOString().slice(0, 10);
}

export function hex(bytes: Uint8Array): string {
  let output = "";
  for (const byte of bytes) output += byte.toString(16).padStart(2, "0");
  return output;
}

export function base64Url(bytes: Uint8Array): string {
  let binary = "";
  for (const byte of bytes) binary += String.fromCharCode(byte);
  return btoa(binary).replaceAll("+", "-").replaceAll("/", "_").replace(/=+$/g, "");
}

export function decodeBase64Url(value: string): Uint8Array | null {
  if (!/^[A-Za-z0-9_-]+$/.test(value)) return null;
  const padding = (4 - (value.length % 4)) % 4;
  const base64 = `${value.replaceAll("-", "+").replaceAll("_", "/")}${"=".repeat(padding)}`;
  try {
    const binary = atob(base64);
    const bytes = new Uint8Array(binary.length);
    for (let index = 0; index < binary.length; index += 1) {
      bytes[index] = binary.charCodeAt(index);
    }
    return bytes;
  } catch {
    return null;
  }
}

function copiedBytes(data: Uint8Array | string): Uint8Array<ArrayBuffer> {
  const source = typeof data === "string" ? new TextEncoder().encode(data) : data;
  const copy = new Uint8Array(source.byteLength);
  copy.set(source);
  return copy;
}

export async function sha256Hex(data: Uint8Array | string): Promise<string> {
  const digest = await crypto.subtle.digest("SHA-256", copiedBytes(data));
  return hex(new Uint8Array(digest));
}

async function sign(secret: string, data: string): Promise<Uint8Array> {
  const key = await crypto.subtle.importKey(
    "raw",
    new TextEncoder().encode(secret),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"],
  );
  const signature = await crypto.subtle.sign("HMAC", key, new TextEncoder().encode(data));
  return new Uint8Array(signature);
}

export async function hmacHex(secret: string, data: string): Promise<string> {
  return hex(await sign(secret, data));
}

export async function hmacBase64Url(secret: string, data: string): Promise<string> {
  return base64Url(await sign(secret, data));
}

export async function secretsEqual(left: string, right: string): Promise<boolean> {
  const encoder = new TextEncoder();
  const [da, db] = await Promise.all([
    crypto.subtle.digest("SHA-256", encoder.encode(left)),
    crypto.subtle.digest("SHA-256", encoder.encode(right)),
  ]);
  const ua = new Uint8Array(da);
  const ub = new Uint8Array(db);
  let difference = 0;
  for (let index = 0; index < ua.length; index += 1) {
    difference |= (ua[index] ?? 0) ^ (ub[index] ?? 0);
  }
  return difference === 0;
}

export function randomToken(): string {
  const bytes = new Uint8Array(32);
  crypto.getRandomValues(bytes);
  return base64Url(bytes);
}

export function normalizeEmail(value: string): string | null {
  const email = value.trim().toLowerCase();
  if (email.length < 3 || email.length > 254) return null;
  if (/[\u0000-\u001f\s]/.test(email)) return null;
  if (
    !/^[a-z0-9.!#$%&'*+/=?^_`{|}~-]+@[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?(?:\.[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?)+$/.test(
      email,
    )
  ) {
    return null;
  }
  return email;
}

export async function rateLimitKey(secret: string, scope: string, ip: string, now: Date): Promise<string> {
  if (!secret) throw domainError("internal_error", "Rate-limit secret is not configured.");
  const salt = await hmacHex(secret, `salt:${utcDay(now)}`);
  return hmacHex(salt, `${scope}:${ip}`);
}

export async function emailHmac(secret: string, email: string): Promise<string> {
  if (!secret) throw domainError("internal_error", "Email secret is not configured.");
  return hmacHex(secret, `email:${email}`);
}

export async function unsubscribeToken(secret: string, id: string): Promise<string> {
  if (!secret) throw domainError("internal_error", "Email secret is not configured.");
  const signature = await hmacBase64Url(secret, `unsubscribe:${id}`);
  return `${id}.${signature}`;
}

export async function verifyUnsubscribeToken(secret: string, token: string): Promise<string | null> {
  if (!secret) throw domainError("internal_error", "Email secret is not configured.");
  const dot = token.indexOf(".");
  if (dot <= 0) return null;
  const id = token.slice(0, dot);
  const signature = token.slice(dot + 1);
  if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(id)) return null;
  const expected = await hmacBase64Url(secret, `unsubscribe:${id}`);
  if (!(await secretsEqual(signature, expected))) return null;
  return id;
}

export function roundedAverage(sum: number, total: number): number | null {
  if (total <= 0) return null;
  const numerator = sum * 10;
  const quotient = Math.trunc(numerator / total);
  const remainder = numerator % total;
  if (Math.abs(remainder) * 2 >= total) return (quotient + Math.sign(numerator)) / 10;
  return quotient / 10;
}

export function secondsUntil(expiresAt: string, now: Date): number {
  const remaining = Date.parse(expiresAt) - now.getTime();
  return Math.max(1, Math.ceil(remaining / 1000));
}

export function isoDaysAgo(now: Date, days: number): string {
  return new Date(now.getTime() - days * 24 * 60 * 60 * 1000).toISOString();
}
