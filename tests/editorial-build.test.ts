import { afterAll, beforeAll, describe, expect, test } from 'bun:test';
import { execFileSync, spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('../', import.meta.url));
const fixture = path.join(root, 'tests', 'fixtures', 'editorial-build');
const dist = path.join(root, 'site', 'dist');
const bun = process.execPath;

function write(relative: string, contents: string) {
  const file = path.join(fixture, relative);
  mkdirSync(path.dirname(file), { recursive: true });
  writeFileSync(file, contents);
}

function commitFixture(message: string) {
  execFileSync('git', ['add', '-A'], { cwd: fixture });
  execFileSync('git', ['-c', 'user.name=Editorial Test', '-c', 'user.email=fixture', 'commit', '-m', message], { cwd: fixture, stdio: 'ignore' });
}

function build(): ReturnType<typeof spawnSync> {
  rmSync(dist, { recursive: true, force: true });
  return spawnSync(bun, ['run', '--filter', '@luanmonteiro/site', 'build'], {
    cwd: root,
    env: { ...process.env, NODE_ENV: 'production', CONTENT_DIR: path.relative(root, fixture), CONTENT_REVISION: '', APP_REVISION: '' },
    encoding: 'utf8',
    timeout: 180_000,
  });
}

describe('sistema editorial da Content Layer', () => {
  beforeAll(() => {
    rmSync(fixture, { recursive: true, force: true });
    mkdirSync(path.join(fixture, 'publications'), { recursive: true });
    execFileSync('git', ['init', '-q'], { cwd: fixture });
    execFileSync('git', ['config', 'user.name', 'Editorial Test'], { cwd: fixture });
    execFileSync('git', ['config', 'user.email', 'fixture'], { cwd: fixture });
    write('publications/so-um-arquivo.md', `---\ntitle: Uma publicação criada só com Markdown\n---\n\nEste primeiro parágrafo vira a descrição sem configuração adicional.\n`);
    write('publications/com-imagem/index.md', `---\ntitle: Publicação com imagem\ndescription: Exemplo para validar imagens e anexos locais.\ncover:\n  image: ./images/capa.svg\n  alt: Capa de teste com texto alternativo\ngallery:\n  - image: ./images/galeria.svg\n    alt: Imagem da galeria\n---\n\n![Imagem no corpo](./images/corpo.svg "Figura no corpo")\n\nConteúdo com [arquivo](./files/documento.txt) e [dados](./data/dados.json).\n`);
    write('publications/com-imagem/images/capa.svg', `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1200 630"><title>Capa de teste</title></svg>`);
    write('publications/com-imagem/images/galeria.svg', `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 600"><title>Galeria de teste</title></svg>`);
    write('publications/com-imagem/images/corpo.svg', `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 600"><title>Imagem do corpo</title></svg>`);
    write('publications/com-imagem/files/documento.txt', 'Anexo de teste.');
    write('publications/com-imagem/data/dados.json', '{"ok":true}');
    write('projects/projeto/index.md', `---\ntitle: Projeto relacionado\nrepository: https://github.com/example/projeto\n---\n\nApresentação do projeto.\n`);
    write('projects/ferramenta-aberta.md', `---\ntitle: Ferramenta aberta\nopenSource: true\nrepository: https://github.com/example/ferramenta\nlicense: MIT\n---\n\nFerramenta declarada como Open Source.\n`);
    write('publications/serie/index.md', `---\ntitle: Série de validação\nsubjects: [Astro, Editorial]\nrelated: [projects/projeto]\n---\n\nApresentação da série.\n`);
    write('publications/serie/primeira-parte/index.md', `---\ntitle: Primeira parte\norder: 1\ncover:\n  image: ./images/capa.svg\n  alt: Capa da parte aninhada\n---\n\nConteúdo da parte.\n`);
    write('publications/serie/primeira-parte/images/capa.svg', `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1200 630"><title>Capa aninhada</title></svg>`);
    write('publications/serie/primeira-parte/primeira-etapa.md', `---\ntitle: Primeira etapa\norder: 1\n---\n\nConteúdo da etapa.\n`);
    write('publications/rascunho/index.md', `---\ntitle: Rascunho invisível\ndraft: true\ncover:\n  image: ./images/capa.svg\n  alt: Capa de rascunho\n---\n\nEste rascunho nunca deve aparecer publicamente.\n`);
    write('publications/rascunho/images/capa.svg', `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1200 630"><title>Rascunho</title></svg>`);
    write('pages/contato.md', `---\ntitle: Contato\ndescription: Apresentação exclusiva da fixture de contato.\ndate: 2026-12-06\npurpose: contact\nchannels:\n  - label: Correio de exemplo\n    url: mailto:pessoa@example.com\n    group: direct\n  - label: Perfil de exemplo\n    url: https://example.com/perfil\n    group: distribution\n---\n\nApresentação exclusiva da fixture de contato.\n`);
    write('areas.yaml', `publications: Apresentação editorial das publicações.\nbusiness: Apresentação editorial de Business, sem limitar a negócios do autor.\nopenSource: Apresentação editorial de Open Source.\nsubjects: Apresentação editorial dos assuntos.\n`);
    commitFixture('fixture editorial válido');
  });

  afterAll(() => rmSync(fixture, { recursive: true, force: true }));

  test('Markdown mínimo, mídia, série, relação, assuntos, rascunhos e saídas', () => {
    const result = build();
    expect(result.status).toBe(0);
    expect(`${result.stdout}\n${result.stderr}`).not.toContain('does not exist or is empty');
    expect(`${result.stdout}\n${result.stderr}`).not.toContain('No files found matching');
    expect(readFileSync(path.join(dist, 'index.html'), 'utf8')).toContain('<link rel="canonical" href="https://luanmonteiro.com/"');
    expect(existsSync(path.join(dist, 'publicacoes', 'so-um-arquivo.html'))).toBe(true);
    expect(existsSync(path.join(dist, 'business', 'index.html'))).toBe(true);
    expect(existsSync(path.join(dist, 'empreendimentos', 'index.html'))).toBe(false);
    expect(existsSync(path.join(dist, 'recursos', 'index.html'))).toBe(false);
    const publicationsIndex = readFileSync(path.join(dist, 'publicacoes', 'index.html'), 'utf8');
    expect(publicationsIndex).toContain('Apresentação editorial das publicações.');
    const businessIndex = readFileSync(path.join(dist, 'business', 'index.html'), 'utf8');
    expect(businessIndex).toContain('Apresentação editorial de Business, sem limitar a negócios do autor.');
    expect(businessIndex).toContain('Ainda não há conteúdos publicados');
    expect(businessIndex).not.toContain('Empreendimentos');
    expect(readFileSync(path.join(dist, 'projetos', 'index.html'), 'utf8')).toContain('Iniciativas técnicas, pessoais ou experimentais, com ou sem finalidade comercial.');
    expect(readFileSync(path.join(dist, 'assuntos.html'), 'utf8')).toContain('Apresentação editorial dos assuntos.');
    expect(existsSync(path.join(dist, 'publicacoes', 'primeira-parte.html'))).toBe(true);
    expect(existsSync(path.join(dist, 'publicacoes', 'primeira-parte', 'images', 'capa.svg'))).toBe(true);
    expect(readFileSync(path.join(dist, 'publicacoes', 'primeira-parte.html'), 'utf8')).toContain('/publicacoes/primeira-parte/images/capa.svg');
    expect(existsSync(path.join(dist, 'publicacoes', 'primeira-etapa.html'))).toBe(true);
    expect(existsSync(path.join(dist, 'publicacoes', 'com-imagem', 'images', 'capa.svg'))).toBe(true);
    expect(existsSync(path.join(dist, 'publicacoes', 'com-imagem', 'images', 'galeria.svg'))).toBe(true);
    expect(existsSync(path.join(dist, 'publicacoes', 'com-imagem', 'images', 'corpo.svg'))).toBe(true);
    const withImage = readFileSync(path.join(dist, 'publicacoes', 'com-imagem.html'), 'utf8');
    expect(withImage).toContain('/publicacoes/com-imagem/images/capa.svg');
    expect(withImage).toContain('/publicacoes/com-imagem/images/galeria.svg');
    expect(withImage).toContain('/publicacoes/com-imagem/images/corpo.svg');
    expect(withImage).toContain('data-content="publications/com-imagem"');
    expect(withImage).toContain('data-rating-widget');
    expect(withImage).toContain('/publicacoes/com-imagem/arquivos/documento.txt');
    expect(withImage).toContain('/publicacoes/com-imagem/dados/dados.json');
    const publicationList = readFileSync(path.join(dist, 'publicacoes', 'index.html'), 'utf8');
    expect(publicationList).toContain('<img src="/publicacoes/com-imagem/images/capa.svg"');
    expect(existsSync(path.join(dist, 'publicacoes', 'rascunho.html'))).toBe(false);
    expect(existsSync(path.join(dist, 'publicacoes', 'rascunho', 'images', 'capa.svg'))).toBe(false);
    const page = readFileSync(path.join(dist, 'publicacoes', 'serie.html'), 'utf8');
    expect(page).toContain('Primeira parte');
    expect(page).toContain('Astro');
    expect(page).toContain('application/ld+json');
    expect(readFileSync(path.join(dist, 'projetos', 'projeto.html'), 'utf8')).toContain('Série de validação');
    const openSource = readFileSync(path.join(dist, 'open-source.html'), 'utf8');
    expect(openSource).toContain('Ferramenta aberta');
    expect(openSource).toContain('Apresentação editorial de Open Source.');
    expect(openSource).toContain('rel="canonical" href="https://luanmonteiro.com/open-source"');
    expect(openSource).not.toContain('Projeto relacionado');
    const openSourceEntry = readFileSync(path.join(dist, 'projetos', 'ferramenta-aberta.html'), 'utf8');
    expect(openSourceEntry).toContain('href="https://github.com/example/ferramenta"');
    expect(openSourceEntry).toContain('MIT');
    const home = readFileSync(path.join(dist, 'index.html'), 'utf8');
    expect(home).toContain('href="/business/"');
    expect(home).toContain('>Business</a>');
    expect(home).not.toContain('href="/empreendimentos/"');
    expect(home).not.toContain('>Empreendimentos<');
    expect(home).not.toContain('href="/recursos/"');
    expect(home).not.toContain('>Recursos<');
    expect(home).toContain('href="/sobre"');
    expect(home).toContain('>Assuntos</a>');
    expect(home).not.toContain('>Todos os assuntos</a>');
    expect(home).toContain('>Open Source</a>');
    expect(home).toContain('href="/open-source"');
    expect(home).toContain('>Sobre</summary>');
    expect(home).not.toContain('href="/assuntos/astro"');
    expect(existsSync(path.join(dist, 'publicacoes', 'serie', 'primeira-parte.html'))).toBe(false);
    expect(existsSync(path.join(dist, 'assuntos', 'astro.html'))).toBe(true);
    expect(readFileSync(path.join(dist, 'rss.xml'), 'utf8')).toContain('Primeira etapa');
    const sitemap = readFileSync(path.join(dist, 'sitemap.xml'), 'utf8');
    expect(sitemap).toContain('/publicacoes/primeira-etapa');
    expect(sitemap).toContain('https://luanmonteiro.com/contato');
    expect(sitemap).toContain('https://luanmonteiro.com/open-source');
    expect(sitemap).not.toContain('/search');
    expect(sitemap).not.toContain('/privacy');
    expect(sitemap).not.toContain('/publications/');
    expect(readFileSync(path.join(dist, 'rateable-content.json'), 'utf8')).not.toContain('rascunho');
    expect(readFileSync(path.join(dist, 'llms.txt'), 'utf8')).not.toContain('rascunho');
    expect(readFileSync(path.join(dist, 'build-info.json'), 'utf8')).toContain('contentRevision');
  }, 180_000);

  test('integrações de avaliação, newsletter e busca têm páginas públicas', () => {
    const search = readFileSync(path.join(dist, 'busca.html'), 'utf8');
    expect(search).toContain('rel="canonical" href="https://luanmonteiro.com/busca"');
    expect(existsSync(path.join(dist, 'search.html'))).toBe(false);
    expect(existsSync(path.join(dist, 'privacy.html'))).toBe(false);
    expect(search).toContain('data-search-root');
    expect(search).toContain('/pagefind/pagefind.js');
    expect(readFileSync(path.join(root, 'site', 'src', 'templates', 'search.astro'), 'utf8')).toContain('publicResultUrl');
    expect(readFileSync(path.join(root, 'site', 'src', 'templates', 'search.astro'), 'utf8')).toContain('30_000');
    expect(search).toContain('dataset.searchClient');
    expect(search).toContain('data-search-status');
    expect(search).not.toContain('Recursos');
    const about = readFileSync(path.join(dist, 'sobre.html'), 'utf8');
    expect(about).toContain('rel="canonical" href="https://luanmonteiro.com/sobre"');
    expect(about).toContain('<title>Sobre · luanmonteiro.com</title>');
    expect(about).toContain('<strong>MEU espaço na internet</strong>');
    expect(about).toContain('<strong>vai me dizer que nunca pensou nisso?</strong>');
    expect(about).toContain('href="/contato">canais disponibilizados</a>');
    expect(about).not.toContain('Sobre este espaço');
    const contact = readFileSync(path.join(dist, 'contato.html'), 'utf8');
    expect(contact).toContain('rel="canonical" href="https://luanmonteiro.com/contato"');
    expect(contact).toContain('name="description" content="Apresentação exclusiva da fixture de contato."');
    expect(contact).toContain('property="og:url" content="https://luanmonteiro.com/contato"');
    expect(contact).toContain('"@type":"ContactPage"');
    expect(contact).toContain('class="contact-group"');
    expect(contact).toContain('class="contact-group contact-group-distribution"');
    expect(contact).toContain('>Contato direto</h2>');
    expect(contact).toContain('>Plataformas de distribuição</h2>');
    expect(contact).toContain('href="mailto:pessoa@example.com"');
    expect(contact).toContain('href="https://example.com/perfil"');
    expect(contact).not.toContain('<form');
    expect(contact).not.toContain('data-rating-widget');
    const home = readFileSync(path.join(dist, 'index.html'), 'utf8');
    expect(home).toContain('href="/sobre"');
    expect(home).toContain('href="/contato"');
    expect(readFileSync(path.join(root, 'site/src/components/Header.astro'), 'utf8')).not.toContain('/contato');
    expect(readFileSync(path.join(root, 'site/src/data/public-routes.json'), 'utf8')).not.toContain('contato');
    expect(search).not.toContain('/@vite/client');
    expect(search).toContain('Pesquise em publicações, projetos e outros conteúdos públicos do site.');
    expect(search).not.toContain('value="ventures"');
    expect(search).not.toContain('value="business"');
    expect(readFileSync(path.join(dist, 'publicacoes', 'index.html'), 'utf8')).toContain('data-entry-no-results');
    expect(readFileSync(path.join(dist, 'favicon.svg'), 'utf8')).toContain('viewBox="0 0 64 64"');
    expect(readFileSync(path.join(root, 'site', 'src', 'components', 'RatingWidget.astro'), 'utf8')).toContain('AbortSignal.timeout(apiTimeout)');
    const newsletter = readFileSync(path.join(dist, 'newsletter.html'), 'utf8');
    expect(newsletter).toContain('rel="canonical" href="https://luanmonteiro.com/newsletter"');
    expect(newsletter).toContain('/api/newsletter/subscriptions');
    const checkEmail = readFileSync(path.join(dist, 'newsletter', 'verifique-seu-email.html'), 'utf8');
    expect(checkEmail).toContain('rel="canonical" href="https://luanmonteiro.com/newsletter/verifique-seu-email"');
    expect(checkEmail).toContain('O envio de e-mails ainda não está configurado');
    const confirm = readFileSync(path.join(dist, 'newsletter', 'confirmar.html'), 'utf8');
    expect(confirm).toContain('rel="canonical" href="https://luanmonteiro.com/newsletter/confirmar"');
    expect(confirm).toContain('/api/newsletter/confirmation');
    const unsubscribe = readFileSync(path.join(dist, 'newsletter', 'descadastrar.html'), 'utf8');
    expect(unsubscribe).toContain('rel="canonical" href="https://luanmonteiro.com/newsletter/descadastrar"');
    expect(unsubscribe).toContain('/api/newsletter/unsubscribe');
    expect(readFileSync(path.join(dist, 'privacidade.html'), 'utf8')).toContain('rel="canonical" href="https://luanmonteiro.com/privacidade"');
  });

  test('área Open Source permanece disponível sem registros classificados', () => {
    const resourcePath = path.join(fixture, 'projects', 'ferramenta-aberta.md');
    writeFileSync(resourcePath, `---\ntitle: Ferramenta sem classificação\nrepository: https://github.com/example/ferramenta\n---\n\nA URL do repositório não classifica o conteúdo automaticamente.\n`);
    const result = build();
    expect(result.status).toBe(0);
    expect(existsSync(path.join(dist, 'open-source.html'))).toBe(true);
    const openSource = readFileSync(path.join(dist, 'open-source.html'), 'utf8');
    expect(openSource).toContain('Ainda não há conteúdos Open Source publicados');
    expect(openSource).toContain('Apresentação editorial de Open Source.');
    expect(openSource).not.toContain('Ferramenta sem classificação');
  }, 180_000);

  test('Pagefind indexa a saída editorial gerada', () => {
    const result = spawnSync(path.join(root, 'site', 'node_modules', '.bin', 'pagefind'), ['--site', 'dist'], { cwd: path.join(root, 'site'), encoding: 'utf8', timeout: 60_000 });
    expect(result.status).toBe(0);
    expect(existsSync(path.join(dist, 'pagefind', 'pagefind.js'))).toBe(true);
    expect(existsSync(path.join(dist, 'pagefind', 'pagefind-entry.json'))).toBe(true);
    const fragments = readdirSync(path.join(dist, 'pagefind', 'fragment'), { recursive: true }).filter((file) => typeof file === 'string');
    const indexedText = fragments.map((file) => readFileSync(path.join(dist, 'pagefind', 'fragment', file), 'utf8')).join('\n');
    expect(indexedText).not.toContain('Rascunho invisível');
    expect(indexedText).not.toContain('Componente de conteúdo usados para apresentar');
  }, 60_000);

  test('duas páginas de contato publicadas falham o build', () => {
    write('pages/outro-contato.md', `---\ntitle: Outro contato\npurpose: contact\ndate: 2026-12-06\n---\n\nSegunda página de contato.\n`);
    const result = build();
    expect(result.status).not.toBe(0);
    expect(`${result.stdout}\n${result.stderr}`).toContain('purpose contact');
    rmSync(path.join(fixture, 'pages', 'outro-contato.md'));
  }, 180_000);

  test('referências inválidas e IDs duplicados falham o build', () => {
    write('publications/referencia-invalida.md', `---\ntitle: Referência inválida\ndate: 2026-12-05\nrelated: [projects/inexistente]\n---\n\nDescrição.\n`);
    commitFixture('fixture de referência inválida');
    const invalidReference = build();
    expect(invalidReference.status).not.toBe(0);
    expect(`${invalidReference.stdout}\n${invalidReference.stderr}`).toContain('Referência inválida');
    rmSync(path.join(fixture, 'publications', 'referencia-invalida.md'));
    write('publications/duplicado.md', `---\ntitle: Primeiro slug\ndate: 2026-12-05\n---\n\nTexto.\n`);
    write('publications/duplicado/index.md', `---\ntitle: Segundo slug\ndate: 2026-12-05\n---\n\nTexto.\n`);
    commitFixture('fixture de IDs duplicados');
    const duplicateId = build();
    expect(duplicateId.status).not.toBe(0);
    expect(`${duplicateId.stdout}\n${duplicateId.stderr}`).toContain('duplicado');
  }, 360_000);
});
