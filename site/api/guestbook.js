// GET  /api/guestbook -> { entries: [{id, name, from, msg, ts}] } approved entries, newest first (max 100)
// POST /api/guestbook {name, from?, msg, website (honeypot)} -> { ok:true, pending, entry }
import { getDoc, getSite, updateDoc } from './_lib/store.js';
import { send, methodNotAllowed, jsonBody, isJson, sameOrigin, fetchT } from './_lib/http.js';
import { EMPTY_GUESTBOOK, LIMITS, oneLine, randomBase36, ipHash, publicEntry, listOf, storageError } from './_lib/visitors.js';

const DAY = 864e5;
const PER_DAY = 3;
const GAP_MS = 30_000;
const LINK_RE = /https?:\/\/|www\./i;

async function notifyResend(entry) {
  const key = process.env.RESEND_API_KEY;
  if (!key) return false;
  const to = (process.env.GUESTBOOK_TO_EMAIL || process.env.CONTACT_TO || 'pradiptakhan005@gmail.com')
    .split(',').map((s) => s.trim()).filter(Boolean);
  if (!to.length) return false;
  const lines = [
    `Name: ${entry.name}`,
    ...(entry.from ? [`From: ${entry.from}`] : []),
    `Message: ${entry.msg}`,
    `Time: ${new Date(entry.ts).toISOString()}`,
  ];
  try {
    const r = await fetchT('https://api.resend.com/emails', {
      method: 'POST',
      headers: { Authorization: `Bearer ${key}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({
        from: process.env.CONTACT_FROM || 'PK XP <onboarding@resend.dev>',
        to,
        subject: `New PK-XP Guestbook Entry from ${entry.name}`,
        text: lines.join('\n') + '\n',
      }),
    }, 5000);
    if (r.ok) return true;
    console.error('[api/guestbook] resend', r.status, (await r.text()).slice(0, 200));
    return false;
  } catch (e) {
    console.error('[api/guestbook] resend failed', e?.message);
    return false;
  }
}

export default async function handler(req, res) {
  if (req.method === 'GET' || req.method === 'HEAD') return list(res);
  if (req.method !== 'POST') return methodNotAllowed(res, ['GET', 'POST']);
  if (!isJson(req)) return send(res, 415, { ok: false, error: 'expected_json' });
  if (!sameOrigin(req)) return send(res, 403, { ok: false, error: 'bad_origin' });
  const b = jsonBody(req);
  if (!b || typeof b !== 'object' || Array.isArray(b)) return send(res, 400, { ok: false, error: 'invalid_json' });

  const name = oneLine(b.name);
  const from = oneLine(b.from);
  const msg = oneLine(b.msg);
  const now = Date.now();
  const fresh = { id: randomBase36(10), name: name.slice(0, LIMITS.gbName), from: from.slice(0, LIMITS.gbFrom), msg: msg.slice(0, LIMITS.gbMsg), ts: now };

  // Honeypot: bots fill every field. Pretend success, store nothing.
  if (b.website) return send(res, 200, { ok: true, pending: true, entry: fresh });

  const errors = [];
  if (!name) errors.push('Please sign with your name.');
  else if (name.length > LIMITS.gbName) errors.push(`That name is a little long (max ${LIMITS.gbName} characters).`);
  if (from.length > LIMITS.gbFrom) errors.push(`"From" is a little long (max ${LIMITS.gbFrom} characters).`);
  if (!msg) errors.push('Please write a short message.');
  else if (msg.length > LIMITS.gbMsg) errors.push(`The message is too long (max ${LIMITS.gbMsg} characters).`);
  if (LINK_RE.test(msg) || LINK_RE.test(name) || LINK_RE.test(from)) errors.push('Links are not allowed in the guestbook. Please take the web address out and sign again.');
  if (errors.length) return send(res, 400, { ok: false, error: 'validation_failed', errors });

  let limited = null;
  let entry = { ...fresh, ok: true };
  let stored = false;
  try {
    let auto = false;
    try { auto = (await getSite()).settings?.guestbookAuto === true; } catch { auto = false; }
    const who = ipHash(req);
    await updateDoc('guestbook', EMPTY_GUESTBOOK, (doc) => {
      const entries = listOf(doc, 'entries').filter(Boolean);
      const mine = entries.filter((e) => e.ipHash === who && now - e.ts < DAY);
      const latest = mine.reduce((m, e) => Math.max(m, e.ts), 0);
      limited = null;
      if (latest && now - latest < GAP_MS) limited = { error: 'slow_down', retryAfter: Math.ceil((GAP_MS - (now - latest)) / 1000) };
      else if (mine.length >= PER_DAY) {
        const oldest = mine.reduce((m, e) => Math.min(m, e.ts), now);
        limited = { error: 'too_many_entries', retryAfter: Math.max(1, Math.ceil((oldest + DAY - now) / 1000)) };
      }
      if (limited) return undefined;
      entry = { ...fresh, ok: auto, ipHash: who };
      return { entries: [entry, ...entries].slice(0, LIMITS.gbEntries) };
    });
    stored = true;
  } catch (e) {
    console.warn('[api/guestbook] storage unavailable, continuing with email notify only:', e?.message);
    stored = false;
  }

  if (limited) {
    const message = limited.error === 'slow_down' ? 'You just signed. Give it half a minute before signing again.' : 'You have already signed a few times today. Come back tomorrow.';
    return send(res, 429, { ok: false, ...limited, errors: [message] }, { 'Retry-After': String(limited.retryAfter) });
  }

  const emailed = await notifyResend(entry);
  if (!stored && !emailed && !process.env.RESEND_API_KEY) {
    const { status, body } = storageError(Object.assign(new Error('storage_not_configured'), { code: 'storage_not_configured' }));
    return send(res, status, body);
  }
  send(res, 200, { ok: true, pending: stored ? !entry.ok : false, stored, emailed, entry: publicEntry(entry) });
}

async function list(res) {
  try {
    const entries = listOf(await getDoc('guestbook', EMPTY_GUESTBOOK), 'entries')
      .filter((e) => e && e.ok === true).slice(0, LIMITS.gbPublic).map(publicEntry);
    send(res, 200, { entries, stored: true });
  } catch (e) {
    console.warn('[api/guestbook] list storage unavailable:', e?.message);
    send(res, 200, { entries: [], stored: false });
  }
}
