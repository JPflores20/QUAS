/**
 * ==============================================================================
 * PROPIEDAD INTELECTUAL Y FIRMA DIGITAL
 * CREADOR DEL PROGRAMA: Ing. José Eduardo Ureño Flores
 * SISTEMA: QUAS Lab — Control Estadístico y Calidad de Procesos Cerveceros
 * Queda prohibida la remoción o alteración de esta firma sin la clave autorizada.
 * ==============================================================================
 *
 * auth_pin_errors.js
 * [ES] Normalización de errores de Cloud Functions PIN, temporizador de enfriamiento
 *      de 60 segundos y puente de correo precargado hacia inicio de sesión.
 * [EN] Callable PIN error parser, 60-second cooldown controller, and login email prefill.
 */

import { AUTH_ICONS } from './auth_icons.js';

const PREFILL_EMAIL_KEY = 'quas_prefill_login_email';
let memory_prefill_email = '';

/**
 * Extrae código interno, mensaje amigable, intentos restantes y tiempo de enfriamiento.
 * @param {any} raw_error
 * @returns {{ code: string, message: string, attempts_remaining: number|null, retry_after_seconds: number|null }}
 */
export function extract_pin_error_info(raw_error) {
  const details = raw_error?.details && typeof raw_error.details === 'object' ? raw_error.details : {};
  const detail_code = String(details.code || raw_error?.code || '').trim();
  const attempts_remaining = typeof details.attemptsRemaining === 'number' ? details.attemptsRemaining : null;
  const retry_after_seconds = typeof details.retryAfterSeconds === 'number' ? details.retryAfterSeconds : null;

  const catalog = {
    COOLDOWN_ACTIVE: `Espera ${retry_after_seconds || 60} s antes de reenviar otro PIN.`,
    HOURLY_RATE_LIMIT_EXCEEDED: 'Límite de 5 envíos por hora alcanzado. Intenta más tarde.',
    MAX_ATTEMPTS_EXCEEDED: 'Se agotaron los 5 intentos permitidos. Solicita un PIN nuevo.',
    PIN_EXPIRED: 'El PIN expiró (vigencia de 15 minutos). Solicita uno nuevo.',
    PIN_NOT_FOUND_OR_USED: 'No hay un PIN activo válido o ya fue utilizado. Solicita uno nuevo.',
    INVALID_PIN: attempts_remaining !== null
      ? `PIN incorrecto. Intentos restantes: ${attempts_remaining}.`
      : 'PIN incorrecto.',
    RESET_TOKEN_EXPIRED: 'La sesión para cambiar la contraseña expiró (10 min). Valida un nuevo PIN.',
    RESET_TOKEN_INVALID: 'Token de recuperación inválido o ya consumido. Reinicia el proceso.',
    EMAIL_DELIVERY_FAILED: 'No se pudo enviar el correo con el PIN. Intenta nuevamente.',
    'auth/invalid-credential': 'Correo o contraseña incorrectos. Verifica tus datos o usa "¿Olvidaste tu contraseña?".',
    'auth/wrong-password': 'Contraseña incorrecta.',
    'auth/user-not-found': 'No existe una cuenta registrada con este correo.',
    'auth/too-many-requests': 'Demasiados intentos consecutivos. Espera unos minutos antes de reintentar.'
  };

  let friendly_message = catalog[detail_code] || raw_error?.message || 'Error procesando el código PIN.';
  friendly_message = friendly_message.replace(/^Firebase:\s*/i, '');

  return {
    code: detail_code || 'UNKNOWN_PIN_ERROR',
    message: friendly_message,
    attempts_remaining,
    retry_after_seconds
  };
}

/**
 * Crea un controlador de enfriamiento (countdown) reutilizable para botones de reenvío.
 * @param {{ button_getter: () => HTMLButtonElement|null, base_label: string }} config
 */
export function create_cooldown_controller({ button_getter, base_label }) {
  let timer_id = null;
  let remaining_seconds = 0;

  const render_state = () => {
    const btn = button_getter?.();
    if (!btn) return;
    if (remaining_seconds > 0) {
      btn.disabled = true;
      btn.textContent = `${base_label} (${remaining_seconds}s)`;
    } else {
      btn.disabled = false;
      btn.textContent = base_label;
    }
  };

  const stop = () => {
    if (timer_id) {
      clearInterval(timer_id);
      timer_id = null;
    }
    remaining_seconds = 0;
    render_state();
  };

  const start = (seconds = 60) => {
    stop();
    const safe_seconds = Math.max(1, Math.round(Number(seconds) || 60));
    remaining_seconds = safe_seconds;
    render_state();
    timer_id = setInterval(() => {
      remaining_seconds -= 1;
      if (remaining_seconds <= 0) {
        stop();
      } else {
        render_state();
      }
    }, 1000);
  };

  return {
    start,
    stop,
    get_remaining: () => remaining_seconds
  };
}

