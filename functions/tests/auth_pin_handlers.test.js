/**
 * ==============================================================================
 * PROPIEDAD INTELECTUAL Y FIRMA DIGITAL
 * CREADOR DEL PROGRAMA: Ing. José Eduardo Ureño Flores
 * SISTEMA: QUAS Lab — Control Estadístico y Calidad de Procesos Cerveceros
 * Queda prohibida la remoción o alteración de esta firma sin la clave autorizada.
 * ==============================================================================
 *
 * auth_pin_handlers.test.js
 * [ES] Pruebas de los 5 endpoints Callables y del trigger optimizado de Custom Claims.
 * [EN] Integration tests for callable PIN endpoints and idempotent claims trigger.
 */

import test from 'node:test';
import assert from 'node:assert/strict';
import { create_pin_service } from '../src/servicios_services/autenticacion_pin/pin_service.js';
import {
  handle_request_email_verification_pin,
  handle_verify_email_pin,
  handle_request_password_reset_pin,
  handle_verify_password_reset_pin,
  handle_confirm_password_reset_with_pin
} from '../src/servicios_services/autenticacion_pin/auth_pin_handlers.js';
import { handle_user_profile_written } from '../src/servicios_services/autenticacion_pin/user_claims_trigger.js';
import { create_mock_firestore, create_mock_auth } from './pin_test_helpers.js';

function create_harness(users = []) {
  const db = create_mock_firestore();
  const auth = create_mock_auth(users);
  const sent_emails = [];
  let now = 1_700_000_000_000;
  const pin_service = create_pin_service({
    db,
    send_email: async (m) => { sent_emails.push(m); },
    now_fn: () => now
  });
  return { db, auth, sent_emails, pin_service, advance_ms: (ms) => { now += ms; } };
}

test('Verificación de correo: exige auth, verifica correo (@ab-inbev.com / @gmodelo.com.mx), actualiza emailVerified y claims', async () => {
  const ctx = create_harness([
    { uid: 'u1', email: 'jose.qa@gmodelo.com.mx', displayName: 'José QA', emailVerified: false, disabled: false, customClaims: {} }
  ]);

  await assert.rejects(() => handle_request_email_verification_pin(null, ctx), (err) => err.code === 'unauthenticated');

  const req_res = await handle_request_email_verification_pin({ uid: 'u1' }, ctx);
  assert.equal(req_res.sent, true);
  assert.equal(ctx.sent_emails.length, 1);

  const verify_res = await handle_verify_email_pin({ email: 'jose.qa@gmodelo.com.mx', pin: ctx.sent_emails[0].pin }, ctx);
  assert.equal(verify_res.verified, true);

  const updated_auth = await ctx.auth.getUser('u1');
  assert.equal(updated_auth.emailVerified, true);
  assert.equal(updated_auth.customClaims.role, 'operator');
  assert.equal(updated_auth.customClaims.corporateDomain, 'gmodelo.com.mx');
  assert.equal(ctx.db._dump('users').u1.emailVerified, true);
  assert.equal(ctx.db._dump('users').u1.status, 'active');
});

test('Recuperación en 3 pasos: anti-enumeración, resetToken, complejidad, emailVerified y revokeRefreshTokens', async () => {
  const ctx = create_harness([
    { uid: 'u2', email: 'maria@ab-inbev.com', displayName: 'María', emailVerified: false, disabled: false, customClaims: {} }
  ]);

  // Cuenta inexistente -> misma respuesta anti-enumeración y sin correo enviado
  const ghost = await handle_request_password_reset_pin({ email: 'noexiste@ab-inbev.com' }, ctx);
  assert.equal(ghost.sent, true);
  assert.equal(ctx.sent_emails.length, 0);

  // Cuenta existente -> envía PIN
  const real = await handle_request_password_reset_pin({ email: 'maria@ab-inbev.com' }, ctx);
  assert.equal(real.sent, true);
  assert.equal(ctx.sent_emails.length, 1);

  // Paso 2: PIN incorrecto falla con intentos restantes; PIN correcto emite resetToken
  await assert.rejects(
    () => handle_verify_password_reset_pin({ email: 'maria@ab-inbev.com', pin: '999999' }, ctx),
    (err) => err.details?.code === 'INVALID_PIN' && err.details?.attemptsRemaining === 4
  );

  const step2 = await handle_verify_password_reset_pin({ email: 'maria@ab-inbev.com', pin: ctx.sent_emails[0].pin }, ctx);
  assert.equal(step2.verified, true);
  assert.match(step2.resetToken, /^[a-f0-9]{64}$/);

  // Paso 3: contraseña débil (< 8 chars) no quema el token; contraseña válida actualiza, verifica email y revoca sesiones
  await assert.rejects(
    () => handle_confirm_password_reset_with_pin({ email: 'maria@ab-inbev.com', resetToken: step2.resetToken, newPassword: 'Pass12!' }, ctx),
    (err) => err.code === 'invalid-argument'
  );

  const step3 = await handle_confirm_password_reset_with_pin({
    email: 'maria@ab-inbev.com',
    resetToken: step2.resetToken,
    newPassword: 'NuevaClave.2026#'
  }, ctx);
  assert.equal(step3.reset, true);

  const updated = await ctx.auth.getUser('u2');
  assert.equal(updated.password, 'NuevaClave.2026#');
  assert.equal(updated.emailVerified, true);
  assert.deepEqual(ctx.auth.revoked_uids, ['u2']);
});

test('Trigger users/{userId}: omite escrituras redundantes cuando no cambian rol ni estado', async () => {
  const auth = create_mock_auth([
    { uid: 'u3', email: 'sup@ab-inbev.com', customClaims: { role: 'operator', corporateDomain: 'ab-inbev.com' } }
  ]);

  const no_change = await handle_user_profile_written({
    params: { userId: 'u3' },
    data: {
      before: { data: () => ({ role: 'operator', status: 'active', emailVerified: true, displayName: 'A' }) },
      after: { data: () => ({ role: 'operator', status: 'active', emailVerified: true, displayName: 'B' }) }
    }
  }, { auth });
  assert.equal(no_change.synced, false);
  assert.equal(no_change.reason, 'no_relevant_field_changes');
  assert.equal(auth.claims_updates.length, 0);

  const role_changed = await handle_user_profile_written({
    params: { userId: 'u3' },
    data: {
      before: { data: () => ({ role: 'operator', status: 'active', emailVerified: true }) },
      after: { data: () => ({ role: 'supervisor', status: 'active', emailVerified: true }) }
    }
  }, { auth });
  assert.equal(role_changed.synced, true);
  assert.equal(auth.claims_updates[0].claims.role, 'supervisor');
});
