/**
 * ==============================================================================
 * PROPIEDAD INTELECTUAL Y FIRMA DIGITAL
 * CREADOR DEL PROGRAMA: Ing. José Eduardo Ureño Flores
 * SISTEMA: QUAS Lab — Control Estadístico y Calidad de Procesos Cerveceros
 * Queda prohibida la remoción o alteración de esta firma sin la clave autorizada.
 * ==============================================================================
 *
 * register_form_controller.js
 * [ES] Controlador del registro de colaborador (estilo MAZ-HUB, sin roles de usuario)
 *      con transición inmediata al validador OTP post-registro de 6 dígitos.
 * [EN] Collaborator self-registration controller (no roles) with post-signup 6-digit OTP.
 */

import { register_user, verify_email_pin, resend_email_verification_pin } from './auth_service.js';
import { get_email_error, get_password_error } from './validators.js';
import { navigate_to } from '../utilidades_utils/nucleo_core/router.js';
import { show_toast } from '../componentes_components/interfaz_layout/toast_notification.js';
import { render_post_register_pin_view } from './register_pin_view.js';
import { bind_password_confirmation_pair, bind_password_visibility_toggle, escape_html_text } from './auth_pin_errors.js';
import { bind_custom_select } from './auth_dropdown.js';
import { AUTH_ICONS } from './auth_icons.js';

/** Conecta validación en vivo, alternancia de contraseñas y envío del formulario de registro. */
export function configurar_formulario_registro(container_element, deps = {}) {
  const active_deps = {
    register_user: deps.register_user || register_user,
    verify_email_pin: deps.verify_email_pin || verify_email_pin,
    resend_pin: deps.resend_pin || resend_email_verification_pin,
    navigate_to: deps.navigate_to || navigate_to,
    show_toast: deps.show_toast || show_toast,
    on_switch_to_login: deps.on_switch_to_login || (() => navigate_to('/login')),
    on_post_register_login: deps.on_post_register_login || null
  };

  const by_id = (id) => document.getElementById(id);
  const register_form = by_id('register_form');
  const name_input = by_id('register_name');
  const paterno_input = by_id('register_paterno');
  const materno_input = by_id('register_materno');
  const email_input = by_id('register_email');
  const pwd_input = by_id('register_password');
  const confirm_input = by_id('register_confirm_password');

  [name_input, paterno_input, materno_input].forEach((inp) => {
    inp?.addEventListener('input', () => { inp.value = inp.value.toUpperCase(); });
  });

  email_input?.addEventListener('blur', () => show_field_error('register_email', get_email_error(email_input.value)));
  bind_password_confirmation_pair({
    pwd_input,
    confirm_input,
    pwd_error_el: by_id('register_password_error'),
    confirm_error_el: by_id('register_confirm_password_error'),
    submit_btn: by_id('register_submit_btn'),
    get_password_error_fn: get_password_error
  });

  bind_password_visibility_toggle('toggle_register_password_btn', 'register_password');
  bind_password_visibility_toggle('toggle_register_confirm_btn', 'register_confirm_password');
  bind_custom_select('register_area', { placeholder: 'Selecciona tu área' });
  bind_custom_select('register_plant', { placeholder: 'Cervecería Zacatecas' });

  by_id('go_to_login')?.addEventListener('click', () => active_deps.on_switch_to_login());
  register_form?.addEventListener('submit', (ev) => handle_register_submit(ev, container_element, active_deps));
}

