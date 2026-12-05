import { unified } from 'unified';
import remarkParse from 'remark-parse';
import remarkGfm from 'remark-gfm';
import remarkRehype from 'remark-rehype';
import rehypeStringify from 'rehype-stringify';
import { h } from 'hastscript';
import { parse as parseYaml } from 'yaml';
import { codeToHast } from 'shiki';
import { catalogRegistry, type CatalogComponentName } from './components/registry';
import { editorialMessages, type EditorialLocale } from './locales/pt-BR';

type MarkdownNode = {
  type?: string;
  tagName?: string;
  properties?: Record<string, unknown>;
  value?: string;
  alt?: string;
  depth?: number;
  children?: MarkdownNode[];
  position?: { start?: { line?: number } };
};
type SourceFile = { path?: string };
type RenderOptions = { filePath?: string; resolveImage?: (path: string) => string; resolveLink?: (path: string) => string; locale: EditorialLocale };
type ImageResolver = (path: string) => string;

function rejectRawHtml() {
  return (tree: MarkdownNode, file: SourceFile) => {
    const visit = (node: MarkdownNode): void => {
      if (node.type === 'html') {
        throw new Error(`${file.path ?? 'content.md'}:${node.position?.start?.line ?? 1}: HTML bruto não é permitido em Markdown.`);
      }
      if (node.type === 'image' && !node.alt?.trim()) {
        throw new Error(`${file.path ?? 'content.md'}:${node.position?.start?.line ?? 1}: toda imagem precisa de texto alternativo.`);
      }
      node.children?.forEach(visit);
    };
    visit(tree);
  };
}

function validateHeadingLevels() {
  return (tree: MarkdownNode, file: SourceFile) => {
    let previousLevel = 1;
    const headings: MarkdownNode[] = [];
    const visit = (node: MarkdownNode): void => {
      if (node.type === 'heading') headings.push(node);
      node.children?.forEach(visit);
    };
    visit(tree);
    for (const heading of headings) {
      const level = Number(heading.depth ?? 0);
      if (level === 1 || level > previousLevel + 1) {
        throw new Error(`${file.path ?? 'content.md'}:${heading.position?.start?.line ?? 1}: hierarquia de títulos inválida; o título principal pertence ao layout e os níveis não podem saltar.`);
      }
      previousLevel = level;
    }
  };
}

function renderCatalogComponents(resolveImage: ImageResolver, locale: EditorialLocale) {
  return (tree: MarkdownNode, file: SourceFile) => {
    const visit = (parent: MarkdownNode): void => {
      if (!parent.children) return;
      for (let index = 0; index < parent.children.length; index += 1) {
        const node = parent.children[index];
        const codeNode = node.tagName === 'pre' ? node.children?.find((child) => child.tagName === 'code') : undefined;
        if (codeNode) {
          const classes = (codeNode.properties?.className as string[] | undefined) ?? [];
          const authoredName = classes.find((item) => item.startsWith('language-'))?.slice('language-'.length);
          const componentName = authoredName as CatalogComponentName | undefined;
          if (componentName && componentName in catalogRegistry) {
            let data: unknown;
            try { data = parseYaml(codeNode.children?.map((child) => child.value ?? '').join('') ?? ''); }
            catch (error) {
              throw new Error(`${file.path ?? 'content.md'}:${node.position?.start?.line ?? 1}: YAML inválido no componente \`${authoredName}\`: ${error instanceof Error ? error.message : ''}`);
            }
            const definition = catalogRegistry[componentName];
            const validation = definition.schema.safeParse(data);
            if (!validation.success) {
              throw new Error(`${file.path ?? 'content.md'}:${node.position?.start?.line ?? 1}: propriedades inválidas no componente \`${authoredName}\`: ${validation.error.issues.map((issue) => issue.message).join('; ')}`);
            }
            const render = definition.render as (properties: unknown, resolver?: ImageResolver, locale?: EditorialLocale) => MarkdownNode;
            parent.children.splice(index, 1, render(validation.data, resolveImage, locale));
            continue;
          }
        }
        visit(node);
      }
    };
    visit(tree);
  };
}

