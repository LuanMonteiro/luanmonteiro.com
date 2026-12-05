import { CONFIRM_PAGE_PATH, UNSUBSCRIBE_API_PATH, UNSUBSCRIBE_PAGE_PATH } from "@luanmonteiro/contract-api";
import { readerMessages } from "../locales";
import { unsubscribeToken } from "./crypto";
import type { EmailMessage } from "./ports";

function escapeHtml(value: string): string {
  return value.replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;").replaceAll('"', "&quot;");
}

export function urlWithToken(origin: string, path: string, token: string): string {
  return `${origin}${path}?token=${encodeURIComponent(token)}`;
}

export async function confirmationMessage(input: {
  origin: string;
  emailSecret: string;
  subscriberId: string;
  recipient: string;
  token: string;
}): Promise<EmailMessage> {
  const copy = readerMessages();
  const confirm = urlWithToken(input.origin, CONFIRM_PAGE_PATH, input.token);
  const unsubscribe = await unsubscribeToken(input.emailSecret, input.subscriberId);
  const apiUnsubscribe = urlWithToken(input.origin, UNSUBSCRIBE_API_PATH, unsubscribe);
  const pageUnsubscribe = urlWithToken(input.origin, UNSUBSCRIBE_PAGE_PATH, unsubscribe);
  return {
    recipient: input.recipient,
    subject: copy.confirmation.subject,
    html: copy.confirmation.html(escapeHtml(confirm), escapeHtml(pageUnsubscribe)),
    text: copy.confirmation.text(confirm, pageUnsubscribe),
    headers: unsubscribeHeaders(apiUnsubscribe),
  };
}

export async function editionMessage(input: {
  origin: string;
  emailSecret: string;
  subscriberId: string | null;
  recipient: string;
  subject: string;
  html: string;
  text: string;
  idempotencyKey?: string;
}): Promise<EmailMessage> {
  if (!input.subscriberId) {
    return {
      recipient: input.recipient,
      subject: input.subject,
      html: input.html,
      text: input.text,
      headers: {},
      ...(input.idempotencyKey ? { idempotencyKey: input.idempotencyKey } : {}),
    };
  }
  const copy = readerMessages();
  const unsubscribe = await unsubscribeToken(input.emailSecret, input.subscriberId);
  const apiUnsubscribe = urlWithToken(input.origin, UNSUBSCRIBE_API_PATH, unsubscribe);
  const pageUnsubscribe = urlWithToken(input.origin, UNSUBSCRIBE_PAGE_PATH, unsubscribe);
  const textFooter = copy.editionFooter.text(pageUnsubscribe);
  const htmlFooter = copy.editionFooter.html(escapeHtml(pageUnsubscribe));
  const message: EmailMessage = {
    recipient: input.recipient,
    subject: input.subject,
    html: appendHtml(input.html, htmlFooter),
    text: `${input.text}${textFooter}`,
    headers: unsubscribeHeaders(apiUnsubscribe),
  };
  if (input.idempotencyKey) message.idempotencyKey = input.idempotencyKey;
  return message;
}

function unsubscribeHeaders(url: string): Record<string, string> {
  return {
    "List-Unsubscribe": `<${url}>`,
    "List-Unsubscribe-Post": "List-Unsubscribe=One-Click",
  };
}

function appendHtml(html: string, footer: string): string {
  const close = html.toLowerCase().lastIndexOf("</body>");
  if (close === -1) return `${html}\n${footer}`;
  return `${html.slice(0, close)}${footer}${html.slice(close)}`;
}
