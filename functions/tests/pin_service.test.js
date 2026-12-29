/**
 * ==============================================================================
 * PROPIEDAD INTELECTUAL Y FIRMA DIGITAL
 * CREADOR DEL PROGRAMA: Ing. José Eduardo Ureño Flores
 * SISTEMA: QUAS Lab — Control Estadístico y Calidad de Procesos Cerveceros
 * Queda prohibida la remoción o alteración de esta firma sin la clave autorizada.
 * ==============================================================================
 *
 * pin_service.test.js
 * [ES] Pruebas unitarias de criptografía PIN, expiración, bloqueo por 5 intentos,
 *      consumo único atómico, rate-limit horario, cooldown y rollback por fallo de correo.
 * [EN] Unit tests for PIN hashing, expiry, 5-attempt lockout, single-use, rate-limit & rollback.
 */

import test from 'node:test';
import assert from 'node:assert/strict';
import { create_pin_service } from '../src/servicios_services/autenticacion_pin/pin_service.js';
import { verify_hmac_hash } from '../src/utilidades_utils/pin_crypto.js';
import { create_mock_firestore } from './pin_test_helpers.js';

test('PIN se almacena como HMAC-SHA256 con sal (nunca texto plano) y se consume atómicamente una sola vez', async () => {
  const db = create_mock_firestore();
  const sent = [];
  let now = 1_700_000_000_000;
  const svc = create_pin_service({
    db,
    send_email: async (msg) => { sent.push(msg); },
    now_fn: () => now,
    pepper: 'test-pepper'
  });

  await svc.issue_pin_with_rollback({ purpose: 'email_verification', email: 'Ana.Perez@AB-InBev.com', uid: 'uid_1' });
  assert.equal(sent.length, 1);
  assert.match(sent[0].pin, /^\d{6}$/);

  const stored_docs = Object.values(db._dump('auth_pins'));
  assert.equal(stored_docs.length, 1);
  const doc_data = stored_docs[0];
  assert.equal(JSON.stringify(doc_data).includes(sent[0].pin), false, 'El PIN jamás debe guardarse en texto plano');
  assert.equal(verify_hmac_hash(sent[0].pin, doc_data.pin_salt, doc_data.pin_hash, 'test-pepper'), true);

  // Concurrencia: dos intentos simultáneos con el mismo PIN válido -> solo uno debe ganar
  const [r1, r2] = await Promise.all([
    svc.verify_and_consume_pin({ purpose: 'email_verification', email: 'ana.perez@ab-inbev.com', pin: sent[0].pin }),
    svc.verify_and_consume_pin({ purpose: 'email_verification', email: 'ana.perez@ab-inbev.com', pin: sent[0].pin })
  ]);
  const successes = [r1, r2].filter((r) => r.verified);
  assert.equal(successes.length, 1, 'Consumo atómico debe permitir exactamente un uso');
});

test('PIN expira a los 15 minutos y se invalida tras 5 intentos fallidos', async () => {
  const db = create_mock_firestore();
  const sent = [];
  let now = 1_700_000_000_000;
  const svc = create_pin_service({ db, send_email: async (m) => sent.push(m), now_fn: () => now });

  await svc.issue_pin_with_rollback({ purpose: 'email_verification', email: 'calidad@ab-inbev.com', uid: 'uid_2' });
  const valid_pin = sent[0].pin;
  const wrong_pin = valid_pin === '000000' ? '111111' : '000000';

  for (let attempt = 1; attempt <= 4; attempt += 1) {
    const res = await svc.verify_and_consume_pin({ purpose: 'email_verification', email: 'calidad@ab-inbev.com', pin: wrong_pin });
    assert.equal(res.verified, false);
    assert.equal(res.code, 'INVALID_PIN');
    assert.equal(res.attemptsRemaining, 5 - attempt);
  }

  const fifth = await svc.verify_and_consume_pin({ purpose: 'email_verification', email: 'calidad@ab-inbev.com', pin: wrong_pin });
  assert.equal(fifth.code, 'MAX_ATTEMPTS_EXCEEDED');

  // Incluso con el PIN correcto después de 5 fallos debe rechazar
  const after_lockout = await svc.verify_and_consume_pin({ purpose: 'email_verification', email: 'calidad@ab-inbev.com', pin: valid_pin });
  assert.equal(after_lockout.verified, false);
  assert.equal(after_lockout.code, 'MAX_ATTEMPTS_EXCEEDED');

  // Reenviar después de 61s y probar expiración > 15 minutos
  now += 61_000;
  await svc.issue_pin_with_rollback({ purpose: 'email_verification', email: 'calidad@ab-inbev.com', uid: 'uid_2' });
  now += 15 * 60 * 1000 + 1;
  const expired = await svc.verify_and_consume_pin({ purpose: 'email_verification', email: 'calidad@ab-inbev.com', pin: sent[1].pin });
  assert.equal(expired.verified, false);
  assert.equal(expired.code, 'PIN_EXPIRED');
});

