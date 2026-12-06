import { describe, expect, test } from "bun:test";
import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import {
  CONFIRM_PAGE_PATH,
  DEFAULT_LOCALE,
  EMAIL_CHECK_PATH,
  UNSUBSCRIBE_PAGE_PATH,
} from "@luanmonteiro/contract-api";
import publicRoutes from "../site/src/data/public-routes.json" with { type: "json" };

const root = fileURLToPath(new URL("../", import.meta.url));

const allowedPageFiles = new Set([
  "site/src/pages/[...path].astro",
  "site/src/pages/[collection]/index.astro",
  "site/src/pages/build-info.json.ts",
  "site/src/pages/index.astro",
  "site/src/pages/llms.txt.ts",
  "site/src/pages/rateable-content.json.ts",
  "site/src/pages/rss.xml.ts",
  "site/src/pages/sitemap-index.xml.ts",
  "site/src/pages/sitemap.xml.ts",
]);

const forbiddenSegments = new Set([
  "conteudo",
  "publicacoes",
  "projetos",
  "empreendimentos",
  "paginas",
  "pacotes",
  "componentes",
  "dominio",
  "adaptadores",
  "rotas",
  "plataforma",
  "contratos",
  "planejamento",
  "operacao",
  "guias",
  "avaliacoes",
  "linha-do-tempo",
  "metricas",
  "referencias",
  "figura",
  "catalogo-editorial",
  "busca",
  "privacidade",
  "confirmar",
  "descadastrar",
  "verifique-seu-email",
  "assuntos",
  "0001_inicial",
  "verificar-fronteiras",
]);

const forbiddenIdentifiers = [
  "publicacoes",
  "projetos",
  "empreendimentos",
  "paginas",
  "conteudo",
  "conteudos",
  "avaliacao",
  "avaliacoes",
  "avaliavel",
  "imagem_alt",
  "descricao_longa",
  "linha-do-tempo",
  "ArmazenamentoAvaliacoes",
  "CatalogoConteudos",
  "LimitadorTaxa",
  "ArmazenamentoInscritos",
  "EnviadorEmail",
  "PROVEDOR_EMAIL",
  "entrada_invalida",
  "nao_autorizado",
  "origem_invalida",
  "nao_encontrado",
  "entrada_muito_grande",
  "limite_excedido",
  "erro_interno",
  "inscricoes",
  "confirmacao",
  "descadastro",
  "imagem",
  "legenda",
  "credito",
  "largura",
  "rotulo",
  "rascunho",
  "empreendimento",
  "figura",
  "metricas",
  "referencias",
  "colunas",
  "secao",
  "comparativo",
  "grafico",
  "diagrama",
  "galeria",
  "titulo",
  "descricao",
  "tecnico",
  "introducao",
  "destaques",
];

const codeExtensions = new Set([".ts", ".tsx", ".js", ".mjs", ".astro", ".sql", ".json", ".jsonc"]);

function trackedFiles(): string[] {
  const listed = execFileSync("git", ["ls-files", "-c", "-o", "--exclude-standard", "-z"], { cwd: root, encoding: "utf8" });
  const deleted = new Set(execFileSync("git", ["ls-files", "-d", "-z"], { cwd: root, encoding: "utf8" }).split("\0").filter(Boolean));
  return listed.split("\0").filter((file) => file && !deleted.has(file));
}

function bareName(segment: string): string {
  return segment.replace(/\.[^.]+$/, "");
}

function stripLiterals(source: string): string {
  return source
    .replace(/\/\*[\s\S]*?\*\//g, " ")
    .replace(/<!--[\s\S]*?-->/g, " ")
    .replace(/(^|[^:\\])\/\/.*$/gm, "$1")
    .replace(/`(?:\\[\s\S]|[^`\\])*`/g, '""')
    .replace(/'(?:\\.|[^'\\])*'/g, '""')
    .replace(/"(?:\\.|[^"\\])*"/g, '""');
}

describe("nomenclatura técnica", () => {
  test("o mapa de rotas é a única fonte dos caminhos públicos da newsletter", () => {
    const system = publicRoutes[DEFAULT_LOCALE].system;
    expect(Object.keys(publicRoutes)).toEqual([DEFAULT_LOCALE]);
    expect(`/${system.newsletterCheckEmail}`).toBe(EMAIL_CHECK_PATH);
    expect(`/${system.newsletterConfirm}`).toBe(CONFIRM_PAGE_PATH);
    expect(`/${system.newsletterUnsubscribe}`).toBe(UNSUBSCRIBE_PAGE_PATH);
    expect(system.search).toBe("busca");
    expect(system.privacy).toBe("privacidade");
    expect(system.about).toBe("sobre");
    expect(system.editorialCatalog).toBe("catalogo-editorial");
    expect(system.subjects).toBe("assuntos");
    expect(system.openSource).toBe("open-source");
  });

  test("arquivos versionados não reintroduzem nomes técnicos antigos", () => {
    const identifier = new RegExp(`\\b(?:${forbiddenIdentifiers.join("|")})\\b`);
    const pathFailures: string[] = [];
    const identifierFailures: string[] = [];
    for (const file of trackedFiles()) {
      if (file.startsWith("docs/planning/")) continue;
      if (file.startsWith("site/src/pages/") && !allowedPageFiles.has(file)) pathFailures.push(file);
      for (const segment of file.split("/")) {
        if (forbiddenSegments.has(segment) || forbiddenSegments.has(bareName(segment))) pathFailures.push(file);
      }
      if (!codeExtensions.has(path.extname(file)) || file.startsWith("docs/")) continue;
      const source = stripLiterals(readFileSync(path.join(root, file), "utf8"));
      if (identifier.test(source)) identifierFailures.push(file);
    }
    expect(pathFailures).toEqual([]);
    expect(identifierFailures).toEqual([]);
  });
});
