import { getEntry } from 'astro:content';
import { loadEditorialIndex } from './editorial';
import { collectionUrl, contentCollectionKeys, defaultLocale, publicRoutes, systemPath } from './routes';
import { messages } from '../locales';

export async function loadNavigation() {
  const { byId, entries } = await loadEditorialIndex();
  const config = await getEntry('editorialNavigation', 'navigation');
  const collections = contentCollectionKeys.map((key) => ({
    id: publicRoutes[defaultLocale].collections[key], label: messages.collections[key], href: collectionUrl(key),
  }));
  const configuredAbout: { ref: string; label?: string }[] = config?.data.about ?? [];
  const aboutNavigation: { label: string; href: string }[] = [
    { label: messages.about.title, href: systemPath('about') },
  ];
  aboutNavigation.push(...configuredAbout.flatMap(({ ref, label }) => {
    const entry = byId.get(ref);
    if (!entry) throw new Error(`Item de navegação aponta para conteúdo inexistente: ${ref}`);
    return entry.draft ? [] : [{ label: label ?? entry.title, href: entry.href }];
  }));
  aboutNavigation.push({ label: messages.labels.editorialCatalog, href: `/${publicRoutes[defaultLocale].system.editorialCatalog}` });
  const contact = entries.find((entry) => entry.purpose === 'contact' && !entry.draft)
    ?? (import.meta.env.DEV ? entries.find((entry) => entry.purpose === 'contact') : undefined);
  return { collections, aboutNavigation, contact };
}
