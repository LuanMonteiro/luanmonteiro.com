export const editorialMessages = {
  'pt-BR': {
    figure: {
      credit: 'Crédito',
      detailedDescription: 'Descrição detalhada',
    },
    terminal: {
      groupLabel: 'Exemplo de terminal',
    },
    alerts: {
      NOTE: 'Observação',
      TIP: 'Sugestão',
      IMPORTANT: 'Importante',
      WARNING: 'Atenção',
      CAUTION: 'Cuidado',
    },
  },
} as const;

export type EditorialLocale = keyof typeof editorialMessages;
