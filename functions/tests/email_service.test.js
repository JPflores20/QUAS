/**
 * ==============================================================================
 * PROPIEDAD INTELECTUAL Y FIRMA DIGITAL
 * CREADOR DEL PROGRAMA: Ing. José Eduardo Ureño Flores
 * SISTEMA: QUAS Lab — Control Estadístico y Calidad de Procesos Cerveceros
 * Queda prohibida la remoción o alteración de esta firma sin la clave autorizada.
 * ==============================================================================
 *
 * email_service.test.js
 * [ES] Pruebas de plantillas sin enlaces (cero <a>/URLs) y transporte SMTP/Resend/Emulador.
 * [EN] Link-free email template tests and SMTP/Resend/Emulator delivery tests.
 */

import test from 'node:test';
import assert from 'node:assert/strict';
import {
  build_verification_pin_email,
  build_password_reset_pin_email
} from '../src/servicios_services/correo_mail/email_templates.js';
import { send_pin_email } from '../src/servicios_services/correo_mail/email_service.js';

function assert_no_links(content, label) {
  assert.equal(/<a\b/i.test(content), false, `${label} no debe contener etiquetas <a>`);
  assert.equal(/\bhref\s*=/i.test(content), false, `${label} no debe contener href=`);
  assert.equal(/https?:\/\//i.test(content), false, `${label} no debe contener URLs http/https`);
  assert.equal(/\/__\/auth/i.test(content), false, `${label} no debe contener /__/auth`);
}

test('Plantillas de verificación y recuperación destacan el PIN y tienen cero enlaces', () => {
  const verify_mail = build_verification_pin_email({ pin: '482910', expires_minutes: 15 });
  assert.ok(verify_mail.subject.includes('482910'));
  assert.ok(verify_mail.text.includes('482910'));
  assert.ok(verify_mail.html.includes('4 8 2 9 1 0'));
  assert_no_links(verify_mail.text, 'verify.text');
  assert_no_links(verify_mail.html, 'verify.html');

  const reset_mail = build_password_reset_pin_email({ pin: '009317', expires_minutes: 15 });
  assert.ok(reset_mail.subject.includes('009317'));
  assert.ok(reset_mail.text.includes('009317'));
  assert.ok(reset_mail.html.includes('0 0 9 3 1 7'));
  assert_no_links(reset_mail.text, 'reset.text');
  assert_no_links(reset_mail.html, 'reset.html');
});

test('Servicio de correo registra en consola en emulador local sin requerir SMTP real', async () => {
  const logs = [];
  const res = await send_pin_email(
    { to: 'analista@ab-inbev.com', purpose: 'email_verification', pin: '123456' },
    {
      env: { FUNCTIONS_EMULATOR: 'true' },
      logger: { info: (msg) => logs.push(msg) }
    }
  );
  assert.equal(res.delivered, true);
  assert.equal(res.provider, 'emulator_console');
  assert.ok(logs.some((line) => line.includes('123456') && line.includes('analista@ab-inbev.com')));
});

test('Servicio de correo carga nodemailer dinámicamente con timeouts de red SMTP', async () => {
  let captured_transport_cfg = null;
  let captured_mail = null;
  let loader_called = false;

  const res = await send_pin_email(
    { to: 'operador@ab-inbev.com', purpose: 'password_reset', pin: '778899' },
    {
      env: {
        SMTP_HOST: 'smtp.corp.local',
        SMTP_PORT: '587',
        SMTP_SECURE: 'false',
        SMTP_USER: 'noreply@ab-inbev.com',
        SMTP_PASS: 'secret',
        MAIL_FROM: 'QUAS Lab <noreply@ab-inbev.com>'
      },
      nodemailer_loader: async () => {
        loader_called = true;
        return {
          createTransport(cfg) {
            captured_transport_cfg = cfg;
            return {
              async sendMail(mail) {
                captured_mail = mail;
                return { messageId: 'smtp_msg_1' };
              }
            };
          }
        };
      }
    }
  );

  assert.equal(loader_called, true);
  assert.equal(res.provider, 'smtp');
  assert.equal(captured_transport_cfg.connectionTimeout, 10000);
  assert.equal(captured_transport_cfg.greetingTimeout, 10000);
  assert.equal(captured_transport_cfg.socketTimeout, 15000);
  assert.ok(captured_mail.text.includes('778899'));
  assert_no_links(captured_mail.html, 'smtp.html');
});

test('Servicio de correo soporta Resend API y rechaza si falta proveedor en producción', async () => {
  let fetch_url = '';
  const res = await send_pin_email(
    { to: 'lab@ab-inbev.com', purpose: 'email_verification', pin: '554433' },
    {
      env: { RESEND_API_KEY: 're_test_123', MAIL_FROM: 'QUAS <noreply@ab-inbev.com>' },
      fetch_impl: async (url) => {
        fetch_url = url;
        return { ok: true, json: async () => ({ id: 'resend_1' }) };
      }
    }
  );
  assert.equal(res.provider, 'resend');
  assert.equal(fetch_url, 'https://api.resend.com/emails');

  await assert.rejects(
    () => send_pin_email({ to: 'lab@ab-inbev.com', purpose: 'email_verification', pin: '554433' }, { env: {} }),
    /EMAIL_PROVIDER_NOT_CONFIGURED/
  );
});
