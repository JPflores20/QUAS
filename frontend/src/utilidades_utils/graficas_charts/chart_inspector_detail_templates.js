/**
 * ==============================================================================
 * PROPIEDAD INTELECTUAL Y FIRMA DIGITAL
 * CREADOR DEL PROGRAMA: Ing. José Eduardo Ureño Flores
 * SISTEMA: QUAS Lab — Control Estadístico y Calidad de Procesos Cerveceros
 * Queda prohibida la remoción o alteración de esta firma sin la clave autorizada.
 * ==============================================================================
 *
 * chart_inspector_detail_templates.js
 * En esta parte separé las plantillas HTML de cada bloque apilable dentro de la
 * división derecha del modal (llenados con coctos interactivos, fichas y grupos).
 */

import { escapar_caracteres_html } from '../../componentes_components/tablas_tables/dynamic_table_cells.js';
import { render_subgroup_xs_section, render_histogram_bin_section } from './chart_inspector_spc_templates.js';
import { render_selectable_samples_grid_html, render_selectable_coctos_block_html } from './chart_inspector_drawer_interactive.js';
import { render_param_grid_mostos, render_general_params_html, render_cocto_full_card_html, render_sample_drilldown_card_html } from './chart_inspector_record_cards.js';
import { formatear_etiqueta_equipo } from './chart_equipment_groups.js';

export { render_cocto_full_card_html, render_sample_drilldown_card_html };

function render_mostos_llenado_section(raw_rec, item_key) {
  const coctos = Array.isArray(raw_rec.coctos_detalle) && raw_rec.coctos_detalle.length > 0 ? raw_rec.coctos_detalle : [raw_rec];
  const n = coctos.length;
  const sub = `${escapar_caracteres_html(raw_rec.marca || 'Mosto')} · Líneas L${escapar_caracteres_html(raw_rec.linea || '—')} · 📅 ${escapar_caracteres_html(raw_rec.fecha_rango || raw_rec.fecha || '—')}`;
  return `
    <section class="detail_tank_section" data-detail-section="${escapar_caracteres_html(item_key)}">
      <div class="detail_section_head">
        <div class="detail_drawer_title_wrap">
          <span class="detail_drawer_title">🌾 TCC ${escapar_caracteres_html(raw_rec.tcc || raw_rec.tanque || '—')} — ${n} ${n === 1 ? 'Cocimiento' : 'Cocimientos'}</span>
          <span class="detail_drawer_sub">${sub}</span>
        </div>
        <button type="button" class="detail_section_remove" data-remove-detail-key="${escapar_caracteres_html(item_key)}" title="Quitar este tanque">✕</button>
      </div>
      <div class="detail_section_label">📊 Promedios del Llenado (Tanque Completo)</div>
      <div class="detail_params_grid summary_grid">${render_param_grid_mostos(raw_rec, raw_rec.marca, false)}</div>
      ${render_selectable_coctos_block_html(raw_rec, `llen_${item_key}`, [0])}
    </section>`;
}

