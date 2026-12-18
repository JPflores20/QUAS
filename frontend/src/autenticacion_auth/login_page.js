/**
 * En esta parte desarrollé: ==============================================================================
 * PROPIEDAD INTELECTUAL Y FIRMA DIGITAL
 * CREADOR DEL PROGRAMA: Ing. José Eduardo Ureño Flores
 * SISTEMA: QUAS Lab — Control Estadístico y Calidad de Procesos Cerveceros
 * Queda prohibida la remoción o alteración de esta firma sin la clave autorizada.
 * ==============================================================================
 *
 * login_page.js
 * [ES] Coordinador dividido estilo MAZ-HUB para Login, Registro deslizable,
 *      panel inline de PIN de verificación y recuperación secuencial en 3 pasos.
 * [EN] Split-screen Login/Register coordinator modeled after MAZ-HUB without roles.
 */

import {
  login_user,
  register_user,
  verify_email_pin,
  resend_email_verification_pin,
  request_password_reset_pin,
  verify_password_reset_pin,
  confirm_password_reset_with_pin
} from './auth_service.js';
import { get_login_email_error, get_password_error } from './validators.js';
import { navigate_to } from '../utilidades_utils/nucleo_core/router.js';
import { show_toast } from '../componentes_components/interfaz_layout/toast_notification.js';
import { obtener_marcado_login_html } from './login_page_template.js';
import { configurar_modal_recuperacion } from './login_page_reset_modal.js';
import { configurar_panel_pin_login } from './login_pin_panel.js';
import { configurar_formulario_registro } from './register_form_controller.js';
import {
  consume_prefilled_login_email,
  bind_password_visibility_toggle,
  escape_html_text
} from './auth_pin_errors.js';
import { AUTH_ICONS } from './auth_icons.js';
import { is_firebase_configured } from '../configuracion_config/firebase_config.js';

/** Renderiza la pantalla dividida completa de autenticación (Login + Registro deslizable). */
export function render_login_page(contenedor_elemento, deps = {}) {
  const active_deps = {
    login_user: deps.login_user || login_user,
    register_user: deps.register_user || register_user,
    verify_email_pin: deps.verify_email_pin || verify_email_pin,
    resend_pin: deps.resend_pin || resend_email_verification_pin,
    request_password_reset_pin: deps.request_password_reset_pin || request_password_reset_pin,
    verify_password_reset_pin: deps.verify_password_reset_pin || verify_password_reset_pin,
    confirm_password_reset_with_pin: deps.confirm_password_reset_with_pin || confirm_password_reset_with_pin,
    navigate_to: deps.navigate_to || navigate_to,
    show_toast: deps.show_toast || show_toast,
    start_registering: Boolean(deps.start_registering)
  };

  contenedor_elemento.innerHTML = obtener_marcado_login_html({
    start_registering: active_deps.start_registering
  });

  if (!deps.login_user && !deps.register_user && !is_firebase_configured) {
    const cfg_banner = `<div class="auth_error_banner">${AUTH_ICONS.alert}<span>Falta configurar <strong>frontend/.env</strong> con tus variables <code>VITE_FIREBASE_*</code> para autenticar usuarios y enviar el PIN de 6 dígitos por correo.</span></div>`;
    const login_box = document.getElementById('login_error_container');
    const reg_box = document.getElementById('register_error_container');
    if (login_box) login_box.innerHTML = cfg_banner;
    if (reg_box) reg_box.innerHTML = cfg_banner;
  }

  const prefilled_email = consume_prefilled_login_email();
  const login_email_el = document.getElementById('login_email');
  if (prefilled_email && login_email_el) login_email_el.value = prefilled_email;

  const set_registering_mode = (should_register) => {
    const split_root = document.getElementById('auth_split_root');
    split_root?.classList.toggle('is_registering', Boolean(should_register));
  };

  document.getElementById('hero_switch_register_btn')?.addEventListener('click', () => set_registering_mode(true));
  document.getElementById('mobile_switch_register_btn')?.addEventListener('click', () => set_registering_mode(true));
  document.getElementById('hero_switch_login_btn')?.addEventListener('click', () => set_registering_mode(false));

  bind_password_visibility_toggle('toggle_login_password_btn', 'login_password');

  const pin_panel_ctrl = configurar_panel_pin_login(active_deps);
  configurar_escuchadores_login(active_deps, pin_panel_ctrl);
  configurar_modal_recuperacion(active_deps);
  configurar_formulario_registro(contenedor_elemento, {
    ...active_deps,
    on_switch_to_login: () => set_registering_mode(false),
    on_post_register_login: (verified_email) => {
      render_login_page(contenedor_elemento, { ...active_deps, start_registering: false });
      const email_field = document.getElementById('login_email');
      if (email_field && verified_email) email_field.value = verified_email;
    }
  });
}