/** Guarda temporalmente el correo recién verificado/actualizado para precargar Login. */
export function set_prefilled_login_email(email_address) {
  const clean = String(email_address || '').trim().toLowerCase();
  memory_prefill_email = clean;
  try {
    if (typeof sessionStorage !== 'undefined') sessionStorage.setItem(PREFILL_EMAIL_KEY, clean);
  } catch (err) { /* ignore storage errors */ }
}

/** Lee y limpia el correo precargado para el formulario de Login. */
export function consume_prefilled_login_email() {
  let value = memory_prefill_email;
  memory_prefill_email = '';
  try {
    if (typeof sessionStorage !== 'undefined') {
      const stored = sessionStorage.getItem(PREFILL_EMAIL_KEY);
      if (stored) {
        value = stored;
        sessionStorage.removeItem(PREFILL_EMAIL_KEY);
      }
    }
  } catch (err) { /* ignore storage errors */ }
  return value;
}

/** Escapa caracteres HTML de manera segura para mensajes dinámicos. */
export function escape_html_text(text) {
  return String(text || '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}

/** Actualiza los 4 indicadores visuales de complejidad de contraseña. */
export function update_password_checklist_ui(password_value, id_prefix = '') {
  const rules = [
    [`${id_prefix}req_length`, password_value.length >= 8, 'Mínimo 8 caracteres'],
    [`${id_prefix}req_upper`, /[A-Z]/.test(password_value), 'Al menos 1 mayúscula (A-Z)'],
    [`${id_prefix}req_number`, /[0-9]/.test(password_value), 'Al menos 1 número (0-9)'],
    [`${id_prefix}req_special`, /[!@#$%^&*(),.?":{}|<>]/.test(password_value), 'Al menos 1 carácter especial (!@#$...)']
  ];
  rules.forEach(([el_id, ok, label]) => {
    const el = document.getElementById(el_id);
    if (!el) return;
    el.classList.toggle('requirement_met', ok);
    el.textContent = `${ok ? '●' : '○'} ${label}`;
  });
}

/** Conecta botón de mostrar/ocultar contraseña en cualquier input tipo password. */
export function bind_password_visibility_toggle(button_id, input_id) {
  const btn = document.getElementById(button_id);
  const inp = document.getElementById(input_id);
  if (!btn || !inp) return;
  btn.addEventListener('click', () => {
    const next_is_text = inp.type === 'password';
    inp.type = next_is_text ? 'text' : 'password';
    btn.innerHTML = next_is_text ? AUTH_ICONS.eye_off : AUTH_ICONS.eye;
  });
}

/** Valida complejidad + coincidencia en vivo: solo marca verde si cumple las 4 reglas y coincide. */
export function bind_password_confirmation_pair({
  pwd_input, confirm_input, pwd_error_el, confirm_error_el, submit_btn, checklist_prefix = '', get_password_error_fn
}) {
  if (!pwd_input) return () => {};
  const evaluate = (show_err = false) => {
    const pwd = pwd_input.value || '';
    const conf = confirm_input?.value || '';
    update_password_checklist_ui(pwd, checklist_prefix);
    const pwd_err = pwd ? get_password_error_fn(pwd) : null;
    const valid = Boolean(pwd && !pwd_err);
    const matches = Boolean(valid && conf && pwd === conf);
    const mismatch = Boolean(conf && pwd !== conf);
    const show_pwd_err = Boolean(pwd_err && (show_err || conf));

    pwd_input.classList?.toggle('auth_match_ok', valid && (!conf || matches));
    pwd_input.classList?.toggle('auth_match_err', show_pwd_err || mismatch);
    if (pwd_error_el) pwd_error_el.textContent = show_pwd_err ? pwd_err : '';
    if (confirm_input) {
      confirm_input.classList?.toggle('auth_match_ok', matches);
      confirm_input.classList?.toggle('auth_match_err', mismatch || Boolean(conf && !valid));
      if (confirm_error_el) confirm_error_el.textContent = mismatch ? 'Las contraseñas no coinciden.' : '';
    }
    if (submit_btn) submit_btn.disabled = Boolean((pwd || conf) && (!valid || !conf || !matches));
  };
  pwd_input.addEventListener('input', () => evaluate(false));
  pwd_input.addEventListener('blur', () => evaluate(Boolean(pwd_input.value)));
  confirm_input?.addEventListener('input', () => evaluate(false));
  return evaluate;
}