async function handle_register_submit(submit_event, container_element, deps) {
  submit_event.preventDefault();
  const by_id = (id) => document.getElementById(id);

  const first_name = (by_id('register_name')?.value || '').trim().toUpperCase();
  const paternal_name = (by_id('register_paterno')?.value || '').trim().toUpperCase();
  const maternal_name = (by_id('register_materno')?.value || '').trim().toUpperCase();
  const email_value = (by_id('register_email')?.value || '').trim();
  const area_value = (by_id('register_area')?.value || '').trim().toUpperCase();
  const plant_value = (by_id('register_plant')?.value || 'Cervecería Zacatecas').trim();
  const phone_value = (by_id('register_phone')?.value || '').trim();
  const password_value = by_id('register_password')?.value || '';
  const confirm_value = by_id('register_confirm_password')?.value || '';
  const submit_button = by_id('register_submit_btn');
  const error_container = by_id('register_error_container');

  if (error_container) error_container.innerHTML = '';
  ['register_email', 'register_area', 'register_password', 'register_confirm_password'].forEach((id) => show_field_error(id, null));
  by_id('register_area_trigger')?.classList.remove('input_error');

  if (!first_name || !paternal_name || !area_value) {
    if (!area_value) {
      by_id('register_area_trigger')?.classList.add('input_error');
      const area_err = by_id('register_area_error');
      if (area_err) area_err.textContent = 'Selecciona tu área o departamento';
    }
    if (error_container) {
      error_container.innerHTML = `<div class="auth_error_banner">${AUTH_ICONS.alert}<span>Por favor, completa Nombre(s), Apellido Paterno y Área.</span></div>`;
    }
    return;
  }

  const email_error = get_email_error(email_value);
  if (email_error) { show_field_error('register_email', email_error); return; }

  const password_error = get_password_error(password_value);
  if (password_error) { show_field_error('register_password', password_error); return; }

  if (password_value !== confirm_value) { show_field_error('register_confirm_password', 'Las contraseñas no coinciden.'); return; }

  const full_name = [first_name, paternal_name, maternal_name].filter(Boolean).join(' ');
  if (submit_button) { submit_button.disabled = true; submit_button.textContent = 'Procesando Registro...'; }

  try {
    const reg_result = await deps.register_user(email_value, password_value, full_name, {
      profile_meta: { firstName: first_name, paternalLastName: paternal_name, maternalLastName: maternal_name, area: area_value, plant: plant_value, phone: phone_value }
    });

    if (reg_result?.verificationRequired || !reg_result?.emailVerified) {
      deps.show_toast('Cuenta creada. Revisa tu correo e ingresa el PIN de 6 dígitos.', 'info');
      render_post_register_pin_view(container_element, {
        email: reg_result.email || email_value.trim().toLowerCase(),
        password: password_value,
        pin_sent: reg_result?.pinSent === true,
        pin_error: reg_result?.pinError || (!reg_result?.verificationRequired ? new Error('Verificación por PIN obligatoria.') : null),
        verify_email_pin_fn: deps.verify_email_pin,
        resend_pin_fn: deps.resend_pin,
        navigate_fn: deps.navigate_to,
        on_back_to_login: deps.on_post_register_login,
        toast_fn: deps.show_toast
      });
      return;
    }
    deps.show_toast('¡Cuenta creada exitosamente! Bienvenido a QUAS Lab.', 'success');
    deps.navigate_to('/home');
  } catch (register_error) {
    const code = register_error?.code || '';
    const friendly_msg = code === 'auth/email-already-in-use'
      ? 'No se pudo completar el registro con este correo. Si ya cuentas con acceso, inicia sesión o recupera tu contraseña.'
      : (register_error?.message || 'Error al crear la cuenta');
    if (error_container) error_container.innerHTML = `<div class="auth_error_banner">${AUTH_ICONS.alert}<span>${escape_html_text(friendly_msg)}</span></div>`;
  } finally {
    if (submit_button) { submit_button.disabled = false; submit_button.textContent = 'Crear Mi Cuenta'; }
  }
}

function show_field_error(field_id, error_message) {
  const field_input = document.getElementById(field_id);
  const error_span = document.getElementById(`${field_id}_error`);
  if (error_message) field_input?.classList?.remove('auth_match_ok');
  field_input?.classList?.toggle('input_error', Boolean(error_message));
  if (error_span) error_span.textContent = error_message || '';
}
