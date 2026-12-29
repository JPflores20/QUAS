/**
 * En esta parte desarrollé: ==============================================================================
 * PROPIEDAD INTELECTUAL Y FIRMA DIGITAL
 * CREADOR DEL PROGRAMA: Ing. José Eduardo Ureño Flores
 * SISTEMA: QUAS Lab — Control Estadístico y Calidad de Procesos Cerveceros
 *
 * login_page_reset_modal.js
 * [ES] Controlador secuencial en 3 pasos para recuperación de contraseña con PIN de
 *      6 dígitos (sin enlaces): Solicitar PIN -> Validar PIN -> Nueva contraseña.
 * [EN] Sequential 3-step PIN password recovery modal controller.
 */

import { request_password_reset_pin, verify_password_reset_pin, confirm_password_reset_with_pin } from './auth_service.js';
import { get_email_error, get_password_error } from './validators.js';
import { mount_otp_pin_input } from './otp_pin_input.js';
import { extract_pin_error_info, create_cooldown_controller, bind_password_confirmation_pair, bind_password_visibility_toggle, escape_html_text } from './auth_pin_errors.js';
import { AUTH_ICONS } from './auth_icons.js';

const STEP_SUBTITLES = {
  1: 'Ingresa tu correo corporativo y te enviaremos un PIN de 6 dígitos (sin necesidad de abrir enlaces).',
  2: 'Ingresa el PIN de 6 dígitos enviado a tu correo para validar tu identidad.',
  3: 'PIN verificado correctamente. Define una nueva contraseña segura.',
  done: 'Tu contraseña fue actualizada correctamente. Ya puedes iniciar sesión.'
};

