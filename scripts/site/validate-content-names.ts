import { existsSync, readdirSync, statSync } from 'node:fs';
import path from 'node:path';

const root = path.resolve(import.meta.dirname, '../..');
const contentDirectory = path.resolve(root, process.env.CONTENT_DIR ?? 'content');
const translationIndexPattern = /^index\.[a-z]{2}(?:-[a-z]{2,4})?\.(?:md|mdx)$/i;

function visit(directory: string): void {
  for (const entry of readdirSync(directory)) {
    const absolute = path.join(directory, entry);
    if (statSync(absolute).isDirectory()) {
      visit(absolute);
      continue;
    }
    if (translationIndexPattern.test(entry)) {
      throw new Error(`Traduções ainda não são aceitas na v1: ${path.relative(root, absolute)}`);
    }
  }
}

export function validateContentNames(): void {
  if (existsSync(contentDirectory)) visit(contentDirectory);
}

if (import.meta.main) {
  try {
    validateContentNames();
  } catch (error) {
    console.error(error instanceof Error ? error.message : 'Nome de arquivo editorial inválido.');
    process.exit(1);
  }
}
