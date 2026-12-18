/**
 * ==============================================================================
 * PROPIEDAD INTELECTUAL Y FIRMA DIGITAL
 * CREADOR DEL PROGRAMA: Ing. José Eduardo Ureño Flores
 * SISTEMA: QUAS Lab — Control Estadístico y Calidad de Procesos Cerveceros
 * Queda prohibida la remoción o alteración de esta firma sin la clave autorizada.
 * ==============================================================================
 *
 * pin_email_sender.js
 * [ES] Envío de correos sin enlaces usando SMTP (nodemailer dinámico) o Resend API.
 * [EN] Link-free email delivery via dynamic SMTP (nodemailer) or Resend HTTP API.
 */

import { build_verification_pin_email, build_password_reset_pin_email } from './pin_email_templates.js';

const SMTP_TIMEOUTS = Object.freeze({ connectionTimeout: 10000, greetingTimeout: 10000, socketTimeout: 15000 });

export function render_pin_email_payload({ purpose, pin, expires_minutes = 15 }) {
  return purpose === 'email_verification'
    ? build_verification_pin_email({ pin, expires_minutes })
    : build_password_reset_pin_email({ pin, expires_minutes });
}

async function send_via_smtp({ env, to, subject, text, html, nodemailer_loader }) {
  const mod = nodemailer_loader ? await nodemailer_loader() : await import('nodemailer');
  const nodemailer_api = mod.default || mod;
  const smtp_port = Number(env.SMTP_PORT || 587);
  const smtp_secure = String(env.SMTP_SECURE || '').toLowerCase() === 'true' || smtp_port === 465;

  const transporter = nodemailer_api.createTransport({
    host: env.SMTP_HOST,
    port: smtp_port,
    secure: smtp_secure,
    auth: { user: env.SMTP_USER, pass: env.SMTP_PASS },
    ...SMTP_TIMEOUTS
  });
  const info = await transporter.sendMail({ from: env.MAIL_FROM || env.SMTP_USER, to, subject, text, html });
  return { delivered: true, provider: 'smtp', message_id: info?.messageId || null };
}

async function send_via_resend({ env, to, subject, text, html, fetch_impl }) {
  const http_fetch = fetch_impl || globalThis.fetch;
  const response = await http_fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: { Authorization: `Bearer ${env.RESEND_API_KEY}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({ from: env.MAIL_FROM || 'QUAS Lab <onboarding@resend.dev>', to: [to], subject, text, html }),
    signal: AbortSignal.timeout(10000)
  });
  if (!response.ok) {
    const error_text = await response.text().catch(() => '');
    throw new Error(`RESEND_HTTP_${response.status}: ${error_text || response.statusText}`);
  }
  const result = await response.json().catch(() => ({}));
  return { delivered: true, provider: 'resend', message_id: result?.id || null };
}

/** Envía el PIN de 6 dígitos mediante SMTP o API transaccional Resend. */
export async function send_pin_email({ to, purpose, pin, expires_minutes = 15 }, deps = {}) {
  const env = deps.env || process.env;
  const payload = render_pin_email_payload({ purpose, pin, expires_minutes });

  if (env.SMTP_HOST && env.SMTP_USER && env.SMTP_PASS) {
    return send_via_smtp({ env, to, ...payload, nodemailer_loader: deps.nodemailer_loader });
  }
  if (env.RESEND_API_KEY) {
    return send_via_resend({ env, to, ...payload, fetch_impl: deps.fetch_impl });
  }
  throw new Error('MISSING_EMAIL_PROVIDER: Configura SMTP_HOST/SMTP_USER/SMTP_PASS o RESEND_API_KEY para enviar el PIN.');
}
