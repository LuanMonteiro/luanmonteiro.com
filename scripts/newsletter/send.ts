import { existsSync, readFileSync } from "node:fs";
import path from "node:path";
import { sendRequestSchema, sendResponseSchema, type SendRequest, type SendResponse } from "@luanmonteiro/contract-api";

export function confirmAudience(audience: string, confirmation: string | undefined): string | null {
  if (audience !== "test" && audience !== "subscribers") return "Invalid audience. Use test or subscribers.";
  if (audience === "subscribers" && confirmation !== "send") {
    return "BLOCKED: sending to subscribers requires the exact confirmation \"send\". The log adapter would mark the edition complete without delivering email.";
  }
  return null;
}

export function readEdition(directory: string, edition: string): Pick<SendRequest, "subject" | "html" | "text"> {
  const base = path.join(directory, edition);
  const subject = path.join(base, "subject.txt");
  const html = path.join(base, "html.html");
  const text = path.join(base, "text.txt");
  if (!existsSync(subject) || !existsSync(html) || !existsSync(text)) {
    throw new Error("The edition is missing subject.txt, html.html, and text.txt.");
  }
  return {
    subject: readFileSync(subject, "utf8").trim(),
    html: readFileSync(html, "utf8"),
    text: readFileSync(text, "utf8"),
  };
}

export async function repeatUntilComplete(call: () => Promise<SendResponse>, maximum = 1000): Promise<SendResponse> {
  let previous: SendResponse | null = null;
  for (let attempt = 0; attempt < maximum; attempt += 1) {
    const summary = await call();
    if (summary.status === "completed") return summary;
    if (previous && summary.pending >= previous.pending && summary.sent <= previous.sent) {
      throw new Error("The send did not advance between batches.");
    }
    previous = summary;
  }
  throw new Error("The send exceeded the batch limit.");
}

export function readArgument(name: string, argv: readonly string[]): string | undefined {
  const index = argv.indexOf(name);
  if (index === -1) return undefined;
  return argv[index + 1];
}

function errorCode(body: string): string | null {
  try {
    const raw: unknown = JSON.parse(body);
    if (!raw || typeof raw !== "object" || !("error" in raw)) return null;
    const error = (raw as { error?: { code?: unknown } }).error;
    return typeof error?.code === "string" ? error.code : null;
  } catch {
    return null;
  }
}

async function dispatch(origin: string, token: string, request: SendRequest, fetchImpl: typeof fetch): Promise<SendResponse> {
  const response = await fetchImpl(`${origin.replace(/\/+$/g, "")}/api/internal/newsletter/sends`, {
    method: "POST",
    headers: {
      authorization: `Bearer ${token}`,
      "content-type": "application/json; charset=utf-8",
    },
    body: JSON.stringify(request),
  });
  const body = await response.text();
  if (!response.ok) {
    const code = errorCode(body);
    throw new Error(code ? `Send rejected (${response.status}, ${code}).` : `Send rejected (${response.status}).`);
  }
  const raw: unknown = JSON.parse(body);
  const validated = sendResponseSchema.safeParse(raw);
  if (!validated.success) throw new Error("The API returned an invalid summary.");
  return validated.data;
}

if (import.meta.main) {
  const argv = process.argv.slice(2);
  const edition = readArgument("--edition", argv) ?? process.env.EDITION ?? "";
  const audience = readArgument("--audience", argv) ?? process.env.AUDIENCE ?? "";
  const confirmation = readArgument("--confirm", argv) ?? process.env.CONFIRM;
  const block = confirmAudience(audience, confirmation);
  if (!/^[a-z0-9][a-z0-9-]{0,62}$/.test(edition)) {
    console.error("Invalid edition identifier.");
    process.exit(1);
  }
  if (block) {
    console.error(block);
    process.exit(1);
  }
  const token = process.env.API_INTERNAL_TOKEN ?? "";
  if (!token) {
    console.error("BLOCKED: API_INTERNAL_TOKEN is missing. No send was called.");
    process.exit(1);
  }
  let content: Pick<SendRequest, "subject" | "html" | "text">;
  try {
    content = readEdition(path.resolve(import.meta.dirname, "../../editions"), edition);
  } catch (error) {
    console.error(error instanceof Error ? error.message : "Unreadable edition.");
    process.exit(1);
  }
  const rawRequest = { edition, audience, ...content };
  const request = sendRequestSchema.safeParse(rawRequest);
  if (!request.success) {
    console.error("The edition does not match the contract.");
    process.exit(1);
  }
  const origin = process.env.API_ORIGIN?.trim() || "https://luanmonteiro.com";
  try {
    const summary = await repeatUntilComplete(() => dispatch(origin, token, request.data, fetch));
    console.log(
      JSON.stringify({
        edition: summary.edition,
        status: summary.status,
        sent: summary.sent,
        pending: summary.pending,
      }),
    );
  } catch (error) {
    console.error(error instanceof Error ? error.message : "Send failed.");
    process.exit(1);
  }
}
