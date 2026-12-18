/**
 * ==============================================================================
 * PROPIEDAD INTELECTUAL Y FIRMA DIGITAL
 * CREADOR DEL PROGRAMA: Ing. José Eduardo Ureño Flores
 * SISTEMA: QUAS Lab — Control Estadístico y Calidad de Procesos Cerveceros
 * Queda prohibida la remoción o alteración de esta firma sin la clave autorizada.
 * ==============================================================================
 *
 * excel_mostos_parser.js
 * En esta parte desarrollé el extractor dinámico en navegador para la hoja
 * Resultados de Mostos: descubre todas las columnas reales actuales y futuras,
 * excluye columnas técnicas ocultas y asigna clave anual a cada cocto.
 */

import * as XLSX from 'xlsx';
import { MOSTOS_FIXED_COLUMNS } from '../../servicios_datos_services/data_mostos.js';

const AUX_EXACTAS = new Set([
  'FUERA DE RANGO EMO', 'COLUMNA1', 'COLUMNA2', 'COLLI', 'COLLS',
  'ROW', 'SAFEDATE', '# MUESTRAS', 'DIA DE SEMANA', 'SEMANA2', '701',
  'ALCALINIDAD AGUA DE RIEGO'
]);
const RE_LIM_AUX = /^(PH|EMO|COL|FR|TACAR|AGUAH)[A-Z]*(RI|AI|VS|AS|RS)$/;
const CERO_FORMULA = new Set(['sg', 'color_ebc_pts']);

