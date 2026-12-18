/**
 * En esta parte desarrollé: ==============================================================================
 * PROPIEDAD INTELECTUAL Y FIRMA DIGITAL
 * CREADOR DEL PROGRAMA: Ing. José Eduardo Ureño Flores
 * SISTEMA: QUAS Lab — Control Estadístico y Calidad de Procesos Cerveceros
 * Queda prohibida la remoción o alteración de esta firma sin la clave autorizada.
 * ==============================================================================
 * 
 * chart_tooltip_engine.js
 * Motor de tooltips HTML flotantes y orquestación con panel lateral en Chart.js.
 * Desarrollado por: Ing. José Eduardo Ureño Flores
 */

import { render_tooltip_content, position_tooltip_to_right } from './chart_tooltip_templates.js';
import { handle_side_inspector_render } from './chart_inspector_renderer.js';

let scroll_hide_bound = false;

function get_or_create_global_hover_tooltip() {
  let hover_tooltip_el = document.getElementById('quas_global_hover_tooltip');
  if (!hover_tooltip_el) {
    hover_tooltip_el = document.createElement('div');
    hover_tooltip_el.id = 'quas_global_hover_tooltip';
    hover_tooltip_el.className = 'quas_scrollable_html_tooltip quas_tooltip_hover';
    hover_tooltip_el.style.pointerEvents = 'none';
    document.body.appendChild(hover_tooltip_el);
  }
  if (!scroll_hide_bound && typeof window !== 'undefined') {
    scroll_hide_bound = true;
    window.addEventListener('scroll', () => {
      const node = document.getElementById('quas_global_hover_tooltip');
      if (node && (!node._shown_at || (Date.now() - node._shown_at > 150))) {
        node.style.opacity = '0';
        node.style.display = 'none';
        node._owner_chart = null;
      }
    }, { capture: true, passive: true });
  }
  return hover_tooltip_el;
}

export function hide_global_hover_tooltip(owner_chart = null) {
  const hover_tooltip_el = document.getElementById('quas_global_hover_tooltip');
  if (!hover_tooltip_el) return;
  if (owner_chart && hover_tooltip_el._owner_chart && hover_tooltip_el._owner_chart !== owner_chart) return;
  hover_tooltip_el.style.opacity = '0';
  hover_tooltip_el.style.display = 'none';
  hover_tooltip_el._owner_chart = null;
}

