import { getCollection, render } from 'astro:content';
import { execFileSync } from 'node:child_process';
import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs';
import { basename, dirname, relative, resolve } from 'node:path';
import type { Collection } from '@luanmonteiro/contract-api';
import { contentUrl, defaultLocale, publicRoutes } from './routes';
import { messages } from '../locales';
import { renderMarkdown } from '@luanmonteiro/editorial';

export type EditorialEntry = {
  id: string; slug: string; collection: Collection; collectionLabel: string; href: string;
  title: string; description: string; date: string; updated?: string; draft: boolean;
  layout: string; type?: string; status?: string; rateable?: boolean;
  image?: string; imageAlt?: string; cover?: { image: string; alt: string; caption?: string; credit?: string; ratio: string };
  gallery: { image: string; alt: string; caption?: string; credit?: string; ratio: string }[];
  openSource?: boolean; repository?: string; license?: string; website?: string; subjects: { slug: string; label: string }[];
  related: string[]; relatedEntries: EditorialEntry[]; bodyHtml: string; body: string;
  bodyComponent?: any; order?: number;
  purpose?: 'contact';
  channels: { label: string; url: string; group: 'direct' | 'distribution' }[];
  parent?: string; children: EditorialEntry[]; sequence: EditorialEntry[]; sequenceIndex?: number;
  seriesPosition?: number; seriesLevel?: number;
  lastmod?: string; sourcePath: string;
};

const keys: Collection[] = ['publications', 'projects', 'business', 'pages'];
const workingDirectory = resolve(process.cwd());
export const applicationRoot = existsSync(resolve(workingDirectory, 'site', 'astro.config.mjs'))
  ? workingDirectory
  : existsSync(resolve(workingDirectory, 'astro.config.mjs')) ? resolve(workingDirectory, '..') : workingDirectory;
export const contentDirectory = resolve(applicationRoot, process.env.CONTENT_DIR ?? 'content');
const contentRoot = contentDirectory;
const slugs = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const reservedPageSlugs = new Set([
  ...Object.values(publicRoutes[defaultLocale].collections).filter(Boolean),
  ...Object.values(publicRoutes[defaultLocale].system).map((route) => route.split('/')[0]),
  'api', 'rss.xml', 'sitemap.xml',
  'sitemap-index.xml', 'llms.txt', 'robots.txt', 'build-info.json',
]);

