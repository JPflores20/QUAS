/**
 * ==============================================================================
 * PROPIEDAD INTELECTUAL Y FIRMA DIGITAL
 * CREADOR DEL PROGRAMA: Ing. José Eduardo Ureño Flores
 * SISTEMA: QUAS Lab — Control Estadístico y Calidad de Procesos Cerveceros
 * Queda prohibida la remoción o alteración de esta firma sin la clave autorizada.
 * ==============================================================================
 *
 * email_templates.js
 * [ES] Plantillas HTML y texto plano para envío de PIN numérico de 6 dígitos
 *      sin ningún enlace clicable ni URL en el cuerpo del mensaje.
 * [EN] Link-free HTML and plain-text email templates for 6-digit verification/reset PINs.
 */

/**
 * Construye plantilla HTML corporativa limpia y sin enlaces clicables.
 * @param {{ titulo: string, subtitulo: string, instruccion: string, pin: string, vigencia_minutos: number, nota_seguridad: string }} params
 * @returns {string}
 */
function build_link_free_html({ titulo, subtitulo, instruccion, pin, vigencia_minutos, nota_seguridad }) {
  const spaced_pin = String(pin).split('').join(' ');
  return [
    '<!doctype html>',
    '<html lang="es"><head><meta charset="utf-8" /></head>',
    '<body style="margin:0;padding:24px;background:#f1f5f9;font-family:Arial,Helvetica,sans-serif;color:#0f172a;">',
    '<table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="max-width:520px;margin:0 auto;background:#ffffff;border-radius:12px;border:1px solid #cbd5e1;overflow:hidden;">',
    '<tr><td style="background:#1A237E;padding:20px 24px;color:#ffffff;">',
    '<div style="font-size:12px;letter-spacing:1.2px;text-transform:uppercase;color:#FFC107;font-weight:bold;">QUAS Lab · Seguridad Corporativa</div>',
    `<h1 style="margin:6px 0 0 0;font-size:20px;line-height:1.3;color:#ffffff;">${titulo}</h1>`,
    '</td></tr>',
    '<tr><td style="padding:24px;">',
    `<p style="margin:0 0 12px 0;font-size:15px;font-weight:bold;color:#1e293b;">${subtitulo}</p>`,
    `<p style="margin:0 0 20px 0;font-size:14px;line-height:1.5;color:#334155;">${instruccion}</p>`,
    '<div style="background:#0f172a;border:2px solid #FFC107;border-radius:10px;padding:18px 16px;text-align:center;margin:0 0 20px 0;">',
    '<div style="font-size:11px;letter-spacing:1.5px;text-transform:uppercase;color:#cbd5e1;margin-bottom:8px;">Código PIN de 6 dígitos</div>',
    `<div style="font-family:Consolas,Monaco,monospace;font-size:32px;font-weight:bold;letter-spacing:6px;color:#FFC107;">${spaced_pin}</div>`,
    '</div>',
    `<p style="margin:0 0 10px 0;font-size:13px;color:#475569;">Vigencia del código: <strong>${vigencia_minutos} minutos</strong> (un solo uso).</p>`,
    `<p style="margin:0;font-size:12px;line-height:1.5;color:#64748b;">${nota_seguridad}</p>`,
    '</td></tr>',
    '<tr><td style="background:#f8fafc;padding:14px 24px;border-top:1px solid #e2e8f0;font-size:11px;color:#64748b;">',
    'Compañía Cervecera de Zacatecas · Sistema QUAS Lab. Este correo no contiene enlaces por políticas de red corporativa.',
    '</td></tr></table></body></html>'
  ].join('');
}

/**
 * Construye el correo de verificación de cuenta con PIN de 6 dígitos (cero enlaces).
 * @param {{ pin: string, expires_minutes?: number }} params
 * @returns {{ subject: string, text: string, html: string }}
 */
export function build_verification_pin_email({ pin, expires_minutes = 15 }) {
  const subject = `QUAS Lab: Tu PIN de verificación es ${pin}`;
  const text = [
    'QUAS Lab — Verificación de correo corporativo',
    '',
    'Ingresa el siguiente PIN numérico de 6 dígitos directamente dentro de la pantalla de verificación de QUAS Lab:',
    '',
    `PIN: ${pin}`,
    '',
    `Vigencia: ${expires_minutes} minutos (un solo uso, máximo 5 intentos).`,
    'Si no solicitaste este código, ignora este mensaje y no compartas el PIN con nadie.',
    '',
    'Nota: Este mensaje no incluye enlaces web; la validación se realiza únicamente en la aplicación.'
  ].join('\n');

  const html = build_link_free_html({
    titulo: 'Verificación de Cuenta Corporativa',
    subtitulo: 'Confirma tu correo con este PIN de seguridad',
    instruccion: 'Copia o escribe el siguiente código numérico de 6 dígitos directamente en la ventana de verificación de QUAS Lab.',
    pin,
    vigencia_minutos: expires_minutes,
    nota_seguridad: 'Si no creaste una cuenta recientemente, ignora este mensaje. Nunca compartas este código con terceros.'
  });

  return { subject, text, html };
}

/**
 * Construye el correo de recuperación de contraseña con PIN de 6 dígitos (cero enlaces).
 * @param {{ pin: string, expires_minutes?: number }} params
 * @returns {{ subject: string, text: string, html: string }}
 */
export function build_password_reset_pin_email({ pin, expires_minutes = 15 }) {
  const subject = `QUAS Lab: Tu PIN de recuperación es ${pin}`;
  const text = [
    'QUAS Lab — Recuperación de contraseña',
    '',
    'Ingresa el siguiente PIN numérico de 6 dígitos dentro del asistente de recuperación en QUAS Lab:',
    '',
    `PIN: ${pin}`,
    '',
    `Vigencia: ${expires_minutes} minutos (un solo uso, máximo 5 intentos).`,
    'Si no solicitaste restablecer tu contraseña, ignora este correo y protege tu cuenta.',
    '',
    'Nota: Este mensaje no incluye enlaces web; la validación se realiza únicamente en la aplicación.'
  ].join('\n');

  const html = build_link_free_html({
    titulo: 'Recuperación de Contraseña',
    subtitulo: 'Código de autorización para restablecer acceso',
    instruccion: 'Introduce este código de 6 dígitos en la pantalla "¿Olvidaste tu contraseña?" de QUAS Lab para continuar al cambio de clave.',
    pin,
    vigencia_minutos: expires_minutes,
    nota_seguridad: 'Si no solicitaste este cambio, no ingreses este código y notifica al administrador del laboratorio.'
  });

  return { subject, text, html };
}
