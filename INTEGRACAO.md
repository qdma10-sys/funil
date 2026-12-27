# Integração — API REST do Funil WhatsApp DMA10 Fit

Base: a URL onde o sistema está rodando (ex.: `https://atendimento.seudominio.com`).

**Autenticação:** envie o token definido em `API_TOKEN` no `.env`, no cabeçalho
`x-api-token: SEU_TOKEN` (ou `Authorization: Bearer SEU_TOKEN`).
O painel admin usa a mesma API com cookie de sessão após o login.

## Endpoints

### `GET /` — health check (sem autenticação)
```bash
curl https://atendimento.seudominio.com/
# {"ok":true,"service":"DMA10 Fit — Funil WhatsApp","simulation":false,...}
```

### `GET /api/status`
Modo (simulação/conectado), número e lista de categorias.

### `GET /api/dashboard`
Leads hoje/semana, conversas por categoria, aguardando humano, follow-ups.

### `GET /api/conversations` — listar conversas
Filtro opcional: `?category=aguardando_humano`
Categorias: `novo`, `qualificacao`, `interessado`, `viu_planos`, `objecao`,
`checkout`, `travado_login`, `aguardando_humano`, `cliente`, `followup`, `encerrado`.

```bash
curl -H "x-api-token: SEU_TOKEN" \
  "https://atendimento.seudominio.com/api/conversations?category=novo"
```

### `GET /api/conversations/{telefone}` — conversa completa (com histórico)
```bash
curl -H "x-api-token: SEU_TOKEN" \
  https://atendimento.seudominio.com/api/conversations/5511999990000
```

### `PATCH /api/conversations/{telefone}` — atualizar conversa
Campos aceitos: `category`, `botPaused` (pausar/reativar robô), `humanActive`,
`tags` (lista), `notes`, `name`.

```bash
# Marcar como cliente e pausar o robô
curl -X PATCH -H "x-api-token: SEU_TOKEN" -H "Content-Type: application/json" \
  -d '{"category":"cliente","botPaused":true}' \
  https://atendimento.seudominio.com/api/conversations/5511999990000
```

### `POST /api/conversations/{telefone}/send` — enviar mensagem manual
```bash
curl -X POST -H "x-api-token: SEU_TOKEN" -H "Content-Type: application/json" \
  -d '{"text":"Olá! Aqui é o Edmar, do DMA10 Fit. Posso te ajudar?"}' \
  https://atendimento.seudominio.com/api/conversations/5511999990000/send
```
Em modo simulação, a mensagem é só registrada no histórico (`"simulated": true`).

### `POST /api/conversations/{telefone}/read` — zerar não-lidas

### `POST /api/simulate` — testar o robô sem WhatsApp real
```bash
curl -X POST -H "x-api-token: SEU_TOKEN" -H "Content-Type: application/json" \
  -d '{"phone":"5511999990000","name":"Carlos","text":"oi, quanto custa?"}' \
  https://atendimento.seudominio.com/api/simulate
# {"replies":[...],"category":"viu_planos","stage":"planos"}
```
Para simular clique em botão, envie `buttonId` (ex.: `"planos"`, `"conhecer"`,
`"checkout"`, `"humano"`, `"ja_cliente"`).

### `GET /api/settings` · `PUT /api/settings`
Lê/atualiza configurações: número, links, automação ligada/desligada,
follow-ups, horário humano, mensagens do funil e respostas rápidas.

### `GET /api/followups`
Lista os follow-ups agendados/enviados/aguardando template.

### Webhook da Meta — `GET /webhook` e `POST /webhook`
Não chame manualmente: é o endereço que você cadastra no painel da Meta
(verificação `hub.challenge` + mensagens recebidas e status).

## Webhook de saída (o sistema avisa o SEU sistema)

Defina `OUTBOUND_WEBHOOK_URL` no `.env` (ou no painel, em Configurações) e o
sistema fará `POST` JSON para essa URL nos eventos:

```json
{ "event": "new_lead", "data": { "phone": "5511999990000", "name": "Carlos" }, "at": "2026-12-26T12:00:00.000Z" }
{ "event": "category_changed", "data": { "phone": "5511999990000", "name": "Carlos", "from": "novo", "to": "viu_planos" }, "at": "..." }
```

Exemplo de receptor mínimo (Node/Express do seu sistema):

```js
app.post('/webhook/dma10', (req, res) => {
  const { event, data } = req.body;
  if (event === 'new_lead') console.log('Novo lead no WhatsApp:', data.phone, data.name);
  if (event === 'category_changed' && data.to === 'aguardando_humano') {
    // avisar a equipe, criar tarefa, etc.
  }
  res.sendStatus(200);
});
```

## Embutir o painel no seu admin

```html
<iframe src="https://atendimento.seudominio.com/admin"
        style="width:100%;height:calc(100vh - 60px);border:0"></iframe>
```
