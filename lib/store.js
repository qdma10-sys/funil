'use strict';
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const config = require('./config');
const { MESSAGES, QUICK_REPLIES } = require('./defaults');

const DB_FILE = path.join(config.root, 'data', 'db.json');

function defaultDb() {
  return {
    conversations: {}, // phone -> conversa
    followups: [],     // {id, phone, step, dueAt, status, createdAt, sentAt}
    settings: {
      whatsappNumber: config.whatsappNumber,
      companyName: config.companyName,
      siteUrl: config.siteUrl,
      checkoutUrl: config.checkoutUrl,
      automationOn: true,
      followupsOn: true,
      businessHours: { start: '08:00', end: '18:00', days: [1, 2, 3, 4, 5, 6] }, // 0=dom
      outboundWebhookUrl: config.outboundWebhookUrl,
      messages: { ...MESSAGES },
      quickReplies: JSON.parse(JSON.stringify(QUICK_REPLIES)),
    },
  };
}

let db = null;
let saveTimer = null;

function load() {
  if (db) return db;
  try {
    if (fs.existsSync(DB_FILE)) {
      db = JSON.parse(fs.readFileSync(DB_FILE, 'utf8'));
      const def = defaultDb();
      db.conversations = db.conversations || {};
      db.followups = db.followups || [];
      db.settings = { ...def.settings, ...(db.settings || {}) };
      db.settings.messages = { ...MESSAGES, ...(db.settings.messages || {}) };
      if (!Array.isArray(db.settings.quickReplies) || !db.settings.quickReplies.length) {
        db.settings.quickReplies = def.settings.quickReplies;
      }
    } else {
      db = defaultDb();
      save(true);
    }
  } catch (e) {
    const copy = DB_FILE + '.corrompido-' + Date.now();
    try { fs.copyFileSync(DB_FILE, copy); } catch (_) {}
    throw new Error('db.json ilegível (cópia em ' + copy + '). Restaure um backup: ' + e.message);
  }
  return db;
}

// Escrita atômica: grava em arquivo temporário e renomeia.
function save(immediate) {
  const write = () => {
    try {
      fs.mkdirSync(path.dirname(DB_FILE), { recursive: true });
      const tmp = DB_FILE + '.tmp';
      fs.writeFileSync(tmp, JSON.stringify(db, null, 2));
      fs.renameSync(tmp, DB_FILE);
    } catch (e) {
      console.error('[db] erro ao salvar:', e.message);
    }
  };
  if (immediate) { write(); return; }
  clearTimeout(saveTimer);
  saveTimer = setTimeout(write, 150);
}

function uid() { return crypto.randomBytes(8).toString('hex'); }
function now() { return new Date().toISOString(); }

function getConversation(phone, name) {
  const d = load();
  let c = d.conversations[phone];
  if (!c) {
    c = {
      phone,
      name: name || '',
      category: 'novo',
      stage: 'inicio',
      tags: [],
      notes: '',
      botPaused: false,
      humanActive: false,
      optOut: false,
      lead: { alunos: null, controleAtual: '', origem: 'whatsapp' },
      messages: [], // {id, dir:'in'|'out', from:'cliente'|'robo'|'atendente', type, text, at, status}
      createdAt: now(),
      updatedAt: now(),
      lastInboundAt: null,
      unread: 0,
    };
    d.conversations[phone] = c;
    save();
    return { conv: c, isNew: true };
  }
  if (name && !c.name) c.name = name;
  return { conv: c, isNew: false };
}

function addMessage(conv, msg) {
  const m = { id: uid(), at: now(), status: 'sent', type: 'text', ...msg };
  conv.messages.push(m);
  conv.updatedAt = m.at;
  if (m.dir === 'in') { conv.lastInboundAt = m.at; conv.unread += 1; }
  save();
  return m;
}

module.exports = { load, save, getConversation, addMessage, uid, now, DB_FILE };
