# Contrato da API

- **Status:** Aceito em 2026-12-03.
- **Partes:** site (widget de estrelas, páginas da newsletter — Codex) ↔ API (Grok) ↔ pipelines (Grok).
- **Implementação dos tipos e schemas:** `packages/contract-api/`.

---

## 1. Convenções

- Base: `https://luanmonteiro.com/api`, mesma origem do site. A viabilidade do roteamento será verificada pelo Grok ([P11](../adr/README.md)). Uma alternativa exigiria revisão deste contrato.
- JSON UTF-8, exceto onde indicado.
- Formato de erro:

```json
{ "erro": { "codigo": "entrada_invalida", "mensagem": "Texto em português." } }
```

| HTTP | `codigo` |
|---|---|
| 400 | `entrada_invalida` |
| 401 | `nao_autorizado` |
| 403 | `origem_invalida` |
| 404 | `nao_encontrado` |
| 409 | `conflito` |
| 410 | `expirado` |
| 413 | `entrada_muito_grande` |
| 429 | `limite_excedido` (com `Retry-After`) |
| 500 | `erro_interno` |

- **Endpoints públicos de escrita** exigem `Origin` da própria origem ou `Sec-Fetch-Site: same-origin`, e corpo de até 2 KB.
- **Endpoints internos** (`/api/interno/*`) exigem `Authorization: Bearer <token>`. O token é um segredo por ambiente, armazenado no Cloudflare e no GitHub Secrets.

---

## 2. Avaliações

### 2.1 Consultar

`GET /api/avaliacoes/{coleção}/{slug}`

```json
{ "conteudo": "publicacoes/otcc-001", "media": 4.3, "total": 12 }
```

- `media` é `null` quando `total` é 0. Uma casa decimal.
- `Cache-Control: public, max-age=60`.
- 404 se o conteúdo não existir ou não for avaliável.

### 2.2 Votar ou alterar o voto

`PUT /api/avaliacoes/{coleção}/{slug}`

```json
{ "nota": 4, "leitor": "<token>" }
```

- `nota`: inteiro de 1 a 5.
- `leitor`: 32 bytes aleatórios em base64url, gerados pelo navegador e guardados em armazenamento local.
- Operação idempotente: repetir substitui o voto anterior do mesmo leitor.
- Resposta 200 com o mesmo formato de 2.1.
- 404 se o conteúdo não existir ou não for avaliável. 429 se o limite for excedido.
- O widget guarda localmente a nota dada, para exibi-la ao leitor. A API não devolve o voto individual, preservando o cache da consulta.

**Limites (ajustáveis por configuração):** 10 votos por hash de IP por hora, somando todos os conteúdos.

---

## 3. Newsletter (público)

### 3.1 Inscrever

`POST /api/newsletter/inscricoes`

- Aceita `application/x-www-form-urlencoded` (formulário sem JavaScript) e JSON.
- Campos:
  - `email`
  - `consentimento`: versão do texto de consentimento exibido.
  - `site`: campo-armadilha, deve chegar vazio.
- Resposta:
  - Formulário: 303 para `/newsletter/verifique-seu-email`.
  - JSON: 202 sem corpo.
- **Mesma resposta** para e-mail novo, pendente, ativo ou suprimido. Nenhuma informação sobre a existência do endereço.
- Efeito:
  - Endereço novo: cria inscrição pendente e envia e-mail de confirmação.
  - Pendente dentro da janela: não reenvia.
  - Ativo: nada acontece.
  - Suprimido por descadastro: cria nova inscrição pendente e envia confirmação. A confirmação remove a supressão, pois o consentimento foi renovado.
  - Suprimido por devolução definitiva ou reclamação: nada acontece.
- **Limites:** 5 por hash de IP por hora. Por endereço, não há contador: a inscrição pendente (válida por 48 h) impede novo envio de confirmação.

### 3.2 Confirmar

`POST /api/newsletter/confirmacao` com `{ "token": "..." }`

- Respostas: 200 confirmado (ou já confirmado), 404 token inválido, 410 expirado.
- O link do e-mail aponta para a página estática `/newsletter/confirmar?token=...`. A página exibe um botão que envia o `POST`. Abrir o link sozinho não confirma nada, o que protege contra a abertura automática por filtros de e-mail.

### 3.3 Descadastrar

`POST /api/newsletter/descadastro?token=...`

- Aceita corpo vazio, JSON ou `List-Unsubscribe=One-Click` (RFC 8058).
- Idempotente. Resposta 200 em todos os casos válidos.
- Cada e-mail enviado inclui:
  - `List-Unsubscribe: <https://luanmonteiro.com/api/newsletter/descadastro?token=...>`
  - `List-Unsubscribe-Post: List-Unsubscribe=One-Click`
  - Link visível para `/newsletter/descadastrar?token=...` (página estática com botão).
- O token é um HMAC do identificador do inscrito com um segredo estável. Não precisa ser armazenado. Trocar o segredo invalida links antigos, por isso a troca deve ser rara e registrada.

---

## 4. Webhooks do provedor de e-mail

`POST /api/newsletter/webhooks/{provedor}`

- **Autenticação obrigatória, feita pelo adaptador do provedor:** verificação de assinatura ou do mecanismo nativo do provedor. Falha → 401.
- **Proteção contra repetição:** rejeita eventos com carimbo de tempo fora de uma tolerância de 5 minutos, quando o provedor o fornece. Ignora identificadores de evento já processados.
- Eventos tratados, após normalização:
  - `devolucao_definitiva` → supressão.
  - `reclamacao` → supressão.
  - Os demais são ignorados.
- Responde 2xx assim que o evento é registrado. Provedor desconhecido → 404.

---

## 5. Endpoints internos

### 5.1 Sincronizar conteúdos avaliáveis

