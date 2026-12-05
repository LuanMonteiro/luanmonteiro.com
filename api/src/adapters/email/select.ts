import type { EmailSender } from "../../domain/ports";
import { createLogSender } from "./log";

const PROVIDERS: Record<string, () => EmailSender> = {
  log: createLogSender,
};

export function selectSender(name: string): EmailSender {
  const create = PROVIDERS[name];
  if (!create) throw new Error("Unsupported email provider.");
  return create();
}

export function senderByName(name: string): EmailSender | null {
  return PROVIDERS[name]?.() ?? null;
}
