import { allEntries, contentEntries } from './content';

const collectionConfig = [
  { key: 'publications', id: 'publicacoes', label: 'Publicações', href: '/publicacoes/', available: true },
  { key: 'projects', id: 'projetos', label: 'Projetos', href: '/projetos/', available: true },
  { key: 'enterprises', id: 'empreendimentos', label: 'Empreendimentos', href: '/empreendimentos/', available: false },
  { key: 'resources', id: 'recursos', label: 'Recursos', href: '/recursos/', available: false },
] as const;

export const formatNavigation = collectionConfig
  .filter(({ key, available }) => available && contentEntries[key].length > 0)
  .map(({ id, label, href }) => ({ id, label, href }));

export const subjectNavigation = [...new Map(
  allEntries.flatMap((entry) => entry.subjects ?? []).map((subject) => [subject.slug, subject]),
).values()].map((subject) => ({
  label: subject.label,
  href: `/assuntos/${subject.slug}/`,
}));

const aboutConfig = [
  { label: 'Projeto luanmonteiro.com', entryId: 'projetos/luanmonteiro-com' },
  { label: 'Catálogo editorial', href: '/catalogo-editorial/' },
] as const;

export const aboutNavigation = aboutConfig.flatMap((item) => {
  if ('entryId' in item) {
    const entry = allEntries.find(({ id }) => id === item.entryId);
    if (!entry) throw new Error(`Item de navegação aponta para conteúdo inexistente: ${item.entryId}`);
    return [{ label: item.label, href: entry.href }];
  }
  return [{ label: item.label, href: item.href }];
});
