# DMA10 Fit — Funil de Vendas e Atendimento no WhatsApp

Sistema completo e pronto para uso: o cliente chama no seu WhatsApp, um robô atende, qualifica, apresenta a plataforma, mostra os planos, trata objeções, manda o checkout e faz follow-up automático — e você acompanha tudo, categorizado, em um painel admin preto e dourado, podendo assumir qualquer conversa a qualquer momento.

**Sem dependências:** só Node.js 18+. Não precisa de `npm install`, nem de banco de dados externo.

---

## 1. Como funciona

```
Cliente chama no WhatsApp
        │
        ▼
┌──────────────────┐   menu com botões: Conhecer / Planos / Já sou cliente / Atendente
│  Robô (funil)    │   qualifica (quantos alunos, como controla hoje)
│                  │   apresenta → planos → objeções → checkout
│                  │   follow-up automático em 1, 3 e 7 dias
└────────┬─────────┘
         │  categoriza cada conversa automaticamente
         ▼
┌──────────────────┐   Novo lead · Em qualificação · Interessado · Viu planos ·
│  Painel admin    │   Objeção · No checkout · Travado no login ·
│  (/admin)        │   Aguardando humano · Cliente · Follow-up · Encerrado
└──────────────────┘   você assume, responde manual, usa respostas rápidas
```

O robô também entende texto livre em qualquer etapa: *"quanto custa?"*, *"tem pix?"*, *"tá caro"*, *"vou pensar"*, *"travei no login"*, *"quero falar com atendente"*. O cliente pode digitar **menu** para voltar ao início e **parar** para encerrar as mensagens automáticas (opt-out).

## 2. Instalação e teste (3 passos)

Pré-requisito: [Node.js 18 ou mais novo](https://nodejs.org).

```bash
# 1) Entre na pasta do sistema
cd dma10-funil-whatsapp-sistema

# 2) Crie sua configuração (copie o exemplo e ajuste a senha)
cp .env.example .env        # no Windows: copy .env.example .env

# 3) Suba o sistema
node server.js
```

Abra **http://localhost:3000/admin** e entre com a `ADMIN_PASSWORD` do `.env`.

> **Modo simulação:** enquanto `PHONE_NUMBER_ID` e `WHATSAPP_TOKEN` estiverem vazios no `.env`, nada real é enviado. Use a aba **Simulador** do painel para conversar com o robô como se fosse o cliente e testar o funil inteiro. As conversas simuladas aparecem na aba Conversas, já categorizadas.

## 3. Conectar o WhatsApp oficial (Meta Cloud API)

Este sistema usa a **API oficial** do WhatsApp (nada de automação não-oficial que arrisca banimento do número).

1. Acesse [developers.facebook.com](https://developers.facebook.com), crie um app do tipo **Business** e adicione o produto **WhatsApp**.
2. Em **WhatsApp → API Setup**, você encontra o **Phone Number ID** e um token temporário para teste. Para produção, gere um **token permanente** (System User no Business Manager, com permissão `whatsapp_business_messaging`).
3. Cadastre o seu número em **WhatsApp → Phone Numbers** (verificação por SMS/ligação).
4. Coloque no `.env`: `WHATSAPP_NUMBER` (seu número, ex.: `5511999999999`), `PHONE_NUMBER_ID`, `WHATSAPP_TOKEN` e invente o `VERIFY_TOKEN`.
5. Suba o sistema em um endereço público com **HTTPS** (veja o item 5) e, no painel da Meta, em **WhatsApp → Configuration → Webhook**, cadastre:
   - **Callback URL:** `https://seudominio.com/webhook`
   - **Verify token:** o mesmo valor do `VERIFY_TOKEN` do `.env`
   - Assine o campo **messages**.
6. Reinicie o sistema. O selo no painel muda de "MODO SIMULAÇÃO" para "WhatsApp conectado". Mande um "oi" de outro celular para o seu número e veja o robô responder.

### Avisos importantes

- **Número dedicado:** o número conectado à Cloud API **não pode** estar ativo ao mesmo tempo no aplicativo WhatsApp comum nem no WhatsApp Business do celular. Use um número só para o atendimento (pode ser um chip novo ou um número fixo).
- **Janela de 24h e templates:** você só pode mandar mensagens livres para quem te chamou nas últimas 24 horas. Fora dessa janela, a Meta exige **templates aprovados**. Os 3 templates de follow-up (1, 3 e 7 dias) já vêm escritos e prontos para cadastrar em **[TEMPLATES_META.md](TEMPLATES_META.md)** — depois de aprovados, preencha `TEMPLATE_FOLLOWUP_1/3/7` no `.env` e o sistema dispara sozinho, inclusive os que estavam como "aguardando template". Sem template configurado, o follow-up fora da janela fica marcado no painel e nenhum texto livre é enviado fora da janela.
- **Follow-up não atropela gente:** se você assumiu a conversa (robô pausado ou categoria "Aguardando humano"), o follow-up automático é adiado e reavaliado depois — ele nunca dispara por cima do atendimento humano. E se o lead voltar a falar antes do follow-up, aquele passo é cancelado (os seguintes continuam valendo se ele sumir de novo).
- **Custos da Meta:** a Cloud API cobra por conversa (valores variam por categoria e país; conversas iniciadas pelo cliente têm faixa gratuita mensal). Confira a tabela atual em developers.facebook.com/docs/whatsapp/pricing.

## 4. Colocar dentro do seu painel admin

Três formas, da mais simples à mais integrada:

**a) Link no seu menu** — aponte um item "Atendimento WhatsApp" do seu admin para a URL do sistema (`https://atendimento.seudominio.com/admin`).

**b) Iframe embutido** — rode este sistema ao lado do seu e embuta a tela:

