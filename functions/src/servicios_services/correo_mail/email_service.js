/**
 * ==============================================================================
 * PROPIEDAD INTELECTUAL Y FIRMA DIGITAL
 * CREADOR DEL PROGRAMA: Ing. José Eduardo Ureño Flores
 * SISTEMA: QUAS Lab — Control Estadístico y Calidad de Procesos Cerveceros
 * Queda prohibida la remoción o alteración de esta firma sin la clave autorizada.
 * ==============================================================================
 *
 * email_service.js
 * [ES] Servicio de envío de correos transaccionales sin enlaces con soporte SMTP
 *      (carga dinámica de nodemailer y timeouts de red), Resend API y registro en emulador.
 * [EN] Link-free transactional email delivery supporting dynamic SMTP, Resend API, and emulator logs.
 */

import { build_verification_pin_email, build_password_reset_pin_email } from './email_templates.js';

const SMTP_TIMEOUTS = Object.freeze({
  connectionTimeout: 10000,
  greetingTimeout: 10000,
  socketTimeout: 15000
});

/** Selecciona plantilla de correo libre de enlaces según propósito del PIN. */
export function render_pin_email_payload({ purpose, pin, expires_minutes = 15 }) {
  if (purpose === 'email_verification') {
    return build_verification_pin_email({ pin, expires_minutes });
  }
  return build_password_reset_pin_email({ pin, expires_minutes });
}

/** Envía correo usando SMTP mediante importación diferida de nodemailer. */
async function send_via_smtp({ env, to, subject, text, html, nodemailer_loader }) {
  const nodemailer_mod = nodemailer_loader
    ? await nodemailer_loader()
    : await import('nodemailer');
  const nodemailer_api = nodemailer_mod.default || nodemailer_mod;

  const smtp_port = Number(env.SMTP_PORT || 587);
  const smtp_secure = String(env.SMTP_SECURE || '').toLowerCase() === 'true' || smtp_port === 465;

  const transporter = nodemailer_api.createTransport({
    host: env.SMTP_HOST,
    port: smtp_port,
    secure: smtp_secure,
    auth: {
      user: env.SMTP_USER,
      pass: env.SMTP_PASS
    },
    ...SMTP_TIMEOUTS
  });

  const from_address = env.MAIL_FROM || env.SMTP_USER;
  const info = await transporter.sendMail({ from: from_address, to, subject, text, html });
  return { delivered: true, provider: 'smtp', message_id: info?.messageId || null };
}

/** Envía correo usando la API HTTP transaccional de Resend con timeout acotado. */
async function send_via_resend({ env, to, subject, text, html, fetch_impl }) {
  const http_fetch = fetch_impl || globalThis.fetch;
  const from_address = env.MAIL_FROM || 'QUAS Lab <onboarding@resend.dev>';

  const response = await http_fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${env.RESEND_API_KEY}`,
      'Content-Type': 'application/json'
    },
    body: JSON.stringify({ from: from_address, to: [to], subject, text, html }),
    signal: AbortSignal.timeout(10000)
  });

  if (!response.ok) {
    const error_text = await response.text().catch(() => '');
    throw new Error(`RESEND_HTTP_${response.status}: ${error_text || response.statusText}`);
  }
  const result = await response.json().catch(() => ({}));
  return { delivered: true, provider: 'resend', message_id: result?.id || null };
}

/**
 * Envía el PIN de 6 dígitos por SMTP, API transaccional o registro en emulador.
 * @param {Object} params
 * @param {string} params.to - Correo corporativo destinatario
 * @param {'email_verification'|'password_reset'} params.purpose - Tipo de flujo
 * @param {string} params.pin - PIN numérico de 6 dígitos
 * @param {number} [params.expires_minutes=15] - Minutos de vigencia
 * @param {Object} [deps={}] - Dependencias inyectables para pruebas unitarias
 */
export async function send_pin_email(
  { to, purpose, pin, expires_minutes = 15 },
  deps = {}
) {
  const env = deps.env || process.env;
  const logger = deps.logger || console;
  const is_emulator = String(env.FUNCTIONS_EMULATOR || '').toLowerCase() === 'true';
  const payload = render_pin_email_payload({ purpose, pin, expires_minutes });

  if (is_emulator) {
    logger.info(`[QUAS AUTH EMULATOR] PIN (${purpose}) para ${to}: ${pin} (expira en ${expires_minutes} min)`);
  }

  const has_smtp = Boolean(env.SMTP_HOST && env.SMTP_USER && env.SMTP_PASS);
  if (has_smtp) {
    return send_via_smtp({
      env,
      to,
      ...payload,
      nodemailer_loader: deps.nodemailer_loader
    });
  }

  if (env.RESEND_API_KEY) {
    return send_via_resend({
      env,
      to,
      ...payload,
      fetch_impl: deps.fetch_impl
    });
  }

  if (is_emulator) {
    return { delivered: true, provider: 'emulator_console', message_id: `emu_${Date.now()}` };
  }

  throw new Error('EMAIL_PROVIDER_NOT_CONFIGURED: Configura SMTP_* o RESEND_API_KEY en functions/.env.');
}
