/**
 * ==============================================================================
 * PROPIEDAD INTELECTUAL Y FIRMA DIGITAL
 * CREADOR DEL PROGRAMA: Ing. José Eduardo Ureño Flores
 * SISTEMA: QUAS Lab — Control Estadístico y Calidad de Procesos Cerveceros
 * Queda prohibida la remoción o alteración de esta firma sin la clave autorizada.
 * ==============================================================================
 *
 * chart_inspector_record_cards.js
 * En esta parte concentré las cuadrículas de parámetros fisicoquímicos y las
 * tarjetas desplegables de coctos y muestras individuales para el panel derecho.
 */

import { escapar_caracteres_html } from '../../componentes_components/tablas_tables/dynamic_table_cells.js';
import { resolve_indicator_spec_for_record, format_indicator_with_spec } from './chart_trend_tooltip.js';
import { formatear_etiqueta_muestra } from './chart_inspector_drawer_interactive.js';

const MOSTOS_CORE = [
  { key: 'ph', label: 'pH Mosto', unit: 'pH' },
  { key: 'emo', label: 'EMO', unit: '°P' },
  { key: 'color', label: 'Color (SRM)', unit: 'SRM' },
  { key: 'fr', label: 'FR', unit: '°P' },
  { key: 'rdf', label: 'RDF', unit: '%' }
];
const MOSTOS_EXTRA = [
  { key: 'color_ebc', alt: ['ebc'], label: 'Color (EBC)', unit: 'EBC' },
  { key: 'abs_430', alt: ['abs430'], label: 'Abs 430 nm', unit: '' },
  { key: 'abs_700', alt: ['abs700'], label: 'Abs 700 nm', unit: '' },
  { key: 'vol_mosto', alt: ['volumen_mosto'], label: 'Vol. Mosto', unit: 'hl' },
  { key: 'ph_cocedor', label: 'pH Cocedor', unit: 'pH' },
  { key: 'ph_macerador', label: 'pH Macerador', unit: 'pH' },
  { key: 'p_ultima_agua', label: '°P Últ. Agua', unit: '°P' }
];
const GENERAL_FIELDS = [
  { key: 'extracto_aparente', alt: ['ea'], label: 'Extracto Aparente (EA)', unit: '°P' },
  { key: 'extracto_real', alt: ['er'], label: 'Extracto Real (ER)', unit: '°P' },
  { key: 'ph', label: 'pH', unit: 'pH' },
  { key: 'color', label: 'Color (°ASBC)', unit: '°ASBC' },
  { key: 'ebc', label: 'Color (EBC)', unit: 'EBC' },
  { key: 'abs_430', alt: ['abs430'], label: 'Abs 430 nm', unit: '' },
  { key: 'abs_700', alt: ['abs700'], label: 'Abs 700 nm', unit: '' },
  { key: 'alcohol_volumen', alt: ['av'], label: 'Alcohol Vol. (AV)', unit: '% v/v' },
  { key: 'alcohol_peso', alt: ['ap', 'aw'], label: 'Alcohol Peso (AP)', unit: '% p/p' },
  { key: 'emo', label: 'E.M.O', unit: '°P' },
  { key: 'rdf', label: 'RDF', unit: '%' },
  { key: 'co2', label: 'CO2', unit: '% v/v' },
  { key: 'turbiedad', alt: ['turbidez'], label: 'Turbiedad', unit: 'UH' },
  { key: 'o2', alt: ['oxigeno'], label: 'O2 Disuelto', unit: 'ppb' },
  // En esta parte agregué los campos proyectados a Gobierno (Fermentaciones/Reposos) evaluados contra el PTS de Integrado.
  { key: 'ea_gob', alt: ['ea_proy'], label: 'EA Proyectado (GOB)', unit: '°P', spec_key: 'extracto_aparente', spec_proc: 'integrado' },
  { key: 'ph_gob', label: 'pH Proyectado (GOB)', unit: 'pH', spec_key: 'ph', spec_proc: 'integrado' },
  { key: 'color_gob', alt: ['col_proy'], label: 'Color Proyectado (GOB)', unit: '°ASBC', spec_key: 'color', spec_proc: 'integrado' },
  { key: 'av_gob', alt: ['av_proy'], label: 'AV Proyectado (GOB)', unit: '% v/v', spec_key: 'alcohol_volumen', spec_proc: 'integrado' },
  { key: 'ap_gob', label: 'AP Proyectado (GOB)', unit: '% p/p', spec_key: 'alcohol_peso', spec_proc: 'integrado' },
  { key: 'emo_dil', label: 'EMO Diluido (GOB)', unit: '°P', spec_key: 'emo', spec_proc: 'integrado' },
  { key: 'volumen_bbt', label: 'Volumen BBT', unit: 'hl' }
];

