'use strict';
/**
 * DMA10 Fit — Funil de vendas/atendimento WhatsApp
 * Node.js >= 18, zero dependências. Rode com: node server.js
 * Painel admin: http://localhost:3000/admin
 */
const http = require('http');
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const config = require('./lib/config');
const store = require('./lib/store');
const funnel = require('./lib/funnel');
const wa = require('./lib/whatsapp');
const { CATEGORIES } = require('./lib/defaults');

store.load();

// ---------- Webhook de saída (notifica o sistema do Edmar) ----------
function outbound(event, data) {
  const url = store.load().settings.outboundWebhookUrl || config.outboundWebhookUrl;
  if (!url) return;
  try {
    const u = new URL(url);
    const body = JSON.stringify({ event, data, at: new Date().toISOString() });
    const lib = u.protocol === 'https:' ? require('https') : http;
    const req = lib.request(
      { hostname: u.hostname, port: u.port || (u.protocol === 'https:' ? 443 : 80), path: u.pathname + u.search, method: 'POST',
        headers: { 'Content-Type': 'application/json', 'Content-Length': Buffer.byteLength(body) }, timeout: 8000 },
      (res) => res.resume()
    );
    req.on('error', (e) => console.error('[webhook-saida]', e.message));
    req.end(body);
  } catch (e) { console.error('[webhook-saida]', e.message); }
}
funnel.setOutboundHook(outbound);

// ---------- Sessão do painel (cookie assinado) ----------
const SECRET = crypto.createHash('sha256').update('dma10:' + config.adminPassword).digest('hex');
function signSession() {
  const exp = Date.now() + 7 * 24 * 3600 * 1000;
  const payload = Buffer.from(JSON.stringify({ exp })).toString('base64url');
  const sig = crypto.createHmac('sha256', SECRET).update(payload).digest('base64url');
  return `${payload}.${sig}`;
}
function validSession(req) {
  const cookie = (req.headers.cookie || '').split(';').map((s) => s.trim()).find((s) => s.startsWith('dma10_session='));
  if (!cookie) return false;
  const [payload, sig] = cookie.slice('dma10_session='.length).split('.');
  if (!payload || !sig) return false;
  const expected = crypto.createHmac('sha256', SECRET).update(payload).digest('base64url');
  if (sig !== expected) return false;
  try { return JSON.parse(Buffer.from(payload, 'base64url').toString()).exp > Date.now(); } catch (_) { return false; }
}
function authorized(req) {
  if (validSession(req)) return true;
  if (config.apiToken) {
    const h = req.headers['x-api-token'] || (req.headers.authorization || '').replace(/^Bearer\s+/i, '');
    if (h && h === config.apiToken) return true;
  }
  return false;
}

// ---------- Helpers HTTP ----------
function sendJson(res, code, obj, extraHeaders) {
  const body = JSON.stringify(obj);
  res.writeHead(code, { 'Content-Type': 'application/json; charset=utf-8', ...(extraHeaders || {}) });
  res.end(body);
}
function readBody(req) {
  return new Promise((resolve) => {
    const chunks = [];
    req.on('data', (c) => chunks.push(c));
    req.on('end', () => resolve(Buffer.concat(chunks)));
    req.on('error', () => resolve(Buffer.alloc(0)));
  });
}
async function readJson(req) {
  const raw = await readBody(req);
  try { return JSON.parse(raw.toString('utf8') || '{}'); } catch (_) { return {}; }
}
function summary(c) {
  const last = c.messages[c.messages.length - 1];
  return {
    phone: c.phone, name: c.name, category: c.category, stage: c.stage, tags: c.tags,
    botPaused: c.botPaused, humanActive: c.humanActive, optOut: c.optOut, lead: c.lead,
    unread: c.unread, createdAt: c.createdAt, updatedAt: c.updatedAt,
    lastMessage: last ? last.text : '',
  };
}

