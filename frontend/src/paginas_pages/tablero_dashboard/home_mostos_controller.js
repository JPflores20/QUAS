/**
 * ==============================================================================
 * PROPIEDAD INTELECTUAL Y FIRMA DIGITAL
 * CREADOR DEL PROGRAMA: Ing. José Eduardo Ureño Flores
 * SISTEMA: QUAS Lab — Control Estadístico y Calidad de Procesos Cerveceros
 * Queda prohibida la remoción o alteración de esta firma sin la clave autorizada.
 * ==============================================================================
 *
 * home_mostos_controller.js
 * En esta parte desarrollé el estado y motor de agregación de Mostos para el
 * Dashboard: alterna entre Llenados completos de TCC y Cocimientos (Coctos).
 */

import { agrupar_mostos_por_tcc } from '../../componentes_components/tablas_tables/mostos_tcc_panel.js';

export const estado_mostos_dash = {
  modo_grafica: 'llenados',
  llenados_sel: new Set(),
  coctos_sel: new Set()
};

export function get_mostos_dashboard_state() { return estado_mostos_dash; }
export function set_mostos_dashboard_mode(modo) { estado_mostos_dash.modo_grafica = modo === 'coctos' ? 'coctos' : 'llenados'; }

export function reset_mostos_dashboard_filters() {
  estado_mostos_dash.llenados_sel.clear();
  estado_mostos_dash.coctos_sel.clear();
}

export function toggle_mostos_llenado(llenado_key) {
  if (!llenado_key) return;
  if (estado_mostos_dash.llenados_sel.has(llenado_key)) estado_mostos_dash.llenados_sel.delete(llenado_key);
  else estado_mostos_dash.llenados_sel.add(llenado_key);
  estado_mostos_dash.coctos_sel.clear();
}

/** Devuelve clave única anual de cocimiento ('2027-1' vs '2026-1') para evitar colisiones entre años. */
export function obtener_cocto_uid(reg) {
  if (!reg) return '';
  if (reg.cocto_uid) return String(reg.cocto_uid);
  const cocto = String(reg.cocto || '').trim();
  if (!cocto) return '';
  const anio = reg.anio || (/^\d{4}/.test(String(reg.fecha || '')) ? String(reg.fecha).slice(0, 4) : '');
  return anio ? `${anio}-${cocto}` : cocto;
}

/** Formatea etiqueta visual de cocimiento con año ('#1 (2027)') para distinguir reinicios anuales. */
export function formatear_cocto_anio(reg) {
  const cocto = String(reg?.cocto || '').trim();
  if (!cocto) return '—';
  const anio = reg?.anio || (/^\d{4}/.test(String(reg?.fecha || '')) ? String(reg.fecha).slice(0, 4) : '');
  return anio ? `#${cocto} (${anio})` : `#${cocto}`;
}

export function toggle_mostos_cocto(cocto_id) {
  const id = String(cocto_id || '').trim();
  if (!id) return;
  if (estado_mostos_dash.coctos_sel.has(id)) estado_mostos_dash.coctos_sel.delete(id);
  else estado_mostos_dash.coctos_sel.add(id);
}

/** Extrae números individuales de tanque TCC desde celdas simples o compuestas ("7,22,127", "15.16.17", "1;16;49", "115-47"). */
export function extraer_tccs_individuales(raw_tcc) {
  const txt = String(raw_tcc ?? '').trim();
  if (!txt) return [];
  const matches = txt.match(/\d+/g);
  if (!matches) return [];
  return [...new Set(matches.map(n => String(parseInt(n, 10))).filter(n => n && n !== 'NaN' && Number(n) > 0))];
}

/** Devuelve la lista única de tanques TCC individuales ordenada numéricamente de 1 al máximo. */
export function listar_tccs_individuales_ordenados(registros = []) {
  const set_tccs = new Set();
  for (const reg of (registros || [])) {
    for (const num of extraer_tccs_individuales(reg?.tcc ?? reg?.tanque)) set_tccs.add(num);
  }
  return Array.from(set_tccs).sort((a, b) => Number(a) - Number(b));
}

