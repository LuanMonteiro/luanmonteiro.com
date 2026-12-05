import { allEntries, contentEntries } from './content';
import { collectionUrl, defaultLocale, publicRoutes } from './routes';
import { messages } from '../locales';

const collectionKeys = ['publications', 'projects', 'ventures', 'resources'] as const;

export const formatNavigation = collectionKeys
  .filter((key) => contentEntries[key].length > 0)
  .map((key) => ({
    id: publicRoutes[defaultLocale].collections[key],
    label: messages.collections[key],
    href: collectionUrl(key),
  }));

export const subjectNavigation = [...new Map(
  allEntries.flatMap((entry) => entry.subjects ?? []).map((subject) => [subject.slug, subject]),
).values()].map((subject) => ({
  label: subject.label,
  href: `/${publicRoutes[defaultLocale].system.subjects}/${subject.slug}`,
}));

const aboutConfig = [
  { label: messages.labels.aboutProject, entryId: 'projects/luanmonteiro-com' },
  { label: messages.labels.editorialCatalog, href: `/${publicRoutes[defaultLocale].system.editorialCatalog}` },
] as const;

export const aboutNavigation: { label: string; href: string }[] = [];
for (const item of aboutConfig) {
  if ('entryId' in item) {
    const entry = allEntries.find(({ id }) => id === item.entryId);
    if (!entry) throw new Error(`Item de navegação aponta para conteúdo inexistente: ${item.entryId}`);
    aboutNavigation.push({ label: item.label, href: entry.href });
  } else {
    aboutNavigation.push({ label: item.label, href: item.href });
  }
}