/** Configura el modal secuencial de 3 pasos para recuperación de contraseña por PIN. */
export function configurar_modal_recuperacion(deps = {}) {
  const api = {
    request_pin: deps.request_password_reset_pin || request_password_reset_pin,
    verify_pin: deps.verify_password_reset_pin || verify_password_reset_pin,
    confirm_reset: deps.confirm_password_reset_with_pin || confirm_password_reset_with_pin
  };
  const by_id = (id) => document.getElementById(id);

  const modal = by_id('reset_password_modal');
  const msg_box = by_id('reset_message_container');
  const email_input = by_id('reset_email');
  const email_err = by_id('reset_email_error');
  const send_pin_btn = by_id('reset_submit_btn');
  const verify_pin_btn = by_id('reset_verify_pin_btn');
  const resend_pin_btn = by_id('reset_resend_pin_btn');
  const new_pwd_input = by_id('reset_new_password');
  const confirm_pwd_input = by_id('reset_confirm_password');
  const new_pwd_err = by_id('reset_new_password_error');
  const confirm_pwd_err = by_id('reset_confirm_password_error');
  const confirm_btn = by_id('reset_confirm_btn');
  const cancel_btn = by_id('reset_cancel_btn');

  let active_email = '';
  let active_reset_token = '';

  const otp_ctrl = mount_otp_pin_input(by_id('reset_otp_container'), {
    id_prefix: 'reset_otp', helper_text: 'Código válido por 15 minutos.', on_change: () => otp_ctrl.set_error(false)
  });
  const cooldown = create_cooldown_controller({ button_getter: () => resend_pin_btn, base_label: 'Reenviar PIN' });
  const show_banner = (cls, icon, text) => {
    if (msg_box) msg_box.innerHTML = `<div class="${cls}">${icon}<span>${escape_html_text(text)}</span></div>`;
  };
  const clear_banner = () => { if (msg_box) msg_box.innerHTML = ''; };

  bind_password_visibility_toggle('toggle_reset_new_pwd_btn', 'reset_new_password');
  bind_password_visibility_toggle('toggle_reset_confirm_pwd_btn', 'reset_confirm_password');
  const sync_reset_pwd = bind_password_confirmation_pair({
    pwd_input: new_pwd_input, confirm_input: confirm_pwd_input,
    pwd_error_el: new_pwd_err, confirm_error_el: confirm_pwd_err,
    submit_btn: confirm_btn, checklist_prefix: 'reset_', get_password_error_fn: get_password_error
  });

  const set_step = (step_name) => {
    ['1', '2', '3', 'done'].forEach((k) => { const el = by_id(`reset_step_${k}`); if (el) el.style.display = String(step_name) === k ? 'block' : 'none'; });
    if (cancel_btn) cancel_btn.style.display = step_name === 'done' ? 'none' : 'flex';
    if (by_id('reset_step_badge')) by_id('reset_step_badge').textContent = step_name === 'done' ? 'Completado' : `Paso ${step_name} de 3`;
    if (by_id('reset_modal_subtitle')) by_id('reset_modal_subtitle').textContent = STEP_SUBTITLES[step_name] || '';
  };

  const reset_state = () => {
    active_reset_token = '';
    otp_ctrl.clear();
    clear_banner();
    [email_err, new_pwd_err, confirm_pwd_err].forEach((el) => { if (el) el.textContent = ''; });
    [new_pwd_input, confirm_pwd_input].forEach((el) => { if (el) el.value = ''; });
    sync_reset_pwd?.();
    set_step(1);
  };

  const close_modal = () => {
    cooldown.stop();
    modal?.classList.remove('reset_modal_open');
    setTimeout(() => { if (modal) modal.style.display = 'none'; }, 200);
    reset_state();
  };

  by_id('forgot_password_link')?.addEventListener('click', () => {
    reset_state();
    if (modal) { modal.style.display = 'flex'; modal.classList.add('reset_modal_open'); }
    const login_email_val = by_id('login_email')?.value?.trim();
    if (login_email_val && email_input) email_input.value = login_email_val;
    email_input?.focus?.();
  });

  cancel_btn?.addEventListener('click', close_modal);
  by_id('reset_done_login_btn')?.addEventListener('click', () => {
    const login_email_el = by_id('login_email');
    const login_pwd_el = by_id('login_password');
    if (login_email_el && active_email) login_email_el.value = active_email;
    if (login_pwd_el) login_pwd_el.value = '';
    close_modal();
    login_pwd_el?.focus?.();
  });
  modal?.addEventListener('click', (ev) => { if (ev.target === modal) close_modal(); });

  const request_pin_flow = async (is_resend = false) => {
    const raw_email = (is_resend ? active_email : email_input?.value || '').trim();
    const err_txt = get_email_error(raw_email);
    clear_banner();
    if (email_err) email_err.textContent = '';
    if (err_txt) { if (email_err) email_err.textContent = err_txt; return; }

    const active_btn = is_resend ? resend_pin_btn : send_pin_btn;
    if (active_btn) { active_btn.disabled = true; if (!is_resend) active_btn.textContent = 'Enviando PIN...'; }

    try {
      const res = await api.request_pin(raw_email);
      active_email = raw_email.toLowerCase();
      active_reset_token = '';
      const target_label = by_id('reset_target_email_label');
      if (target_label) target_label.textContent = active_email;
      set_step(2);
      otp_ctrl.clear();
      otp_ctrl.focus();
      cooldown.start(res?.cooldownSeconds || 60);
      show_banner('auth_success_banner', AUTH_ICONS.check, 'Si el correo corporativo está registrado, recibirás un PIN numérico de 6 dígitos. Revisa tu bandeja y Spam.');
    } catch (err) {
      const info = extract_pin_error_info(err);
      if (info.retry_after_seconds) cooldown.start(info.retry_after_seconds);
      show_banner('auth_error_banner', AUTH_ICONS.alert, info.message);
    } finally {
      if (send_pin_btn) { send_pin_btn.disabled = false; send_pin_btn.innerHTML = `${AUTH_ICONS.send} <span>Enviar PIN de recuperación</span>`; }
      // Restore resend button only when no cooldown countdown is running after failed attempt.
      if (resend_pin_btn && cooldown.get_remaining() <= 0) resend_pin_btn.disabled = false;
    }
  };

  send_pin_btn?.addEventListener('click', () => request_pin_flow(false));
  resend_pin_btn?.addEventListener('click', () => request_pin_flow(true));
  by_id('reset_change_email_btn')?.addEventListener('click', () => {
    cooldown.stop(); active_reset_token = ''; clear_banner(); set_step(1); email_input?.focus?.();
  });

  verify_pin_btn?.addEventListener('click', async () => {
    const pin_val = otp_ctrl.get_value();
    clear_banner();
    if (!/^\d{6}$/.test(pin_val)) {
      otp_ctrl.set_error(true);
      show_banner('auth_error_banner', AUTH_ICONS.alert, 'Ingresa el código PIN completo de 6 dígitos.');
      return;
    }
    if (verify_pin_btn) { verify_pin_btn.disabled = true; verify_pin_btn.textContent = 'Validando PIN...'; }
    try {
      const res = await api.verify_pin(active_email, pin_val);
      if (!res?.verified || !res?.resetToken) throw new Error('No se recibió autorización temporal del servidor.');
      active_reset_token = res.resetToken;
      cooldown.stop();
      set_step(3);
      new_pwd_input?.focus?.();
    } catch (err) {
      otp_ctrl.set_error(true);
      show_banner('auth_error_banner', AUTH_ICONS.alert, extract_pin_error_info(err).message);
    } finally {
      if (verify_pin_btn) { verify_pin_btn.disabled = false; verify_pin_btn.textContent = 'Validar PIN'; }
    }
  });

  confirm_btn?.addEventListener('click', async () => {
    const pwd_val = new_pwd_input?.value || '';
    const confirm_val = confirm_pwd_input?.value || '';
    clear_banner();
    if (new_pwd_err) new_pwd_err.textContent = '';
    if (confirm_pwd_err) confirm_pwd_err.textContent = '';

    const pwd_error = get_password_error(pwd_val);
    if (pwd_error) { if (new_pwd_err) new_pwd_err.textContent = pwd_error; return; }
    if (pwd_val !== confirm_val) { if (confirm_pwd_err) confirm_pwd_err.textContent = 'Las contraseñas no coinciden'; return; }

    if (confirm_btn) { confirm_btn.disabled = true; confirm_btn.textContent = 'Actualizando...'; }
    try {
      await api.confirm_reset(active_email, active_reset_token, pwd_val);
      active_reset_token = '';
      set_step('done');
      show_banner('auth_success_banner', AUTH_ICONS.shield, '¡Contraseña actualizada! Ya puedes volver e iniciar sesión.');
    } catch (err) {
      show_banner('auth_error_banner', AUTH_ICONS.alert, extract_pin_error_info(err).message);
    } finally {
      if (confirm_btn) { confirm_btn.disabled = false; confirm_btn.textContent = 'Guardar nueva contraseña'; }
    }
  });

  email_input?.addEventListener('keydown', (ev) => { if (ev.key === 'Enter') { ev.preventDefault(); request_pin_flow(false); } });
}
