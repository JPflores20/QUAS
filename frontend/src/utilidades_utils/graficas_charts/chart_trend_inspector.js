/**
 * En esta parte desarrollé: ==============================================================================
 * PROPIEDAD INTELECTUAL Y FIRMA DIGITAL
 * CREADOR DEL PROGRAMA: Ing. José Eduardo Ureño Flores
 * SISTEMA: QUAS Lab — Control Estadístico y Calidad de Procesos Cerveceros
 * Queda prohibida la remoción o alteración de esta firma sin la clave autorizada.
 * ==============================================================================
 * 
 * chart_trend_inspector.js
 * Panel lateral de inspección y fijación de puntos para gráficas de tendencia.
 * Desarrollado por: Ing. José Eduardo Ureño Flores
 */

import { format_parameter_name } from './chart_constants_colors.js';
import { resolve_indicator_spec_for_record, format_indicator_with_spec } from './chart_trend_tooltip.js';
import { open_inspector_detail_drawer, close_inspector_detail_drawer } from './chart_inspector_detail_drawer.js';
import { formatear_etiqueta_equipo } from './chart_equipment_groups.js';

/**
 * Renderiza el marcado HTML de la tarjeta de un punto inspeccionado o fijado.
 * @param {number} sample_index - Índice de la muestra
 * @param {boolean} is_pinned - Bandera que indica si está fijada
 * @param {Object} context_data - Metadatos de la gráfica
 * @returns {string} Marcado HTML estructurado
 */