function cleanDescription(body: string): string {
  const paragraph = body.replace(/^---[\s\S]*?---\s*/m, '').split(/\n\s*\n/).find((item) => item.trim() && !/^```/.test(item.trim())) ?? '';
  const plain = paragraph.replace(/!\[[^\]]*\]\([^)]*\)/g, '').replace(/\[([^\]]+)\]\([^)]*\)/g, '$1').replace(/[`*_>#]/g, '').replace(/\s+/g, ' ').trim();
  if (!plain) return '';
  if (plain.length <= 160) return plain;
  const clipped = plain.slice(0, 160).replace(/\s+\S*$/, '').trim();
  return `${clipped}…`;
}

function slugifySubject(value: string): string {
  return value.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
}

function dateFromGit(sourcePath: string): { date: string; lastmod?: string } {
  const relativeSource = relative(contentRoot, sourcePath);
  try {
    const first = execFileSync('git', ['log', '--follow', '--format=%cI', '--reverse', '--', relativeSource], { cwd: contentRoot, encoding: 'utf8' }).trim().split('\n')[0];
    const packagePath = basename(sourcePath).toLowerCase().startsWith('index.') ? dirname(sourcePath) : sourcePath;
    const last = execFileSync('git', ['log', '-1', '--format=%cI', '--', relative(contentRoot, packagePath)], { cwd: contentRoot, encoding: 'utf8' }).trim();
    if (first) return { date: new Date(first).toLocaleDateString('en-CA', { timeZone: 'America/Sao_Paulo' }), lastmod: last ? new Date(last).toISOString() : undefined };
  } catch { /* New files in a fixture can supply an explicit date. */ }
  if (import.meta.env.DEV) {
    const modified = statSync(sourcePath).mtime;
    return {
      date: modified.toLocaleDateString('en-CA', { timeZone: 'America/Sao_Paulo' }),
      lastmod: modified.toISOString(),
    };
  }
  throw new Error(`Não foi possível obter a data do Git para ${sourcePath}. Informe date ou disponibilize o histórico da fonte editorial.`);
}

function imageRatio(sourcePath: string, imagePath: string): string {
  const localPath = resolve(dirname(sourcePath), imagePath.replace(/^\.\//, ''));
  if (!existsSync(localPath)) throw new Error(`Arquivo de imagem não encontrado: ${localPath}`);
  const source = readFileSync(localPath).toString('utf8', 0, 1000);
  const viewBox = source.match(/viewBox=["']\s*([\d.-]+)[ ,]+([\d.-]+)[ ,]+([\d.-]+)[ ,]+([\d.-]+)\s*["']/i);
  const width = source.match(/width=["']([\d.]+)/i);
  const height = source.match(/height=["']([\d.]+)/i);
  const ratio = viewBox ? Number(viewBox[3]) / Number(viewBox[4]) : width && height ? Number(width[1]) / Number(height[1]) : 1;
  return ratio > 1.08 ? 'landscape' : ratio < 0.92 ? 'portrait' : 'square';
}

function validateSourceFiles(directory: string): void {
  if (!existsSync(directory)) throw new Error(`A fonte editorial não existe: ${directory}`);
  const forbidden = /\.(?:ts|tsx|js|mjs|cjs|astro|css|scss|vue|svelte)$/i;
  const visit = (current: string) => {
    for (const name of readdirSync(current)) {
      if (name.startsWith('.') || name === 'README.md') continue;
      const absolute = resolve(current, name);
      const stat = statSync(absolute);
      if (stat.isDirectory()) {
        if (['images', 'data', 'files', '_templates'].includes(name)) continue;
        visit(absolute);
      } else if (forbidden.test(name) || name === 'package.json') {
        throw new Error(`A fonte editorial não pode conter código ou dependências: ${relative(contentRoot, absolute)}`);
      }
    }
  };
  visit(directory);
}

function hasEditorialFiles(directory: string): boolean {
  if (!existsSync(directory)) return false;
  for (const item of readdirSync(directory, { withFileTypes: true })) {
    if (item.name.startsWith('_') || item.name.startsWith('.') || item.name.toLowerCase() === 'readme.md') continue;
    if (item.isDirectory()) {
      if (['images', 'data', 'files'].includes(item.name)) continue;
      if (hasEditorialFiles(resolve(directory, item.name))) return true;
    } else if (item.isFile() && /\.(?:md|mdx)$/i.test(item.name)) return true;
  }
  return false;
}

function validateUniqueSlugs(): void {
  for (const collection of keys) {
    const collectionDirectory = resolve(contentRoot, collection);
    if (!existsSync(collectionDirectory)) continue;
    const slugsByName = new Map<string, string>();
    const visit = (directory: string) => {
      for (const name of readdirSync(directory)) {
        if (name.startsWith('_') || name.startsWith('.') || ['images', 'data', 'files'].includes(name)) continue;
        const absolute = resolve(directory, name);
        if (statSync(absolute).isDirectory()) { visit(absolute); continue; }
        if (name.toLowerCase() === 'readme.md' || !/\.(?:md|mdx)$/i.test(name)) continue;
        const slug = name.replace(/\.(?:md|mdx)$/i, '').toLowerCase() === 'index'
          ? relative(collectionDirectory, directory).split(/[\\/]/).at(-1) ?? ''
          : name.replace(/\.(?:md|mdx)$/i, '');
        const source = relative(contentRoot, absolute);
        const previous = slugsByName.get(slug);
        if (previous) throw new Error(`ID duplicado: ${collection}/${slug} aparece em ${previous} e ${source}.`);
        slugsByName.set(slug, source);
      }
    };
    visit(collectionDirectory);
  }
}

function sourceFor(collection: Collection, id: string): string {
  const base = resolve(contentRoot, collection, id);
  for (const candidate of [`${base}.md`, `${base}.mdx`, resolve(base, 'index.md'), resolve(base, 'index.mdx')]) {
    if (existsSync(candidate)) return candidate;
  }
  return base;
}

function mediaUrl(collection: Collection, slug: string, path: string): string {
  if (path.startsWith('/')) return path;
  const segment = publicRoutes[defaultLocale].collections[collection];
  return `/${segment ? `${segment}/` : ''}${slug}/images/${path.replace(/^\.\/(?:images\/)?/, '')}`;
}

function publicDate(date: Date | string): string {
  const parsed = date instanceof Date ? date : new Date(date);
  return parsed.toLocaleDateString('en-CA', { timeZone: 'America/Sao_Paulo' });
}

export async function loadEditorialIndex() {
  validateSourceFiles(contentRoot);
  validateUniqueSlugs();
  const raw = await Promise.all(keys.map(async (collection) => {
    const directory = resolve(contentRoot, collection);
    const collectionEntries = hasEditorialFiles(directory) ? await getCollection(collection) : [];
    return [collection, collectionEntries] as const;
  }));
  const entries: EditorialEntry[] = [];
  for (const [collection, collectionEntries] of raw) {
    for (const source of collectionEntries) {
      const data = source.data as Record<string, any>;
      const internal = source.id.replace(/\.(?:md|mdx)$/i, '').replace(/\/index$/, '');
      const pathParts = internal.split('/').filter(Boolean);
      const slug = pathParts.at(-1) ?? internal;
      if (!slugs.test(slug)) throw new Error(`Slug inválido em ${collection}/${source.id}: use letras minúsculas, números e hífens.`);
      if (collection === 'pages' && (reservedPageSlugs.has(slug) || /^[a-z]{2}(?:-[a-z]{2,4})?$/i.test(slug))) {
        throw new Error(`Slug reservado para página: ${slug}`);
      }
      const id = `${collection}/${slug}`;
      const body = source.body ?? '';
      const sourcePath = sourceFor(collection, source.id.replace(/\/index$/, ''));
      const git = data.date ? undefined : dateFromGit(sourcePath);
      const date = data.date ? publicDate(data.date) : git!.date;
      const description = data.description ?? cleanDescription(body);
      if (!description) throw new Error(`Não foi possível inferir description para ${sourcePath}; informe description ou escreva um primeiro parágrafo.`);
      const normalizedMedia = (item: any) => item ? ({ ...item, image: mediaUrl(collection, slug, item.image), ratio: imageRatio(sourcePath, item.image) }) : undefined;
      const shareImage = data.image ? mediaUrl(collection, slug, data.image) : data.cover ? mediaUrl(collection, slug, data.cover.image) : undefined;
      const requestedLayout = data.layout ?? (collection === 'projects' || collection === 'business' ? 'project' : collection === 'pages' ? 'freeform' : collection === 'publications' && ['investigation', 'documentation'].includes(data.type) ? 'technical' : 'editorial');
      const layout = requestedLayout === 'editorial' || requestedLayout === 'freeform' ? 'technical' : requestedLayout;
      const title = data.title;
      if (Boolean(data.image) !== Boolean(data.imageAlt)) throw new Error(`image e imageAlt precisam ser informados juntos em ${sourcePath}.`);
      if (data.image) imageRatio(sourcePath, data.image);
      const dateInfo = git ?? { date };
      const rendered = sourcePath.endsWith('.mdx') ? await render(source) : undefined;
      entries.push({
        id, slug, collection, collectionLabel: messages.collections[collection], href: contentUrl(collection, slug), title,
        description, date, updated: data.updated ? publicDate(data.updated) : undefined,
        draft: Boolean(data.draft), layout, type: data.type, status: data.status,
        rateable: data.rateable, image: shareImage, imageAlt: data.image ? data.imageAlt : data.cover?.alt,
        cover: normalizedMedia(data.cover), gallery: (data.gallery ?? []).map(normalizedMedia),
        openSource: data.openSource, repository: data.repository, license: data.license,
        website: data.website, subjects: (data.subjects ?? []).map((label: string) => ({ slug: slugifySubject(label), label })),
        related: data.related ?? [], relatedEntries: [], bodyHtml: '',
        body, bodyComponent: rendered?.Content, order: data.order, purpose: data.purpose, channels: data.channels ?? [],
        children: [], sequence: [], lastmod: dateInfo.lastmod, sourcePath,
        parent: pathParts.length > 1 ? `${collection}/${pathParts.at(-2)}` : undefined,
      });
    }
  }

  const byId = new Map<string, EditorialEntry>();
  for (const entry of entries) {
    if (byId.has(entry.id)) throw new Error(`ID duplicado: ${entry.id}. Slugs devem ser únicos em cada coleção, inclusive dentro de séries.`);
    byId.set(entry.id, entry);
  }
  const contactPages = entries.filter((entry) => entry.purpose === 'contact' && !entry.draft);
  if (contactPages.length > 1) {
    throw new Error(`Há mais de uma página publicada com purpose contact: ${contactPages.map((entry) => entry.id).join(', ')}.`);
  }
  const sourceEntries = new Map(entries.map((entry) => [resolve(entry.sourcePath), entry]));
  for (const entry of [...entries].sort((a, b) => (a.parent?.split('/').length ?? 0) - (b.parent?.split('/').length ?? 0))) {
    if (!entry.parent) continue;
    const parent = byId.get(entry.parent);
    if (!parent) throw new Error(`Série inválida: ${entry.id} está aninhada sem publicação-pai.`);
    if (entry.collection !== 'publications') throw new Error(`Somente publicações podem ser aninhadas em séries: ${entry.id}`);
    if (parent.parent && byId.get(parent.parent)?.parent) throw new Error(`A hierarquia de séries ultrapassa dois níveis: ${entry.id}`);
    if (!entry.draft && !parent.draft) {
      entry.type ??= parent.type;
      if (entry.layout === 'editorial' && parent.layout) entry.layout = parent.layout;
      entry.related = [...new Set([...parent.related, ...entry.related])];
      entry.subjects = [...new Map([...parent.subjects, ...entry.subjects].map((item) => [item.slug, item])).values()];
      parent.children.push(entry);
    }
  }
  for (const entry of entries) if (entry.collection === 'publications') entry.type ??= 'article';
  for (const entry of entries) {
    for (const ref of entry.related) {
      const target = byId.get(ref);
      if (!target) throw new Error(`Referência inválida em ${entry.id}: ${ref}`);
      if (!entry.draft && !target.draft && !entry.relatedEntries.includes(target)) {
        entry.relatedEntries.push(target);
        if (!target.relatedEntries.some((item) => item.id === entry.id)) target.relatedEntries.push(entry);
      }
    }
  }
  const visible = entries.filter((entry) => !entry.draft && !entry.parent);
  const order = (a: EditorialEntry, b: EditorialEntry) => (a.order ?? Number.MAX_SAFE_INTEGER) - (b.order ?? Number.MAX_SAFE_INTEGER) || a.date.localeCompare(b.date) || a.slug.localeCompare(b.slug);
  for (const parent of entries) {
    parent.children.sort(order);
    parent.children.forEach((child, index) => {
      child.seriesPosition = index + 1;
      child.seriesLevel = parent.parent ? 2 : 1;
    });
  }
  const sequenceOf = (rootEntry: EditorialEntry): EditorialEntry[] => {
    const output: EditorialEntry[] = [];
    const visit = (entry: EditorialEntry) => {
      if (entry.draft) return;
      output.push(entry);
      for (const child of entry.children) visit(child);
    };
    visit(rootEntry);
    output.forEach((entry, index) => { entry.sequence = output; entry.sequenceIndex = index; });
    return output;
  };
  for (const entry of visible) if (entry.children.length) sequenceOf(entry);
  const hasDraftAncestor = (entry: EditorialEntry): boolean => {
    if (entry.draft) return true;
    const parent = entry.parent ? byId.get(entry.parent) : undefined;
    return parent ? hasDraftAncestor(parent) : false;
  };
  const published = entries.filter((entry) => import.meta.env.DEV || !hasDraftAncestor(entry));
  for (const entry of published) {
    if (entry.parent) {
      const parent = byId.get(entry.parent);
      if (parent?.parent && byId.get(parent.parent)?.parent) throw new Error(`A hierarquia de séries ultrapassa dois níveis: ${entry.id}`);
    }
  }
  for (const entry of published) {
    if (entry.bodyComponent) continue;
    entry.bodyHtml = await renderMarkdown(entry.body, {
      filePath: entry.sourcePath,
      locale: defaultLocale,
      resolveImage: (path) => mediaUrl(entry.collection, entry.slug, path),
      resolveLink: (path) => {
        const suffixIndex = path.search(/[?#]/);
        const pathname = suffixIndex === -1 ? path : path.slice(0, suffixIndex);
        const suffix = suffixIndex === -1 ? '' : path.slice(suffixIndex);
        const target = resolve(dirname(entry.sourcePath), pathname);
        const linkedEntry = sourceEntries.get(target) ?? sourceEntries.get(resolve(target.replace(/\/$/, ''), 'index.md')) ?? sourceEntries.get(resolve(target.replace(/\/$/, ''), 'index.mdx'));
        if (linkedEntry) {
          if (!import.meta.env.DEV && hasDraftAncestor(linkedEntry)) throw new Error(`O link aponta para um rascunho: ${linkedEntry.id}`);
          return `${linkedEntry.href}${suffix}`;
        }
        const relativeTarget = relative(contentRoot, target).split(/[\\/]/);
        const fileIndex = relativeTarget.findIndex((part) => ['images', 'files', 'data'].includes(part));
        const fileDirectory = relativeTarget[fileIndex];
        if (!existsSync(target) || fileIndex < 0) throw new Error(`O destino relativo não existe ou não é público: ${path}`);
        const publicSegment = publicRoutes[defaultLocale].collections[entry.collection];
        const folder = fileDirectory === 'files' ? publicRoutes[defaultLocale].packageDirectories.files : fileDirectory === 'data' ? publicRoutes[defaultLocale].packageDirectories.data : 'images';
        return `/${publicSegment ? `${publicSegment}/` : ''}${entry.slug}/${folder}/${relativeTarget.slice(fileIndex + 1).join('/')}${suffix}`;
      },
    });
  }
  for (const entry of published) {
    if (entry.children.length || entry.parent) continue;
    const components = entries.filter((candidate) => candidate.id !== entry.id && candidate.related.includes(entry.id));
    entry.relatedEntries.push(...components.filter((item) => !entry.relatedEntries.includes(item)));
  }
  const sorted = [...published].sort((a, b) => a.date.localeCompare(b.date) || a.slug.localeCompare(b.slug));
  return { entries: published, roots: published.filter((entry) => !entry.parent), byId, subjects: [...new Map(sorted.flatMap((entry) => entry.subjects).map((subject) => [subject.slug, subject])).values()] };
}
