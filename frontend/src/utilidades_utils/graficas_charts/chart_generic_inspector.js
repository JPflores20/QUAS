/**
 * En esta parte desarrollé: ==============================================================================
 * PROPIEDAD INTELECTUAL Y FIRMA DIGITAL
 * CREADOR DEL PROGRAMA: Ing. José Eduardo Ureño Flores
 * SISTEMA: QUAS Lab — Control Estadístico y Calidad de Procesos Cerveceros
 * Queda prohibida la remoción o alteración de esta firma sin la clave autorizada.
 * ==============================================================================
 *
 * chart_generic_inspector.js
 * Inspector lateral inmediato para Histogramas, Probabilidad Normal Q-Q,
 * Dispersión y Regresión Lineal desde el primer clic en la ventana modal.
 */

import { render_inspector_card_content } from './chart_inspector_renderer.js';
import { open_inspector_detail_drawer, close_inspector_detail_drawer } from './chart_inspector_detail_drawer.js';

function obtener_panel_modal(canvas_element) {
  return (canvas_element?.closest?.('.modal_view_pane') || canvas_element?.closest?.('.precision_modal_card'))?.querySelector('.chart_side_inspector') || null;
}

function actualizar_estado_barra_inspector(panel, cantidad_fijados, al_limpiar) {
  const hover_slot = panel.querySelector('.inspector_hover_slot');
  const standby = panel.querySelector('.inspector_standby_placeholder');
  const count_badge = panel.querySelector('.inspector_badge_pinned_count');
  const clear_btn = panel.querySelector('.inspector_btn_clear_all');
  const tiene_hover = hover_slot && hover_slot.innerHTML.trim().length > 0;
  if (standby) standby.style.display = (cantidad_fijados > 0 || tiene_hover) ? 'none' : 'flex';
  if (count_badge) {
    count_badge.style.display = cantidad_fijados > 0 ? 'inline-block' : 'none';
    count_badge.textContent = `${cantidad_fijados} ${cantidad_fijados === 1 ? 'fijado' : 'fijados'}`;
  }
  if (clear_btn) {
    clear_btn.style.display = cantidad_fijados > 0 ? 'inline-block' : 'none';
    clear_btn.onclick = (e) => { e.stopPropagation(); al_limpiar(); };
  }
}

/** Genera la tarjeta HTML de inspección de una barra/clase del Histograma. */
export function render_histogram_inspector_card(bin_idx, is_pinned, ctx) {
  const { min_bound, bin_width, bin_frequencies, gaussian_density_curve, bin_centers, sample_count, lower_limit, upper_limit, unit } = ctx;
  const range_from = (min_bound + bin_idx * bin_width).toFixed(3);
  const range_to = (min_bound + (bin_idx + 1) * bin_width).toFixed(3);
  const count = bin_frequencies[bin_idx] || 0;
  const relative_pct = sample_count > 0 ? ((count / sample_count) * 100).toFixed(1) : '0.0';
  const gaussian = gaussian_density_curve[bin_idx] !== undefined ? gaussian_density_curve[bin_idx].toFixed(2) : '—';
  const center_val = bin_centers[bin_idx];
  const has_lim = (lower_limit != null && !isNaN(lower_limit)) || (upper_limit != null && !isNaN(upper_limit));
  const is_out = (lower_limit != null && center_val < lower_limit) || (upper_limit != null && center_val > upper_limit);

  return `
    <div class="quas_inspector_card_head">
      <div class="quas_inspector_card_title">
        <span>${is_pinned ? '📌' : '📊'}</span>
        <span>[${range_from} — ${range_to} ${unit}]</span>
      </div>
      <div class="quas_inspector_actions">
        <span style="font-size:0.62rem; font-weight:700; background:#0284C7; color:#FFF; padding:1px 5px; border-radius:8px;">n = ${count}</span>
        ${is_pinned
          ? `<button type="button" class="quas_inspector_btn_close" data-idx="${bin_idx}" title="Desfijar">✕</button>`
          : `<button type="button" class="quas_inspector_btn_pin" data-idx="${bin_idx}" title="Fijar">📌 Fijar</button>`}
      </div>
    </div>
    <div class="quas_inspector_grid">
      <div class="quas_inspector_row"><span class="quas_inspector_lbl">Frecuencia Observada:</span><span class="quas_inspector_val" style="color:#38BDF8;">${count} muestras</span></div>
      <div class="quas_inspector_row"><span class="quas_inspector_lbl">Frecuencia Relativa:</span><span class="quas_inspector_val" style="color:#10B981;">${relative_pct}%</span></div>
      <div class="quas_inspector_row"><span class="quas_inspector_lbl">Ajuste Gaussiano:</span><span class="quas_inspector_val" style="color:#F87171;">${gaussian} calc.</span></div>
      ${has_lim ? `<div class="quas_inspector_row"><span class="quas_inspector_lbl">Estatus Metrológico:</span><span class="quas_inspector_val" style="color:${is_out ? '#EF4444' : '#10B981'};">${is_out ? '🔴 Fuera de Norma' : '🟢 Conforme'}</span></div>` : ''}
      <button type="button" class="inspector_detail_trigger_btn" data-open-detail-idx="${bin_idx}">📊 Ver detalle de clase ▸</button>
    </div>
  `;
}

