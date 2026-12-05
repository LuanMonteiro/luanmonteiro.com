import { DEFAULT_LOCALE } from "@luanmonteiro/contract-api";
import { ptBR } from "./pt-BR";

const catalogs = { "pt-BR": ptBR } as const;

export type Locale = keyof typeof catalogs;
export type ReaderMessages = (typeof catalogs)[Locale];

export function readerMessages(locale: Locale = DEFAULT_LOCALE): ReaderMessages {
  return catalogs[locale];
}
