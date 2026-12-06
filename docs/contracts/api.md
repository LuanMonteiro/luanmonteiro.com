# Contrato da API

- **Status:** Aceito em 2026-12-03. Revisado em 2026-12-05: endpoints, campos, códigos, tabelas e interfaces em inglês; páginas públicas da newsletter em português. Esclarecido em 2026-12-05 para o sistema editorial (D28–D30): origem de `version` e de `contents` na sincronização, sem mudança de formato ([CHANGELOG](CHANGELOG.md)).
- **Partes:** site (widget de estrelas, páginas da newsletter — Codex) ↔ API (Grok) ↔ pipelines (Grok).
- **Implementação dos tipos e schemas:** `packages/contract-api/`.

---

## 1. Convenções

- Base: `https://luanmonteiro.com/api`, mesma origem do site. O roteamento com dois Workers está em [D25](../adr/README.md): o site é a origem pelo Custom Domain e a API usa a Route `luanmonteiro.com/api/*`. A confirmação ao vivo continua pendente da zona e da autorização de publicação. Uma alternativa exigiria revisão deste contrato.
- Endpoints, campos JSON (camelCase), códigos e valores enumerados (snake_case) em inglês.
- JSON UTF-8, exceto onde indicado.
- Formato de erro:

```json
{ "error": { "code": "invalid_input", "message": "Technical diagnostic in English." } }
```

- `error.message` é diagnóstico técnico, em inglês. **A interface nunca exibe `message`:** ela traduz `code` pelo dicionário de interface (`pt-BR`).

| HTTP | `code` |
|---|---|
| 400 | `invalid_input` |
| 401 | `unauthorized` |
| 403 | `invalid_origin` |
| 404 | `not_found` |
| 409 | `conflict` |
| 410 | `expired` |
| 413 | `payload_too_large` |
| 429 | `rate_limited` (com `Retry-After`) |
| 500 | `internal_error` |

