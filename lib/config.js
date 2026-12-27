'use strict';
const fs = require('fs');
const path = require('path');

const ROOT = path.join(__dirname, '..');

// Carrega .env simples (KEY=valor), sem dependências.
function loadEnv() {
  const file = path.join(ROOT, '.env');
  if (!fs.existsSync(file)) return;
  for (const line of fs.readFileSync(file, 'utf8').split(/\r?\n/)) {
    const m = line.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*)\s*$/i);
    if (!m || line.trim().startsWith('#')) continue;
    let v = m[2].trim();
    if ((v.startsWith('"') && v.endsWith('"')) || (v.startsWith("'") && v.endsWith("'"))) v = v.slice(1, -1);
    if (process.env[m[1]] === undefined) process.env[m[1]] = v;
  }
}
loadEnv();

const config = {
  root: ROOT,
  port: parseInt(process.env.PORT || '3000', 10),
  // WhatsApp Cloud API (Meta)
  whatsappNumber: process.env.WHATSAPP_NUMBER || '',       // número de exibição, ex.: 5511999999999
  phoneNumberId: process.env.PHONE_NUMBER_ID || '',        // ID do número na Meta
  whatsappToken: process.env.WHATSAPP_TOKEN || '',         // token de acesso (permanente)
  verifyToken: process.env.VERIFY_TOKEN || 'dma10-verify', // você inventa; mesmo valor no painel da Meta
  appSecret: process.env.APP_SECRET || '',                 // opcional, valida assinatura do webhook
  graphVersion: process.env.GRAPH_VERSION || 'v21.0',
  // Templates aprovados na Meta para follow-up fora da janela de 24h.
  // Veja TEMPLATES_META.md. Vazio = follow-up fica como "aguardando template".
  templateLanguage: process.env.TEMPLATE_LANGUAGE || 'pt_BR',
  templateFollowup1: process.env.TEMPLATE_FOLLOWUP_1 || '',
  templateFollowup3: process.env.TEMPLATE_FOLLOWUP_3 || '',
  templateFollowup7: process.env.TEMPLATE_FOLLOWUP_7 || '',
  // Painel / API
  adminPassword: process.env.ADMIN_PASSWORD || 'admin123',
  apiToken: process.env.API_TOKEN || '',
  outboundWebhookUrl: process.env.OUTBOUND_WEBHOOK_URL || '',
  // Empresa
  companyName: process.env.COMPANY_NAME || 'DMA10 Fit',
  siteUrl: process.env.SITE_URL || 'https://fit.dma10.com.br',
  checkoutUrl: process.env.CHECKOUT_URL || 'https://fit.dma10.com.br/checkout',
};

// Modo simulação: sem token ou sem PHONE_NUMBER_ID, nada real é enviado.
config.simulation = !(config.whatsappToken && config.phoneNumberId);

module.exports = config;
