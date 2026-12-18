/**
 * ==============================================================================
 * PROPIEDAD INTELECTUAL Y FIRMA DIGITAL
 * CREADOR DEL PROGRAMA: Ing. José Eduardo Ureño Flores
 * SISTEMA: QUAS Lab — Control Estadístico y Calidad de Procesos Cerveceros
 * Queda prohibida la remoción o alteración de esta firma sin la clave autorizada.
 * ==============================================================================
 *
 * chart_inspector_drawer_interactive.js
 * En esta parte desarrollé el motor interactivo multi-selección del panel derecho:
 * permite seleccionar uno o varios coctos/muestras con tarjetas dinámicas,
 * barras de salto rápido, filtrado y scroll suave.
 */

import { escapar_caracteres_html } from '../../componentes_components/tablas_tables/dynamic_table_cells.js';
import { formatear_etiqueta_equipo } from './chart_equipment_groups.js';

/** Normaliza la etiqueta visible de un registro evitando dobles signos ##. */
export function formatear_etiqueta_muestra(raw_rec = {}, fallback_label = 'Muestra') {
  const raw = raw_rec?.raw_record || raw_rec || {};
  const tk = raw.tcc ?? raw.tanque ?? raw.bbt;
  const cocto_limpio = String(raw.cocto || '').replace(/^#+/, '').trim();
  const es_llenado = Boolean(raw.es_llenado_tcc || (Array.isArray(raw.coctos_detalle) && raw.coctos_detalle.length > 0));
  const n_coctos = raw.total_coctos || raw.coctos_detalle?.length || 1;
  const anio = raw.anio || (/^\d{4}/.test(String(raw.fecha || '')) ? String(raw.fecha).slice(0, 4) : '');

  if (es_llenado) {
    return {
      titulo: `TCC ${tk || '—'}`,
      pill: `${n_coctos} ${n_coctos === 1 ? 'cocto' : 'coctos'}`,
      pill_cls: 'chip_pill_amber',
      sub: [raw.marca, raw.linea ? `L${raw.linea}` : '', raw.fecha_rango || raw.fecha].filter(Boolean).join(' · ')
    };
  }
  if (cocto_limpio) {
    return {
      titulo: `#${cocto_limpio}${anio ? ` (${anio})` : ''}`,
      pill: raw.linea ? `L${raw.linea}` : (tk ? `TCC ${tk}` : 'Mosto'),
      pill_cls: 'chip_pill_cyan',
      sub: [tk ? `TCC ${tk}` : '', raw.marca, raw.fecha].filter(Boolean).join(' · ')
    };
  }
  const eq_label = formatear_etiqueta_equipo(raw, raw.proceso || 'fermentaciones');
  return {
    titulo: eq_label || fallback_label,
    pill: raw.turno ? `T${raw.turno}` : (raw.marca ? String(raw.marca).slice(0, 10) : 'Lote'),
    pill_cls: 'chip_pill_cyan',
    sub: [raw.marca || raw.categoria, raw.operador_quas || raw.responsable, raw.fecha].filter(Boolean).join(' · ')
  };
}

/** Genera la cuadrícula interactiva de muestras seleccionables con deck dinámico debajo. */
export function render_selectable_samples_grid_html(samples = [], section_key = 'sec', unit = '', titulo_seccion = 'Muestras Individuales') {
  if (!Array.isArray(samples) || samples.length === 0) {
    return `<div class="detail_section_label">🔬 ${escapar_caracteres_html(titulo_seccion)}</div><div class="detail_empty_msg">Sin muestras individuales registradas en este grupo.</div>`;
  }

  const fmt_val = (v) => (v != null && !isNaN(Number(v)) ? `${Number(v).toFixed(3)} ${unit}`.trim() : '—');
  const mostrar_filtro = samples.length > 10;
  const max_visibles = 80;
  const lista_render = samples.slice(0, max_visibles);

  const chips_html = lista_render.map((m, idx) => {
    const raw = m?.registro?.raw_record || m?.registro || {};
    const info = formatear_etiqueta_muestra(raw, m?.etiqueta || `Muestra #${idx + 1}`);
    const texto_busq = `${info.titulo} ${info.pill} ${info.sub} ${raw.cocto || ''}`.toLowerCase();
    return `
      <button type="button" class="detail_sample_chip_btn" data-sample-section="${escapar_caracteres_html(section_key)}" data-sample-idx="${idx}" data-search-text="${escapar_caracteres_html(texto_busq)}">
        <div class="detail_sample_chip_head">
          <span class="detail_sample_chip_title">${escapar_caracteres_html(info.titulo)}</span>
          <span class="detail_chip_pill ${info.pill_cls}">${escapar_caracteres_html(info.pill)}</span>
        </div>
        <div class="detail_sample_chip_val">${escapar_caracteres_html(fmt_val(m?.valor))}</div>
        <div class="detail_sample_chip_sub">${escapar_caracteres_html(info.sub || `Lote #${idx + 1}`)}</div>
        <span class="detail_sample_chip_cta">▸ Ver detalle</span>
      </button>`;
  }).join('');

  return `
    <div class="detail_interactive_header">
      <span class="detail_section_label">🔬 ${escapar_caracteres_html(titulo_seccion)} (${samples.length})</span>
      <div class="detail_interactive_actions">
        <button type="button" class="detail_mini_action_btn" data-select-all-samples="${escapar_caracteres_html(section_key)}">✓ Todas</button>
        <button type="button" class="detail_mini_action_btn danger" data-clear-samples="${escapar_caracteres_html(section_key)}" style="display:none;">✕ Limpiar</button>
      </div>
    </div>
    <span class="detail_interactive_hint">Haz clic en uno o varios recuadros para abrir y comparar sus detalles abajo.</span>
    ${mostrar_filtro ? `<input type="search" class="detail_samples_search" data-filter-samples="${escapar_caracteres_html(section_key)}" placeholder="🔍 Filtrar tanque, cocto o marca (${samples.length} muestras)..." />` : ''}
    <div class="detail_samples_grid" data-samples-grid="${escapar_caracteres_html(section_key)}">${chips_html}</div>
    ${samples.length > max_visibles ? `<div class="detail_more_note">Mostrando primeras ${max_visibles} de ${samples.length} muestras (usa el filtro para ubicar una específica).</div>` : ''}
    <div class="detail_drilldown_deck" data-drilldown-deck="${escapar_caracteres_html(section_key)}" style="display:none;"></div>`;
}

/** Genera la barra dinámica de recuadros de coctos seleccionables dentro de un TCC llenado. */
export function render_selectable_coctos_block_html(raw_rec, block_id, initial_open_indices = []) {
  const coctos = Array.isArray(raw_rec.coctos_detalle) && raw_rec.coctos_detalle.length > 0 ? raw_rec.coctos_detalle : [raw_rec];
  const n = coctos.length;
  const abiertos = new Set(initial_open_indices);

  const chips_html = coctos.map((c, idx) => {
    const anio = c.anio || (/^\d{4}/.test(String(c.fecha || raw_rec.fecha || '')) ? String(c.fecha || raw_rec.fecha).slice(0, 4) : '');
    const id_num = String(c.cocto || `${idx + 1}`).replace(/^#+/, '').trim();
    const is_sel = abiertos.has(idx);
    const preview_parts = [];
    if (c.ph != null && !isNaN(Number(c.ph))) preview_parts.push(`pH ${Number(c.ph).toFixed(2)}`);
    if (c.emo != null && !isNaN(Number(c.emo))) preview_parts.push(`EMO ${Number(c.emo).toFixed(2)}`);
    if (c.color != null && !isNaN(Number(c.color))) preview_parts.push(`Col ${Number(c.color).toFixed(2)}`);
    return `
      <button type="button" class="detail_cocto_chip_btn ${is_sel ? 'is_selected' : ''}" data-cocto-block="${escapar_caracteres_html(block_id)}" data-cocto-idx="${idx}">
        <div class="detail_sample_chip_head">
          <span class="detail_cocto_id">#${escapar_caracteres_html(id_num)}${anio ? ` (${anio})` : ''}</span>
          <span class="detail_cocto_line">L${escapar_caracteres_html(c.linea || '—')}</span>
        </div>
        <div class="detail_cocto_chip_preview">${escapar_caracteres_html(preview_parts.join(' · ') || (c.fecha || raw_rec.fecha || '—'))}</div>
        <span class="detail_sample_chip_cta">${is_sel ? '✓ Abierto' : '▸ Abrir cocto'}</span>
      </button>`;
  }).join('');

  return `
    <div class="detail_interactive_header">
      <span class="detail_section_label">🔢 ${n} ${n === 1 ? 'Cocimiento Individual' : 'Cocimientos Individuales'}</span>
      <div class="detail_interactive_actions">
        <button type="button" class="detail_mini_action_btn" data-select-all-coctos="${escapar_caracteres_html(block_id)}">✓ Todos (${n})</button>
        <button type="button" class="detail_mini_action_btn danger" data-clear-coctos="${escapar_caracteres_html(block_id)}" style="${abiertos.size > 0 ? '' : 'display:none;'}">✕ Limpiar</button>
      </div>
    </div>
    <span class="detail_interactive_hint">Selecciona uno o varios coctos para inspeccionar y comparar sus parámetros completos.</span>
    <div class="detail_coctos_chips_grid" data-coctos-grid="${escapar_caracteres_html(block_id)}">${chips_html}</div>
    <div class="detail_cocto_drilldown_deck" data-cocto-deck="${escapar_caracteres_html(block_id)}" style="${abiertos.size > 0 ? 'display:flex;' : 'display:none;'}"></div>`;
}

/** Construye la barra de resumen + píldoras de salto rápido para elementos abiertos en un deck. */
export function build_deck_selection_bar_html(entries, deck_type, owner_id) {
  if (!entries.length) return '';
  const pills = entries.map((e, i) => `
    <button type="button" class="detail_deck_jump_pill ${i === entries.length - 1 ? 'active' : ''}" data-deck-jump="${escapar_caracteres_html(e.card_id)}">
      ${escapar_caracteres_html(e.pill_label)}
    </button>`).join('');
  const label = deck_type === 'cocto'
    ? `${entries.length} ${entries.length === 1 ? 'cocto abierto' : 'coctos abiertos'}`
    : `${entries.length} ${entries.length === 1 ? 'muestra abierta' : 'muestras abiertas'}`;
  const clear_attr = deck_type === 'cocto' ? `data-clear-coctos="${escapar_caracteres_html(owner_id)}"` : `data-clear-samples="${escapar_caracteres_html(owner_id)}"`;
  return `
    <div class="detail_selection_bar">
      <span class="detail_selection_count">🔎 ${label}</span>
      <div class="detail_selection_pills">${pills}</div>
      <button type="button" class="detail_mini_action_btn danger" ${clear_attr}>✕</button>
    </div>`;
}
