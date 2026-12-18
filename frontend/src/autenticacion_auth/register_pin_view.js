/**
 * ==============================================================================
 * PROPIEDAD INTELECTUAL Y FIRMA DIGITAL
 * CREADOR DEL PROGRAMA: Ing. José Eduardo Ureño Flores
 * SISTEMA: QUAS Lab — Control Estadístico y Calidad de Procesos Cerveceros
 * Queda prohibida la remoción o alteración de esta firma sin la clave autorizada.
 * ==============================================================================
 *
 * register_pin_view.js
 * [ES] Vista post-registro estilo MAZ-HUB para validar el PIN de 6 dígitos inmediatamente.
 * [EN] Post-registration verification screen styled after MAZ-HUB AuthRegistrationSuccess.
 */

import { AUTH_ICONS } from './auth_icons.js';
import { mount_otp_pin_input } from './otp_pin_input.js';
import {
  extract_pin_error_info,
  create_cooldown_controller,
  set_prefilled_login_email,
  escape_html_text
} from './auth_pin_errors.js';

/** Renderiza la tarjeta post-registro estilo MAZ-HUB para validar el PIN sin salir de la app. */
export function render_post_register_pin_view(container_element, params) {
  const {
    email,
    password,
    pin_sent = true,
    pin_error = null,
    verify_email_pin_fn,
    resend_pin_fn,
    navigate_fn,
    on_back_to_login,
    toast_fn
  } = params;

  let secret_password_ref = password || '';
  const safe_email = escape_html_text(email);
  const initial_notice = pin_sent
    ? ''
    : `<div class="auth_error_banner">${AUTH_ICONS.alert}<span>Tu cuenta fue creada, pero falló el envío automático (${escape_html_text(extract_pin_error_info(pin_error).message)}). Presiona <strong>Reenviar PIN</strong>.</span></div>`;

  container_element.innerHTML = `
    <div class="auth_success_screen">
      <div class="auth_success_card">
        <div class="auth_success_circle" id="register_success_icon">${AUTH_ICONS.check}</div>
        <h1 class="auth_success_title" id="register_success_title">¡Casi listo! Ingresa tu PIN</h1>

        <div id="register_pending_area">
          <p class="auth_success_lead">
            ${pin_sent ? `Hemos enviado un PIN de 6 dígitos a <strong>${safe_email}</strong>.` : `Tu cuenta para <strong>${safe_email}</strong> fue creada, falta confirmar el PIN.`}
          </p>

          <div class="auth_steps_callout">
            <p class="auth_steps_title">${AUTH_ICONS.alert} <span>PASOS PARA ACTIVAR TU ACCESO (SIN ENLACES):</span></p>
            <p>1) Abre tu correo (revisa también <strong>Spam o Correo no deseado</strong>) y copia el <strong>PIN de 6 dígitos</strong>.</p>
            <p>2) Ingrésalo aquí abajo para activar tu cuenta inmediatamente sin abrir ningún enlace.</p>
          </div>

          <div id="register_pin_feedback">${initial_notice}</div>

          <div id="register_otp_container"></div>

          <button type="button" id="register_verify_pin_btn" class="auth_success_btn">
            Verificar correo con PIN
          </button>

          <button type="button" id="register_resend_pin_btn" class="auth_outline_btn" style="margin-top: 10px;">
            Reenviar PIN
          </button>
        </div>

        <div id="register_verified_state" style="display: none;">
          <p class="auth_success_lead">
            Tu cuenta <strong>${safe_email}</strong> ha sido verificada y activada exitosamente. Ya puedes iniciar sesión.
          </p>
          <button type="button" id="register_go_login_verified_btn" class="auth_success_btn">
            Ir a Iniciar Sesión
          </button>
        </div>

        <button type="button" id="register_back_to_login" class="auth_outline_btn" style="margin-top: 10px;">
          Volver a Iniciar Sesión / Reenviar PIN
        </button>
      </div>
    </div>
  `;

  const by_id = (id) => container_element.querySelector(`#${id}`) || document.getElementById(id);
  const otp_container = by_id('register_otp_container');
  const feedback_el = by_id('register_pin_feedback');
  const verify_btn = by_id('register_verify_pin_btn');
  const resend_btn = by_id('register_resend_pin_btn');
  const pending_area = by_id('register_pending_area');
  const verified_box = by_id('register_verified_state');
  const back_btn = by_id('register_back_to_login');
  const title_el = by_id('register_success_title');
  const icon_el = by_id('register_success_icon');

  const otp_ctrl = mount_otp_pin_input(otp_container, {
    id_prefix: 'reg_otp',
    helper_text: 'El código expira en 15 minutos.',
    on_change: () => otp_ctrl.set_error(false)
  });
  otp_ctrl.focus();

  const cooldown = create_cooldown_controller({
    button_getter: () => resend_btn,
    base_label: 'Reenviar PIN'
  });
  if (pin_sent) cooldown.start(60);

  const go_login = () => {
    cooldown.stop();
    set_prefilled_login_email(email);
    if (typeof on_back_to_login === 'function') on_back_to_login(email);
    else navigate_fn('/login');
  };

  verify_btn?.addEventListener('click', async () => {
    const pin_value = otp_ctrl.get_value();
    if (!/^\d{6}$/.test(pin_value)) {
      otp_ctrl.set_error(true);
      if (feedback_el) feedback_el.innerHTML = `<div class="auth_error_banner">${AUTH_ICONS.alert}<span>Ingresa el código PIN completo de 6 dígitos.</span></div>`;
      return;
    }
    if (verify_btn) { verify_btn.disabled = true; verify_btn.textContent = 'Verificando PIN...'; }
    try {
      await verify_email_pin_fn(email, pin_value);
      cooldown.stop();
      secret_password_ref = '';
      set_prefilled_login_email(email);
      if (title_el) title_el.textContent = '¡Correo verificado!';
      if (icon_el) icon_el.innerHTML = AUTH_ICONS.shield;
      if (pending_area) pending_area.style.display = 'none';
      if (back_btn) back_btn.style.display = 'none';
      if (verified_box) verified_box.style.display = 'block';
      toast_fn?.('¡Correo verificado! Ya puedes iniciar sesión.', 'success');
    } catch (err) {
      const info = extract_pin_error_info(err);
      otp_ctrl.set_error(true);
      if (feedback_el) feedback_el.innerHTML = `<div class="auth_error_banner">${AUTH_ICONS.alert}<span>${escape_html_text(info.message)}</span></div>`;
    } finally {
      if (verify_btn) { verify_btn.disabled = false; verify_btn.textContent = 'Verificar correo con PIN'; }
    }
  });

  resend_btn?.addEventListener('click', async () => {
    if (!secret_password_ref) {
      if (feedback_el) feedback_el.innerHTML = `<div class="auth_error_banner">${AUTH_ICONS.alert}<span>Vuelve a Iniciar Sesión para reenviar un nuevo PIN con tu contraseña.</span></div>`;
      return;
    }
    if (resend_btn) resend_btn.disabled = true;
    try {
      await resend_pin_fn(email, secret_password_ref);
      cooldown.start(60);
      otp_ctrl.clear();
      otp_ctrl.focus();
      if (feedback_el) {
        feedback_el.innerHTML = `<div class="auth_success_banner">${AUTH_ICONS.check}<span>Nuevo PIN enviado a <strong>${safe_email}</strong>.</span></div>`;
      }
    } catch (err) {
      const info = extract_pin_error_info(err);
      if (info.retry_after_seconds) cooldown.start(info.retry_after_seconds);
      else if (resend_btn) resend_btn.disabled = false;
      if (feedback_el) feedback_el.innerHTML = `<div class="auth_error_banner">${AUTH_ICONS.alert}<span>${escape_html_text(info.message)}</span></div>`;
    }
  });

  by_id('register_go_login_verified_btn')?.addEventListener('click', go_login);
  back_btn?.addEventListener('click', go_login);
}