function norm_hdr(v) {
  return String(v ?? '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/\s+/g, ' ').trim().toUpperCase();
}

function es_col_auxiliar(raw) {
  const h = norm_hdr(raw);
  return !h || AUX_EXACTAS.has(h) || RE_LIM_AUX.test(h);
}

function mapear_clave(raw, usadas) {
  const h = norm_hdr(raw);
  let base = '';
  if (h === 'FECHA') base = 'fecha';
  else if (h === 'TCC') base = 'tcc';
  else if (h === 'COCTO') base = 'cocto';
  else if (h === 'LINEA') base = 'linea';
  else if (h === 'MARCA') base = 'marca';
  else if (h.includes('PH MOSTO FRIO')) base = 'ph';
  else if (h === 'EMO') base = 'emo';
  else if (h.includes('COLOR MOSTO FRIO')) base = 'color';
  else if (h === 'SG' || h.includes('GRAVEDAD ESPECIFICA')) base = 'sg';
  else if (h === 'FR') base = 'fr';
  else if (h === 'RDF') base = 'rdf';
  else if (h === '430') base = 'abs_430';
  else if (h === '700') base = 'abs_700';
  else base = h.toLowerCase().replace(/[^a-z0-9]+/g, '_').replace(/^_|_$/g, '') || 'col';
  let k = base, seq = 2;
  while (usadas.has(k)) { k = `${base}_${seq}`; seq += 1; }
  usadas.add(k);
  return k;
}

function fmt_fecha(v) {
  if (v === null || v === undefined || v === '') return null;
  if (v instanceof Date && !isNaN(v.getTime())) {
    return `${v.getUTCFullYear()}-${String(v.getUTCMonth() + 1).padStart(2, '0')}-${String(v.getUTCDate()).padStart(2, '0')}`;
  }
  if (typeof v === 'number' && v >= 36526 && v <= 73050) {
    const dt = new Date(Math.round((v - 25569) * 86400 * 1000));
    if (!isNaN(dt.getTime())) return dt.toISOString().slice(0, 10);
  }
  return String(v).trim() || null;
}

function fmt_id(v) {
  if (v === null || v === undefined || v === '') return null;
  if (typeof v === 'number') return Number.isFinite(v) ? String(Math.round(v)) : null;
  const s = String(v).trim();
  return (!s || s === '-' || s === '—' || s === '|' || s.startsWith('#')) ? null : s;
}

function fmt_val(v, key) {
  if (v === null || v === undefined || v === '') return null;
  if (typeof v === 'number') {
    if (!Number.isFinite(v) || (CERO_FORMULA.has(key) && v <= 0)) return null;
    return Number(v.toFixed(4));
  }
  const s = String(v).trim();
  if (!s || s === '-' || s === '—' || s === '|' || s.startsWith('#')) return null;
  const n = Number(s.replace(',', '.'));
  if (Number.isFinite(n)) return (CERO_FORMULA.has(key) && n <= 0) ? null : Number(n.toFixed(4));
  return s;
}

function detectar_columnas(rows) {
  for (let r = 0; r < Math.min(rows.length, 15); r += 1) {
    const row = rows[r];
    if (!Array.isArray(row)) continue;
    let f = false, t = false, co = false;
    for (let c = 0; c < row.length; c += 1) {
      const h = norm_hdr(row[c]);
      if (h === 'FECHA') f = true;
      else if (h === 'TCC') t = true;
      else if (h === 'COCTO') co = true;
    }
    if (f && t && co) {
      const usadas = new Set(), defs = [];
      for (let c = 0; c < row.length; c += 1) {
        const lbl = String(row[c] ?? '').replace(/\s+/g, ' ').trim();
        if (!lbl || es_col_auxiliar(lbl)) continue;
        defs.push({ col_idx: c, key: mapear_clave(lbl, usadas), label: lbl.toUpperCase() });
      }
      return { header_row: r, defs };
    }
  }
  return { header_row: 8, defs: MOSTOS_FIXED_COLUMNS.map(c => ({ ...c })) };
}

/** Extrae dinámicamente todas las columnas reales de la hoja Resultados de Mostos. */
export function parse_mostos_workbook(workbook) {
  const sheet_name = (workbook.SheetNames || []).find(s => s.trim().toUpperCase() === 'RESULTADOS');
  if (!sheet_name) return { schemas: {}, full_records: [], sheets_summary: [] };
  const rows = XLSX.utils.sheet_to_json(workbook.Sheets[sheet_name], { header: 1, defval: null });
  const { header_row, defs } = detectar_columnas(rows);
  const columns = defs.map((d, idx) => ({ col_idx: idx, key: d.key, label: d.label }));
  const full_records = [];

  for (let r = header_row + 1; r < rows.length; r += 1) {
    const fila = rows[r];
    if (!Array.isArray(fila) || fila.length === 0) continue;
    const excel_row = r + 1;
    const reg = { id: `MOS_RESULTADOS_${excel_row}`, proceso: 'mostos', categoria: 'RESULTADOS', pestaña: 'RESULTADOS', excel_row };
    let tiene_analitica = false;
    for (let i = 0; i < defs.length; i += 1) {
      const { col_idx, key } = defs[i];
      const raw = fila[col_idx];
      if (key === 'fecha') reg.fecha = fmt_fecha(raw);
      else if (key === 'tcc' || key === 'cocto' || key === 'linea') reg[key] = fmt_id(raw);
      else if (key === 'marca') reg.marca = raw != null && String(raw).trim() !== '' ? String(raw).trim() : null;
      else {
        const val = fmt_val(raw, key);
        reg[key] = val;
        if (val !== null && key !== 'vol_mosto_conc') tiene_analitica = true;
      }
    }
    if (!tiene_analitica) continue;
    reg.tanque = reg.tcc ?? null;
    const anio = (reg.fecha && /^\d{4}/.test(reg.fecha)) ? reg.fecha.slice(0, 4) : null;
    if (anio) reg.anio = anio;
    if (reg.cocto) reg.cocto_uid = anio ? `${anio}-${reg.cocto}` : reg.cocto;
    full_records.push(reg);
  }

  const coctos_fechados = new Set(full_records.filter(rec => rec.fecha && rec.cocto).map(rec => rec.cocto));
  const clean_records = full_records.filter(rec => rec.fecha || rec.tcc || !rec.cocto || !coctos_fechados.has(rec.cocto));

  return {
    schemas: { RESULTADOS: columns },
    full_records: clean_records,
    sheets_summary: [{ name: sheet_name, cols_count: columns.length, rows_count: clean_records.length }]
  };
}
