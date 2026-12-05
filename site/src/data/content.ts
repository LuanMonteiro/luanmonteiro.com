export type ContentImage = {
  src: string;
  alt: string;
  ratio: 'landscape' | 'square' | 'portrait';
  caption?: string;
  credit?: string;
  illustrative?: boolean;
};

export type ContentEntry = {
  id: string;
  title: string;
  collection: string;
  href: string;
  description: string;
  date?: string;
  status?: string;
  cover?: ContentImage;
  gallery?: ContentImage[];
  repositoryUrl?: string;
  projectRefs?: string[];
  subjects?: Array<{ slug: string; label: string }>;
};

export const contentEntries = {
  publications: [
    {
      id: 'publicacoes/otcc-001',
      title: 'Investigação técnica OTCC 001',
      collection: 'Investigação técnica',
      href: '/publicacoes/otcc-001/',
      description: 'A página editorial está pronta para receber o texto e os registros da investigação.',
      date: 'Data não informada',
      status: 'Conteúdo ilustrativo',
      projectRefs: ['projetos/operon-task-community-edition'],
      cover: {
        src: '/images/otcc-cover.svg',
        alt: 'Capa gráfica ilustrativa para a investigação OTCC 001; não contém resultados técnicos.',
        ratio: 'landscape',
        illustrative: true,
      },
    },
  ] satisfies ContentEntry[],
  projects: [
    {
      id: 'projetos/operon-task-community-edition',
      title: 'Operon Task CE',
      collection: 'Projeto',
      href: '/projetos/operon-task-community-edition/',
      description: 'Página de apresentação preparada para receber a descrição e os materiais do projeto.',
      date: 'Situação não informada',
      status: 'Descrição pendente',
      cover: {
        src: '/images/operon-cover.svg',
        alt: 'Capa gráfica demonstrativa; não representa uma captura ou funcionalidade do Operon Task CE.',
        ratio: 'landscape',
        illustrative: true,
      },
    },
    {
      id: 'projetos/luanmonteiro-com',
      title: 'luanmonteiro.com',
      collection: 'Projeto do site',
      href: '/projetos/luanmonteiro-com/',
      description: 'Projeto para documentar publicamente a arquitetura, a construção e a evolução deste site.',
      status: 'Documentação em evolução',
      repositoryUrl: 'https://github.com/LuanMonteiro/luanmonteiro.com',
    },
  ] satisfies ContentEntry[],
  enterprises: [] satisfies ContentEntry[],
  resources: [] satisfies ContentEntry[],
};

export const allEntries: ContentEntry[] = Object.values(contentEntries).flat();