export function render_trend_inspector_card(sample_index, is_pinned, context_data) {
  const { values, labels, records, parameter_key, has_multi, multi_indicators, has_lower_limit, has_upper_limit, lower_limit, upper_limit, has_target, target, moving_averages = [], std_dev, mean, unit, proceso } = context_data;
  const sample_value = values[sample_index];
  const record_entry = records[sample_index] || {};
  const raw_entry = record_entry.raw_record || record_entry;
  const es_llenado = Boolean(raw_entry.es_llenado_tcc);
  const es_mosto = Boolean(es_llenado || raw_entry.cocto || raw_entry.proceso === 'mostos' || proceso === 'mostos');
  const proc_real = raw_entry.proceso || proceso || (es_mosto ? 'mostos' : 'fermentaciones');
  const fecha_txt = raw_entry.fecha_rango || raw_entry.fecha || record_entry.fecha || '—';
  const n_coctos = raw_entry.total_coctos || (Array.isArray(raw_entry.coctos_detalle) ? raw_entry.coctos_detalle.length : 1);
  const coctos_word = n_coctos === 1 ? 'cocto' : 'coctos';
  const eq_no_mosto = formatear_etiqueta_equipo(raw_entry, proc_real);
  const tank_identifier = es_llenado
    ? `TCC ${raw_entry.tcc || raw_entry.tanque || '—'} <button type="button" class="inspector_coctos_pill_btn" data-open-detail-idx="${sample_index}" title="Abrir ${n_coctos} ${coctos_word} a la derecha">${n_coctos} ${coctos_word} ▸</button>`
    : (es_mosto
      ? `TCC ${raw_entry.tcc || raw_entry.tanque || '—'} · Cocto #${raw_entry.cocto || '—'}`
      : (eq_no_mosto ? (proc_real === 'integrado' ? eq_no_mosto : eq_no_mosto.replace(/^TK-/, 'Tanque ')) : (labels[sample_index] || `Muestra #${sample_index + 1}`)));
  const detail_cta = es_llenado ? `🔢 Ver ${n_coctos} ${coctos_word} completos ▸` : '📋 Ver ficha completa ▸';
  const badge_header = es_mosto ? `L${raw_entry.linea || '—'} · ${raw_entry.marca || 'Mosto'}` : (record_entry.id || `LOT-${sample_index + 1}`);
  const primary_name = has_multi ? multi_indicators[0].label : format_parameter_name(parameter_key);
  const fallback_prim = { min: has_lower_limit ? lower_limit : null, max: has_upper_limit ? upper_limit : null, target: has_target ? target : null };
  const spec_prim = resolve_indicator_spec_for_record(raw_entry, proc_real, parameter_key, fallback_prim);
  const fmt_prim = format_indicator_with_spec(sample_value, unit, parameter_key, spec_prim);
  const status_txt = fmt_prim.is_out ? '🔴 Fuera de Norma' : '🟢 Conforme';
  const z_score = (fmt_prim.has_val && std_dev > 0) ? ((sample_value - mean) / std_dev).toFixed(2) : null;
  const obj_eff = spec_prim.target ?? (has_target ? target : null);
  const delta_val = (fmt_prim.has_val && obj_eff != null) ? (sample_value - obj_eff).toFixed(3) : null;
  const delta_str = delta_val !== null ? (Number(delta_val) >= 0 ? `+${delta_val}` : delta_val) : '';
  const ma_val = moving_averages?.[sample_index];

  const meta_rows = es_llenado
    ? `<div class="quas_inspector_row"><span class="quas_inspector_lbl">🛢️ Llenado Tanque:</span><span class="quas_inspector_val" style="color:#FACC15;">TCC ${raw_entry.tcc || '—'} (${n_coctos} ${n_coctos === 1 ? 'cocimiento' : 'cocimientos'})</span></div>
       <div class="quas_inspector_row"><span class="quas_inspector_lbl">🔢 Cocimientos:</span><span class="quas_inspector_val" style="color:#38BDF8;">${raw_entry.cocto || '—'}</span></div>
       <div class="quas_inspector_row"><span class="quas_inspector_lbl">🍺 Marca / Líneas:</span><span class="quas_inspector_val" style="color:#10B981;">${raw_entry.marca || '—'} · L${raw_entry.linea || '—'}</span></div>
       <div class="quas_inspector_row"><span class="quas_inspector_lbl">📅 Fecha:</span><span class="quas_inspector_val">${fecha_txt}</span></div>`
    : (es_mosto
      ? `<div class="quas_inspector_row"><span class="quas_inspector_lbl">🛢️ TCC / Cocto:</span><span class="quas_inspector_val" style="color:#FACC15;">TCC ${raw_entry.tcc || raw_entry.tanque || '—'} · Cocto #${raw_entry.cocto || '—'}</span></div>
         <div class="quas_inspector_row"><span class="quas_inspector_lbl">🍺 Marca / Línea:</span><span class="quas_inspector_val" style="color:#10B981;">${raw_entry.marca || '—'} · Línea L${raw_entry.linea || '—'}</span></div>
         <div class="quas_inspector_row"><span class="quas_inspector_lbl">📅 Fecha:</span><span class="quas_inspector_val">${fecha_txt}</span></div>`
      : `<div class="quas_inspector_row"><span class="quas_inspector_lbl">🍺 Marca / Turno:</span><span class="quas_inspector_val" style="color:#10B981;">${raw_entry.marca || raw_entry.categoria || '—'}${raw_entry.turno ? ` · T${raw_entry.turno}` : ''}${(raw_entry.operador_quas || raw_entry.responsable) ? ` (${raw_entry.operador_quas || raw_entry.responsable})` : ''}</span></div>
         ${(raw_entry.sap || raw_entry.n_sap || raw_entry.core) ? `<div class="quas_inspector_row"><span class="quas_inspector_lbl">🏷️ SAP / CORE:</span><span class="quas_inspector_val">${[raw_entry.sap || raw_entry.n_sap ? `SAP ${raw_entry.sap || raw_entry.n_sap}` : '', raw_entry.core ? `CORE ${raw_entry.core}` : ''].filter(Boolean).join(' · ')}</span></div>` : ''}
         <div class="quas_inspector_row"><span class="quas_inspector_lbl">📅 Fecha:</span><span class="quas_inspector_val">${fecha_txt}</span></div>`);

  // En esta parte rendericé todos los indicadores seleccionados junto con sus especificaciones PTS reales.
  const secondary_rows_html = (has_multi && Array.isArray(multi_indicators))
    ? multi_indicators.slice(1).map(ind => {
      const esp_ind = resolve_indicator_spec_for_record(raw_entry, proc_real, ind.key, null);
      const f = format_indicator_with_spec(ind?.values?.[sample_index], ind.unit, ind.key, esp_ind);
      const dot_color = ind.color || '#06B6D4';
      const suf = f.has_spec ? ` · [${f.spec_txt}] ${f.badge}` : '';
      return `<div class="quas_inspector_row"><span class="quas_inspector_lbl"><span style="display:inline-block;width:7px;height:7px;border-radius:50%;background:${dot_color};margin-right:4px;vertical-align:middle;"></span>${ind.label}:</span><span class="quas_inspector_val" style="color:${f.is_out ? '#EF4444' : dot_color};">${f.val_txt}${suf}</span></div>`;
    }).join('') : '';

  return `
    <div class="quas_inspector_card_head">
      <div class="quas_inspector_card_title">
        <span>${is_pinned ? '📌' : '📍'}</span>
        <span>${es_mosto ? tank_identifier : `${tank_identifier} (Lote #${sample_index + 1})`}</span>
      </div>
      <div class="quas_inspector_actions">
        <span style="font-size:0.62rem; font-weight:700; background:#0284C7; color:#FFF; padding:1px 5px; border-radius:8px;">${badge_header}</span>
        ${is_pinned
          ? `<button type="button" class="quas_inspector_btn_close" data-idx="${sample_index}" title="Desfijar">✕</button>`
          : `<button type="button" class="quas_inspector_btn_pin" data-idx="${sample_index}" title="Fijar">📌 Fijar</button>`}
      </div>
    </div>
    <div class="quas_inspector_grid">
      ${meta_rows}
      <div class="quas_inspector_row"><span class="quas_inspector_lbl">${primary_name}${es_llenado ? ' (Prom. Tanque)' : ''}:</span><span class="quas_inspector_val" style="color:${fmt_prim.is_out ? '#EF4444' : '#38BDF8'};">${fmt_prim.val_txt}${fmt_prim.has_spec ? (has_multi ? ` · [${fmt_prim.spec_txt}] ${fmt_prim.badge}` : ` ${fmt_prim.badge}`) : ''}</span></div>
      ${secondary_rows_html}
      ${!has_multi && fmt_prim.has_spec ? `<div class="quas_inspector_row"><span class="quas_inspector_lbl">🎯 Especificación (${spec_prim.marca_esp || 'PTS'}):</span><span class="quas_inspector_val" style="color:${fmt_prim.is_out ? '#EF4444' : '#10B981'};">${fmt_prim.spec_txt} ${unit} | ${status_txt}</span></div>` : ''}
      ${!has_multi && obj_eff != null ? `<div class="quas_inspector_row"><span class="quas_inspector_lbl">Objetivo:</span><span class="quas_inspector_val" style="color:#10B981;">${Number(obj_eff).toFixed(2)} ${unit} (Δ: ${delta_str})</span></div>` : ''}
      ${ma_val != null && !isNaN(ma_val) ? `<div class="quas_inspector_row"><span class="quas_inspector_lbl">Media Móvil (n=5):</span><span class="quas_inspector_val" style="color:#F59E0B;">${Number(ma_val).toFixed(3)} ${unit}</span></div>` : ''}
      ${z_score !== null ? `<div class="quas_inspector_row"><span class="quas_inspector_lbl">Z-Score:</span><span class="quas_inspector_val" style="color:${fmt_prim.is_out ? '#EF4444' : '#10B981'};">${z_score}σ</span></div>` : ''}
      <button type="button" class="inspector_detail_trigger_btn" data-open-detail-idx="${sample_index}">${detail_cta}</button>
    </div>
  `;
}

/**
 * Conecta los manejadores de fijación e inspección lateral para la gráfica.
 * @param {Object} chart_instance - Instancia de Chart.js
 * @param {HTMLCanvasElement} canvas_element - Canvas DOM
 * @param {Object} context_data - Datos del contexto de la gráfica
 */
export function setup_chart_inspector_interactions(chart_instance, canvas_element, context_data) {
  chart_instance._quas_pinned_points = chart_instance._quas_pinned_points || new Map();
  chart_instance._render_pinned_card_custom = (pinned_item) => render_trend_inspector_card(pinned_item.index, true, context_data);
  chart_instance._quas_open_detail = (sample_index) => {
    const rec = context_data.records?.[sample_index];
    if (rec) open_inspector_detail_drawer(canvas_element, { record: rec, proceso: context_data.proceso }, chart_instance);
  };

  chart_instance._quas_toggle_trend_pin = function (sample_index) {
    const pin_key = `sample_${sample_index}`;
    if (chart_instance._quas_pinned_points.has(pin_key)) {
      chart_instance._quas_pinned_points.delete(pin_key);
    } else {
      const rec = context_data.records[sample_index] || {};
      const val = context_data.values[sample_index];
      const pt = { x: sample_index, y: val, tk: rec.tanque, id: rec.id };
      chart_instance._quas_pinned_points.set(pin_key, { index: sample_index, x_val: sample_index, val, point: pt, raw_points: [pt] });
    }
    chart_instance._quas_refresh_inspector?.();
    chart_instance.update?.('none');
  };

  chart_instance._quas_refresh_inspector = function () {
    const parent_modal_card = canvas_element.closest('.modal_view_pane') || canvas_element.closest('.precision_modal_card');
    const side_inspector_element = parent_modal_card?.querySelector('.chart_side_inspector');
    if (!side_inspector_element) return;

    const hover_slot = side_inspector_element.querySelector('.inspector_hover_slot');
    const pinned_container = side_inspector_element.querySelector('.inspector_pinned_container');
    const standby_placeholder = side_inspector_element.querySelector('.inspector_standby_placeholder');
    const pinned_count_badge = side_inspector_element.querySelector('.inspector_badge_pinned_count');
    const clear_all_button = side_inspector_element.querySelector('.inspector_btn_clear_all');

    if (pinned_container) {
      pinned_container.innerHTML = '';
      chart_instance._quas_pinned_points.forEach((pinned_item, pin_key) => {
        const card_container = document.createElement('div');
        card_container.className = 'quas_inspector_card pinned';
        card_container.innerHTML = render_trend_inspector_card(pinned_item.index, true, context_data);
        const close_button = card_container.querySelector('.quas_inspector_btn_close');
        if (close_button) close_button.onclick = (e) => {
          e.stopPropagation(); chart_instance._quas_pinned_points.delete(pin_key);
          chart_instance._quas_refresh_inspector(); chart_instance.update?.('none');
        };
        card_container.querySelectorAll('[data-open-detail-idx]').forEach(btn => {
          btn.onclick = (e) => { e.stopPropagation(); chart_instance._quas_open_detail(Number(btn.dataset.openDetailIdx)); };
        });
        pinned_container.appendChild(card_container);
      });
    }

    const pinned_total = chart_instance._quas_pinned_points.size;
    const has_hover = hover_slot && hover_slot.innerHTML.trim().length > 0;
    if (standby_placeholder) standby_placeholder.style.display = (pinned_total > 0 || has_hover) ? 'none' : 'flex';
    if (pinned_count_badge) {
      pinned_count_badge.style.display = pinned_total > 0 ? 'inline-block' : 'none';
      pinned_count_badge.textContent = `${pinned_total} ${pinned_total === 1 ? 'fijado' : 'fijados'}`;
    }
    if (clear_all_button) {
      clear_all_button.style.display = pinned_total > 0 ? 'inline-block' : 'none';
      clear_all_button.onclick = (e) => {
        e.stopPropagation(); chart_instance._quas_pinned_points.clear();
        close_inspector_detail_drawer(side_inspector_element, chart_instance);
        chart_instance.tooltip?.setActiveElements?.([], { x: 0, y: 0 });
        chart_instance._quas_refresh_inspector();
        chart_instance.resize?.(); chart_instance.update?.('none');
      };
    }
  };
  chart_instance._quas_refresh_inspector_locked = true;
}
