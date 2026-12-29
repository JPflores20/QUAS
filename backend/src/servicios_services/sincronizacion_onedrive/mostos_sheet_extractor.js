/**
 * ==============================================================================
 * PROPIEDAD INTELECTUAL Y FIRMA DIGITAL
 * CREADOR DEL PROGRAMA: Ing. José Eduardo Ureño Flores
 * SISTEMA: QUAS Lab — Control Estadístico y Calidad de Procesos Cerveceros
 * Queda prohibida la remoción o alteración de esta firma sin la clave autorizada.
 * ==============================================================================
 *
 * mostos_sheet_extractor.js
 * En esta parte desarrollé el extractor dinámico de la pestaña Resultados para
 * el módulo de Mostos: descubre todas las columnas reales del Excel (actuales y
 * nuevas futuras), excluye columnas técnicas ocultas, y filtra filas vacías.
 */

import { parsear_numero_seguro } from '../../utilidades_utils/numeric_parser.js';

export const MOSTOS_RESULTADOS_COLUMNS = [
  { col_idx: 0, key: 'fecha', label: 'FECHA' },
  { col_idx: 1, key: 'tcc', label: 'TCC' },
  { col_idx: 2, key: 'cocto', label: 'COCTO' },
  { col_idx: 3, key: 'linea', label: 'LÍNEA' },
  { col_idx: 4, key: 'marca', label: 'MARCA' },
  { col_idx: 5, key: 'ph', label: 'PH MOSTO FRÍO' },
  { col_idx: 6, key: 'emo', label: 'EMO' },
  { col_idx: 7, key: 'color', label: 'COLOR MOSTO FRÍO (SRM)' },
  { col_idx: 8, key: 'sg', label: 'SG (GRAVEDAD ESPECÍFICA)' },
  { col_idx: 9, key: 'fr', label: 'FR' },
  { col_idx: 10, key: 'rdf', label: 'RDF' }
];

const COLUMNAS_TECNICAS_AUXILIARES = new Set([
  'FUERA DE RANGO EMO', 'COLUMNA1', 'COLUMNA2', 'COLLI', 'COLLS',
  'ROW', 'SAFEDATE', '# MUESTRAS', 'DIA DE SEMANA', 'SEMANA2', '701',
  'ALCALINIDAD AGUA DE RIEGO'
]);

const REGEX_LIMITE_INTERNO = /^(PH|EMO|COL|FR|TACAR|AGUAH)[A-Z]*(RI|AI|VS|AS|RS)$/;
const CLAVES_CERO_FORMULA = new Set(['sg', 'color_ebc_pts']);
const CLAVES_META = new Set(['fecha', 'tcc', 'cocto', 'linea', 'marca']);

/** Normaliza texto de encabezado quitando acentos y saltos de línea. */
function norm_header(val) {
  return String(val ?? '')
    .normalize('NFD').replace(/[\u0300-\u036f]/g, '')
    .replace(/\s+/g, ' ').trim().toUpperCase();
}

/** Determina si una columna de Resultados es auxiliar interna de límites/fórmulas de Excel. */
export function es_columna_auxiliar_mostos(header_raw) {
  const h = norm_header(header_raw);
  return !h || COLUMNAS_TECNICAS_AUXILIARES.has(h) || REGEX_LIMITE_INTERNO.test(h);
}

/** Asigna clave canónica estable (snake_case) a cada columna real de Resultados. */
function mapear_clave_columna_mostos(header_raw, usadas) {
  const h = norm_header(header_raw);
  let base = h === 'FECHA' ? 'fecha' : h === 'TCC' ? 'tcc' : h === 'COCTO' ? 'cocto' : h === 'LINEA' ? 'linea'
    : h === 'MARCA' ? 'marca' : h.includes('PH MOSTO FRIO') ? 'ph' : h === 'EMO' ? 'emo'
    : h.includes('COLOR MOSTO FRIO') ? 'color' : (h === 'SG' || h.includes('GRAVEDAD ESPECIFICA')) ? 'sg'
    : h === 'FR' ? 'fr' : h === 'RDF' ? 'rdf' : h === '430' ? 'abs_430' : h === '700' ? 'abs_700'
    : (h.toLowerCase().replace(/[^a-z0-9]+/g, '_').replace(/^_|_$/g, '') || 'col');
  let clave = base, seq = 2;
  while (usadas.has(clave)) { clave = `${base}_${seq}`; seq += 1; }
  usadas.add(clave);
  return clave;
}

/** Convierte Date o número serial de Excel a formato ISO YYYY-MM-DD. */
function convertir_fecha_mosto(valor) {
  if (valor === null || valor === undefined || valor === '') return null;
  if (valor instanceof Date && !isNaN(valor.getTime())) {
    const anio = valor.getUTCFullYear();
    const mes = String(valor.getUTCMonth() + 1).padStart(2, '0');
    const dia = String(valor.getUTCDate()).padStart(2, '0');
    return `${anio}-${mes}-${dia}`;
  }
  if (typeof valor === 'number' && valor >= 36526 && valor <= 73050) {
    const dt = new Date(Math.round((valor - 25569) * 86400 * 1000));
    if (!isNaN(dt.getTime())) return dt.toISOString().slice(0, 10);
  }
  const txt = String(valor).trim();
  return txt || null;
}