/** Conecta el inspector lateral y cajón de detalle al Histograma. */
export function configurar_inspector_lateral_histograma(chart, canvas_element, ctx) {
  chart._quas_pinned_points = chart._quas_pinned_points || new Map();

  chart._quas_open_detail = (bin_idx) => {
    const range_from = (ctx.min_bound + bin_idx * ctx.bin_width).toFixed(3);
    const range_to = (ctx.min_bound + (bin_idx + 1) * ctx.bin_width).toFixed(3);
    const count = ctx.bin_frequencies[bin_idx] || 0;
    const relative_pct = ctx.sample_count > 0 ? ((count / ctx.sample_count) * 100).toFixed(1) : '0.0';
    const gaussian = ctx.gaussian_density_curve[bin_idx] !== undefined ? ctx.gaussian_density_curve[bin_idx].toFixed(2) : '—';
    const center_val = ctx.bin_centers[bin_idx];
    const is_out = (ctx.lower_limit != null && center_val < ctx.lower_limit) || (ctx.upper_limit != null && center_val > ctx.upper_limit);
    open_inspector_detail_drawer(canvas_element, {
      type: 'histogram_bin', bin_idx, range_from, range_to, count, relative_pct, gaussian,
      lower_limit: ctx.lower_limit, upper_limit: ctx.upper_limit, is_out, unit: ctx.unit,
      proceso: ctx.proceso || 'fermentaciones', samples: ctx.bin_samples?.[bin_idx] || []
    }, chart);
  };

  chart._quas_refresh_inspector = () => {
    const panel = obtener_panel_modal(canvas_element);
    if (!panel) return;
    const pinned_container = panel.querySelector('.inspector_pinned_container');
    if (pinned_container) {
      pinned_container.innerHTML = '';
      chart._quas_pinned_points.forEach((item, clave) => {
        const card = document.createElement('div');
        card.className = 'quas_inspector_card pinned';
        card.innerHTML = render_histogram_inspector_card(item.index, true, ctx);
        const btn_x = card.querySelector('.quas_inspector_btn_close');
        if (btn_x) btn_x.onclick = (e) => { e.stopPropagation(); chart._quas_pinned_points.delete(clave); chart._quas_refresh_inspector(); chart.update?.('none'); };
        card.querySelectorAll('[data-open-detail-idx]').forEach(btn => {
          btn.onclick = (e) => { e.stopPropagation(); chart._quas_open_detail(Number(btn.dataset.openDetailIdx)); };
        });
        pinned_container.appendChild(card);
      });
    }
    actualizar_estado_barra_inspector(panel, chart._quas_pinned_points.size, () => {
      chart._quas_pinned_points.clear();
      close_inspector_detail_drawer(panel, chart);
      chart._quas_refresh_inspector();
      chart.resize?.(); chart.update?.('none');
    });
  };

  chart._quas_toggle_pin = (target) => {
    const bin_idx = typeof target === 'number' ? target : Number(target?.index);
    if (isNaN(bin_idx) || bin_idx < 0 || bin_idx >= ctx.bin_frequencies.length) return;
    const clave = `bin_${bin_idx}`;
    if (chart._quas_pinned_points.has(clave)) chart._quas_pinned_points.delete(clave);
    else chart._quas_pinned_points.set(clave, { index: bin_idx, x_val: bin_idx, y_val: ctx.bin_frequencies[bin_idx], val: ctx.bin_frequencies[bin_idx] });
    chart._quas_refresh_inspector();
    chart.update?.('none');
  };

  chart._render_pinned_card_custom = (item) => render_histogram_inspector_card(item.index, true, ctx);
  chart._quas_refresh_inspector_locked = true;
}

