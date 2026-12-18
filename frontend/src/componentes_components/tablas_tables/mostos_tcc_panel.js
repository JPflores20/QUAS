/**
 * ==============================================================================
 * PROPIEDAD INTELECTUAL Y FIRMA DIGITAL
 * CREADOR DEL PROGRAMA: Ing. José Eduardo Ureño Flores
 * SISTEMA: QUAS Lab — Control Estadístico y Calidad de Procesos Cerveceros
 * Queda prohibida la remoción o alteración de esta firma sin la clave autorizada.
 * ==============================================================================
 *
 * mostos_tcc_panel.js
 * En esta parte desarrollé el agrupador y panel interactivo por TCC para Mostos,
 * mostrando cada tanque con sus cocimientos (Cocto), líneas (L1-L4), marca y
 * promedios tanto en la vista de Mostos como en el Dashboard.
 */

import { normalize_filter_date } from '../filtros_filters/filter_toolbar_specs.js';
import { escapar_caracteres_html } from './dynamic_table_cells.js';

function promedio_campo(lista, clave) {
  const vals = lista.map(r => Number(r?.[clave])).filter(v => Number.isFinite(v) && (clave !== 'sg' || v > 0));
  if (vals.length === 0) return null;
  return vals.reduce((a, b) => a + b, 0) / vals.length;
}

function fmt_prom(valor, dec = 2) {
  return valor === null ? '—' : valor.toFixed(dec);
}

function dias_entre(iso_a, iso_b) {
  if (!iso_a || !iso_b) return 999;
  const ms_a = Date.parse(`${iso_a}T00:00:00Z`);
  const ms_b = Date.parse(`${iso_b}T00:00:00Z`);
  if (!Number.isFinite(ms_a) || !Number.isFinite(ms_b)) return 999;
  return Math.abs(ms_a - ms_b) / 86400000;
}

/**
 * Agrupa registros de Mostos en llenados de tanque (TCC + Marca dentro de ventana de 2 días)
 * para mostrar juntos los múltiples cocimientos que llenaron un mismo TCC.
 * @param {Array<Object>} registros - Filas filtradas de Mostos
 * @returns {Array<Object>} Llenados ordenados del más reciente al más antiguo
 */
export function agrupar_mostos_por_tcc(registros = []) {
  const tiene_medicion = (r) => (
    r.ph != null || r.emo != null || r.color != null || r.fr != null || r.rdf != null || (r.sg != null && Number(r.sg) > 0)
  );
  const filas = (registros || [])
    .map(item => item?.raw_record || item)
    .filter(r => r && (r.tcc || r.tanque || r.cocto) && tiene_medicion(r));

  const ordenadas = [...filas].sort((a, b) => {
    const fa = normalize_filter_date(a.fecha) || '';
    const fb = normalize_filter_date(b.fecha) || '';
    if (fa !== fb) return fb.localeCompare(fa);
    return (Number(b.cocto) || 0) - (Number(a.cocto) || 0);
  });

  const grupos = [];
  for (const reg of ordenadas) {
    const tcc = String(reg.tcc ?? reg.tanque ?? '—').trim();
    const marca = String(reg.marca || 'Sin marca').trim();
    const fecha_iso = normalize_filter_date(reg.fecha) || '';

    let grupo = grupos.find(g => (
      g.tcc === tcc &&
      g.marca.toUpperCase() === marca.toUpperCase() &&
      ((!fecha_iso && !g.fecha_max) || dias_entre(fecha_iso, g.fecha_min) <= 2 || dias_entre(fecha_iso, g.fecha_max) <= 2)
    ));

    if (!grupo) {
      grupo = { tcc, marca, fecha_min: fecha_iso, fecha_max: fecha_iso, lineas_set: new Set(), coctos: [] };
      grupos.push(grupo);
    }

    if (fecha_iso) {
      if (!grupo.fecha_min || fecha_iso < grupo.fecha_min) grupo.fecha_min = fecha_iso;
      if (!grupo.fecha_max || fecha_iso > grupo.fecha_max) grupo.fecha_max = fecha_iso;
    }
    if (reg.linea) grupo.lineas_set.add(String(reg.linea).trim());
    grupo.coctos.push(reg);
  }

  return grupos.map(g => {
    const coctos_ord = [...g.coctos].sort((a, b) => (Number(a.cocto) || 0) - (Number(b.cocto) || 0));
    const lineas = Array.from(g.lineas_set).sort((a, b) => Number(a) - Number(b));
    const fecha_rango = !g.fecha_max ? 'Sin fecha' : (g.fecha_min === g.fecha_max ? g.fecha_max : `${g.fecha_min} → ${g.fecha_max}`);
    return {
      llenado_key: `${g.tcc}|${g.marca}|${fecha_rango}`,
      tcc: g.tcc, marca: g.marca, lineas, coctos: coctos_ord, total_coctos: coctos_ord.length,
      fecha_min: g.fecha_min, fecha_max: g.fecha_max, fecha_rango,
      prom_ph: promedio_campo(coctos_ord, 'ph'), prom_emo: promedio_campo(coctos_ord, 'emo'),
      prom_color: promedio_campo(coctos_ord, 'color'), prom_sg: promedio_campo(coctos_ord, 'sg'),
      prom_fr: promedio_campo(coctos_ord, 'fr'), prom_rdf: promedio_campo(coctos_ord, 'rdf')
    };
  });
}