/** Limpia identificadores (TCC, Cocto, Línea). */
function limpiar_id_mosto(valor) {
  if (valor === null || valor === undefined || valor === '') return null;
  if (typeof valor === 'number') return Number.isFinite(valor) ? String(Math.round(valor)) : null;
  const txt = String(valor).trim();
  if (!txt || txt === '-' || txt === '—' || txt === '|' || txt.startsWith('#')) return null;
  return txt;
}

/** Limpia valores numéricos o de texto reales descartando vacíos, guiones y errores Excel. */
function limpiar_valor_columna_mosto(valor_celda, clave_columna) {
  if (valor_celda === null || valor_celda === undefined || valor_celda === '') return null;
  const numero_limpio = parsear_numero_seguro(valor_celda);
  if (numero_limpio !== null) {
    if (CLAVES_CERO_FORMULA.has(clave_columna) && numero_limpio <= 0) return null;
    const valor_redondeado = Number(numero_limpio.toFixed(4));
    return Object.is(valor_redondeado, -0) ? 0 : valor_redondeado;
  }
  const texto_crudo = String(valor_celda).trim();
  if (!texto_crudo || texto_crudo === '-' || texto_crudo === '—' || texto_crudo === '|' || texto_crudo.startsWith('#')) return null;
  return texto_crudo;
}

/** Detecta fila de encabezado y construye el mapa dinámico de todas las columnas reales. */
function detectar_columnas_dinamicas_mostos(matriz_filas) {
  const max_scan = Math.min(matriz_filas.length, 15);
  for (let r = 0; r < max_scan; r += 1) {
    const fila = matriz_filas[r];
    if (!Array.isArray(fila)) continue;
    let tiene_fecha = false, tiene_tcc = false, tiene_cocto = false;
    for (let c = 0; c < fila.length; c += 1) {
      const h = norm_header(fila[c]);
      if (h === 'FECHA') tiene_fecha = true;
      else if (h === 'TCC') tiene_tcc = true;
      else if (h === 'COCTO') tiene_cocto = true;
    }
    if (tiene_fecha && tiene_tcc && tiene_cocto) {
      const usadas = new Set();
      const defs = [];
      for (let c = 0; c < fila.length; c += 1) {
        const raw_label = String(fila[c] ?? '').replace(/\s+/g, ' ').trim();
        if (!raw_label || es_columna_auxiliar_mostos(raw_label)) continue;
        const key = mapear_clave_columna_mostos(raw_label, usadas);
        defs.push({ col_idx: c, key, label: raw_label.toUpperCase() });
      }
      return { header_row: r, defs };
    }
  }
  return { header_row: 8, defs: MOSTOS_RESULTADOS_COLUMNS.map(col => ({ ...col })) };
}

/** Extrae todas las columnas reales de Resultados con esquema dinámico y filas con mediciones. */
export function extract_mostos_resultados_rows(matriz_filas = []) {
  if (!Array.isArray(matriz_filas) || matriz_filas.length < 2) {
    return { columns: MOSTOS_RESULTADOS_COLUMNS, records: [] };
  }

  const { header_row, defs } = detectar_columnas_dinamicas_mostos(matriz_filas);
  const columns = defs.map((d, idx) => ({ col_idx: idx, key: d.key, label: d.label }));
  const records = [];

  for (let r = header_row + 1; r < matriz_filas.length; r += 1) {
    const fila = matriz_filas[r];
    if (!Array.isArray(fila) || fila.length === 0) continue;

    const excel_row = r + 1;
    const reg = {
      id: `MOS_RESULTADOS_${excel_row}`,
      proceso: 'mostos',
      categoria: 'RESULTADOS',
      pestaña: 'RESULTADOS',
      excel_row
    };
    let tiene_analitica = false;

    for (let i = 0; i < defs.length; i += 1) {
      const { col_idx, key } = defs[i];
      const raw_val = fila[col_idx];
      if (key === 'fecha') {
        reg.fecha = convertir_fecha_mosto(raw_val);
      } else if (key === 'tcc' || key === 'cocto' || key === 'linea') {
        reg[key] = limpiar_id_mosto(raw_val);
      } else if (key === 'marca') {
        reg.marca = raw_val != null && String(raw_val).trim() !== '' ? String(raw_val).trim() : null;
      } else {
        const val = limpiar_valor_columna_mosto(raw_val, key);
        if (val !== null) {
          reg[key] = val;
          if (!CLAVES_META.has(key) && key !== 'vol_mosto_conc') tiene_analitica = true;
        }
      }
    }

    if (!tiene_analitica) continue;
    reg.tanque = reg.tcc ?? null;
    const anio = (reg.fecha && /^\d{4}/.test(reg.fecha)) ? reg.fecha.slice(0, 4) : null;
    if (anio) reg.anio = anio;
    if (reg.cocto) reg.cocto_uid = anio ? `${anio}-${reg.cocto}` : reg.cocto;
    records.push(reg);
  }

  const coctos_fechados = new Set(records.filter(rec => rec.fecha && rec.cocto).map(rec => rec.cocto));
  const clean_records = records.filter(rec => rec.fecha || rec.tcc || !rec.cocto || !coctos_fechados.has(rec.cocto));

  return { columns, records: clean_records };
}