```html
<iframe src="https://atendimento.seudominio.com/admin"
        style="width:100%;height:calc(100vh - 60px);border:0"></iframe>
```

**c) API REST** — seu sistema lista conversas, envia mensagens, muda categorias e recebe avisos (webhook de saída) de novo lead e mudança de categoria. Detalhes e exemplos em **[INTEGRACAO.md](INTEGRACAO.md)**.

```js
// Exemplo: listar conversas aguardando humano
const r = await fetch('https://atendimento.seudominio.com/api/conversations?category=aguardando_humano', {
  headers: { 'x-api-token': 'SEU_API_TOKEN' }
});
const conversas = await r.json();
```

## 5. Deploy (VPS)

### Com Docker (recomendado)

```bash
cp .env.example .env   # ajuste os valores
docker compose up -d --build
```

### Node direto com PM2

```bash
npm install -g pm2
pm2 start server.js --name dma10-funil
pm2 save
```

### HTTPS (obrigatório para o webhook da Meta)

A Meta só aceita webhook em HTTPS com certificado válido. O jeito mais simples é o **Caddy** (certificado automático):

```
atendimento.seudominio.com {
    reverse_proxy localhost:3000
}
```

Ou Nginx + Certbot, com `proxy_pass http://localhost:3000;` no bloco do domínio.

## 6. Segurança

- **Troque a `ADMIN_PASSWORD`** antes de publicar e defina um `API_TOKEN` longo e aleatório.
- Nunca compartilhe o `WHATSAPP_TOKEN`; ele fica só no `.env` do servidor.
- Preencha o `APP_SECRET` para o sistema validar a assinatura de cada webhook recebido.
- **Backup:** todos os dados (conversas, categorias, configurações, mensagens editadas) ficam em `data/db.json`. Faça backup desse arquivo regularmente.

## 7. Personalização

| O que mudar | Onde |
|---|---|
| Número do WhatsApp, tokens, senha, links | arquivo `.env` |
| Textos do robô (boas-vindas, planos, objeções, follow-ups…) | Painel → **Configurações** |
| As 21 respostas rápidas | Painel → **Respostas rápidas** |
| Horário de atendimento humano, ligar/desligar robô e follow-ups | Painel → **Configurações** |
| Preços dos planos | Painel → Configurações → mensagem "Planos e preços" (e na resposta rápida de planos) |

As mensagens aceitam as variáveis `{{nome}}`, `{{empresa}}`, `{{site}}` e `{{checkout}}`.

## Estrutura do projeto

```
server.js            Servidor, rotas, webhook da Meta, API REST
lib/config.js        Lê o .env
lib/defaults.js      Mensagens padrão, respostas rápidas e categorias
lib/funnel.js        Máquina de estados do funil + intenções + follow-ups
lib/whatsapp.js      Envio pela Cloud API (texto, botões, lista)
lib/store.js         Banco em arquivo JSON (data/db.json, escrita atômica)
public/admin.html    Painel admin (preto e dourado, responsivo)
.env.example         Modelo de configuração comentado
INTEGRACAO.md        Documentação da API REST
Dockerfile / docker-compose.yml
```