function render_card_llenado_tcc(grupo, mostrar_tabla_coctos) {
  const lineas_html = grupo.lineas.length > 0
    ? grupo.lineas.map(ln => `<span class="mostos_linea_chip">L${escapar_caracteres_html(ln)}</span>`).join('')
    : '<span class="mostos_muted_chip">Sin línea</span>';

  const coctos_chips = grupo.coctos.map(c => (
    `<span class="mostos_cocto_chip" title="Cocto #${escapar_caracteres_html(c.cocto || '—')} · ${escapar_caracteres_html(grupo.marca)} · Línea ${escapar_caracteres_html(c.linea || '—')}">#${escapar_caracteres_html(c.cocto || '—')}${c.linea ? ` <b>L${escapar_caracteres_html(c.linea)}</b>` : ''}</span>`
  )).join('');

  const detalle_filas = mostrar_tabla_coctos ? `
    <div class="mostos_coctos_subtable_wrap">
      <table class="mostos_coctos_subtable">
        <thead>
          <tr>
            <th>Cocto</th><th>Línea</th><th>Marca (De qué fue)</th><th>Fecha</th>
            <th>pH Mosto</th><th>EMO</th><th>Color (SRM)</th><th>FR</th><th>RDF</th>
          </tr>
        </thead>
        <tbody>
          ${grupo.coctos.map(c => {
            const anio = c.anio || (/^\d{4}/.test(String(c.fecha || '')) ? String(c.fecha).slice(0, 4) : '');
            return `
            <tr>
              <td><span class="mostos_cocto_badge">#${escapar_caracteres_html(c.cocto || '—')}${anio ? ` (${anio})` : ''}</span></td>
              <td><span class="mostos_linea_chip">L${escapar_caracteres_html(c.linea || '—')}</span></td>
              <td class="mostos_marca_cell">${escapar_caracteres_html(c.marca || grupo.marca)}</td>
              <td>${escapar_caracteres_html(c.fecha || '—')}</td>
              <td>${c.ph != null ? Number(c.ph).toFixed(2) : '—'}</td>
              <td>${c.emo != null ? Number(c.emo).toFixed(2) : '—'}</td>
              <td>${c.color != null ? Number(c.color).toFixed(2) : '—'}</td>
              <td>${c.fr != null ? Number(c.fr).toFixed(2) : '—'}</td>
              <td>${c.rdf != null ? `${Number(c.rdf).toFixed(2)}%` : '—'}</td>
            </tr>`;
          }).join('')}
        </tbody>
      </table>
    </div>` : `<div class="mostos_coctos_chips_row">${coctos_chips}</div>`;

  return `
    <article class="mostos_tcc_card ${mostrar_tabla_coctos ? 'expanded' : ''}" data-tcc="${escapar_caracteres_html(grupo.tcc)}">
      <div class="mostos_tcc_card_head">
        <div class="mostos_tcc_title_group">
          <span class="mostos_tcc_badge">🛢️ TCC ${escapar_caracteres_html(grupo.tcc)}</span>
          <span class="mostos_brand_badge">🍺 ${escapar_caracteres_html(grupo.marca)}</span>
          <span class="mostos_count_badge">${grupo.total_coctos} ${grupo.total_coctos === 1 ? 'cocto' : 'cocimientos'}</span>
          ${lineas_html}
        </div>
        <span class="mostos_date_span">📅 ${escapar_caracteres_html(grupo.fecha_rango)}</span>
      </div>
      <div class="mostos_tcc_avgs">
        <span><b>pH:</b> ${fmt_prom(grupo.prom_ph)}</span>
        <span><b>EMO:</b> ${fmt_prom(grupo.prom_emo)}</span>
        <span><b>Color:</b> ${fmt_prom(grupo.prom_color)}</span>
        <span><b>FR:</b> ${fmt_prom(grupo.prom_fr)}</span>
        <span><b>RDF:</b> ${grupo.prom_rdf !== null ? `${fmt_prom(grupo.prom_rdf)}%` : '—'}</span>
      </div>
      ${detalle_filas}
    </article>
  `;
}

