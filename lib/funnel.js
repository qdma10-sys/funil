'use strict';
// Máquina de estados do funil + detecção de intenções por palavra-chave (pt-BR).
const store = require('./store');
const wa = require('./whatsapp');
const config = require('./config');

const MENU_BUTTONS = [
  { id: 'conhecer', title: 'Conhecer plataforma' },
  { id: 'planos', title: 'Ver planos e preços' },
  { id: 'ja_cliente', title: 'Já sou cliente' },
];
const MENU_EXTRA = { id: 'humano', title: 'Falar com atendente' };

function render(conv, key) {
  const s = store.load().settings;
  const tpl = s.messages[key] || '';
  const first = (conv.name || '').trim().split(' ')[0];
  return tpl
    .replaceAll('{{nomeVirgula}}', first ? `, ${first}` : '')
    .replaceAll('{{nome}}', first || '')
    .replaceAll('{{empresa}}', s.companyName)
    .replaceAll('{{site}}', s.siteUrl)
    .replaceAll('{{checkout}}', s.checkoutUrl);
}

function norm(t) {
  return (t || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').trim();
}

function detectIntent(text) {
  const t = norm(text).replace(/[!.?,]+$/g, '');
  if (!t) return null;
  if (/^(parar|pare|sair|stop|remover)$/.test(t) || /(cancelar (a )?inscricao|nao quero (mais )?receber|parar de (me )?(receber|mandar|enviar)|remov\w* (o )?meu (numero|contato))/.test(t)) return 'optout';
  if (/cancel\w*.*(assinatura|plano)|quero cancelar/.test(t)) return 'cancelar';
  if (/(atendente|humano|pessoa real|falar com alguem)/.test(t)) return 'humano';
  if (/(travei|travou|nao consigo (entrar|acessar|logar|me cadastrar)|nao tenho conta|sem conta|login|senha|nao entra|erro (ao|no) (entrar|cadastr))/.test(t)) return 'travado_login';
  if (/\bpix\b/.test(t)) return 'pix';
  if (/\b(caro|desconto|promocao|mais barato)\b/.test(t)) return 'caro';
  if (/(vou pensar|preciso pensar|deixa (pra|para) depois|mais tarde|agora nao|semana que vem)/.test(t)) return 'pensar';
  if (/(quanto (custa|e|fica)|preco|valor|\bplanos?\b|mensalidade|assinatura)/.test(t)) return 'planos';
  if (/(assinar|checkout|comprar|fechar|quero comecar|\bbora\b)/.test(t)) return 'checkout';
  if (/(ja sou cliente|ja assino|ja tenho conta|sou cliente)/.test(t)) return 'ja_cliente';
  if (/(conhecer|como funciona|o que e\b|funcionalidades|plataforma|saber mais)/.test(t)) return 'conhecer';
  if (/(obrigad|valeu|agradeco)/.test(t)) return 'obrigado';
  if (/^(menu|inicio|comecar|oi+|ola|opa|bom dia|boa tarde|boa noite)\b/.test(t) && t.length < 30) return 'menu';
  return null;
}

function inBusinessHours() {
  const bh = store.load().settings.businessHours || {};
  // Horário no fuso configurado (padrão America/Sao_Paulo), mesmo se o servidor estiver em UTC.
  const tz = process.env.TIMEZONE || 'America/Sao_Paulo';
  const parts = new Intl.DateTimeFormat('en-US', { timeZone: tz, weekday: 'short', hour: '2-digit', minute: '2-digit', hour12: false }).formatToParts(new Date());
  const get = (t) => (parts.find((x) => x.type === t) || {}).value;
  const day = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].indexOf(get('weekday'));
  if (Array.isArray(bh.days) && bh.days.length && !bh.days.includes(day)) return false;
  const cur = (parseInt(get('hour'), 10) % 24) * 60 + parseInt(get('minute'), 10);
  const [sh, sm] = (bh.start || '08:00').split(':').map(Number);
  const [eh, em] = (bh.end || '18:00').split(':').map(Number);
  return cur >= sh * 60 + sm && cur <= eh * 60 + em;
}