- **Endpoints públicos de escrita** exigem `Origin` da própria origem ou `Sec-Fetch-Site: same-origin`, e corpo de até 2 KB.
- **Endpoints internos** (`/api/internal/*`) exigem `Authorization: Bearer <token>`. O token é um segredo por ambiente, armazenado no Cloudflare e no GitHub Secrets.
- `{collection}` usa as **chaves técnicas** do [contrato de conteúdo](content.md#2-coleções-e-mapa-de-rotas) (`publications`, `projects`, `business`, `pages`), nunca os segmentos públicos.

---

## 2. Avaliações

### 2.1 Consultar

`GET /api/ratings/{collection}/{slug}`

```json
{ "content": "publications/otcc-001", "average": 4.3, "total": 12 }
```

- `average` é `null` quando `total` é 0. Uma casa decimal.
- `Cache-Control: public, max-age=60`.
- 404 se o conteúdo não existir ou não for avaliável.

### 2.2 Votar ou alterar o voto

`PUT /api/ratings/{collection}/{slug}`

```json
{ "score": 4, "reader": "<token>" }
```

- `score`: inteiro de 1 a 5.
- `reader`: 32 bytes aleatórios em base64url, gerados pelo navegador e guardados em armazenamento local.
- Operação idempotente: repetir substitui o voto anterior do mesmo leitor.
- Resposta 200 com o mesmo formato de 2.1.
- 404 se o conteúdo não existir ou não for avaliável. 429 se o limite for excedido.
- O widget guarda localmente a nota dada, para exibi-la ao leitor. A API não devolve o voto individual, preservando o cache da consulta.

**Limites (ajustáveis por configuração):** 10 votos por hash de IP por hora, somando todos os conteúdos.

---

## 3. Newsletter (público)

### 3.1 Inscrever

`POST /api/newsletter/subscriptions`

- Aceita `application/x-www-form-urlencoded` (formulário sem JavaScript) e JSON.
- Campos:
  - `email`
  - `consent`: versão do texto de consentimento exibido.
  - `website`: campo-armadilha, deve chegar vazio.
- Resposta:
  - Formulário: 303 para a página pública `/newsletter/verifique-seu-email`.
  - JSON: 202 sem corpo.
- **Mesma resposta** para e-mail novo, pendente, ativo ou suprimido. Nenhuma informação sobre a existência do endereço.
- Efeito:
  - Endereço novo: cria inscrição `pending` e envia e-mail de confirmação.
  - `pending` dentro da janela: não reenvia.
  - `active`: nada acontece.
  - Suprimido por `unsubscribe`: cria nova inscrição `pending` e envia confirmação. A confirmação remove a supressão, pois o consentimento foi renovado.
  - Suprimido por `hard_bounce` ou `complaint`: nada acontece.
- **Limites:** 5 por hash de IP por hora. Por endereço, não há contador: a inscrição `pending` (válida por 48 h) impede novo envio de confirmação.

### 3.2 Confirmar

`POST /api/newsletter/confirmation` com `{ "token": "..." }`

- Respostas: 200 confirmado (ou já confirmado), 404 token inválido, 410 expirado.
- O link do e-mail aponta para a página pública `/newsletter/confirmar?token=...`. A página exibe um botão que envia o `POST`. Abrir o link sozinho não confirma nada, o que protege contra a abertura automática por filtros de e-mail.

### 3.3 Descadastrar

`POST /api/newsletter/unsubscribe?token=...`

- Aceita corpo vazio, JSON ou `List-Unsubscribe=One-Click` (RFC 8058).
- Idempotente. Resposta 200 em todos os casos válidos.
- Cada e-mail enviado inclui:
  - `List-Unsubscribe: <https://luanmonteiro.com/api/newsletter/unsubscribe?token=...>`
  - `List-Unsubscribe-Post: List-Unsubscribe=One-Click`
  - Link visível para a página pública `/newsletter/descadastrar?token=...` (página estática com botão).
- O token é um HMAC do identificador do inscrito com um segredo estável. Não precisa ser armazenado. Trocar o segredo invalida links antigos, por isso a troca deve ser rara e registrada.

### 3.4 E-mails transacionais

Assunto e corpo dos e-mails de confirmação vêm de modelos por idioma (`pt-BR` na v1), mantidos fora da lógica de domínio. Não há idioma por inscrito na v1.

---

## 4. Webhooks do provedor de e-mail

`POST /api/newsletter/webhooks/{provider}`

- **Autenticação obrigatória, feita pelo adaptador do provedor:** verificação de assinatura ou do mecanismo nativo do provedor. Falha → 401.
- **Proteção contra repetição:** rejeita eventos com carimbo de tempo fora de uma tolerância de 5 minutos, quando o provedor o fornece. Ignora identificadores de evento já processados.
- Eventos tratados, após normalização:
  - `hard_bounce` → supressão.
  - `complaint` → supressão.
  - Os demais são ignorados.
- Responde 2xx assim que o evento é registrado. Provedor desconhecido → 404.

---

## 5. Endpoints internos

### 5.1 Sincronizar conteúdos avaliáveis

`PUT /api/internal/content`, chamado pelo pipeline do site após cada publicação em `main`:

```json
{
  "version": "<commit sha>",
  "contents": [
    { "id": "publications/otcc-001", "rateable": true }
  ]
}
```

- `version` é a revisão do conteúdo (`contentRevision`, commit da fonte editorial), registrada pelo build ([contrato de conteúdo §15](content.md#15-revisão-e-reprodutibilidade)). O formato não muda.
- `contents` lista publicações, inclusive partes e etapas de séries, **somente publicados**. Sai do índice editorial único. Um rascunho nunca entra, e um conteúdo que volta a ser rascunho fica inativo, como qualquer ausente.
- Substitui o conjunto inteiro (idempotente).
- Conteúdos ausentes da lista ficam inativos: os votos são preservados, mas novos votos e consultas retornam 404.
- É o mecanismo de **validação da existência** do conteúdo avaliado. A API não consulta o site em tempo de execução.

### 5.2 Disparar edição da newsletter

`POST /api/internal/newsletter/sends`

```json
{
  "edition": "2026-12-001",
  "subject": "…",
  "html": "…",
  "text": "…",
  "audience": "subscribers"
}
```

- `audience`:
  - `test`: envia apenas ao endereço do autor configurado. Repetível. Não cria registro de envio.
  - `subscribers`: envio real.
- **Idempotência por `edition`:**
  1. Primeira chamada: registra o envio com o hash do conteúdo, `status` `in_progress`, e processa um lote.
  2. Chamadas seguintes com o mesmo conteúdo: continuam do ponto em que pararam. Só enviam para inscritos `active` sem entrega registrada naquela edição.
  3. Após `completed`: retorna o resumo sem enviar nada.
  4. Mesma `edition` com conteúdo diferente: 409. Uma edição não muda depois de iniciada.
- Resposta:

```json
{ "edition": "2026-12-001", "status": "in_progress", "sent": 100, "pending": 37 }
```

- O fluxo manual do GitHub repete a chamada até `completed`. Cada chamada processa um lote limitado, o que mantém cada execução dentro dos limites do Worker.
- Cada entrega é registrada **antes** da chamada ao provedor, com `status` `sending`, e atualizada depois (`sent` ou `failed`). Uma entrega interrompida nesse intervalo vai para `review` (conferência), sem reenvio automático. Quando o adaptador suporta chave de idempotência nativa do provedor, usa `{edition}:{subscriberId}`, o que permite reenviar com segurança.

---

## 6. Retenção

| Registro | Retenção | Observação |
|---|---|---|
| Contadores de limite de taxa (`rate_limits`) | Janela de até 1 h. Removidos na limpeza diária | Chave = hash do IP com sal diário derivado de segredo. Nada vincula dias diferentes |
| Inscrição `pending` | 48 h | Removida na limpeza diária |
| Inscrito `active` | Enquanto inscrito | E-mail, estado, datas, versão do consentimento. Sem IP |
| Descadastro, devolução definitiva, reclamação | E-mail apagado imediatamente | Fica apenas o HMAC do e-mail em `suppressions`, por tempo indeterminado, para cumprir a oposição ao envio. A supressão por `unsubscribe` é removida se o titular se inscrever e confirmar de novo |
| Entregas por edição (`deliveries`) | 90 dias após a conclusão | Depois ficam apenas os totais em `sends` |
| Eventos de webhook processados | 30 dias | Apenas identificador e data |
| Avaliações | Indeterminada | Hash de token aleatório, sem vínculo com pessoa |
| Logs da API | Padrão da plataforma | Nunca contêm IP, e-mail ou tokens |

**Limpeza diária** por tarefa agendada (Cron Trigger), que chama uma função de domínio independente de plataforma. A base legal e as retenções constam na página `/privacidade`.

---

## 7. Modelo de dados

| Tabela | Colunas principais | Chave / restrições |
|---|---|---|
| `contents` | `id`, `rateable`, `active`, `version`, `updated_at` | PK `id` |
| `ratings` | `content_id`, `reader_hash`, `score`, `created_at`, `updated_at` | PK (`content_id`, `reader_hash`); `score` 1–5 |
| `rate_limits` | `key`, `hits`, `expires_at` | PK `key` |
| `subscribers` | `id`, `email`, `status` (`pending` \| `active`), `confirmation_hash`, `confirmation_expires_at`, `consent_version`, `created_at`, `confirmed_at` | `email` único |
| `suppressions` | `email_hmac`, `reason` (`unsubscribe` \| `hard_bounce` \| `complaint`), `created_at` | PK `email_hmac` |
| `sends` | `edition`, `content_hash`, `status` (`in_progress` \| `completed`), `total`, `sent`, `created_at`, `completed_at` | PK `edition` |
| `deliveries` | `edition`, `subscriber_id`, `status` (`sending` \| `sent` \| `review` \| `failed`), `provider_id`, `updated_at` | PK (`edition`, `subscriber_id`) |
| `webhook_events` | `provider`, `event_id`, `received_at` | PK (`provider`, `event_id`) |

SQL compatível com SQLite padrão. Migrações numeradas em `api/migrations/`.

---

## 8. Adaptadores

O domínio da API depende apenas destas interfaces:

| Interface | Operações | v1 |
|---|---|---|
| `RatingStore` | registrar voto; obter agregado | D1 |
| `ContentCatalog` | substituir conjunto; verificar se é avaliável | D1 |
| `RateLimiter` | consumir (escopo, chave, limite, janela) → permitido ou não | D1 |
| `SubscriberStore` | ciclo de vida da inscrição, supressão, envios e entregas | D1 |
| `EmailSender` | enviar lote → resultado por mensagem; interpretar webhook → eventos normalizados ou falha de autenticação; capacidades (tamanho máximo de lote, idempotência nativa) | Escolhido por configuração |

**`EmailSender`:**
- Selecionado pela variável `EMAIL_PROVIDER`.
- Candidatos: serviço de envio de e-mail da Cloudflare, Amazon SES, Resend e Postmark. A escolha está pendente ([P02](../adr/README.md)).
- Até a decisão, a implementação ativa é **`log`**: não envia nada e registra apenas metadados, sem endereço. Permite desenvolver e testar todo o ciclo.
- Trocar de provedor = novo adaptador + registros DNS. Domínio, rotas e dados não mudam.