function render_single_record_section(raw_rec, proceso, item_key) {
  const es_mosto = proceso === 'mostos' || Boolean(raw_rec.cocto) || raw_rec.proceso === 'mostos';
  const proc_real = raw_rec.proceso || proceso || (es_mosto ? 'mostos' : 'fermentaciones');
  const anio = raw_rec.anio || (/^\d{4}/.test(String(raw_rec.fecha || '')) ? String(raw_rec.fecha).slice(0, 4) : '');
  const cocto_limpio = String(raw_rec.cocto || '').replace(/^#+/, '').trim();
  const eq_raw = formatear_etiqueta_equipo(raw_rec, proc_real);
  const eq_txt = eq_raw ? (proc_real === 'integrado' ? eq_raw : eq_raw.replace(/^TK-/, 'Tanque ')) : `Tanque ${raw_rec.id || '—'}`;
  const icono_proc = proc_real === 'integrado' ? '🍺' : (proc_real === 'reposos' ? '⏳' : '🧪');
  const titulo = es_mosto
    ? `🌾 TCC ${raw_rec.tcc || raw_rec.tanque || '—'} · Cocto #${cocto_limpio || '—'}${anio ? ` (${anio})` : ''}`
    : `${icono_proc} ${eq_txt} — Ficha Completa`;
  const meta_items = [
    ['📅 Fecha', raw_rec.fecha || '—'], ['🍺 Marca', raw_rec.marca || raw_rec.categoria || '—'],
    [es_mosto ? '🏭 Línea' : '⏰ Turno', es_mosto ? `L${raw_rec.linea || '—'}` : (raw_rec.turno ? `Turno ${raw_rec.turno}` : '—')],
    ...(!es_mosto && (raw_rec.operador_quas || raw_rec.responsable) ? [['👨‍🔬 Analista', raw_rec.operador_quas || raw_rec.responsable]] : []),
    ...(!es_mosto && (raw_rec.supervisor_lac || raw_rec.supervisor_gobierno) ? [['🧑‍💼 Supervisor', raw_rec.supervisor_lac || raw_rec.supervisor_gobierno]] : []),
    ...(!es_mosto && (raw_rec.sap || raw_rec.n_sap) ? [['🏷️ SAP', raw_rec.sap || raw_rec.n_sap]] : []),
    ...(!es_mosto && raw_rec.core ? [['✅ CORE', raw_rec.core]] : []),
    ...(!es_mosto && raw_rec.lote ? [['📦 Lote', raw_rec.lote]] : []),
    ...(!es_mosto && raw_rec.observaciones ? [['📝 Obs.', raw_rec.observaciones]] : [])
  ];
  const params_html = es_mosto ? render_param_grid_mostos(raw_rec, raw_rec.marca, true) : render_general_params_html(raw_rec, proc_real);
  return `
    <section class="detail_tank_section" data-detail-section="${escapar_caracteres_html(item_key)}">
      <div class="detail_section_head">
        <div class="detail_drawer_title_wrap">
          <span class="detail_drawer_title">${escapar_caracteres_html(titulo)}</span>
          <span class="detail_drawer_sub">${escapar_caracteres_html(raw_rec.marca || 'Registro Analítico')} · 📅 ${escapar_caracteres_html(raw_rec.fecha || '—')}</span>
        </div>
        <button type="button" class="detail_section_remove" data-remove-detail-key="${escapar_caracteres_html(item_key)}" title="Quitar esta ficha">✕</button>
      </div>
      <div class="detail_meta_grid">${meta_items.map(([k, v]) => `<div class="detail_meta_row"><span>${k}:</span><b>${escapar_caracteres_html(String(v))}</b></div>`).join('')}</div>
      <div class="detail_section_label">🔬 Parámetros Fisicoquímicos y Especificaciones</div>
      <div class="detail_params_grid">${params_html || '<div class="detail_empty_msg">Sin parámetros adicionales.</div>'}</div>
    </section>`;
}

function render_box_group_section(grupo, item_key) {
  const { label = 'Grupo', stats = {}, unit = '', lower_limit, upper_limit, samples = [] } = grupo;
  const fmt = (v) => (v != null && !isNaN(v) ? `${Number(v).toFixed(3)} ${unit}`.trim() : '—');
  const lim_txt = (lower_limit != null || upper_limit != null) ? `${lower_limit?.toFixed(2) ?? '-'} — ${upper_limit?.toFixed(2) ?? '-'} ${unit}` : 'Sin límites';
  return `
    <section class="detail_tank_section" data-detail-section="${escapar_caracteres_html(item_key)}">
      <div class="detail_section_head">
        <div class="detail_drawer_title_wrap">
          <span class="detail_drawer_title">📊 ${escapar_caracteres_html(label)}</span>
          <span class="detail_drawer_sub">Distribución completa · n = ${stats.n ?? 0} muestras</span>
        </div>
        <button type="button" class="detail_section_remove" data-remove-detail-key="${escapar_caracteres_html(item_key)}" title="Quitar este grupo">✕</button>
      </div>
      <div class="detail_spc_kpi_pair">
        <div class="detail_spc_kpi_card"><div class="detail_spc_kpi_lbl">Mediana / Media</div><div class="detail_spc_kpi_val">${escapar_caracteres_html(fmt(stats.median))}</div><div class="detail_spc_kpi_meta">x̄: ${escapar_caracteres_html(fmt(stats.mean))} · IQR: ${escapar_caracteres_html(fmt(stats.iqr))}</div></div>
        <div class="detail_spc_kpi_card"><div class="detail_spc_kpi_lbl">Rango / PTS</div><div class="detail_spc_kpi_val">${escapar_caracteres_html(lim_txt)}</div><div class="detail_spc_kpi_meta">Min–Max: ${escapar_caracteres_html(fmt(stats.min))} — ${escapar_caracteres_html(fmt(stats.max))}</div></div>
      </div>
      ${samples.length ? render_selectable_samples_grid_html(samples, item_key, unit, `Muestras de ${label}`) : ''}
    </section>`;
}

/** Construye el identificador único y etiqueta corta de navegación para un elemento en el panel derecho. */
export function build_detail_item_meta(payload = {}) {
  if (payload.type === 'subgroup_xs') return { key: `sub_${payload.sub_idx ?? payload.label}`, pill_label: payload.label || 'Subgrupo' };
  if (payload.type === 'histogram_bin') return { key: `bin_${payload.bin_idx ?? payload.range_from}`, pill_label: `[${payload.range_from}-${payload.range_to}]` };
  if (payload.type === 'box_group') return { key: `box_${payload.label || 'Grupo'}`, pill_label: `${payload.label || 'Grupo'} (${payload.stats?.n ?? 0})` };
  const raw = payload.record?.raw_record || payload.record || {};
  if (raw.es_llenado_tcc || (Array.isArray(raw.coctos_detalle) && raw.coctos_detalle.length > 0)) {
    const n = raw.total_coctos || raw.coctos_detalle?.length || 1;
    return { key: `llen_${raw.llenado_key || `${raw.tcc || raw.tanque}_${raw.fecha_rango || raw.fecha}_${raw.cocto}`}`, pill_label: `TCC ${raw.tcc || raw.tanque || '—'} (${n}c)` };
  }
  const c_lim = String(raw.cocto || '').replace(/^#+/, '').trim();
  const eq_pill = formatear_etiqueta_equipo(raw, payload.proceso || raw.proceso || 'fermentaciones');
  return { key: `rec_${raw.id || `${raw.tcc || raw.bbt || raw.tanque || 'reg'}_${c_lim}_${raw.fecha || ''}`}`, pill_label: c_lim ? `TCC ${raw.tcc || raw.tanque} #${c_lim}` : (eq_pill || `TK ${raw.id || '—'}`) };
}

/** Renderiza el bloque HTML de un elemento individual para la pila del panel derecho. */
export function render_detail_section_html(payload = {}, item_key = 'item') {
  if (payload.type === 'subgroup_xs') return render_subgroup_xs_section(payload, item_key);
  if (payload.type === 'histogram_bin') return render_histogram_bin_section(payload, item_key);
  if (payload.type === 'box_group') return render_box_group_section(payload, item_key);
  const raw_rec = payload.record?.raw_record || payload.record || {};
  if (raw_rec.es_llenado_tcc || (Array.isArray(raw_rec.coctos_detalle) && raw_rec.coctos_detalle.length > 0)) return render_mostos_llenado_section(raw_rec, item_key);
  return render_single_record_section(raw_rec, payload.proceso, item_key);
}