let outboundHook = () => {};
function setOutboundHook(fn) { outboundHook = fn; }

function setCategory(conv, category) {
  if (conv.category !== category) {
    const from = conv.category;
    conv.category = category;
    store.save();
    outboundHook('category_changed', { phone: conv.phone, name: conv.name, from, to: category });
  }
}

// Agenda follow-ups de 1, 3 e 7 dias (sem duplicar pendentes).
function scheduleFollowups(conv) {
  const db = store.load();
  if (!db.settings.followupsOn) return;
  for (const [step, days] of [[1, 1], [2, 3], [3, 7]]) {
    const exists = db.followups.some((f) => f.phone === conv.phone && f.step === step && (f.status === 'pending' || f.status === 'pending_template'));
    if (!exists) {
      db.followups.push({
        id: store.uid(), phone: conv.phone, step,
        dueAt: new Date(Date.now() + days * 24 * 3600 * 1000).toISOString(),
        status: 'pending', createdAt: store.now(), sentAt: null,
      });
    }
  }
  store.save();
}

function cancelFollowups(conv, reason) {
  const db = store.load();
  for (const f of db.followups) {
    if (f.phone === conv.phone && (f.status === 'pending' || f.status === 'pending_template')) { f.status = 'cancelled'; f.reason = reason || ''; }
  }
  store.save();
}

// Envia uma resposta do robô e registra no histórico.
async function reply(conv, replies, text, buttons) {
  const msg = { dir: 'out', from: 'robo', type: buttons ? 'buttons' : 'text', text, buttons: buttons || undefined };
  store.addMessage(conv, msg);
  replies.push({ text, buttons: buttons || null });
  try {
    if (buttons) await wa.sendButtons(conv.phone, text, buttons);
    else await wa.sendText(conv.phone, text);
  } catch (e) {
    console.error('[whatsapp] falha ao enviar para', conv.phone, e.message);
  }
}

async function sendMenu(conv, replies, introKey) {
  conv.stage = 'menu';
  if (introKey) await reply(conv, replies, render(conv, introKey));
  await reply(conv, replies, render(conv, 'menuTexto'), MENU_BUTTONS);
  await reply(conv, replies, 'Prefere falar com uma pessoa?', [MENU_EXTRA]);
}