function extraer_num(rec, campo) {
  for (const k of [campo.key, ...(campo.alt || [])]) {
    const v = rec?.[k];
    if (v !== null && v !== undefined && v !== '' && !isNaN(Number(v))) return Number(v);
  }
  return null;
}

/** Renderiza la cuadrícula semaphorizada de Mostos (sin SG) con extras opcionales. */
export function render_param_grid_mostos(rec, marca_fallback, incluir_extras = false) {
  const reg_eval = { ...rec, marca: rec.marca || marca_fallback, proceso: 'mostos' };
  const celda = (f, obligatorio) => {
    const val = extraer_num(reg_eval, f);
    if (!obligatorio && val === null) return '';
    const esp = resolve_indicator_spec_for_record(reg_eval, 'mostos', f.key, null);
    const fmt = format_indicator_with_spec(val, f.unit, f.key, esp);
    const cls = fmt.is_out ? 'detail_param_out' : (fmt.has_spec && fmt.has_val ? 'detail_param_ok' : '');
    const esp_html = fmt.has_spec ? `<span class="detail_param_spec">Esp: ${fmt.spec_txt} ${fmt.badge}</span>` : '<span class="detail_param_spec">Registrado</span>';
    return `<div class="detail_param_cell ${cls}"><span class="detail_param_lbl">${f.label}</span><span class="detail_param_val">${fmt.val_txt}</span>${esp_html}</div>`;
  };
  const base = MOSTOS_CORE.map(f => celda(f, true));
  const extras = incluir_extras ? MOSTOS_EXTRA.map(f => celda(f, false)).filter(Boolean) : [];
  return [...base, ...extras].join('');
}

/** Renderiza los parámetros fisicoquímicos poblados para Fermentaciones, Reposos o Integrado. */
export function render_general_params_html(raw_rec, proc_real) {
  return GENERAL_FIELDS.map(f => {
    const val = extraer_num(raw_rec, f);
    if (val === null) return '';
    const esp = resolve_indicator_spec_for_record(raw_rec, f.spec_proc || proc_real, f.spec_key || f.key, null);
    const fmt = format_indicator_with_spec(val, f.unit, f.spec_key || f.key, esp);
    const cls = fmt.is_out ? 'detail_param_out' : (fmt.has_spec ? 'detail_param_ok' : '');
    const esp_html = fmt.has_spec ? `<span class="detail_param_spec">Esp: ${fmt.spec_txt} ${fmt.badge}</span>` : '<span class="detail_param_spec">Registrado</span>';
    return `<div class="detail_param_cell ${cls}"><span class="detail_param_lbl">${f.label}</span><span class="detail_param_val">${fmt.val_txt}</span>${esp_html}</div>`;
  }).filter(Boolean).join('');
}