/**
 * Genera el HTML del panel de desglose por TCC y cocimientos para Mostos.
 * Cuando hay un TCC específico filtrado (1-3 tanques), muestra la tabla completa de sus coctos.
 * @param {Array<Object>} registros - Registros activos de Mostos
 * @param {Object} [opciones={}] - { tcc_filtrado, max_cards }
 * @returns {string}
 */
export function build_mostos_tcc_panel_html(registros = [], opciones = {}) {
  const grupos = agrupar_mostos_por_tcc(registros);
  if (grupos.length === 0) return '';

  const tccs_unicos = new Set(grupos.map(g => g.tcc));
  const marcas_unicas = new Set(grupos.map(g => g.marca));
  const es_vista_detalle = Boolean(opciones.tcc_filtrado) || tccs_unicos.size <= 2;

  const titulo = es_vista_detalle
    ? `Desglose de Cocimientos — TCC ${Array.from(tccs_unicos).join(', ')} (${registros.length} coctos en ${grupos.length} ${grupos.length === 1 ? 'llenado' : 'llenados'})`
    : `Resumen por Tanque TCC y sus Cocimientos (${tccs_unicos.size} TCCs · ${registros.length.toLocaleString()} cocimientos · ${marcas_unicas.size} marcas)`;

  const nota_ayuda = es_vista_detalle
    ? 'Cada llenado agrupa todos los cocimientos (Cocto), líneas (L1-L4) y marca del tanque. Desliza para ver todos.'
    : 'Desliza para ver todos los llenados o haz clic en cualquier tarjeta TCC (o escribe arriba, ej. 138) para ver sus cocimientos.';

  return `
    <section class="mostos_tcc_panel" id="mostos_tcc_panel_box">
      <div class="mostos_tcc_panel_header">
        <div>
          <h3 class="mostos_tcc_panel_title">🌾 ${escapar_caracteres_html(titulo)}</h3>
          <p class="mostos_tcc_panel_hint">${escapar_caracteres_html(nota_ayuda)}</p>
        </div>
        <span class="mostos_panel_counter">Todos los ${grupos.length} ${grupos.length === 1 ? 'llenado' : 'llenados'}</span>
      </div>
      <div class="mostos_tcc_cards_grid ${es_vista_detalle ? 'detail_mode' : ''}">
        ${grupos.map(g => render_card_llenado_tcc(g, es_vista_detalle)).join('')}
      </div>
    </section>
  `;
}