// Processa uma mensagem recebida. Retorna lista de respostas do robô.
async function handleInbound(phone, name, text, buttonId) {
  const db = store.load();
  const { conv, isNew } = store.getConversation(phone, name);
  store.addMessage(conv, { dir: 'in', from: 'cliente', type: buttonId ? 'button_reply' : 'text', text: text || buttonId || '' });
  const replies = [];
  if (isNew) outboundHook('new_lead', { phone, name: conv.name });

  const intent = buttonId || detectIntent(text);
  const t = norm(text);

  // Opt-out sempre vence.
  if (intent === 'optout') {
    conv.optOut = true; conv.stage = 'encerrado';
    setCategory(conv, 'encerrado'); cancelFollowups(conv, 'opt-out');
    await reply(conv, replies, render(conv, 'optOut'));
    store.save(); return replies;
  }
  // "menu" devolve o robô a quem pediu atendente e ainda não foi assumido.
  if (t === 'menu' && conv.pausedByRequest && !conv.humanActive) {
    conv.botPaused = false; conv.pausedByRequest = false; conv.stage = 'menu';
    setCategory(conv, 'interessado');
  }
  if (!db.settings.automationOn || conv.botPaused || conv.humanActive) return replies;
  if (conv.optOut && intent !== 'menu') return replies;
  if (intent === 'menu') conv.optOut = false;

  // Intenções globais (valem em qualquer etapa).
  switch (intent) {
    case 'humano':
    case 'cancelar': {
      conv.stage = 'humano'; conv.botPaused = true; conv.pausedByRequest = true;
      setCategory(conv, 'aguardando_humano');
      await reply(conv, replies, render(conv, inBusinessHours() ? 'humano' : 'foraHorario'));
      store.save(); return replies;
    }
    case 'travado_login': {
      conv.stage = 'travado_login';
      setCategory(conv, 'travado_login');
      await reply(conv, replies, render(conv, 'travadoLogin'), [
        { id: 'humano', title: 'Falar com atendente' },
        { id: 'planos', title: 'Ver planos' },
      ]);
      store.save(); return replies;
    }
    case 'pix': {
      setCategory(conv, conv.category === 'novo' ? 'interessado' : conv.category);
      await reply(conv, replies, render(conv, 'objecaoPix'), [
        { id: 'checkout', title: 'Ir para o checkout' },
        { id: 'planos', title: 'Ver planos' },
      ]);
      store.save(); return replies;
    }
    case 'caro': {
      conv.stage = 'objecao'; setCategory(conv, 'objecao'); scheduleFollowups(conv);
      await reply(conv, replies, render(conv, 'objecaoCaro'), [
        { id: 'planos', title: 'Ver planos de novo' },
        { id: 'humano', title: 'Falar com atendente' },
      ]);
      store.save(); return replies;
    }
    case 'pensar': {
      conv.stage = 'objecao'; setCategory(conv, 'objecao'); scheduleFollowups(conv);
      await reply(conv, replies, render(conv, 'objecaoPensar'));
      store.save(); return replies;
    }
    case 'planos': {
      conv.stage = 'planos'; setCategory(conv, 'viu_planos'); scheduleFollowups(conv);
      await reply(conv, replies, render(conv, 'planos'), [
        { id: 'checkout', title: 'Assinar agora' },
        { id: 'humano', title: 'Falar com atendente' },
      ]);
      store.save(); return replies;
    }
    case 'checkout': {
      conv.stage = 'checkout'; setCategory(conv, 'checkout'); scheduleFollowups(conv);
      await reply(conv, replies, render(conv, 'checkout'));
      store.save(); return replies;
    }
    case 'ja_cliente': {
      conv.stage = 'cliente'; setCategory(conv, 'cliente'); cancelFollowups(conv, 'cliente');
      await reply(conv, replies, render(conv, 'jaCliente'), [MENU_EXTRA]);
      store.save(); return replies;
    }
    case 'obrigado': {
      await reply(conv, replies, render(conv, 'agradecimento'));
      store.save(); return replies;
    }
    case 'menu': {
      await sendMenu(conv, replies, isNew || conv.stage === 'inicio' ? 'boasVindas' : null);
      store.save(); return replies;
    }
    case 'conhecer': {
      conv.stage = 'qualificacao_alunos'; setCategory(conv, 'qualificacao');
      await reply(conv, replies, render(conv, 'qualificacaoAlunos'));
      store.save(); return replies;
    }
  }

  // Fluxo por etapa.
  if (conv.stage === 'objecao' && /^(sim|quero|pode|claro|ok)\b/.test(t)) {
    await reply(conv, replies, db.settings.followupsOn ? 'Combinado! Te lembro daqui a alguns dias. 👍' : 'Combinado! Quando quiser, é só chamar. 👍');
  } else if (conv.stage === 'inicio' || isNew) {
    await sendMenu(conv, replies, 'boasVindas');
  } else if (conv.stage === 'qualificacao_alunos') {
    const n = parseInt((t.match(/\d+/) || [])[0], 10);
    if (!Number.isNaN(n)) conv.lead.alunos = n;
    conv.stage = 'qualificacao_controle';
    await reply(conv, replies, render(conv, 'qualificacaoControle'), [
      { id: 'controle_planilha', title: 'Planilha' },
      { id: 'controle_notas', title: 'Bloco de notas' },
      { id: 'controle_boca', title: 'Boca a boca' },
    ]);
  } else if (conv.stage === 'qualificacao_controle' || (buttonId || '').startsWith('controle_')) {
    conv.lead.controleAtual = { controle_planilha: 'planilha', controle_notas: 'bloco de notas', controle_boca: 'boca a boca' }[buttonId] || text;
    conv.stage = 'apresentacao'; setCategory(conv, 'interessado');
    await reply(conv, replies, render(conv, 'apresentacao'), [
      { id: 'planos', title: 'Ver planos e preços' },
      { id: 'checkout', title: 'Assinar agora' },
      { id: 'humano', title: 'Falar com atendente' },
    ]);
  } else {
    await sendMenu(conv, replies, 'naoEntendi');
  }
  store.save();
  return replies;
}

