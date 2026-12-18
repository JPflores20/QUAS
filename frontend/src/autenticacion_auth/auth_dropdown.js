/**
 * ==============================================================================
 * PROPIEDAD INTELECTUAL Y FIRMA DIGITAL
 * CREADOR DEL PROGRAMA: Ing. José Eduardo Ureño Flores
 * SISTEMA: QUAS Lab — Control Estadístico y Calidad de Procesos Cerveceros
 * Queda prohibida la remoción o alteración de esta firma sin la clave autorizada.
 * ==============================================================================
 *
 * auth_dropdown.js
 * [ES] Listas desplegables estilizadas estilo MAZ-HUB / SaaS moderno (sin popups nativos)
 *      para selección de área y autocompletado elegante de planta en registro.
 * [EN] Accessible custom-styled dropdown select and plant combobox components.
 */

import { AUTH_ICONS } from './auth_icons.js';
import { escape_html_text } from './auth_pin_errors.js';

const active_menu_closers = new Set();

function is_descendant(root_el, target_el) {
  let curr = target_el;
  while (curr) {
    if (curr === root_el) return true;
    curr = curr.parentNode;
  }
  return false;
}

function attach_outside_closer(root_el, close_fn) {
  if (typeof document === 'undefined' || typeof document.addEventListener !== 'function') return;
  const on_doc_click = (ev) => {
    if (!root_el.parentNode) {
      active_menu_closers.delete(close_fn);
      document.removeEventListener?.('click', on_doc_click);
      return;
    }
    if (!is_descendant(root_el, ev.target)) close_fn();
  };
  document.addEventListener('click', on_doc_click);
}

function build_options_markup(options, initial_value = '') {
  return options.map((opt) => {
    const safe_opt = escape_html_text(opt);
    const active = opt === initial_value;
    return `
      <button type="button" class="auth_select_option ${active ? 'is_selected' : ''}" role="option" data-value="${safe_opt}" aria-selected="${active ? 'true' : 'false'}">
        <span>${safe_opt}</span>
        <span class="auth_select_check">${AUTH_ICONS.check_plain}</span>
      </button>`;
  }).join('');
}

/** Genera HTML de un select custom estilizado preservando un input oculto con `id`. */
export function render_custom_select_html({ id, placeholder, icon_html, options, initial_value = '' }) {
  const safe_val = escape_html_text(initial_value);
  return `
    <div class="auth_select_root" id="${id}_dropdown">
      <input type="hidden" id="${id}" value="${safe_val}" />
      <button type="button" id="${id}_trigger" class="auth_input_control auth_has_left_icon auth_has_right_icon auth_select_trigger ${safe_val ? 'has_value' : ''}" aria-haspopup="listbox" aria-expanded="false">
        <span class="auth_input_icon_left">${icon_html}</span>
        <span class="auth_select_value" id="${id}_label">${safe_val || escape_html_text(placeholder)}</span>
        <span class="auth_select_chevron">${AUTH_ICONS.chevron_down}</span>
      </button>
      <div class="auth_select_menu" id="${id}_menu" role="listbox" style="display: none;">
        ${build_options_markup(options, initial_value)}
      </div>
    </div>`;
}

function wire_menu_behavior({ root_id, value_el_id, trigger_id, menu_id, on_select }) {
  const by_id = (el_id) => document.getElementById(el_id);
  const root = by_id(root_id);
  const value_el = by_id(value_el_id);
  const trigger = by_id(trigger_id);
  const menu = by_id(menu_id);
  if (!root || !value_el || !trigger || !menu) return null;

  const option_els = Array.from(menu.querySelectorAll('.auth_select_option'));
  let is_open = false;

  const sync_selected_ui = (chosen_val) => {
    option_els.forEach((btn) => {
      const matched = btn.getAttribute('data-value') === chosen_val;
      btn.classList?.toggle('is_selected', matched);
      btn.setAttribute('aria-selected', matched ? 'true' : 'false');
    });
  };

  const close_self = () => set_open(false);
  const set_open = (next_open) => {
    is_open = Boolean(next_open);
    if (is_open) active_menu_closers.forEach((fn) => { if (fn !== close_self) fn(); });
    menu.style.display = is_open ? 'block' : 'none';
    root.classList?.toggle('is_open', is_open);
    trigger.setAttribute('aria-expanded', is_open ? 'true' : 'false');
    if (is_open) sync_selected_ui(value_el.value);
  };
  active_menu_closers.add(close_self);

  trigger.addEventListener('click', (ev) => {
    ev?.stopPropagation?.();
    set_open(!is_open);
  });

  trigger.addEventListener('keydown', (ev) => {
    if (ev.key === 'Escape') { set_open(false); return; }
    if ((ev.key === 'ArrowDown' || ev.key === 'ArrowUp') && option_els.length) {
      ev.preventDefault?.();
      if (!is_open) set_open(true);
      const curr_idx = option_els.findIndex((b) => b.getAttribute('data-value') === value_el.value);
      const step = ev.key === 'ArrowDown' ? 1 : -1;
      const next_idx = curr_idx === -1 ? 0 : (curr_idx + step + option_els.length) % option_els.length;
      const next_val = option_els[next_idx].getAttribute('data-value') || '';
      on_select(next_val, false);
      sync_selected_ui(next_val);
    }
  });

  option_els.forEach((btn) => {
    btn.addEventListener('click', (ev) => {
      ev?.stopPropagation?.();
      on_select(btn.getAttribute('data-value') || '', true);
      set_open(false);
    });
  });

  attach_outside_closer(root, () => set_open(false));
  return { set_open, sync_selected_ui };
}

/** Activa eventos interactivos del select custom `id`. */
export function bind_custom_select(id, { placeholder = 'Selecciona...', on_change } = {}) {
  const hidden_input = document.getElementById(id);
  const label_el = document.getElementById(`${id}_label`);
  const trigger_el = document.getElementById(`${id}_trigger`);
  const error_el = document.getElementById(`${id}_error`);
  if (!hidden_input || !label_el || !trigger_el) return;

  wire_menu_behavior({
    root_id: `${id}_dropdown`,
    value_el_id: id,
    trigger_id: `${id}_trigger`,
    menu_id: `${id}_menu`,
    on_select: (chosen_val, should_notify) => {
      hidden_input.value = chosen_val;
      label_el.textContent = chosen_val || placeholder;
      trigger_el.classList?.toggle('has_value', Boolean(chosen_val));
      trigger_el.classList?.remove('input_error');
      if (error_el) error_el.textContent = '';
      if (should_notify && typeof on_change === 'function') on_change(chosen_val);
    }
  });
}
