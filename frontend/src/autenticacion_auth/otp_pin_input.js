/**
 * ==============================================================================
 * PROPIEDAD INTELECTUAL Y FIRMA DIGITAL
 * CREADOR DEL PROGRAMA: Ing. José Eduardo Ureño Flores
 * SISTEMA: QUAS Lab — Control Estadístico y Calidad de Procesos Cerveceros
 * Queda prohibida la remoción o alteración de esta firma sin la clave autorizada.
 * ==============================================================================
 *
 * otp_pin_input.js
 * [ES] Componente OTP numérico de 6 dígitos agrupado en bloques 3-3 (estilo MAZ-HUB)
 *      con filtrado de dígitos, navegación por teclado y pegado rápido.
 * [EN] Grouped 3-3 6-digit numeric OTP input component supporting paste & keyboard nav.
 */

const OTP_LENGTH = 6;

function render_slot_html(id_prefix, idx) {
  return `
    <input
      type="text"
      inputmode="numeric"
      pattern="[0-9]*"
      autocomplete="${idx === 0 ? 'one-time-code' : 'off'}"
      maxlength="1"
      id="${id_prefix}_digit_${idx}"
      data-otp-index="${idx}"
      class="otp_digit_box"
      aria-label="Dígito ${idx + 1} de ${OTP_LENGTH}"
    />
  `;
}

/**
 * Monta un componente OTP numérico de 6 dígitos dentro del contenedor especificado.
 * @param {HTMLElement} container_element
 * @param {Object} [options={}]
 */
export function mount_otp_pin_input(container_element, options = {}) {
  const {
    id_prefix = 'otp_pin',
    label = 'CÓDIGO PIN DE 6 DÍGITOS',
    helper_text = '',
    aria_label = 'Código PIN numérico de 6 dígitos',
    on_change = null,
    on_complete = null
  } = options;

  if (!container_element) {
    return { get_value: () => '', set_value: () => {}, clear: () => {}, focus: () => {}, set_disabled: () => {}, set_error: () => {} };
  }

  container_element.innerHTML = `
    <div class="otp_pin_wrapper">
      ${label ? `<span class="otp_pin_label">${label}</span>` : ''}
      <div class="otp_pin_group" role="group" aria-label="${aria_label}" data-otp-group="${id_prefix}">
        <div class="otp_pin_triplet">${[0, 1, 2].map((i) => render_slot_html(id_prefix, i)).join('')}</div>
        <span class="otp_pin_separator" aria-hidden="true">-</span>
        <div class="otp_pin_triplet">${[3, 4, 5].map((i) => render_slot_html(id_prefix, i)).join('')}</div>
      </div>
      ${helper_text ? `<p class="otp_pin_helper">${helper_text}</p>` : ''}
    </div>
  `;

  const digit_inputs = Array.from(container_element.querySelectorAll('.otp_digit_box'));
  const get_value = () => digit_inputs.map((inp) => (inp.value || '').replace(/\D/g, '').slice(0, 1)).join('');

  const notify_change = () => {
    const current = get_value();
    if (typeof on_change === 'function') on_change(current);
    if (current.length === OTP_LENGTH && typeof on_complete === 'function') on_complete(current);
  };

  const apply_digits_from = (raw_text, start_index = 0) => {
    const clean_digits = String(raw_text || '').replace(/\D/g, '').slice(0, OTP_LENGTH);
    if (!clean_digits) return;
    const effective_start = clean_digits.length >= OTP_LENGTH ? 0 : start_index;
    for (let offset = 0; offset < clean_digits.length && effective_start + offset < OTP_LENGTH; offset += 1) {
      digit_inputs[effective_start + offset].value = clean_digits[offset];
    }
    const focus_idx = Math.min(effective_start + clean_digits.length, OTP_LENGTH - 1);
    digit_inputs[focus_idx]?.focus?.();
    notify_change();
  };

  digit_inputs.forEach((input_el, idx) => {
    input_el.addEventListener('input', () => {
      const only_digits = String(input_el.value || '').replace(/\D/g, '');
      if (only_digits.length > 1) { apply_digits_from(only_digits, idx); return; }
      input_el.value = only_digits.slice(0, 1);
      if (input_el.value && idx < OTP_LENGTH - 1) digit_inputs[idx + 1]?.focus?.();
      notify_change();
    });

    input_el.addEventListener('paste', (paste_event) => {
      const clipboard_text = paste_event?.clipboardData?.getData?.('text') || '';
      if (!clipboard_text) return;
      paste_event.preventDefault();
      apply_digits_from(clipboard_text, idx);
    });

    input_el.addEventListener('keydown', (key_event) => {
      if (key_event.key === 'Backspace' && !input_el.value && idx > 0) {
        digit_inputs[idx - 1].value = '';
        digit_inputs[idx - 1]?.focus?.();
        notify_change();
      } else if (key_event.key === 'ArrowLeft' && idx > 0) {
        key_event.preventDefault();
        digit_inputs[idx - 1]?.focus?.();
      } else if (key_event.key === 'ArrowRight' && idx < OTP_LENGTH - 1) {
        key_event.preventDefault();
        digit_inputs[idx + 1]?.focus?.();
      }
    });
  });

  return {
    get_value,
    set_value: (raw_code) => { digit_inputs.forEach((inp) => { inp.value = ''; }); apply_digits_from(raw_code, 0); },
    clear: () => { digit_inputs.forEach((inp) => { inp.value = ''; inp.classList?.remove('otp_error'); }); notify_change(); },
    focus: () => digit_inputs[0]?.focus?.(),
    set_disabled: (is_disabled) => { digit_inputs.forEach((inp) => { inp.disabled = Boolean(is_disabled); }); },
    set_error: (has_error) => { digit_inputs.forEach((inp) => inp.classList?.toggle('otp_error', Boolean(has_error))); }
  };
}