export function handle_floating_tooltip_render(chart_ref, tooltip_model, parent_container, options_config = {}) {
  parent_container?.querySelectorAll('.quas_tooltip_pinned').forEach(element => element.remove());
  const hover_tooltip_el = get_or_create_global_hover_tooltip();

  if (tooltip_model.opacity === 0 || !tooltip_model.dataPoints?.length) {
    hide_global_hover_tooltip(chart_ref);
    return;
  }

  if (options_config.custom_renderer && typeof options_config.custom_renderer === 'function') {
    let card_data = null;
    try { card_data = options_config.custom_renderer(chart_ref, tooltip_model); } catch (e) { card_data = null; }
    if (!card_data) {
      hide_global_hover_tooltip(chart_ref);
      return;
    }

    hover_tooltip_el.innerHTML = `
      <div class="quas_html_tooltip_header">
        <div class="quas_html_tooltip_title_wrap">
          <span class="quas_tooltip_icon">${card_data.icon || '📍'}</span>
          <span class="quas_tooltip_title">${card_data.title}</span>
        </div>
        <div class="quas_tooltip_header_actions">
          ${card_data.badge ? `<span class="quas_tooltip_badge_count">${card_data.badge}</span>` : ''}
        </div>
      </div>
      <div class="quas_html_tooltip_body">
        <div class="quas_tooltip_item_card">
          ${card_data.card_title ? `<div class="quas_tooltip_item_head"><span class="quas_tooltip_item_dot">■</span><span class="quas_tooltip_item_name">${card_data.card_title}</span></div>` : ''}
          <div class="quas_tooltip_item_grid" style="${!card_data.card_title ? 'padding-left:0;' : ''}">
            ${(card_data.rows || []).map(r => `
              <div class="quas_tooltip_row">
                <span class="quas_tooltip_lbl">${r.label}</span>
                <span class="quas_tooltip_val" style="${r.color ? `color:${r.color}; font-weight:700;` : ''}">${r.val}</span>
              </div>
            `).join('')}
          </div>
        </div>
      </div>
    `;

    const active_point = tooltip_model.dataPoints?.[0];
    let coord_target_x = active_point?.element?.x ?? tooltip_model.caretX;
    let coord_target_y = active_point?.element?.y ?? tooltip_model.caretY;

    if (typeof coord_target_x !== 'number' || isNaN(coord_target_x)) coord_target_x = chart_ref.width / 2;
    if (typeof coord_target_y !== 'number' || isNaN(coord_target_y)) coord_target_y = chart_ref.height / 2;

    const canvas_bounds = chart_ref.canvas.getBoundingClientRect();
    position_tooltip_to_right(hover_tooltip_el, coord_target_x, coord_target_y, canvas_bounds);

    hover_tooltip_el._owner_chart = chart_ref;
    hover_tooltip_el._shown_at = Date.now();
    hover_tooltip_el.style.display = 'flex';
    hover_tooltip_el.style.opacity = '1';
    hover_tooltip_el.style.pointerEvents = 'none';
    return;
  }

  const data_points = tooltip_model.dataPoints || [];
  if (!data_points.length) {
    hide_global_hover_tooltip(chart_ref);
    return;
  }

  const scatter_points = [];
  data_points.forEach(dp_item => {
    const raw_val = dp_item.raw;
    if (!raw_val) return;
    const is_line = dp_item.dataset.type === 'line' || (dp_item.dataset.label && (dp_item.dataset.label.includes('Ajuste') || dp_item.dataset.label.includes('Media')));
    if (!is_line && (dp_item.dataset.type === 'scatter' || raw_val.tk !== undefined || raw_val.id || options_config.is_probability_plot)) {
      scatter_points.push({ raw: raw_val, element: dp_item.element });
    }
  });

  const points_to_process = scatter_points.length > 0 ? scatter_points : data_points.map(dp_entry => ({ raw: dp_entry.raw, element: dp_entry.element })).filter(p => p.raw);
  if (!points_to_process.length) {
    hide_global_hover_tooltip(chart_ref);
    return;
  }

  let selected_point_item = points_to_process[0];
  if (typeof chart_ref._quas_mouse_y === 'number') {
    selected_point_item = points_to_process.reduce((closest, candidate) => {
      const y_closest = typeof closest.element?.y === 'number' ? closest.element.y : (chart_ref.scales.y?.getPixelForValue(Number(closest.raw.y)) ?? 0);
      const y_candidate = typeof candidate.element?.y === 'number' ? candidate.element.y : (chart_ref.scales.y?.getPixelForValue(Number(candidate.raw.y)) ?? 0);
      return Math.abs(y_candidate - chart_ref._quas_mouse_y) < Math.abs(y_closest - chart_ref._quas_mouse_y) ? candidate : closest;
    }, points_to_process[0]);
  }

  const active_raw = selected_point_item.raw;
  const active_el = selected_point_item.element || chart_ref._quas_active_point?.element;
  const target_x = (active_el && typeof active_el.x === 'number') ? active_el.x : (chart_ref.scales.x?.getPixelForValue(Number(active_raw.x)) ?? tooltip_model.caretX);
  const target_y = (active_el && typeof active_el.y === 'number') ? active_el.y : (chart_ref.scales.y?.getPixelForValue(Number(active_raw.y)) ?? tooltip_model.caretY);

  const cluster_total = scatter_points.length;
  const rendered_points = (cluster_total >= 3) ? [active_raw] : points_to_process.map(pt => pt.raw);
  const final_options = { ...options_config, cluster_count: cluster_total >= 3 ? cluster_total : 0 };

  const key_str = `${active_raw.x}_${active_raw.tk ?? ''}_${active_raw.id ?? ''}`;
  if (chart_ref._quas_pinned_points.has(key_str)) {
    hide_global_hover_tooltip(chart_ref);
    return;
  }

  hover_tooltip_el.innerHTML = render_tooltip_content(rendered_points, false, final_options);
  position_tooltip_to_right(hover_tooltip_el, target_x, target_y, chart_ref.canvas.getBoundingClientRect());
  hover_tooltip_el._owner_chart = chart_ref;
  hover_tooltip_el._shown_at = Date.now();
  hover_tooltip_el.style.display = 'flex';
  hover_tooltip_el.style.opacity = '1';
  hover_tooltip_el.style.pointerEvents = 'none';
}

export function create_scrollable_html_tooltip(options_config = {}) {
  return function (context_object) {
    const { chart, tooltip } = context_object;
    const canvas_element = chart.canvas;
    if (!canvas_element) return;

    chart._quas_pinned_points = chart._quas_pinned_points || new Map();
    const card_element = canvas_element.closest('.modal_view_pane') || canvas_element.closest('.precision_modal_card') || canvas_element.closest('.precision_card') || canvas_element.parentNode;
    const side_inspector = card_element?.querySelector('.chart_side_inspector');

    if (side_inspector && side_inspector.style.display !== 'none') {
      const global_tip = document.getElementById('quas_global_hover_tooltip');
      if (global_tip) { global_tip.style.opacity = '0'; global_tip.style.display = 'none'; }
      canvas_element.parentNode?.querySelectorAll('.quas_scrollable_html_tooltip').forEach(tooltip_node => tooltip_node.remove());
      card_element?.querySelectorAll('.quas_scrollable_html_tooltip').forEach(tooltip_node => tooltip_node.remove());
      handle_side_inspector_render(chart, tooltip, side_inspector, options_config);
      return;
    }

    handle_floating_tooltip_render(chart, tooltip, canvas_element.parentNode, options_config);
  };
}
