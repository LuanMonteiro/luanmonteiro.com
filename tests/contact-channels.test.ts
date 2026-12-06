import { describe, expect, test } from 'bun:test';
import { pageSchema } from '../packages/editorial/src/content-schema';

const contact = { title: 'Contato', description: 'Texto de apresentação.', purpose: 'contact' as const };

describe('canais de contato', () => {
  test('aceita http, https e mailto nos grupos previstos', () => {
    const parsed = pageSchema.parse({
      ...contact,
      channels: [
        { label: 'E-mail', url: 'mailto:pessoa@example.com', group: 'direct' },
        { label: 'Site', url: 'https://example.com/perfil', group: 'distribution' },
        { label: 'Espelho', url: 'http://example.com/perfil', group: 'direct' },
      ],
    });
    expect(parsed.channels).toHaveLength(3);
  });

  test('aceita página de contato sem canais', () => {
    expect(pageSchema.parse({ title: 'Contato', purpose: 'contact' }).channels).toBeUndefined();
  });

  test('rejeita URL fora de http, https e mailto', () => {
    expect(pageSchema.safeParse({
      ...contact,
      channels: [{ label: 'Script', url: 'javascript:alert(1)', group: 'direct' }],
    }).success).toBe(false);
    expect(pageSchema.safeParse({
      ...contact,
      channels: [{ label: 'E-mail', url: 'mailto:', group: 'direct' }],
    }).success).toBe(false);
  });

  test('rejeita channels sem purpose contact', () => {
    const result = pageSchema.safeParse({
      title: 'Página',
      channels: [{ label: 'Site', url: 'https://example.com', group: 'direct' }],
    });
    expect(result.success).toBe(false);
  });
});