function renderCodeBlocks(locale: EditorialLocale) {
  const supportedLanguages = new Set(['bash', 'css', 'diff', 'html', 'javascript', 'json', 'python', 'rust', 'sql', 'typescript', 'yaml']);
  return async (tree: MarkdownNode) => {
    const visit = async (parent: MarkdownNode): Promise<void> => {
      if (!parent.children) return;
      for (let index = 0; index < parent.children.length; index += 1) {
        const node = parent.children[index];
        const code = node.tagName === 'pre' ? node.children?.find((child) => child.tagName === 'code') : undefined;
        const classes = (code?.properties?.className as string[] | undefined) ?? [];
        const language = classes.find((item) => item.startsWith('language-'))?.slice('language-'.length);
        if (code && language && supportedLanguages.has(language)) {
          const source = code.children?.map((child) => child.value ?? '').join('') ?? '';
          const highlighted = await codeToHast(source, { lang: language, theme: 'github-dark' });
          const pre = highlighted.children.find((child) => child.type === 'element' && child.tagName === 'pre');
          if (pre) {
            parent.children.splice(index, 1, pre as unknown as MarkdownNode);
            continue;
          }
        }
        if (code && language === 'terminal') {
          const lines = (code.children?.map((child) => child.value ?? '').join('') ?? '').replace(/\n$/, '').split('\n');
          const terminalLines: MarkdownNode[] = [];
          let outputLines: string[] = [];
          const flushOutput = () => {
            if (outputLines.length) {
              terminalLines.push(h('pre', { className: ['terminal-output'] }, h('samp', outputLines.join('\n'))) as unknown as MarkdownNode);
              outputLines = [];
            }
          };
          for (const line of lines) {
            if (line.startsWith('$ ')) {
              flushOutput();
          terminalLines.push(h('div', { className: ['terminal-command'] }, [h('span', { ariaHidden: 'true' }, '$'), h('code', line.slice(2))]) as unknown as MarkdownNode);
            } else {
              outputLines.push(line);
            }
          }
          flushOutput();
          parent.children.splice(index, 1, h('div', { className: ['terminal'], role: 'group', ariaLabel: editorialMessages[locale].terminal.groupLabel }, terminalLines) as unknown as MarkdownNode);
          continue;
        }
        await visit(node);
      }
    };
    await visit(tree);
  };
}

function renderFiguresAndAlerts(resolveImage: ImageResolver, locale: EditorialLocale) {
  return (tree: MarkdownNode) => {
    const alertLabels = editorialMessages[locale].alerts;
    const visit = (parent: MarkdownNode): void => {
      if (!parent.children) return;
      for (let index = 0; index < parent.children.length; index += 1) {
        const node = parent.children[index];
        if (node.tagName === 'p' && node.children?.length === 1 && node.children[0].tagName === 'img' && node.children[0].properties?.title) {
          const image = node.children[0];
          const caption = String(image.properties?.title);
          if (typeof image.properties?.src === 'string') image.properties.src = resolveImage(image.properties.src);
          delete image.properties?.title;
          parent.children.splice(index, 1, h('figure', [image as never, h('figcaption', caption)]) as unknown as MarkdownNode);
          continue;
        }
        if (node.tagName === 'img' && typeof node.properties?.src === 'string') node.properties.src = resolveImage(node.properties.src);
        if (node.tagName === 'blockquote') {
          const firstParagraph = node.children?.find((child) => child.tagName === 'p');
          const prefix = firstParagraph?.children?.[0];
          const match = prefix?.value?.match(/^\[!(NOTE|TIP|IMPORTANT|WARNING|CAUTION)\]\s*/);
          if (match && firstParagraph && prefix) {
            prefix.value = prefix.value.slice(match[0].length);
            node.properties = { className: [`alert-${match[1].toLowerCase()}`], role: 'note' };
            node.children?.unshift(h('strong', { className: ['alert-label'] }, alertLabels[match[1]]) as unknown as MarkdownNode);
          }
        }
        visit(node);
      }
    };
    visit(tree);
  };
}

function resolveLinks(resolveLink?: (path: string) => string) {
  return (tree: MarkdownNode, file: SourceFile) => {
    if (!resolveLink) return;
    const visit = (node: MarkdownNode): void => {
      if (node.tagName === 'a' && typeof node.properties?.href === 'string' && node.properties.href.startsWith('.')) {
        try { node.properties.href = resolveLink(node.properties.href); }
        catch (error) {
          throw new Error(`${file.path ?? 'content.md'}: link relativo inválido: ${node.properties.href}. ${error instanceof Error ? error.message : ''}`);
        }
      }
      node.children?.forEach(visit);
    };
    visit(tree);
  };
}

export async function renderMarkdown(source: string, renderOptions: RenderOptions): Promise<string> {
  const filePath = renderOptions.filePath ?? 'content.md';
  const resolveImage = renderOptions.resolveImage ?? ((path: string) => path);
  const processor = unified()
    .use(remarkParse)
    .use(remarkGfm)
    .use(rejectRawHtml)
    .use(validateHeadingLevels)
    .use(remarkRehype, { allowDangerousHtml: false })
    .use(renderCatalogComponents, resolveImage, renderOptions.locale)
    .use(resolveLinks, renderOptions.resolveLink)
    .use(renderCodeBlocks, renderOptions.locale)
    .use(renderFiguresAndAlerts, resolveImage, renderOptions.locale)
    .use(rehypeStringify);
  const result = await processor.process({ value: source, path: filePath });
  return String(result);
}
