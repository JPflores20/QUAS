/**
 * En esta parte desarrollé: ==============================================================================
 * PROPIEDAD INTELECTUAL Y FIRMA DIGITAL
 * CREADOR DEL PROGRAMA: Ing. José Eduardo Ureño Flores
 * SISTEMA: QUAS Lab — Control Estadístico y Calidad de Procesos Cerveceros
 * Queda prohibida la remoción o alteración de esta firma sin la clave autorizada.
 * ==============================================================================
 * 
 * chart_inspector_renderer.js
 * Renderizado de tarjetas de inspección metrológica para el panel lateral.
 * Desarrollado por: Ing. José Eduardo Ureño Flores
 */

import { standard_normal_cdf } from './chart_tooltip_templates.js';
import { open_inspector_detail_drawer, close_inspector_detail_drawer } from './chart_inspector_detail_drawer.js';

export function render_inspector_card_content(points_list, is_pinned_point, options_config = {}) {
  const {
    title_prefix = 'Línea Vertical', x_label = 'X', y_label = 'Y',
    is_regression = false, is_probability_plot = false, unit = '°P', m = 0, b = 0
  } = options_config;

  const valid_points = (Array.isArray(points_list) ? points_list : [points_list]).filter(p => p && typeof p === 'object');
  const total_points = valid_points.length;
  const first_point = valid_points[0] || {};
  const x_num_val = Number(first_point.x !== undefined ? first_point.x : first_point.val);
  const x_display = !isNaN(x_num_val) ? x_num_val.toFixed(3) : (first_point.x ?? first_point.val ?? 'N/A');
  const title_text = is_probability_plot ? `Cuantil Z = ${x_display}σ` : `${title_prefix}: X = ${x_display}`;

  let card_html = `
    <div class="quas_inspector_card_head">
      <div class="quas_inspector_card_title">
        <span>${is_pinned_point ? '📌' : '📍'}</span>
        <span>${title_text}</span>
      </div>
      <div class="quas_inspector_actions">
        ${is_pinned_point ? `<span style="font-size:0.62rem; font-weight:700; background:rgba(239,68,68,0.3); color:#FCA5A5; padding:1px 5px; border-radius:8px;">Fijado</span>` : ''}
        <span style="font-size:0.62rem; font-weight:700; background:#0284C7; color:#FFF; padding:1px 5px; border-radius:8px;">${total_points} m</span>
        ${is_pinned_point ? `<button type="button" class="quas_inspector_btn_close" title="Desfijar">✕</button>` : `<button type="button" class="quas_inspector_btn_pin" title="Fijar">📌 Fijar</button>`}
      </div>
    </div>
  `;

  valid_points.forEach((point_entry, point_index) => {
    const point_tank = point_entry?.tk ? `TK-${point_entry.tk}` : '';
    const point_identifier = point_entry?.id ? `(${point_entry.id})` : (point_tank ? '' : `#${point_index + 1}`);
    const sample_tag = [point_tank, point_identifier].filter(Boolean).join(' ') || `Muestra #${point_index + 1}`;
    const numeric_x = Number(point_entry?.x !== undefined ? point_entry.x : point_entry?.val);
    const numeric_y = Number(point_entry?.y !== undefined ? point_entry.y : point_entry?.val);
    const fitted_y_val = is_regression ? (m * numeric_x + b) : null;
    const residual_val = is_regression && fitted_y_val !== null ? (numeric_y - fitted_y_val) : null;
    const percentile_val = is_probability_plot && !isNaN(numeric_x) ? (standard_normal_cdf(numeric_x) * 100).toFixed(1) : null;

    card_html += `
      <div class="quas_inspector_grid">
        <div class="quas_inspector_row" style="border-bottom: 1px solid rgba(255,255,255,0.08); padding-bottom: 2px; margin-bottom: 2px;">
          <span style="font-weight: 700; color: ${is_pinned_point ? '#FCA5A5' : '#7DD3FC'};">■ ${sample_tag}</span>
        </div>
        <div class="quas_inspector_row">
          <span class="quas_inspector_lbl">${is_probability_plot ? 'Valor Medido:' : `X (${x_label}):`}</span>
          <span class="quas_inspector_val">${!isNaN(numeric_y) && is_probability_plot ? `${numeric_y.toFixed(3)} ${unit}` : (!isNaN(numeric_x) ? numeric_x.toFixed(3) : (point_entry?.x ?? 'N/A'))}</span>
        </div>
        <div class="quas_inspector_row">
          <span class="quas_inspector_lbl">${is_probability_plot ? 'Cuantil Z:' : `Y (${y_label}):`}</span>
          <span class="quas_inspector_val">${is_probability_plot ? `${!isNaN(numeric_x) ? numeric_x.toFixed(3) : point_entry?.x}σ` : (!isNaN(numeric_y) ? numeric_y.toFixed(3) : (point_entry?.y ?? 'N/A'))}</span>
        </div>
        ${percentile_val !== null ? `<div class="quas_inspector_row"><span class="quas_inspector_lbl">Percentil:</span><span class="quas_inspector_val">${percentile_val}%</span></div>` : ''}
        ${fitted_y_val !== null ? `<div class="quas_inspector_row"><span class="quas_inspector_lbl">Ajustado:</span><span class="quas_inspector_val">${fitted_y_val.toFixed(3)}</span></div>` : ''}
        ${residual_val !== null ? `<div class="quas_inspector_row"><span class="quas_inspector_lbl">Residual:</span><span class="quas_inspector_val ${Math.abs(residual_val) > 1.2 ? 'quas_val_warn' : ''}">${residual_val.toFixed(4)}</span></div>` : ''}
        ${point_entry?.record ? `<button type="button" class="inspector_detail_trigger_btn" data-open-point-idx="${point_index}">📋 Ver ficha completa ▸</button>` : ''}
      </div>
    `;
  });

  return card_html;
}