// Worker de follow-ups: respeita a janela de 24h do WhatsApp.
// Dentro da janela: texto livre. Fora dela: template aprovado na Meta
// (TEMPLATE_FOLLOWUP_1/3/7 no .env — veja TEMPLATES_META.md).
// Sem template configurado, fica como "aguardando template" no painel
// e é tentado de novo quando o template for configurado.
async function processFollowups() {
  const db = store.load();
  if (!db.settings.followupsOn || !db.settings.automationOn) return;
  const nowMs = Date.now();
  const templateFor = (step) =>
    step === 1 ? config.templateFollowup1 : step === 2 ? config.templateFollowup3 : config.templateFollowup7;
  for (const f of db.followups) {
    if ((f.status !== 'pending' && f.status !== 'pending_template') || new Date(f.dueAt).getTime() > nowMs) continue;
    const conv = db.conversations[f.phone];
    if (!conv || conv.optOut || conv.category === 'cliente' || conv.category === 'encerrado') {
      f.status = 'cancelled'; continue;
    }
    // Atendimento humano manda: se você assumiu a conversa (ou o robô está
    // pausado / aguardando humano), o follow-up NÃO dispara por cima.
    // Ele é adiado 24h e reavaliado depois; a categoria não é mexida.
    if (conv.humanActive || conv.botPaused || conv.category === 'aguardando_humano') {
      f.status = 'pending';
      f.dueAt = new Date(nowMs + 24 * 3600 * 1000).toISOString();
      f.reason = 'adiado: atendimento humano';
      continue;
    }
    const lastIn = conv.lastInboundAt ? new Date(conv.lastInboundAt).getTime() : 0;
    const within24h = nowMs - lastIn < 24 * 3600 * 1000;
    // Lead voltou a falar depois que este follow-up foi agendado e a
    // conversa está ativa (últimas 24h): este passo perdeu o sentido —
    // cancela só ele. Os passos seguintes (3/7 dias) continuam valendo
    // se ele voltar a sumir.
    if (within24h && f.createdAt && lastIn > new Date(f.createdAt).getTime()) {
      f.status = 'cancelled'; f.reason = 'lead voltou a conversar';
      continue;
    }
    if (!within24h) {
      const templateName = templateFor(f.step);
      if (!templateName) {
        f.status = 'pending_template'; // precisa de template aprovado na Meta
        if (conv.category !== 'aguardando_humano') setCategory(conv, 'followup');
        continue;
      }
      const first = (conv.name || '').trim().split(' ')[0] || 'personal';
      try {
        await wa.sendTemplate(conv.phone, templateName, config.templateLanguage, [first]);
        f.status = 'sent'; f.sentAt = store.now(); f.template = templateName;
        store.addMessage(conv, { dir: 'out', from: 'robo', type: 'template', text: `[template ${templateName}]` });
      } catch (e) {
        console.error('[followup template] erro', e.message);
        f.status = 'pending_template';
      }
      if (conv.category !== 'aguardando_humano') setCategory(conv, 'followup');
      continue;
    }
    const key = f.step === 1 ? 'followup1' : f.step === 2 ? 'followup3' : 'followup7';
    const text = render(conv, key);
    try {
      await wa.sendText(conv.phone, text); f.status = 'sent'; f.sentAt = store.now();
      store.addMessage(conv, { dir: 'out', from: 'robo', type: 'text', text });
    } catch (e) { console.error('[followup] erro', e.message); continue; }
    setCategory(conv, 'followup');
  }
  store.save();
}

module.exports = { handleInbound, processFollowups, render, detectIntent, setOutboundHook, scheduleFollowups, cancelFollowups, setCategory };