/** Renderiza la tarjeta completa desplegada de un cocto individual seleccionado. */
export function render_cocto_full_card_html(cocto, raw_parent, idx, block_id, card_id) {
  const anio = cocto.anio || (/^\d{4}/.test(String(cocto.fecha || raw_parent?.fecha || '')) ? String(cocto.fecha || raw_parent.fecha).slice(0, 4) : '');
  const id_num = String(cocto.cocto || `${idx + 1}`).replace(/^#+/, '').trim();
  const tcc_val = cocto.tcc || cocto.tanque || raw_parent?.tcc || raw_parent?.tanque || '—';
  return `
    <article class="detail_cocto_card detail_drilldown_card" data-deck-card-id="${escapar_caracteres_html(card_id)}">
      <div class="detail_cocto_head">
        <span class="detail_cocto_id">#${escapar_caracteres_html(id_num)}${anio ? ` (${anio})` : ''}</span>
        <span class="detail_cocto_line">TCC ${escapar_caracteres_html(String(tcc_val))} · L${escapar_caracteres_html(cocto.linea || '—')}</span>
        <span class="detail_cocto_brand">🍺 ${escapar_caracteres_html(cocto.marca || raw_parent?.marca || '—')}</span>
        <span class="detail_cocto_date">📅 ${escapar_caracteres_html(cocto.fecha || raw_parent?.fecha || '—')}</span>
        <button type="button" class="detail_section_remove" data-remove-cocto-block="${escapar_caracteres_html(block_id)}" data-remove-cocto-idx="${idx}" title="Cerrar cocto">✕</button>
      </div>
      <div class="detail_params_grid">${render_param_grid_mostos(cocto, raw_parent?.marca, true)}</div>
    </article>`;
}

/** Renderiza la ficha completa desplegada de una muestra seleccionada desde X̄–S, Histograma o Box Plot. */
export function render_sample_drilldown_card_html(raw_rec, proceso, section_key, sample_idx, card_id, coctos_html, valor, unit) {
  const es_mosto = proceso === 'mostos' || Boolean(raw_rec.cocto) || raw_rec.proceso === 'mostos';
  const proc_real = raw_rec.proceso || proceso || (es_mosto ? 'mostos' : 'fermentaciones');
  const info = formatear_etiqueta_muestra(raw_rec, `Muestra #${sample_idx + 1}`);
  const val_txt = valor != null && !isNaN(Number(valor)) ? `${Number(valor).toFixed(3)} ${unit}`.trim() : '';
  const meta_chips = [
    raw_rec.marca && `🍺 ${raw_rec.marca}`,
    es_mosto ? (raw_rec.linea && `🏭 L${raw_rec.linea}`) : (raw_rec.turno && `⏰ T${raw_rec.turno}`),
    (raw_rec.fecha_rango || raw_rec.fecha) && `📅 ${raw_rec.fecha_rango || raw_rec.fecha}`,
    !es_mosto && (raw_rec.operador_quas || raw_rec.responsable) && `👨‍🔬 ${raw_rec.operador_quas || raw_rec.responsable}`,
    !es_mosto && (raw_rec.sap || raw_rec.n_sap) && `🏷️ SAP ${raw_rec.sap || raw_rec.n_sap}`,
    !es_mosto && raw_rec.core && `✅ CORE ${raw_rec.core}`
  ].filter(Boolean);
  const params_html = es_mosto ? render_param_grid_mostos(raw_rec, raw_rec.marca, !coctos_html) : render_general_params_html(raw_rec, proc_real);

  return `
    <article class="detail_cocto_card detail_drilldown_card" data-deck-card-id="${escapar_caracteres_html(card_id)}">
      <div class="detail_cocto_head">
        <span class="detail_cocto_id">${escapar_caracteres_html(info.titulo)}</span>
        <span class="detail_chip_pill ${info.pill_cls}">${escapar_caracteres_html(info.pill)}</span>
        ${val_txt ? `<span class="detail_cocto_brand">🎯 ${escapar_caracteres_html(val_txt)}</span>` : ''}
        <button type="button" class="detail_section_remove" style="margin-left:auto;" data-remove-sample-sec="${escapar_caracteres_html(section_key)}" data-remove-sample-idx="${sample_idx}" title="Quitar muestra">✕</button>
      </div>
      ${meta_chips.length ? `<div class="detail_meta_chips_row">${meta_chips.map(m => `<span class="detail_meta_chip">${escapar_caracteres_html(m)}</span>`).join('')}</div>` : ''}
      <div class="detail_params_grid">${params_html || '<div class="detail_empty_msg">Sin parámetros adicionales.</div>'}</div>
      ${coctos_html ? `<div class="detail_nested_coctos_wrap">${coctos_html}</div>` : ''}
    </article>`;
}