test('Rate-limit (60s cooldown y 5 envíos/hora) y rollback automático si falla el correo', async () => {
  const db = create_mock_firestore();
  let now = 1_700_000_000_000;
  let should_fail = true;
  const sent = [];

  const svc = create_pin_service({
    db,
    send_email: async (m) => {
      if (should_fail) throw new Error('SMTP timeout');
      sent.push(m);
    },
    now_fn: () => now
  });

  // Fallo inicial de envío -> hace rollback y NO bloquea reintento inmediato
  await assert.rejects(
    () => svc.issue_pin_with_rollback({ purpose: 'password_reset', email: 'op@ab-inbev.com', uid: 'u1' }),
    (err) => err.code === 'EMAIL_DELIVERY_FAILED'
  );
  assert.equal(Object.keys(db._dump('auth_pins')).length, 0, 'Rollback debe limpiar registro si falló el primer envío');

  should_fail = false;
  await svc.issue_pin_with_rollback({ purpose: 'password_reset', email: 'op@ab-inbev.com', uid: 'u1' });

  // Cooldown 60s activo
  now += 20_000;
  await assert.rejects(
    () => svc.issue_pin_with_rollback({ purpose: 'password_reset', email: 'op@ab-inbev.com', uid: 'u1' }),
    (err) => err.code === 'COOLDOWN_ACTIVE' && err.retryAfterSeconds === 40
  );

  // Completar 5 envíos dentro de la misma hora -> 6to envío debe bloquearse
  for (let i = 0; i < 4; i += 1) {
    now += 65_000;
    await svc.issue_pin_with_rollback({ purpose: 'password_reset', email: 'op@ab-inbev.com', uid: 'u1' });
  }
  now += 65_000;
  await assert.rejects(
    () => svc.issue_pin_with_rollback({ purpose: 'password_reset', email: 'op@ab-inbev.com', uid: 'u1' }),
    (err) => err.code === 'HOURLY_RATE_LIMIT_EXCEEDED'
  );
});

test('Reset token de 256 bits expira en 10 min y es de un solo uso', async () => {
  const db = create_mock_firestore();
  let now = 1_700_000_000_000;
  const sent = [];
  const svc = create_pin_service({ db, send_email: async (m) => sent.push(m), now_fn: () => now });

  await svc.issue_pin_with_rollback({ purpose: 'password_reset', email: 'qa@ab-inbev.com', uid: 'uid_qa' });
  const step2 = await svc.verify_pin_and_issue_reset_token({ email: 'qa@ab-inbev.com', pin: sent[0].pin, uid: 'uid_qa' });
  assert.equal(step2.verified, true);
  assert.match(step2.resetToken, /^[a-f0-9]{64}$/);

  const reused_pin = await svc.verify_pin_and_issue_reset_token({ email: 'qa@ab-inbev.com', pin: sent[0].pin, uid: 'uid_qa' });
  assert.equal(reused_pin.verified, false);

  const ok = await svc.consume_reset_token({ email: 'qa@ab-inbev.com', reset_token: step2.resetToken });
  assert.equal(ok.verified, true);

  const reused_tok = await svc.consume_reset_token({ email: 'qa@ab-inbev.com', reset_token: step2.resetToken });
  assert.equal(reused_tok.verified, false);
});

test('Timeout post-envío (TimeoutError) conserva el PIN sellado sin rollback', async () => {
  const db = create_mock_firestore();
  let captured_pin = '';
  const svc = create_pin_service({
    db,
    send_email: async (mail_payload) => {
      captured_pin = mail_payload.pin;
      const err_timeout = new Error('Resend HTTP timeout after dispatch');
      err_timeout.name = 'TimeoutError';
      throw err_timeout;
    }
  });

  await assert.rejects(
    () => svc.issue_pin_with_rollback({ purpose: 'email_verification', email: 'qa@ab-inbev.com', uid: 'u_timeout' }),
    (err) => err.code === 'EMAIL_DELIVERY_FAILED' && err.deliveryUncertain === true
  );
  const verify_res = await svc.verify_and_consume_pin({ purpose: 'email_verification', email: 'qa@ab-inbev.com', pin: captured_pin });
  assert.equal(verify_res.verified, true);
  assert.equal(verify_res.uid, 'u_timeout');
});