// ---------- Webhook da Meta ----------
async function handleWebhookPost(req, res) {
  const raw = await readBody(req);
  if (!config.simulation && !config.appSecret) return sendJson(res, 401, { error: 'configure APP_SECRET' });
  if (!wa.verifySignature(raw, req.headers['x-hub-signature-256'])) {
    return sendJson(res, 401, { error: 'assinatura inválida' });
  }
  let payload = {};
  try { payload = JSON.parse(raw.toString('utf8') || '{}'); } catch (_) {}
  // Responde 200 rápido (a Meta exige) e processa em seguida.
  sendJson(res, 200, { received: true });
  try {
    for (const entry of payload.entry || []) {
      for (const change of entry.changes || []) {
        const value = change.value || {};
        const contacts = value.contacts || [];
        for (const msg of value.messages || []) {
          const phone = String(msg.from || '');
          if (!/^\d{8,15}$/.test(phone)) continue;
          const db = store.load();
          db.seen = db.seen || [];
          if (msg.id && db.seen.includes(msg.id)) continue; // reenvio da Meta
          if (msg.id) { db.seen.push(msg.id); db.seen = db.seen.slice(-2000); store.save(); }
          const contact = contacts.find((c) => c.wa_id === phone);
          const name = contact && contact.profile ? contact.profile.name : '';
          let text = '';
          let buttonId = null;
          if (msg.type === 'text') text = (msg.text || {}).body || '';
          else if (msg.type === 'interactive') {
            const inter = msg.interactive || {};
            if (inter.button_reply) { buttonId = inter.button_reply.id; text = inter.button_reply.title; }
            if (inter.list_reply) { buttonId = inter.list_reply.id; text = inter.list_reply.title; }
          } else if (msg.type === 'button') {
            text = (msg.button || {}).text || '';
          } else {
            text = `[${msg.type || 'mensagem'} recebido]`;
          }
          wa.markRead(msg.id);
          await funnel.handleInbound(phone, name, text, buttonId);
        }
        // Status de entrega/leitura: apenas registra no console.
        for (const st of value.statuses || []) {
          console.log('[whatsapp] status', st.status, 'para', st.recipient_id);
        }
      }
    }
  } catch (e) {
    console.error('[webhook] erro ao processar:', e.message);
  }
}