`PUT /api/interno/conteudos`, chamado pelo pipeline do site após cada publicação em `main`:

```json
{
  "versao": "<sha do commit>",
  "conteudos": [
    { "id": "publicacoes/otcc-001", "avaliavel": true }
  ]
}
```

- Substitui o conjunto inteiro (idempotente).
- Conteúdos ausentes da lista ficam inativos: os votos são preservados, mas novos votos e consultas retornam 404.
- É o mecanismo de **validação da existência** do conteúdo avaliado. A API não consulta o site em tempo de execução.

### 5.2 Disparar edição da newsletter

`POST /api/interno/newsletter/envios`

```json
{
  "edicao": "2026-12-001",
  "assunto": "…",
  "html": "…",
  "texto": "…",
  "destino": "inscritos"
}
```

- `destino`:
  - `teste`: envia apenas ao endereço do autor configurado. Repetível. Não cria registro de envio.
  - `inscritos`: envio real.
- **Idempotência por `edicao`:**
  1. Primeira chamada: registra o envio com o hash do conteúdo, estado `em_andamento`, e processa um lote.
  2. Chamadas seguintes com o mesmo conteúdo: continuam do ponto em que pararam. Só enviam para inscritos ativos sem entrega registrada naquela edição.
  3. Após `concluido`: retorna o resumo sem enviar nada.
  4. Mesma `edicao` com conteúdo diferente: 409. Uma edição não muda depois de iniciada.
- Resposta:

```json
{ "edicao": "2026-12-001", "estado": "em_andamento", "enviados": 100, "pendentes": 37 }
```

- O fluxo manual do GitHub repete a chamada até `concluido`. Cada chamada processa um lote limitado, o que mantém cada execução dentro dos limites do Worker.
- Cada entrega é registrada **antes** da chamada ao provedor, com estado `enviando`, e atualizada depois. Uma entrega interrompida nesse intervalo é marcada para conferência, não reenviada automaticamente. Quando o adaptador suporta chave de idempotência nativa do provedor, usa `{edicao}:{inscrito}`, o que permite reenviar com segurança.

---

## 6. Retenção

| Registro | Retenção | Observação |
|---|---|---|
| Contadores de limite de taxa | Janela de até 1 h. Removidos na limpeza diária | Chave = hash do IP com sal diário derivado de segredo. Nada vincula dias diferentes |
| Inscrição pendente | 48 h | Removida na limpeza diária |
| Inscrito ativo | Enquanto inscrito | E-mail, estado, datas, versão do consentimento. Sem IP |
| Descadastro, devolução definitiva, reclamação | E-mail apagado imediatamente | Fica apenas o HMAC do e-mail na lista de supressão, por tempo indeterminado, para cumprir a oposição ao envio. A supressão por descadastro é removida se o titular se inscrever e confirmar de novo |
| Entregas por edição | 90 dias após a conclusão | Depois ficam apenas os totais do envio |
| Eventos de webhook processados | 30 dias | Apenas identificador e data |
| Avaliações | Indeterminada | Hash de token aleatório, sem vínculo com pessoa |
| Logs da API | Padrão da plataforma | Nunca contêm IP, e-mail ou tokens |

**Limpeza diária** por tarefa agendada (Cron Trigger), que chama uma função de domínio independente de plataforma. A base legal e as retenções constam na página `/privacidade`.

---

## 7. Modelo de dados (conceitual)

| Tabela | Campos principais | Chave / restrições |
|---|---|---|
| `conteudos` | id, avaliavel, ativo, versao, atualizado_em | PK id |
| `avaliacoes` | conteudo_id, leitor_hash, nota, criado_em, atualizado_em | PK (conteudo_id, leitor_hash); nota 1–5 |
| `limites` | chave, contagem, expira_em | PK chave |
| `inscritos` | id, email, estado (`pendente`/`ativo`), confirmacao_hash, confirmacao_expira_em, consentimento_versao, criado_em, confirmado_em | email único |
| `supressoes` | email_hmac, motivo, criado_em | PK email_hmac |
| `envios` | edicao, conteudo_hash, estado, total, enviados, criado_em, concluido_em | PK edicao |
| `entregas` | edicao, inscrito_id, estado, provedor_id, atualizado_em | PK (edicao, inscrito_id) |
| `eventos_webhook` | provedor, evento_id, recebido_em | PK (provedor, evento_id) |

SQL compatível com SQLite padrão. Migrações numeradas em `api/migrations/`.

---

## 8. Adaptadores

O domínio da API depende apenas destas interfaces:

| Interface | Operações | v1 |
|---|---|---|
| `ArmazenamentoAvaliacoes` | registrar voto; obter agregado | D1 |
| `CatalogoConteudos` | substituir conjunto; verificar se é avaliável | D1 |
| `LimitadorTaxa` | consumir (escopo, chave, limite, janela) → permitido ou não | D1 |
| `ArmazenamentoInscritos` | ciclo de vida da inscrição, supressão, envios e entregas | D1 |
| `EnviadorEmail` | enviar lote → resultado por mensagem; interpretar webhook → eventos normalizados ou falha de autenticação; capacidades (tamanho máximo de lote, idempotência nativa) | Escolhido por configuração |

**`EnviadorEmail`:**
- Selecionado pela variável `PROVEDOR_EMAIL`.
- Candidatos: serviço de envio de e-mail da Cloudflare, Amazon SES, Resend e Postmark. A escolha está pendente ([P02](../adr/README.md)).
- Até a decisão, a implementação ativa é **`registro`**: não envia nada e registra apenas metadados, sem endereço. Permite desenvolver e testar todo o ciclo.
- Trocar de provedor = novo adaptador + registros DNS. Domínio, rotas e dados não mudam.
