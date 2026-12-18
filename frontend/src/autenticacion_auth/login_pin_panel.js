/**
 * ==============================================================================
 * PROPIEDAD INTELECTUAL Y FIRMA DIGITAL
 * CREADOR DEL PROGRAMA: Ing. José Eduardo Ureño Flores
 * SISTEMA: QUAS Lab — Control Estadístico y Calidad de Procesos Cerveceros
 * Queda prohibida la remoción o alteración de esta firma sin la clave autorizada.
 * ==============================================================================
 *
 * login_pin_panel.js
 * [ES] Panel inline de verificación con PIN de 6 dígitos en Login estilo MAZ-HUB.
 * [EN] Inline login PIN verification panel modeled after MAZ-HUB LoginPinPanel.
 */

import { AUTH_ICONS } from './auth_icons.js';
import { mount_otp_pin_input } from './otp_pin_input.js';
import { get_login_email_error, get_password_error } from './validators.js';
import { extract_pin_error_info, create_cooldown_controller, escape_html_text } from './auth_pin_errors.js';

/** Inicializa y devuelve controlador del panel inline de PIN dentro de Login. */
export function configurar_panel_pin_login(deps) {
  const by_id = (id) => document.getElementById(id);
  const panel_el = by_id('login_pin_panel');
  const open_btn = by_id('login_open_pin_panel_btn');
  const quick_resend_btn = by_id('login_quick_resend_btn');
  const close_btn = by_id('login_close_pin_panel_btn');
  const otp_host = by_id('login_otp_container');
  const feedback_el = by_id('login_pin_feedback');
  const verify_btn = by_id('login_verify_pin_btn');
  const target_email_el = by_id('login_pin_target_email');
  const email_input = by_id('login_email');
  const password_input = by_id('login_password');
  const login_err_box = by_id('login_error_container');
  const login_ok_box = by_id('login_success_container');

  const otp_ctrl = mount_otp_pin_input(otp_host, {
    id_prefix: 'login_otp',
    on_change: () => otp_ctrl.set_error(false)
  });

  const cooldown = create_cooldown_controller({
    button_getter: () => quick_resend_btn,
    base_label: '¿No recibiste el PIN de verificación? Reenviar PIN'
  });

  const sync_target_label = () => {
    const clean = (email_input?.value || '').trim();
    if (target_email_el) target_email_el.textContent = clean || 'tu correo corporativo';
  };

  const open_panel = (warning_message = '') => {
    if (!panel_el) return;
    sync_target_label();
    panel_el.style.display = 'block';
    if (open_btn) open_btn.textContent = 'Ocultar campo de PIN';
    if (feedback_el) {
      feedback_el.innerHTML = warning_message
        ? `<div class="auth_error_banner">${AUTH_ICONS.alert}<span>${escape_html_text(warning_message)}</span></div>`
        : '';
    }
    otp_ctrl.focus();
  };

  const close_panel = () => {
    if (!panel_el) return;
    panel_el.style.display = 'none';
    if (open_btn) open_btn.textContent = '¿Ya tienes un PIN? Verificar aquí';
    if (feedback_el) feedback_el.innerHTML = '';
    otp_ctrl.clear();
  };

  const trigger_resend = async () => {
    const email_val = (email_input?.value || '').trim();
    const pwd_val = password_input?.value || '';
    if (login_ok_box) login_ok_box.innerHTML = '';
    if (feedback_el) feedback_el.innerHTML = '';

    const email_err = get_login_email_error(email_val);
    if (email_err || !pwd_val) {
      if (login_err_box) {
        login_err_box.innerHTML = `<div class="auth_error_banner">${AUTH_ICONS.alert}<span>Ingresa tu correo electrónico y tu contraseña arriba para poder enviarte un PIN de verificación.</span></div>`;
      }
      if (email_err) email_input?.focus?.();
      else password_input?.focus?.();
      return;
    }

    if (quick_resend_btn) { quick_resend_btn.disabled = true; quick_resend_btn.textContent = 'Enviando PIN de verificación...'; }
    try {
      const res = await deps.resend_pin(email_val, pwd_val);
      if (res?.alreadyVerified) {
        close_panel();
        if (login_err_box) login_err_box.innerHTML = '';
        if (login_ok_box) login_ok_box.innerHTML = `<div class="auth_success_banner">${AUTH_ICONS.check}<span>Tu correo ya está verificado. Haz clic en Ingresar.</span></div>`;
        return;
      }
      if (login_err_box) login_err_box.innerHTML = '';
      open_panel('');
      cooldown.start(res?.cooldownSeconds || 60);
      if (login_ok_box) {
        login_ok_box.innerHTML = `<div class="auth_success_banner">${AUTH_ICONS.check}<span>¡PIN de 6 dígitos enviado a ${escape_html_text(email_val.toLowerCase())}! Revisa tu bandeja o Spam e ingrésalo abajo.</span></div>`;
      }
    } catch (err) {
      const info = extract_pin_error_info(err);
      if (info.retry_after_seconds) cooldown.start(info.retry_after_seconds);
      else if (quick_resend_btn) { quick_resend_btn.disabled = false; quick_resend_btn.textContent = '¿No recibiste el PIN de verificación? Reenviar PIN'; }
      if (login_err_box) login_err_box.innerHTML = `<div class="auth_error_banner">${AUTH_ICONS.alert}<span>${escape_html_text(info.message)}</span></div>`;
    }
  };

  open_btn?.addEventListener('click', () => {
    if (panel_el && panel_el.style.display !== 'none') close_panel();
    else open_panel('');
  });
  close_btn?.addEventListener('click', close_panel);
  quick_resend_btn?.addEventListener('click', trigger_resend);
  email_input?.addEventListener('input', sync_target_label);

  verify_btn?.addEventListener('click', async () => {
    const email_val = (email_input?.value || '').trim();
    const email_err = get_login_email_error(email_val);
    if (email_err) {
      if (feedback_el) feedback_el.innerHTML = `<div class="auth_error_banner">${AUTH_ICONS.alert}<span>${escape_html_text(email_err)}</span></div>`;
      email_input?.focus?.();
      return;
    }
    const pin_val = otp_ctrl.get_value();
    if (!/^\d{6}$/.test(pin_val)) {
      otp_ctrl.set_error(true);
      if (feedback_el) feedback_el.innerHTML = `<div class="auth_error_banner">${AUTH_ICONS.alert}<span>Ingresa el código PIN completo de 6 dígitos.</span></div>`;
      return;
    }

    if (verify_btn) { verify_btn.disabled = true; verify_btn.textContent = 'Verificando PIN...'; }
    try {
      await deps.verify_email_pin(email_val, pin_val);
      cooldown.stop();
      close_panel();
      if (login_err_box) login_err_box.innerHTML = '';

      const pwd_val = password_input?.value || '';
      if (pwd_val && !get_password_error(pwd_val)) {
        await deps.login_user(email_val, pwd_val);
        deps.show_toast('¡Correo verificado! Bienvenido a QUAS Lab.', 'success');
        deps.navigate_to('/home');
        return;
      }
      if (login_ok_box) {
        login_ok_box.innerHTML = `<div class="auth_success_banner">${AUTH_ICONS.check}<span>¡Correo verificado exitosamente! Ingresa tu contraseña arriba para iniciar sesión.</span></div>`;
      }
      password_input?.focus?.();
      deps.show_toast('Correo verificado. Ingresa tu contraseña para acceder.', 'success');
    } catch (err) {
      const info = extract_pin_error_info(err);
      otp_ctrl.set_error(true);
      if (feedback_el) feedback_el.innerHTML = `<div class="auth_error_banner">${AUTH_ICONS.alert}<span>${escape_html_text(info.message)}</span></div>`;
    } finally {
      if (verify_btn) { verify_btn.disabled = false; verify_btn.textContent = 'Confirmar PIN y activar acceso'; }
    }
  });

  return { open_panel, close_panel, trigger_resend, cleanup: () => cooldown.stop() };
}
