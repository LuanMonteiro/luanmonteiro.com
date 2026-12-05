export type LinkClass = "ignored" | "external";

const EXTENSION = /\.[a-z0-9]+$/i;

export function pathCandidates(pathname: string): readonly string[] | LinkClass {
  const withoutFragment = pathname.split("#")[0] ?? "";
  const withoutQuery = withoutFragment.split("?")[0] ?? "";
  if (withoutQuery === "" || withoutQuery.startsWith("#")) return "ignored";
  if (/^(?:mailto:|tel:|javascript:)/i.test(withoutQuery)) return "ignored";
  if (withoutQuery.startsWith("//")) return "external";
  if (/^[a-z][a-z0-9+.-]*:/i.test(withoutQuery)) return "external";
  if (!withoutQuery.startsWith("/")) return "ignored";
  if (withoutQuery === "/api" || withoutQuery.startsWith("/api/")) return "ignored";

  const withSlash = withoutQuery.endsWith("/");
  const clean = withoutQuery.replace(/^\/+|\/+$/g, "");
  if (clean === "") return ["index.html"];
  if (EXTENSION.test(clean)) return [clean];
  if (withSlash) return [`${clean}/index.html`];
  return [`${clean}.html`, `${clean}/index.html`];
}

export function linkMatches(href: string, exists: (pathname: string) => boolean): boolean {
  const candidates = pathCandidates(href);
  if (candidates === "ignored" || candidates === "external") return true;
  return candidates.some((candidate) => exists(candidate));
}

const ATTRIBUTE = /\s(?:href|src)\s*=\s*(?:"([^"]*)"|'([^']*)')/gi;

export function htmlHrefs(html: string): string[] {
  const hrefs: string[] = [];
  for (const match of html.matchAll(ATTRIBUTE)) {
    const href = match[1] ?? match[2] ?? "";
    if (href) hrefs.push(href);
  }
  return hrefs;
}

export interface BrokenLink {
  file: string;
  href: string;
}

export function brokenLinks(
  files: readonly { path: string; html: string }[],
  exists: (pathname: string) => boolean,
): BrokenLink[] {
  const broken: BrokenLink[] = [];
  for (const file of files) {
    for (const href of htmlHrefs(file.html)) {
      if (externalHref(href)) continue;
      const absolute = href.startsWith("/") ? href : resolveRelative(file.path, href);
      if (!linkMatches(absolute, exists)) broken.push({ file: file.path, href });
    }
  }
  return broken;
}

function externalHref(href: string): boolean {
  const withoutQuery = (href.split("#")[0] ?? "").split("?")[0] ?? "";
  if (withoutQuery === "" || withoutQuery.startsWith("#")) return true;
  if (/^(?:mailto:|tel:|javascript:)/i.test(withoutQuery)) return true;
  if (withoutQuery.startsWith("//")) return true;
  return /^[a-z][a-z0-9+.-]*:/i.test(withoutQuery);
}

function resolveRelative(file: string, href: string): string {
  const base = file.split("/").slice(0, -1);
  const parts = [...base];
  for (const part of href.split("/")) {
    if (part === "" || part === ".") continue;
    if (part === "..") parts.pop();
    else parts.push(part);
  }
  return `/${parts.join("/")}`;
}
