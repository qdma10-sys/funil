# Templates da Meta — follow-ups de 1, 3 e 7 dias

Fora da janela de 24 horas (quando o cliente não fala com você há mais de
24h), o WhatsApp oficial só entrega **template aprovado pela Meta**.
Estes são os 3 templates do funil, prontos para cadastrar. Depois de
aprovados, o sistema dispara sozinho: é só preencher os nomes no `.env`.

## Como cadastrar (uma vez só, ~10 minutos)

1. Acesse o **Gerenciador do WhatsApp** (Meta Business Suite → Todas as
   ferramentas → Gerenciador do WhatsApp) ou developers.facebook.com →
   seu app → WhatsApp → **Message Templates**.
2. Clique em **Criar template** e cadastre um por um, com os campos
   exatos abaixo (nome, categoria, idioma, corpo, rodapé e botões).
3. Em "exemplo da variável" `{{1}}`, coloque um nome qualquer, ex.: `Carlos`.
4. Envie para análise. A Meta costuma aprovar em minutos a até 24h.
5. Com os 3 aprovados, preencha no `.env` e reinicie o sistema:

```bash
TEMPLATE_LANGUAGE=pt_BR
TEMPLATE_FOLLOWUP_1=dma10_followup_1dia
TEMPLATE_FOLLOWUP_3=dma10_followup_3dias
TEMPLATE_FOLLOWUP_7=dma10_followup_7dias
```

A partir daí, follow-up fora da janela de 24h sai pelo template
automaticamente. Follow-ups que já estavam como "aguardando template"
no painel são enviados na próxima rodada (a cada 5 minutos).

> **Categoria: Marketing.** Follow-up de venda é promocional, então
> cadastre como Marketing mesmo. Cadastrar como "Utilidade" para pagar
> menos faz a Meta reclassificar ou rejeitar. Template de marketing é
> cobrado por mensagem entregue (confira a tabela atual da Meta) e só
> deve ir para quem já conversou com você — que é exatamente o caso
> aqui: o lead chamou primeiro, e quem responder **PARAR** sai da lista
> (o sistema já respeita o opt-out).

---

## Template 1 — follow-up de 1 dia

- **Nome:** `dma10_followup_1dia`
- **Categoria:** Marketing
- **Idioma:** Português (BR) — `pt_BR`
- **Corpo:**

```
Oi, {{1}}! Passando para saber: conseguiu dar uma olhada nos planos do DMA10 Fit?

Se ficou alguma dúvida sobre alunos, treinos ou pagamentos, é só chamar aqui que eu te ajudo.
```

- **Rodapé:** `Responda PARAR para não receber mais mensagens`
- **Botões:**
  - Visitar site — texto `Ver planos` — URL `https://fit.dma10.com.br/checkout`
  - Resposta rápida — texto `Falar com atendente`

## Template 2 — follow-up de 3 dias

- **Nome:** `dma10_followup_3dias`
- **Categoria:** Marketing
- **Idioma:** Português (BR) — `pt_BR`
- **Corpo:**

```
Oi, {{1}}! Só reforçando: com o DMA10 Fit você organiza alunos, treinos com IA, acompanhamento e pagamentos em um só lugar, a partir de R$ 49/mês.

Quer que eu te ajude a escolher o plano ideal para o seu momento?
```

- **Rodapé:** `Responda PARAR para não receber mais mensagens`
- **Botões:**
  - Visitar site — texto `Ver planos` — URL `https://fit.dma10.com.br/checkout`
  - Resposta rápida — texto `Falar com atendente`

## Template 3 — follow-up de 7 dias

- **Nome:** `dma10_followup_7dias`
- **Categoria:** Marketing
- **Idioma:** Português (BR) — `pt_BR`
- **Corpo:**

```
Oi, {{1}}! Última passada por aqui para não te incomodar.

Quando quiser organizar sua gestão de personal em um só lugar, o DMA10 Fit está aqui. É só chamar. Sucesso nos treinos!
```

- **Rodapé:** `Responda PARAR para não receber mais mensagens`
- **Botões:**
  - Visitar site — texto `Conhecer o DMA10 Fit` — URL `https://fit.dma10.com.br`
  - Resposta rápida — texto `Falar com atendente`

---

## Alternativa: criar pela API

Se preferir, crie os templates com uma chamada para a sua conta
WhatsApp Business (troque `SEU_WABA_ID` e o token). Exemplo do
template de 1 dia; os outros dois seguem o mesmo formato:

```bash
curl -X POST "https://graph.facebook.com/v21.0/SEU_WABA_ID/message_templates" \
  -H "Authorization: Bearer SEU_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "name": "dma10_followup_1dia",
    "language": "pt_BR",
    "category": "MARKETING",
    "components": [
      { "type": "BODY",
        "text": "Oi, {{1}}! Passando para saber: conseguiu dar uma olhada nos planos do DMA10 Fit?\n\nSe ficou alguma dúvida sobre alunos, treinos ou pagamentos, é só chamar aqui que eu te ajudo.",
        "example": { "body_text": [["Carlos"]] } },
      { "type": "FOOTER", "text": "Responda PARAR para não receber mais mensagens" },
      { "type": "BUTTONS", "buttons": [
        { "type": "URL", "text": "Ver planos", "url": "https://fit.dma10.com.br/checkout" },
        { "type": "QUICK_REPLY", "text": "Falar com atendente" }
      ] }
    ]
  }'
```

## Como o sistema usa

- `{{1}}` é preenchido automaticamente com o primeiro nome do lead
  (ou "personal", se o nome não veio).
- Se o lead tocar em **Falar com atendente**, a conversa cai na
  categoria "Aguardando humano" e o robô pausa — igual ao resto do funil.
- Se responder **PARAR**, o opt-out cancela os próximos follow-ups.
- Sem os nomes no `.env`, nada muda: o follow-up fora da janela fica
  marcado como "aguardando template" no painel, sem enviar texto livre.