/** Alterna o selecciona exactamente uno o varios tanques TCC en el multiselector del Dashboard. */
export function aplicar_seleccion_tcc_dashboard(tcc_val, update_obs_summary, actualizar_vista, opts = {}) {
  const all_chk = Array.from(document.querySelectorAll('.obs_item_chk'));
  const prev_checked = all_chk.filter(c => c.checked);
  if (!tcc_val || tcc_val === 'ALL') {
    all_chk.forEach(c => { c.checked = true; });
  } else if (opts.exact_replace) {
    const tokens = extraer_tccs_individuales(tcc_val);
    const targets = new Set(tokens.map(t => `Tanque ${t}`));
    const hay_match = all_chk.some(c => targets.has(c.value));
    all_chk.forEach(c => { c.checked = hay_match ? targets.has(c.value) : true; });
  } else {
    const target = `Tanque ${String(tcc_val).trim()}`;
    if (prev_checked.length === all_chk.length) {
      all_chk.forEach(c => { c.checked = c.value === target; });
    } else {
      const el = all_chk.find(c => c.value === target);
      if (el) el.checked = !el.checked;
      if (all_chk.every(c => !c.checked)) all_chk.forEach(c => { c.checked = true; });
    }
  }
  update_obs_summary();
  actualizar_vista();
}

/** Convierte los registros filtrados de Mostos al modo activo ('llenados' o 'coctos'). */
export function transformar_registros_mostos_dashboard(registros_mostos = [], filtros_extra = {}) {
  const { sel_linea = 'Todas', fecha_desde = '', fecha_hasta = '', is_filtering_obs = false, active_obs_set = new Set() } = filtros_extra;
  const filtrados_tcc = (registros_mostos || []).filter(reg => {
    if (is_filtering_obs) {
      const tccs_fila = extraer_tccs_individuales(reg.tcc ?? reg.tanque);
      if (!tccs_fila.some(n => active_obs_set.has(`Tanque ${n}`))) return false;
    }
    if (sel_linea && sel_linea !== 'Todas' && String(reg.linea ?? '') !== String(sel_linea)) return false;
    if (fecha_desde && reg.fecha && reg.fecha < fecha_desde) return false;
    if (fecha_hasta && reg.fecha && reg.fecha > fecha_hasta) return false;
    return true;
  });

  const grupos_todos = agrupar_mostos_por_tcc(filtrados_tcc);
  const llaves_validas = new Set(grupos_todos.map(g => g.llenado_key));
  for (const k of Array.from(estado_mostos_dash.llenados_sel)) {
    if (!llaves_validas.has(k)) estado_mostos_dash.llenados_sel.delete(k);
  }

  const grupos_activos = estado_mostos_dash.llenados_sel.size > 0
    ? grupos_todos.filter(g => estado_mostos_dash.llenados_sel.has(g.llenado_key))
    : grupos_todos;

  const coctos_validos = new Set(grupos_activos.flatMap(g => g.coctos.flatMap(c => [obtener_cocto_uid(c), String(c.cocto || '')])).filter(Boolean));
  for (const cid of Array.from(estado_mostos_dash.coctos_sel)) {
    if (!coctos_validos.has(cid)) estado_mostos_dash.coctos_sel.delete(cid);
  }

  let registros_grafica = [];
  if (estado_mostos_dash.modo_grafica === 'llenados') {
    registros_grafica = [...grupos_activos].reverse().map((g, idx) => ({
      id: `MOS_LLEN_${g.tcc}_${idx + 1}`,
      proceso: 'mostos', es_llenado_tcc: true, llenado_key: g.llenado_key,
      tcc: g.tcc, tanque: g.tcc, marca: g.marca,
      fecha: g.fecha_max || '', fecha_rango: g.fecha_rango,
      anio: (g.fecha_max && /^\d{4}/.test(g.fecha_max)) ? g.fecha_max.slice(0, 4) : '',
      linea: g.lineas.join(', '), cocto: g.coctos.map(c => `#${c.cocto}`).join(', '),
      total_coctos: g.total_coctos, coctos_detalle: g.coctos,
      ph: g.prom_ph, emo: g.prom_emo, color: g.prom_color,
      fr: g.prom_fr, rdf: g.prom_rdf
    }));
  } else {
    const todos_coctos = grupos_activos.flatMap(g => g.coctos);
    const filtrados_coctos = estado_mostos_dash.coctos_sel.size > 0
      ? todos_coctos.filter(c => estado_mostos_dash.coctos_sel.has(obtener_cocto_uid(c)) || estado_mostos_dash.coctos_sel.has(String(c.cocto || '')))
      : todos_coctos;
    registros_grafica = [...filtrados_coctos].sort((a, b) => {
      const fa = String(a.fecha || '');
      const fb = String(b.fecha || '');
      if (fa !== fb) return fa.localeCompare(fb);
      return (Number(a.cocto) || 0) - (Number(b.cocto) || 0);
    });
  }

  return { registros_grafica, grupos_todos, grupos_activos, modo_grafica: estado_mostos_dash.modo_grafica };
}
