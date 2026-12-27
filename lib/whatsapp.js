'use strict';
// Integração oficial WhatsApp Cloud API (Meta) usando apenas https nativo.
const https = require('https');
const crypto = require('crypto');
const config = require('./config');

function graphPost(payload) {
  return new Promise((resolve, reject) => {
    const body = JSON.stringify(payload);
    const req = https.request(
      {
        hostname: 'graph.facebook.com',
        path: `/${config.graphVersion}/${config.phoneNumberId}/messages`,
        method: 'POST',
        headers: {
          Authorization: `Bearer ${config.whatsappToken}`,
          'Content-Type': 'application/json',
          'Content-Length': Buffer.byteLength(body),
        },
        timeout: 15000,
      },
      (res) => {
        let data = '';
        res.on('data', (c) => (data += c));
        res.on('end', () => {
          let json = {};
          try { json = JSON.parse(data); } catch (_) {}
          if (res.statusCode >= 200 && res.statusCode < 300) resolve(json);
          else reject(new Error(`WhatsApp API ${res.statusCode}: ${data.slice(0, 400)}`));
        });
      }
    );
    req.on('error', reject);
    req.on('timeout', () => req.destroy(new Error('timeout WhatsApp API')));
    req.end(body);
  });
}

// Envia texto. Em modo simulação, apenas registra (retorna simulated:true).
async function sendText(to, text) {
  if (config.simulation) return { simulated: true };
  return graphPost({ messaging_product: 'whatsapp', to, type: 'text', text: { body: text } });
}

// Botões de resposta rápida (máx. 3). buttons: [{id, title}]
async function sendButtons(to, bodyText, buttons) {
  if (config.simulation) return { simulated: true };
  return graphPost({
    messaging_product: 'whatsapp',
    to,
    type: 'interactive',
    interactive: {
      type: 'button',
      body: { text: bodyText },
      action: { buttons: buttons.slice(0, 3).map((b) => ({ type: 'reply', reply: { id: b.id, title: b.title.slice(0, 20) } })) },
    },
  });
}

// Lista interativa. rows: [{id, title, description}]
async function sendList(to, bodyText, buttonLabel, rows) {
  if (config.simulation) return { simulated: true };
  return graphPost({
    messaging_product: 'whatsapp',
    to,
    type: 'interactive',
    interactive: {
      type: 'list',
      body: { text: bodyText },
      action: {
        button: buttonLabel.slice(0, 20),
        sections: [{ title: 'Opções', rows: rows.slice(0, 10).map((r) => ({ id: r.id, title: r.title.slice(0, 24), description: (r.description || '').slice(0, 72) })) }],
      },
    },
  });
}

// Envia template aprovado na Meta (única forma fora da janela de 24h).
// bodyParams: valores de {{1}}, {{2}}... do corpo, na ordem.
async function sendTemplate(to, templateName, languageCode, bodyParams) {
  if (config.simulation) return { simulated: true, template: templateName };
  const components = (bodyParams && bodyParams.length)
    ? [{ type: 'body', parameters: bodyParams.map((p) => ({ type: 'text', text: String(p) })) }]
    : [];
  return graphPost({
    messaging_product: 'whatsapp',
    to,
    type: 'template',
    template: {
      name: templateName,
      language: { code: languageCode || config.templateLanguage },
      components,
    },
  });
}

// Marca como lida (opcional, ignora erro).
async function markRead(messageId) {
  if (config.simulation || !messageId) return;
  try {
    await graphPost({ messaging_product: 'whatsapp', status: 'read', message_id: messageId });
  } catch (_) {}
}

// Valida X-Hub-Signature-256 quando APP_SECRET está configurado.
function verifySignature(rawBody, signatureHeader) {
  if (!config.appSecret) return true;
  if (!signatureHeader) return false;
  const expected = 'sha256=' + crypto.createHmac('sha256', config.appSecret).update(rawBody).digest('hex');
  try {
    return crypto.timingSafeEqual(Buffer.from(expected), Buffer.from(signatureHeader));
  } catch (_) {
    return false;
  }
}

module.exports = { sendText, sendButtons, sendList, sendTemplate, markRead, verifySignature };
