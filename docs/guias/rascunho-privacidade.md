# Rascunho da política de privacidade (`/privacidade`)

> **Status:** rascunho técnico preparado no Marco 1 para revisão e aprovação do autor. A publicação da página `/privacidade` é obrigatória antes de ativar a newsletter ([`docs/arquitetura.md` §9](../arquitetura.md#9-dados-pessoais-e-segurança)). Os campos marcados com `[PENDENTE]` dependem de decisões em aberto em [`docs/adr/README.md`](../adr/README.md).
>
> **Nota sobre nomenclatura técnica:** o texto público da política de privacidade permanece em português brasileiro. Identificadores técnicos citados do contrato da API (como `leitor` e `pendente`) estão sujeitos à revisão contratual para inglês ([ver divergências](README.md#divergências-com-os-contratos-atuais)).

---

## 1. Visão geral

Este documento descreve como o site **luanmonteiro.com** trata dados relacionados às funcionalidades de **avaliações de conteúdo** e **newsletter**, conforme os limites definidos no [Contrato da API](../contratos/api.md).

A leitura do site estático e a busca interna (Pagefind) funcionam integralmente no navegador sem envio de dados pessoais a terceiros.

---

## 2. Avaliações de conteúdo

- **O que é coletado:** apenas a nota atribuída (inteiro de 1 a 5) associada a um identificador aleatório gerado pelo próprio navegador (`leitor`, 32 bytes aleatórios armazenados localmente no dispositivo) e transformado em hash no servidor.
- **Finalidade:** calcular a média e o total de votos exibidos publicamente e permitir que o leitor altere o próprio voto.
- **Limitação de taxa:** para proteção contra abuso, o endereço IP é processado em memória por meio de um hash com sal diário derivado de segredo, sem vínculo entre dias diferentes.
- **Retenção:**
  - Contadores de limite de taxa: janela de até 1 hora, removidos na limpeza diária automatizada.
  - Registros de avaliação (hash do token aleatório e nota): prazo indeterminado, sem vínculo com pessoa identificável.

---

## 3. Newsletter

### 3.1 Inscrição e confirmação
- **O que é coletado:** endereço de e-mail, versão do texto de consentimento exibido no formulário e datas de inscrição e confirmação. **Não armazenamos endereço IP** do inscrito.
- **Confirmação dupla:** toda inscrição permanece `pendente` por até **48 horas** e só é ativada após ação explícita na página de confirmação. Inscrições pendentes expiradas são removidas na limpeza diária.
- **Proteção contra abuso:** aplica-se limite de requisições por hash de IP com sal diário (janela de até 1 hora), descartado na limpeza diária.

### 3.2 Envio e provedor de e-mail
- **Operador de envio:** `[PENDENTE: definir provedor em P02 e remetente em P03]`.
- **Registros de entrega:** armazenamos o identificador de entrega e o estado do envio por edição para garantir entregas idempotentes e evitar envios duplicados. Esses registros por entrega são mantidos por **90 dias após a conclusão da edição**; após esse prazo, permanecem apenas os totais agregados do envio.
- **Webhooks de entrega:** eventos de devolução definitiva ou reclamação recebidos do provedor têm o identificador de evento retido por **30 dias** para proteção contra repetição.

### 3.3 Descadastro e supressão
- Todo e-mail enviado inclui cabeçalho de descadastro em um clique (`List-Unsubscribe-Post: List-Unsubscribe=One-Click`) e link visível para a página de descadastro.
- **Ao descadastrar, ou em caso de devolução definitiva ou reclamação:** o endereço de e-mail é **apagado imediatamente** da base de inscritos.
- **Lista de supressão:** mantém-se apenas um HMAC (assinatura criptográfica irreversível) do endereço de e-mail por tempo indeterminado, exclusivamente para honrar a oposição ao envio e evitar novos envios indesejados. Caso o titular se inscreva e confirme novamente após um descadastro voluntário, a supressão é removida mediante o novo consentimento.

---

## 4. Registros de sistema (logs)

Os logs da API seguem o padrão mínimo da plataforma de hospedagem e **nunca registram e-mail, endereço IP ou tokens de leitor**.

---

## 5. Contato e exercício de direitos

`[PENDENTE: informar canal de contato do controlador / autor após definição de P03 e P07]`.