// ---------- Rotas ----------
const server = http.createServer(async (req, res) => {
  const url = new URL(req.url, 'http://localhost');
  const p = url.pathname;
  const method = req.method;
  try {
    // Health / raiz
    if (p === '/' && method === 'GET') {
      return sendJson(res, 200, {
        ok: true, service: 'DMA10 Fit — Funil WhatsApp',
        simulation: config.simulation, admin: '/admin', webhook: '/webhook',
      });
    }

    // Webhook Meta: verificação (GET) e mensagens (POST)
    if (p === '/webhook' && method === 'GET') {
      const mode = url.searchParams.get('hub.mode');
      const token = url.searchParams.get('hub.verify_token');
      const challenge = url.searchParams.get('hub.challenge');
      if (mode === 'subscribe' && token === config.verifyToken) {
        res.writeHead(200, { 'Content-Type': 'text/plain' });
        return res.end(challenge || '');
      }
      return sendJson(res, 403, { error: 'verify token inválido' });
    }
    if (p === '/webhook' && method === 'POST') return handleWebhookPost(req, res);

    // Painel admin (HTML)
    if ((p === '/admin' || p === '/admin/') && method === 'GET') {
      const html = fs.readFileSync(path.join(config.root, 'public', 'admin.html'), 'utf8');
      res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
      return res.end(html);
    }

    // Login / logout
    if (p === '/api/login' && method === 'POST') {
      const body = await readJson(req);
      if (body.password && body.password === config.adminPassword) {
        return sendJson(res, 200, { ok: true }, {
          'Set-Cookie': `dma10_session=${signSession()}; HttpOnly; Path=/; Max-Age=${7 * 24 * 3600}; SameSite=Lax`,
        });
      }
      return sendJson(res, 401, { error: 'senha incorreta' });
    }
    if (p === '/api/logout' && method === 'POST') {
      return sendJson(res, 200, { ok: true }, { 'Set-Cookie': 'dma10_session=; HttpOnly; Path=/; Max-Age=0' });
    }

    // Tudo abaixo exige login do painel OU token de API.
    if (p.startsWith('/api/')) {
      if (!authorized(req)) return sendJson(res, 401, { error: 'não autenticado' });
      const db = store.load();

      if (p === '/api/status' && method === 'GET') {
        return sendJson(res, 200, {
          simulation: config.simulation,
          whatsappNumber: db.settings.whatsappNumber || config.whatsappNumber,
          categories: CATEGORIES,
        });
      }

      if (p === '/api/dashboard' && method === 'GET') {
        const convs = Object.values(db.conversations);
        const today = new Date(); today.setHours(0, 0, 0, 0);
        const weekAgo = Date.now() - 7 * 24 * 3600 * 1000;
        const porCategoria = {};
        for (const c of convs) porCategoria[c.category] = (porCategoria[c.category] || 0) + 1;
        return sendJson(res, 200, {
          leadsHoje: convs.filter((c) => new Date(c.createdAt) >= today).length,
          leadsSemana: convs.filter((c) => new Date(c.createdAt).getTime() >= weekAgo).length,
          totalConversas: convs.length,
          aguardandoHumano: porCategoria.aguardando_humano || 0,
          porCategoria,
          followupsPendentes: db.followups.filter((f) => f.status === 'pending').length,
          followupsTemplate: db.followups.filter((f) => f.status === 'pending_template').length,
          proximosFollowups: db.followups.filter((f) => f.status === 'pending' || f.status === 'pending_template')
            .sort((a, b) => a.dueAt.localeCompare(b.dueAt)).slice(0, 10),
        });
      }

      if (p === '/api/conversations' && method === 'GET') {
        const cat = url.searchParams.get('category');
        let list = Object.values(db.conversations).map(summary);
        if (cat) list = list.filter((c) => c.category === cat);
        list.sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
        return sendJson(res, 200, list);
      }

      const convMatch = p.match(/^\/api\/conversations\/(\d+)(\/(send|read))?$/);
      if (convMatch) {
        const phone = convMatch[1];
        const { conv } = store.getConversation(phone);
        if (method === 'GET' && !convMatch[2]) return sendJson(res, 200, conv);
        if (method === 'PATCH' && !convMatch[2]) {
          const body = await readJson(req);
          if (body.category && CATEGORIES.some((c) => c.id === body.category)) {
            funnel.setCategory(conv, body.category);
            if (body.category === 'cliente' || body.category === 'encerrado') funnel.cancelFollowups(conv, body.category);
          }
          if (typeof body.botPaused === 'boolean') { conv.botPaused = body.botPaused; conv.pausedByRequest = false; }
          if (typeof body.humanActive === 'boolean') conv.humanActive = body.humanActive;
          if (Array.isArray(body.tags)) conv.tags = body.tags;
          if (typeof body.notes === 'string') conv.notes = body.notes;
          if (typeof body.name === 'string') conv.name = body.name;
          store.save();
          return sendJson(res, 200, summary(conv));
        }
        if (method === 'POST' && convMatch[3] === 'read') {
          conv.unread = 0; store.save();
          return sendJson(res, 200, { ok: true });
        }
        if (method === 'POST' && convMatch[3] === 'send') {
          const body = await readJson(req);
          const text = (body.text || '').trim();
          if (!text) return sendJson(res, 400, { error: 'texto vazio' });
          let simulated = config.simulation;
          try { const r = await wa.sendText(phone, text); simulated = !!r.simulated; }
          catch (e) { return sendJson(res, 502, { error: 'falha ao enviar pelo WhatsApp: ' + e.message }); }
          store.addMessage(conv, { dir: 'out', from: 'atendente', type: 'text', text });
          return sendJson(res, 200, { ok: true, simulated });
        }
      }

      // Simulador: conversa com o robô sem WhatsApp real.
      if (p === '/api/simulate' && method === 'POST') {
        const body = await readJson(req);
        const phone = String(body.phone || '').replace(/\D/g, '');
        if (!phone) return sendJson(res, 400, { error: 'informe o número' });
        const replies = await funnel.handleInbound(phone, body.name || '', body.text || '', body.buttonId || null);
        const { conv } = store.getConversation(phone);
        return sendJson(res, 200, { replies, category: conv.category, stage: conv.stage });
      }

      if (p === '/api/settings' && method === 'GET') return sendJson(res, 200, db.settings);
      if (p === '/api/settings' && method === 'PUT') {
        const body = await readJson(req);
        const allowed = ['whatsappNumber', 'companyName', 'siteUrl', 'checkoutUrl', 'automationOn',
          'followupsOn', 'businessHours', 'outboundWebhookUrl', 'messages', 'quickReplies'];
        for (const k of allowed) if (body[k] !== undefined) db.settings[k] = body[k];
        store.save(true);
        return sendJson(res, 200, db.settings);
      }

      if (p === '/api/followups' && method === 'GET') return sendJson(res, 200, db.followups);

      return sendJson(res, 404, { error: 'rota não encontrada' });
    }

    return sendJson(res, 404, { error: 'não encontrado' });
  } catch (e) {
    console.error('[server]', e);
    return sendJson(res, 500, { error: 'erro interno' });
  }
});

// Worker de follow-ups a cada 5 minutos.
setInterval(() => { funnel.processFollowups().catch((e) => console.error('[followup]', e.message)); }, 5 * 60 * 1000);

const weak = ['admin123', 'troque-esta-senha'].includes(config.adminPassword);
if (weak && !config.simulation) {
  console.error('Defina uma ADMIN_PASSWORD própria no .env antes de usar o WhatsApp real.');
  process.exit(1);
}

server.listen(config.port, () => {
  console.log(`\n🚀 DMA10 Fit — Funil WhatsApp rodando em http://localhost:${config.port}`);
  console.log(`   Painel admin:  http://localhost:${config.port}/admin`);
  console.log(`   Webhook Meta:  http://localhost:${config.port}/webhook`);
  console.log(config.simulation
    ? '   ⚠️  MODO SIMULAÇÃO: token/número não configurados — nada real será enviado. Teste no Simulador do painel.'
    : '   ✅ WhatsApp Cloud API configurado.');
  if (config.adminPassword === 'admin123') console.log('   ⚠️  Troque a ADMIN_PASSWORD no arquivo .env!');
  console.log('');
});
