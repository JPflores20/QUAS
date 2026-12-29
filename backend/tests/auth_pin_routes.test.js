/**
 * ==============================================================================
 * PROPIEDAD INTELECTUAL Y FIRMA DIGITAL
 * CREADOR DEL PROGRAMA: Ing. José Eduardo Ureño Flores
 * SISTEMA: QUAS Lab — Control Estadístico y Calidad de Procesos Cerveceros
 * Queda prohibida la remoción o alteración de esta firma sin la clave autorizada.
 * ==============================================================================
 *
 * auth_pin_routes.test.js
 * [ES] Pruebas HTTP y de ciclo de vida para las rutas PIN en Express (sin Blaze).
 * [EN] Express HTTP & transactional PIN/token tests for Spark-free PIN authentication.
 */

import test from 'node:test';
import assert from 'node:assert/strict';
import express from 'express';
import { create_auth_pin_router } from '../src/rutas_routes/auth_pin_routes.js';

function create_mock_db() {
  const store = new Map();
  const col = (c) => (store.has(c) ? store.get(c) : (store.set(c, new Map()), store.get(c)));
  const doc_ref = (c, id) => ({
    id, path: `${c}/${id}`,
    async get() { const m = col(c); const ex = m.has(id); return { exists: ex, id, data: () => (ex ? structuredClone(m.get(id)) : undefined) }; },
    async set(data, opts = {}) { const m = col(c); m.set(id, opts.merge && m.has(id) ? { ...m.get(id), ...structuredClone(data) } : structuredClone(data)); }
  });
  return {
    collection: (c) => ({ doc: (id) => doc_ref(c, id) }),
    async runTransaction(fn) {
      const staged = [];
      const tx = {
        get: (r) => r.get(),
        set: (r, d, opts) => staged.push({ op: 'set', r, d: structuredClone(d), opts }),
        update: (r, p) => staged.push({ op: 'update', r, p: structuredClone(p) }),
        delete: (r) => staged.push({ op: 'delete', r })
      };
      const out = await fn(tx);
      for (const a of staged) {
        const [c, id] = a.r.path.split('/'); const m = col(c);
        if (a.op === 'set') m.set(id, a.opts?.merge && m.has(id) ? { ...m.get(id), ...a.d } : a.d);
        else if (a.op === 'update') m.set(id, { ...m.get(id), ...a.p });
        else if (a.op === 'delete') m.delete(id);
      }
      return out;
    },
    dump: (c) => Object.fromEntries(col(c).entries())
  };
}

function create_mock_auth(users = []) {
  const by_uid = new Map(users.map((u) => [u.uid, structuredClone(u)]));
  const by_email = new Map(users.map((u) => [u.email.toLowerCase(), u.uid]));
  const revoked = [];
  return {
    revoked,
    async verifyIdToken(tok) { if (!tok.startsWith('tok_')) throw new Error('bad'); return { uid: tok.slice(4) }; },
    async getUser(uid) { const u = by_uid.get(uid); if (!u) throw new Error('missing'); return structuredClone(u); },
    async getUserByEmail(email) { const uid = by_email.get(email.toLowerCase()); if (!uid) throw new Error('missing'); return structuredClone(by_uid.get(uid)); },
    async updateUser(uid, patch) { Object.assign(by_uid.get(uid), patch); },
    async setCustomUserClaims(uid, claims) { by_uid.get(uid).customClaims = structuredClone(claims); },
    async revokeRefreshTokens(uid) { revoked.push(uid); }
  };
}

async function with_pin_server(deps, run_fn) {
  const app = express();
  app.use(express.json());
  app.use('/api/v1/auth/pin', create_auth_pin_router({ ...deps, rate_limiter: (_q, _s, n) => n() }));
  const server = await new Promise((resolve) => { const s = app.listen(0, '127.0.0.1', () => resolve(s)); });
  try { await run_fn(`http://127.0.0.1:${server.address().port}/api/v1/auth/pin`); } finally { server.close(); }
}

test('PIN Backend HTTP: responde 503 sin credenciales Admin y 401 sin token Bearer', async () => {
  await with_pin_server({ db: null, auth: null }, async (base) => {
    const r = await fetch(`${base}/request-verification`, { method: 'POST' });
    assert.equal(r.status, 503);
    assert.equal((await r.json()).code, 'AUTH_SERVICE_UNAVAILABLE');
  });
  await with_pin_server({ db: create_mock_db(), auth: create_mock_auth() }, async (base) => {
    const r = await fetch(`${base}/request-verification`, { method: 'POST' });
    assert.equal(r.status, 401);
  });
});