function configurar_escuchadores_login(deps, pin_panel_ctrl) {
  const formulario_login = document.getElementById('login_form');
  const campo_correo = document.getElementById('login_email');
  const campo_contrasena = document.getElementById('login_password');

  campo_correo?.addEventListener('blur', () => {
    mostrar_error_campo('login_email', get_login_email_error(campo_correo.value));
  });
  campo_contrasena?.addEventListener('blur', () => {
    mostrar_error_campo('login_password', get_password_error(campo_contrasena.value));
  });
  formulario_login?.addEventListener('submit', (ev) => manejar_envio_login(ev, deps, pin_panel_ctrl));
}

async function manejar_envio_login(evento_envio, deps, pin_panel_ctrl) {
  evento_envio.preventDefault();
  const valor_correo = document.getElementById('login_email')?.value || '';
  const valor_contrasena = document.getElementById('login_password')?.value || '';
  const boton_envio = document.getElementById('login_submit_btn');
  const contenedor_error = document.getElementById('login_error_container');
  const contenedor_exito = document.getElementById('login_success_container');

  if (contenedor_error) contenedor_error.innerHTML = '';
  if (contenedor_exito) contenedor_exito.innerHTML = '';

  const error_correo = get_login_email_error(valor_correo);
  const error_contrasena = get_password_error(valor_contrasena);
  if (error_correo) { mostrar_error_campo('login_email', error_correo); return; }
  if (error_contrasena) { mostrar_error_campo('login_password', error_contrasena); return; }

  if (boton_envio) { boton_envio.disabled = true; boton_envio.textContent = 'Iniciando sesión...'; }

  try {
    await deps.login_user(valor_correo, valor_contrasena);
    deps.navigate_to('/home');
  } catch (error_autenticacion) {
    const code = error_autenticacion?.code || error_autenticacion?.message;
    if (code === 'auth/email-not-verified') {
      if (contenedor_error) {
        contenedor_error.innerHTML = `
          <div class="auth_error_banner_stack">
            <div class="auth_error_banner">${AUTH_ICONS.alert}<span>Debes verificar tu correo con el PIN de 6 dígitos antes de iniciar sesión.</span></div>
            <button type="button" id="login_inline_resend_btn" class="auth_error_action_btn">${AUTH_ICONS.send} <span>Reenviar PIN de verificación al correo</span></button>
          </div>`;
        document.getElementById('login_inline_resend_btn')?.addEventListener('click', () => pin_panel_ctrl?.trigger_resend());
      }
      pin_panel_ctrl?.open_panel('');
      return;
    }
    const mensaje_traducido = traducir_error_firebase(code);
    if (contenedor_error) {
      contenedor_error.innerHTML = `<div class="auth_error_banner">${AUTH_ICONS.alert}<span>${escape_html_text(mensaje_traducido)}</span></div>`;
    }
  } finally {
    if (boton_envio) { boton_envio.disabled = false; boton_envio.innerHTML = `<span>Ingresar a mi cuenta</span> ${AUTH_ICONS.arrow_right}`; }
  }
}

function mostrar_error_campo(identificador_campo, mensaje_error) {
  const elemento_entrada = document.getElementById(identificador_campo);
  const elemento_mensaje_error = document.getElementById(`${identificador_campo}_error`);
  elemento_entrada?.classList.toggle('input_error', Boolean(mensaje_error));
  if (elemento_mensaje_error) elemento_mensaje_error.textContent = mensaje_error || '';
}

function traducir_error_firebase(codigo_error) {
  const catalogo_errores = {
    'auth/user-not-found': 'No existe una cuenta registrada con este correo',
    'auth/wrong-password': 'Contraseña incorrecta',
    'auth/invalid-email': 'El correo electrónico no posee un formato válido',
    'auth/too-many-requests': 'Demasiados intentos consecutivos. Intenta más tarde',
    'auth/network-request-failed': 'Error de conexión a internet. Verifica tu red',
    'auth/invalid-credential': 'Correo o contraseña incorrectos. Verifica tus datos (o el autocompletado del navegador) o usa "¿Olvidaste tu contraseña?".',
    'auth/email-not-verified': 'Correo corporativo pendiente de verificación con PIN'
  };
  return catalogo_errores[codigo_error] || `Error de acceso: ${codigo_error}`;
}