export function handle_side_inspector_render(chart_ref, tooltip_model, side_inspector_el, options_config = {}) {
  chart_ref._quas_pinned_points = chart_ref._quas_pinned_points || new Map();
  const hover_slot = side_inspector_el.querySelector('.inspector_hover_slot');
  const pinned_container = side_inspector_el.querySelector('.inspector_pinned_container');
  const standby_placeholder = side_inspector_el.querySelector('.inspector_standby_placeholder');
  const count_badge = side_inspector_el.querySelector('.inspector_badge_pinned_count');
  const clear_all_btn = side_inspector_el.querySelector('.inspector_btn_clear_all');

  const update_pinned_view = () => {
    if (!pinned_container) return;
    pinned_container.innerHTML = '';
    chart_ref._quas_pinned_points.forEach((pinned_item, pin_key) => {
      const card_element = document.createElement('div');
      card_element.className = 'quas_inspector_card pinned';
      if (typeof chart_ref._render_pinned_card_custom === 'function') {
        card_element.innerHTML = chart_ref._render_pinned_card_custom(pinned_item);
      } else {
        const raw_pts = pinned_item.raw_points || (pinned_item.point ? [pinned_item.point] : [{ x: pinned_item.x_val ?? pinned_item.index, y: pinned_item.val ?? pinned_item.y_val }]);
        card_element.innerHTML = render_inspector_card_content(raw_pts, true, options_config);
      }
      const close_btn = card_element.querySelector('.quas_inspector_btn_close');
      if (close_btn) {
        close_btn.onclick = (e) => { e.stopPropagation(); chart_ref._quas_pinned_points.delete(pin_key); update_pinned_view(); chart_ref.update?.('none'); };
      }
      card_element.querySelectorAll('[data-open-detail-idx]').forEach(btn => {
        btn.onclick = (e) => { e.stopPropagation(); chart_ref._quas_open_detail?.(Number(btn.dataset.openDetailIdx)); };
      });
      card_element.querySelectorAll('[data-open-point-idx]').forEach(btn => {
        btn.onclick = (e) => {
          e.stopPropagation();
          const pts = pinned_item.raw_points || (pinned_item.point ? [pinned_item.point] : []);
          const pt = pts[Number(btn.dataset.openPointIdx)];
          if (pt?.record) open_inspector_detail_drawer(side_inspector_el, { record: pt.record, proceso: pt.record?.proceso || pt.record?.raw_record?.proceso || options_config.proceso }, chart_ref);
        };
      });
      pinned_container.appendChild(card_element);
    });

    const has_pinned_items = chart_ref._quas_pinned_points.size > 0;
    const has_hover_content = hover_slot && hover_slot.innerHTML.trim().length > 0;
    if (standby_placeholder) standby_placeholder.style.display = (has_pinned_items || has_hover_content) ? 'none' : 'flex';
    if (count_badge) {
      const pinned_count = chart_ref._quas_pinned_points.size;
      count_badge.style.display = pinned_count > 0 ? 'inline-block' : 'none';
      count_badge.textContent = `${pinned_count} ${pinned_count === 1 ? 'fijado' : 'fijados'}`;
    }
    if (clear_all_btn) {
      clear_all_btn.style.display = chart_ref._quas_pinned_points.size > 0 ? 'inline-block' : 'none';
      clear_all_btn.onclick = (ev) => {
        ev.stopPropagation(); chart_ref._quas_pinned_points.clear();
        close_inspector_detail_drawer(side_inspector_el, chart_ref);
        chart_ref.tooltip?.setActiveElements?.([], { x: 0, y: 0 });
        update_pinned_view(); chart_ref.resize?.(); chart_ref.update?.('none');
      };
    }
  };

  if (!chart_ref._quas_refresh_inspector_locked) {
    chart_ref._quas_refresh_inspector = update_pinned_view;
  }

  if (tooltip_model.opacity === 0 || !tooltip_model.dataPoints?.length) {
    if (hover_slot) hover_slot.innerHTML = '';
    const has_pinned = chart_ref._quas_pinned_points.size > 0;
    if (standby_placeholder) standby_placeholder.style.display = has_pinned ? 'none' : 'flex';
    return;
  }

  if (options_config.custom_renderer && typeof options_config.custom_renderer === 'function') {
    let card_data = null;
    try { card_data = options_config.custom_renderer(chart_ref, tooltip_model); } catch (e) { card_data = null; }
    if (!card_data) {
      if (hover_slot) hover_slot.innerHTML = '';
      if (standby_placeholder) standby_placeholder.style.display = chart_ref._quas_pinned_points.size > 0 ? 'none' : 'flex';
      return;
    }
    if (standby_placeholder) standby_placeholder.style.display = 'none';
    if (hover_slot) {
      hover_slot.innerHTML = `
        <div class="quas_inspector_card">
          <div class="quas_inspector_card_head">
            <div class="quas_inspector_card_title"><span>${card_data.icon || '📍'}</span><span>${card_data.title}</span></div>
            <div class="quas_inspector_actions">
              ${card_data.badge ? `<span style="font-size:0.62rem; font-weight:700; background:#0284C7; color:#FFF; padding:1px 5px; border-radius:8px;">${card_data.badge}</span>` : ''}
              ${card_data.pin_index !== undefined ? `<button type="button" class="quas_inspector_btn_pin" data-pin-idx="${card_data.pin_index}" title="Fijar">📌 Fijar</button>` : ''}
            </div>
          </div>
          <div class="quas_inspector_grid">
            ${card_data.card_title ? `<div class="quas_inspector_row" style="font-weight:700; color:#38BDF8; margin-bottom:2px;"><span>■ ${card_data.card_title}</span></div>` : ''}
            ${(card_data.rows || []).map(r => `<div class="quas_inspector_row"><span class="quas_inspector_lbl">${r.label}</span><span class="quas_inspector_val" style="${r.color ? `color:${r.color}; font-weight:700;` : ''}">${r.val}</span></div>`).join('')}
            ${card_data.pin_index !== undefined && typeof chart_ref._quas_open_detail === 'function'
              ? `<button type="button" class="inspector_detail_trigger_btn" data-open-detail-idx="${card_data.pin_index}">${card_data.detail_btn_label || '📋 Ver detalle completo ▸'}</button>` : ''}
          </div>
        </div>`;
      const pin_btn = hover_slot.querySelector('.quas_inspector_btn_pin');
      if (pin_btn) pin_btn.onclick = (e) => {
        e.stopPropagation();
        if (typeof chart_ref._quas_toggle_trend_pin === 'function') chart_ref._quas_toggle_trend_pin(card_data.pin_index);
        else if (typeof chart_ref._quas_toggle_box_pin === 'function') chart_ref._quas_toggle_box_pin(card_data.pin_index);
        else if (typeof chart_ref._quas_toggle_pin === 'function') chart_ref._quas_toggle_pin(card_data.pin_index);
      };
      hover_slot.querySelectorAll('[data-open-detail-idx]').forEach(btn => {
        btn.onclick = (e) => { e.stopPropagation(); chart_ref._quas_open_detail?.(Number(btn.dataset.openDetailIdx)); };
      });
    }
  } else {
    const raw_dps = (tooltip_model.dataPoints || []).filter(dp => dp.raw && dp.dataset?.type !== 'line' && !String(dp.dataset?.label || '').includes('Ajuste') && !String(dp.dataset?.label || '').includes('Media'));
    const data_pts = (raw_dps.length > 0 ? raw_dps : (tooltip_model.dataPoints || [])).map(dp => dp.raw).filter(Boolean);
    if (data_pts.length > 0 && hover_slot) {
      if (standby_placeholder) standby_placeholder.style.display = 'none';
      hover_slot.innerHTML = render_inspector_card_content(data_pts, false, options_config);
      const pin_btn = hover_slot.querySelector('.quas_inspector_btn_pin');
      if (pin_btn) pin_btn.onclick = (e) => { e.stopPropagation(); chart_ref._quas_toggle_pin?.({ raw: data_pts[0] }); };
      hover_slot.querySelectorAll('[data-open-point-idx]').forEach(btn => {
        btn.onclick = (e) => {
          e.stopPropagation();
          const pt = data_pts[Number(btn.dataset.openPointIdx)];
          if (pt?.record) open_inspector_detail_drawer(side_inspector_el, { record: pt.record, proceso: pt.record?.proceso || pt.record?.raw_record?.proceso || options_config.proceso }, chart_ref);
        };
      });
    }
  }
}