test('PIN Backend HTTP: verificación (@gmodelo.com.mx), hasheo sin texto plano, bloqueo 5 intentos y rollback', async () => {
  const db = create_mock_db();
  const auth = create_mock_auth([{ uid: 'u1', email: 'ana@gmodelo.com.mx', emailVerified: false, customClaims: {} }]);
  let sent = []; let fail_next = false; let now = 1_700_000_000_000;

  await with_pin_server({
    db, auth, now_fn: () => now,
    send_email: async (m) => { if (fail_next) throw new Error('SMTP_DOWN'); sent.push(m); }
  }, async (base) => {
    fail_next = true;
    const failed_mail = await fetch(`${base}/request-verification`, { method: 'POST', headers: { Authorization: 'Bearer tok_u1' } });
    assert.equal(failed_mail.status, 500);
    fail_next = false;

    const req_ok = await fetch(`${base}/request-verification`, { method: 'POST', headers: { Authorization: 'Bearer tok_u1' } });
    assert.equal(req_ok.status, 200);
    const pin = sent[0].pin;
    assert.match(pin, /^\d{6}$/);
    const raw_doc = Object.values(db.dump('auth_pins'))[0];
    assert.equal(JSON.stringify(raw_doc).includes(pin), false);

    const post_json = (p, b) => fetch(`${base}${p}`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(b) });
    assert.equal((await post_json('/verify-email', { email: 'ana@gmodelo.com.mx', pin })).status, 200);
    assert.equal((await post_json('/verify-email', { email: 'ana@gmodelo.com.mx', pin })).status, 400);

    const user = await auth.getUser('u1');
    assert.equal(user.emailVerified, true);
    assert.equal(user.customClaims.corporateDomain, 'gmodelo.com.mx');

    for (let i = 0; i < 4; i++) {
      const r_bad = await post_json('/request-reset', { email: 'ghost@gmodelo.com.mx' });
      assert.equal(r_bad.status, 200);
      now += 61_000;
    }
    assert.equal((await post_json('/request-reset', { email: 'ana@gmodelo.com.mx' })).status, 200);
    for (let i = 0; i < 5; i++) {
      const att = await post_json('/verify-reset', { email: 'ana@gmodelo.com.mx', pin: '000000' });
      assert.equal(att.status, i === 4 ? 429 : 400);
    }
    now += 61_000;
    assert.equal((await post_json('/request-reset', { email: 'ana@gmodelo.com.mx' })).status, 200);
    const step2 = await (await post_json('/verify-reset', { email: 'ana@gmodelo.com.mx', pin: sent[2].pin })).json();
    assert.equal(step2.verified, true);

    assert.equal((await post_json('/confirm-reset', { email: 'ana@gmodelo.com.mx', resetToken: step2.resetToken, newPassword: 'Pass12!' })).status, 400);
    const step3 = await post_json('/confirm-reset', { email: 'ana@gmodelo.com.mx', resetToken: step2.resetToken, newPassword: 'NuevaClave.2026#' });
    assert.equal(step3.status, 200);
    assert.deepEqual(auth.revoked, ['u1']);
  });
});

test('PIN Backend HTTP: separa error 401 de token vs errores 403/429/500 reales al solicitar PIN', async () => {
  const db = create_mock_db();
  const auth = create_mock_auth([{ uid: 'u1', email: 'ana@gmodelo.com.mx', emailVerified: false, customClaims: {} }]);

  await with_pin_server({ db, auth, send_email: async () => { throw new Error('MISSING_EMAIL_PROVIDER'); } }, async (base) => {
    const invalid_tok = await fetch(`${base}/request-verification`, { method: 'POST', headers: { Authorization: 'Bearer bad_tok' } });
    assert.equal(invalid_tok.status, 401);
    assert.equal((await invalid_tok.json()).code, 'INVALID_AUTH_TOKEN');

    const mail_err = await fetch(`${base}/request-verification`, { method: 'POST', headers: { Authorization: 'Bearer tok_u1' } });
    assert.equal(mail_err.status, 500);
    assert.equal((await mail_err.json()).code, 'EMAIL_DELIVERY_FAILED');
  });

  await with_pin_server({
    db, auth,
    handlers: {
      request_email_verification_pin: async () => { const err = new Error('Límite horario'); err.status = 429; err.code = 'HOURLY_RATE_LIMIT_EXCEEDED'; throw err; }
    }
  }, async (base) => {
    const rate_res = await fetch(`${base}/request-verification`, { method: 'POST', headers: { Authorization: 'Bearer tok_u1' } });
    assert.equal(rate_res.status, 429);
    assert.equal((await rate_res.json()).code, 'HOURLY_RATE_LIMIT_EXCEEDED');
  });
});