/** Conecta el inspector lateral inmediato para Dispersión, Regresión Lineal y Q-Q Plot. */
export function configurar_inspector_lateral_dispersion(chart, canvas_element, opciones_tooltip = {}) {
  chart._quas_pinned_points = chart._quas_pinned_points || new Map();

  chart._quas_refresh_inspector = () => {
    const panel = obtener_panel_modal(canvas_element);
    if (!panel) return;
    const pinned_container = panel.querySelector('.inspector_pinned_container');
    if (pinned_container) {
      pinned_container.innerHTML = '';
      chart._quas_pinned_points.forEach((item, clave) => {
        const card = document.createElement('div');
        card.className = 'quas_inspector_card pinned';
        const raw_pts = item.raw_points || (item.point ? [item.point] : []);
        card.innerHTML = render_inspector_card_content(raw_pts, true, opciones_tooltip);
        const btn_x = card.querySelector('.quas_inspector_btn_close');
        if (btn_x) btn_x.onclick = (e) => { e.stopPropagation(); chart._quas_pinned_points.delete(clave); chart._quas_refresh_inspector(); chart.update?.('none'); };
        card.querySelectorAll('[data-open-point-idx]').forEach(btn => {
          btn.onclick = (e) => {
            e.stopPropagation();
            const pt = raw_pts[Number(btn.dataset.openPointIdx)];
            if (pt?.record) open_inspector_detail_drawer(panel, { record: pt.record, proceso: pt.record?.proceso || pt.record?.raw_record?.proceso || opciones_tooltip.proceso }, chart);
          };
        });
        pinned_container.appendChild(card);
      });
    }
    actualizar_estado_barra_inspector(panel, chart._quas_pinned_points.size, () => {
      chart._quas_pinned_points.clear();
      close_inspector_detail_drawer(panel, chart);
      chart._quas_refresh_inspector();
      chart.resize?.(); chart.update?.('none');
    });
  };

  chart._quas_toggle_pin = (target) => {
    const raw_item = target?.raw || chart.data.datasets?.[target?.datasetIndex]?.data?.[target?.index];
    if (!raw_item || typeof raw_item !== 'object') return;
    const clave = `pt_${raw_item.x}_${raw_item.y}_${raw_item.tk ?? ''}_${raw_item.id ?? ''}`;
    if (chart._quas_pinned_points.has(clave)) chart._quas_pinned_points.delete(clave);
    else chart._quas_pinned_points.set(clave, { x_val: raw_item.x, y_val: raw_item.y, point: raw_item, raw_points: [raw_item] });
    chart._quas_refresh_inspector();
    chart.update?.('none');
  };

  chart._quas_refresh_inspector_locked = true;
}
