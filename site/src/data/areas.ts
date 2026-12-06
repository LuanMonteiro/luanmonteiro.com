import { getEntry } from 'astro:content';
import { messages } from '../locales';

const fallbacks = {
  publications: messages.collectionDescriptions.publications,
  projects: messages.collectionDescriptions.projects,
  business: messages.collectionDescriptions.business,
  openSource: messages.openSource.description,
  subjects: messages.subjects.description,
} as const;

export type AreaPresentation = keyof typeof fallbacks;

export async function areaPresentation(area: AreaPresentation): Promise<string> {
  const config = await getEntry('editorialAreas', 'areas');
  const value = config?.data[area]?.trim();
  return value || fallbacks[area];
}
