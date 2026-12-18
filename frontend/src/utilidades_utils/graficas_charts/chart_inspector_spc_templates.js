/**
 * ==============================================================================
 * PROPIEDAD INTELECTUAL Y FIRMA DIGITAL
 * CREADOR DEL PROGRAMA: Ing. José Eduardo Ureño Flores
 * SISTEMA: QUAS Lab — Control Estadístico y Calidad de Procesos Cerveceros
 * Queda prohibida la remoción o alteración de esta firma sin la clave autorizada.
 * ==============================================================================
 *
 * chart_inspector_spc_templates.js
 * En esta parte desarrollé las plantillas HTML compactas e interactivas para el
 * panel derecho de Cartas de Control X̄–S e Histograma con selección múltiple.
 */

import { escapar_caracteres_html } from '../../componentes_components/tablas_tables/dynamic_table_cells.js';
import { render_selectable_samples_grid_html } from './chart_inspector_drawer_interactive.js';

/** Construye la ficha compacta + muestras interactivas de un subgrupo racional (n=4). */
export function render_subgroup_xs_section(payload, item_key) {
  const {
    label = 'Subgrupo', mean_val, s_val, lsc_x, lic_x, cl_x, lsc_s, lic_s, cl_s, unit = '', samples = []
  } = payload;
  const fmt = (v, dec = 3) => (v != null && !isNaN(v) ? `${Number(v).toFixed(dec)} ${unit}`.trim() : '—');
  const out_x = mean_val != null && (mean_val > lsc_x || mean_val < lic_x);
  const out_s = s_val != null && (s_val > lsc_s || s_val < lic_s);

  return `
    <section class="detail_tank_section" data-detail-section="${escapar_caracteres_html(item_key)}">
      <div class="detail_section_head">
        <div class="detail_drawer_title_wrap">
          <span class="detail_drawer_title">📐 ${escapar_caracteres_html(label)}</span>
          <span class="detail_drawer_sub">Auditoría SPC X̄–S · ${samples.length || 4} muestras en subgrupo</span>
        </div>
        <button type="button" class="detail_section_remove" data-remove-detail-key="${escapar_caracteres_html(item_key)}" title="Quitar subgrupo">✕</button>
      </div>
      <div class="detail_spc_kpi_pair">
        <div class="detail_spc_kpi_card ${out_x ? 'kpi_alert' : 'kpi_ok'}">
          <div class="detail_spc_kpi_top">
            <span class="detail_spc_kpi_lbl">Carta X̄ (Media)</span>
            <span class="detail_spc_kpi_badge ${out_x ? 'badge_alert' : 'badge_ok'}">${out_x ? '🔴 3σ' : '🟢 OK'}</span>
          </div>
          <div class="detail_spc_kpi_val">${escapar_caracteres_html(fmt(mean_val))}</div>
          <div class="detail_spc_kpi_meta">X̄̄: ${escapar_caracteres_html(fmt(cl_x))}</div>
          <div class="detail_spc_kpi_meta">LIC–LSC: ${Number(lic_x ?? 0).toFixed(3)} — ${Number(lsc_x ?? 0).toFixed(3)}</div>
        </div>
        <div class="detail_spc_kpi_card ${out_s ? 'kpi_alert' : 'kpi_ok'}">
          <div class="detail_spc_kpi_top">
            <span class="detail_spc_kpi_lbl">Carta S (Desv.)</span>
            <span class="detail_spc_kpi_badge ${out_s ? 'badge_alert' : 'badge_ok'}">${out_s ? '🔴 3σ' : '🟢 OK'}</span>
          </div>
          <div class="detail_spc_kpi_val">${escapar_caracteres_html(fmt(s_val))}</div>
          <div class="detail_spc_kpi_meta">S̄: ${escapar_caracteres_html(fmt(cl_s))}</div>
          <div class="detail_spc_kpi_meta">LIC–LSC: ${Number(lic_s ?? 0).toFixed(3)} — ${Number(lsc_s ?? 0).toFixed(3)}</div>
        </div>
      </div>
      ${render_selectable_samples_grid_html(samples, item_key, unit, 'Muestras del Subgrupo')}
    </section>`;
}

/** Construye la ficha compacta + muestras interactivas de una clase del Histograma. */
export function render_histogram_bin_section(payload, item_key) {
  const {
    range_from, range_to, count = 0, relative_pct = '0.0', gaussian = '—',
    lower_limit, upper_limit, is_out = false, unit = '', samples = []
  } = payload;
  const lim_txt = (lower_limit != null || upper_limit != null)
    ? `${lower_limit?.toFixed(2) ?? '-'} — ${upper_limit?.toFixed(2) ?? '-'} ${unit}`.trim()
    : 'Sin límites';

  return `
    <section class="detail_tank_section" data-detail-section="${escapar_caracteres_html(item_key)}">
      <div class="detail_section_head">
        <div class="detail_drawer_title_wrap">
          <span class="detail_drawer_title">📊 Clase [${escapar_caracteres_html(String(range_from))} — ${escapar_caracteres_html(String(range_to))}]</span>
          <span class="detail_drawer_sub">Distribución de frecuencias · ${count} ${count === 1 ? 'muestra' : 'muestras'} (${relative_pct}%)</span>
        </div>
        <button type="button" class="detail_section_remove" data-remove-detail-key="${escapar_caracteres_html(item_key)}" title="Quitar clase">✕</button>
      </div>
      <div class="detail_spc_kpi_pair">
        <div class="detail_spc_kpi_card ${is_out ? 'kpi_alert' : 'kpi_ok'}">
          <div class="detail_spc_kpi_top">
            <span class="detail_spc_kpi_lbl">Frecuencia</span>
            <span class="detail_spc_kpi_badge ${is_out ? 'badge_alert' : 'badge_ok'}">${is_out ? '🔴 Fuera' : '🟢 OK'}</span>
          </div>
          <div class="detail_spc_kpi_val">${count} (${relative_pct}%)</div>
          <div class="detail_spc_kpi_meta">Gaussiana: ${escapar_caracteres_html(String(gaussian))} calc.</div>
        </div>
        <div class="detail_spc_kpi_card">
          <div class="detail_spc_kpi_top"><span class="detail_spc_kpi_lbl">Especificación PTS</span></div>
          <div class="detail_spc_kpi_val">${escapar_caracteres_html(lim_txt)}</div>
          <div class="detail_spc_kpi_meta">Intervalo: ${escapar_caracteres_html(String(range_from))} a ${escapar_caracteres_html(String(range_to))}</div>
        </div>
      </div>
      ${render_selectable_samples_grid_html(samples, item_key, unit, 'Muestras en esta Clase')}
    </section>`;
}
