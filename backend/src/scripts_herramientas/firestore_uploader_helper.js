/**
 * En esta parte desarrollé: ==============================================================================
 * PROPIEDAD INTELECTUAL Y FIRMA DIGITAL
 * CREADOR DEL PROGRAMA: Ing. José Eduardo Ureño Flores
 * SISTEMA: QUAS Lab — Control Estadístico y Calidad de Procesos Cerveceros
 * Queda prohibida la remoción o alteración de esta firma sin la clave autorizada.
 * ==============================================================================
 *
 * firestore_uploader_helper.js
 * Mapeo y asignación de claves normalizadas para la carga inicial de archivos Excel.
 * Desarrollado por: Ing. José Eduardo Ureño Flores
 */

import {
  normalize_brand_key,
  detect_header_row_index_backend
} from './firestore_brand_detector.js';
import { parsear_numero_seguro } from '../utilidades_utils/numeric_parser.js';

export { normalize_brand_key, detect_header_row_index_backend };

/**
 * Asigna una clave canónica normalizada en snake_case a partir del encabezado de la celda.
 * @param {string} etiqueta_columna - Texto del encabezado
 * @param {number} indice_columna - Posición numérica de la columna
 * @param {Set<string>} claves_ya_vistas - Registro de claves previamente asignadas
 * @param {boolean} [es_posterior_fd=false] - Indica si aparece tras la columna FD
 * @returns {string} Clave canónica asignada
 */
export function assign_canonical_key(etiqueta_columna, indice_columna, claves_ya_vistas, es_posterior_fd = false) {
  const etiqueta_mayusculas = (etiqueta_columna || '').trim().toUpperCase();
  if (etiqueta_mayusculas === 'FD') return 'fd';
  if (!etiqueta_columna || ['0.35', '0.3', '0.4', '0.5'].includes(etiqueta_columna)) return `col_${indice_columna}`;

  // 1-2. Liberado en SAP y SAP genérico antes de AP
  if (etiqueta_mayusculas.includes('LIBERADO') && !claves_ya_vistas.has('liberado_sap')) return 'liberado_sap';
  if (etiqueta_mayusculas.includes('SAP') && !claves_ya_vistas.has('sap')) return 'sap';

  // 3-6. Rangos, Supervisor Gobierno, CO2 y Volumen BBT
  if (etiqueta_mayusculas.includes('RANGO') || etiqueta_mayusculas.includes('TARGET')) {
    const slug_texto = etiqueta_columna.toLowerCase().replace(/[^a-z0-9]+/g, '_').replace(/^_+|_+$/g, '') || `col_${indice_columna}`;
    return claves_ya_vistas.has(slug_texto) ? `${slug_texto}_${indice_columna}` : slug_texto;
  }
  if (etiqueta_mayusculas.includes('SUPERVISOR GOBIERNO') || etiqueta_mayusculas.includes('SUPERVISOR DEGOBIERNO') || etiqueta_mayusculas.includes('SUPERVISORGOBIERNO')) return 'supervisor_gobierno';
  if (etiqueta_mayusculas.includes('CO2') && !claves_ya_vistas.has('co2')) return 'co2';
  if ((etiqueta_mayusculas.includes('VOLUMEN BBT') || etiqueta_mayusculas.includes('VOLUMEN DE BBT') || etiqueta_mayusculas === 'VOLUMEN') && !claves_ya_vistas.has('volumen_bbt')) return 'volumen_bbt';

  const compact = etiqueta_mayusculas.replace(/[^A-Z0-9°]/g, '');
  const clean_spaces = etiqueta_mayusculas.replace(/[\.\,\/]/g, ' ').replace(/\s+/g, ' ').trim();

  // 7. Columnas Proyectadas (Monitoreos en Reposos)
  if (etiqueta_mayusculas.includes('EA PROY')) return 'ea_proy';
  if (etiqueta_mayusculas.includes('COL PROY')) return 'col_proy';
  if (etiqueta_mayusculas.includes('AV PROY') || ((compact === 'AV' || etiqueta_mayusculas === 'A/V') && (claves_ya_vistas.has('col_proy') || claves_ya_vistas.has('ea_proy')))) return 'av_proy';

  // 8. Columnas de Gobierno / posterior a factor de dilución
  const es_emo_hdr = etiqueta_mayusculas.includes('EMO') || compact.startsWith('EMO');
  if (es_posterior_fd || etiqueta_mayusculas.includes('GOB')) {
    if (!es_emo_hdr && (etiqueta_mayusculas.includes('EA') || compact.startsWith('EA') || etiqueta_mayusculas.includes('EXTRACTO') || etiqueta_mayusculas.includes('°P'))) return 'ea_gob';
    if (etiqueta_mayusculas.includes('PH') || compact.startsWith('PH')) return 'ph_gob';
    if (etiqueta_mayusculas.includes('COLOR') || etiqueta_mayusculas.includes('COL GOB')) return 'color_gob';
    if ((compact === 'AP' || compact === 'AW' || etiqueta_mayusculas.includes('PESO') || etiqueta_mayusculas.includes(' AP(') || etiqueta_mayusculas.includes('AP GOB')) && !etiqueta_mayusculas.includes('SAP')) return 'ap_gob';
    if (compact === 'AV' || etiqueta_mayusculas.includes('VOLUMEN') || etiqueta_mayusculas.includes('V/V') || etiqueta_mayusculas.includes('AV GOB')) return 'av_gob';
  }

  // 9. Datos operacionales base y personal
  if ((etiqueta_mayusculas.includes('FECHA') || etiqueta_mayusculas.includes('MM/DD')) && !claves_ya_vistas.has('fecha')) return 'fecha';
  if ((etiqueta_mayusculas === 'TURNO' || etiqueta_mayusculas === 'T' || etiqueta_mayusculas.startsWith('TURNO')) && !claves_ya_vistas.has('turno')) return 'turno';
  if ((etiqueta_mayusculas === 'SUP LAC' || etiqueta_mayusculas.includes('SUP LAC') || etiqueta_mayusculas === 'SUPERVISOR' || etiqueta_mayusculas.startsWith('SUP ') || etiqueta_mayusculas.endsWith(' LAC')) && !etiqueta_mayusculas.includes('GOBIERNO') && !etiqueta_mayusculas.includes('DEGOBIERNO') && !claves_ya_vistas.has('supervisor_lac')) return 'supervisor_lac';
  if ((etiqueta_mayusculas.includes('OP') || etiqueta_mayusculas.includes('ANALISTA')) && !claves_ya_vistas.has('operador_quas')) return 'operador_quas';
  if ((etiqueta_mayusculas.includes('TCC') || etiqueta_mayusculas.includes('BBT') || etiqueta_mayusculas.includes('TANQUE')) && !claves_ya_vistas.has('tanque')) return 'tanque';
  if (etiqueta_mayusculas.includes('MARCA') && !claves_ya_vistas.has('marca')) return 'marca';

  // E.M.O. y parámetros analíticos estándar
  if (etiqueta_mayusculas.includes('EMO DIL')) return 'emo_dil';
  if (etiqueta_mayusculas.includes('EMO FILTRO') || clean_spaces.includes('EMO FILTRO')) return 'emo_filtro';
  if (etiqueta_mayusculas.includes('EMO MOSTO')) return 'emo_mosto';
  if ((etiqueta_mayusculas.includes('EMO') || compact.startsWith('EMO')) && !claves_ya_vistas.has('emo')) return 'emo';
  if ((etiqueta_mayusculas.includes('EA') || compact.startsWith('EA') || etiqueta_mayusculas.includes('EXTRACTO') || etiqueta_mayusculas === '°P') && !claves_ya_vistas.has('ea')) return 'ea';
  if ((etiqueta_mayusculas.includes('PH') || compact.startsWith('PH')) && !claves_ya_vistas.has('ph')) return 'ph';
  if (etiqueta_mayusculas.includes('COLOR') && !claves_ya_vistas.has('color')) return 'color';
  if (compact.includes('ABS430')) return 'abs_430';
  if (compact.includes('ABS700')) return 'abs_700';
  if (compact === 'AW' && !claves_ya_vistas.has('aw')) return 'aw';
  if ((compact === 'ER' || etiqueta_mayusculas.includes('REAL')) && !claves_ya_vistas.has('er')) return 'er';
  if ((compact === 'AP' || etiqueta_mayusculas.includes('PESO') || etiqueta_mayusculas.includes('%W/W') || etiqueta_mayusculas.startsWith('AP ') || etiqueta_mayusculas.endsWith(' AP') || etiqueta_mayusculas.includes(' AP(')) && !etiqueta_mayusculas.includes('SAP') && !claves_ya_vistas.has('ap')) return 'ap';
  if ((compact === 'AV' || etiqueta_mayusculas.includes('ALCOHOL (% V/V)') || etiqueta_mayusculas.includes('V/V') || (etiqueta_mayusculas.includes('VOLUMEN') && !etiqueta_mayusculas.includes('BBT'))) && !claves_ya_vistas.has('av')) return 'av';
  if ((etiqueta_mayusculas.includes('RDF') || etiqueta_mayusculas.includes('GRF') || compact === 'AR') && !claves_ya_vistas.has('rdf')) return 'rdf';
  if ((etiqueta_mayusculas.includes('HRS') || etiqueta_mayusculas.includes('HORAS')) && !claves_ya_vistas.has('hrs')) return 'hrs';
  if ((etiqueta_mayusculas === 'O2' || etiqueta_mayusculas === 'OD' || etiqueta_mayusculas.includes('OXIGENO') || etiqueta_mayusculas.includes('OXÍGENO')) && !claves_ya_vistas.has('o2')) return 'o2';
  if (etiqueta_mayusculas.includes('EBC') && etiqueta_mayusculas.includes('%')) return 'ebc_pct';
  if ((etiqueta_mayusculas === 'EBC' || etiqueta_mayusculas.startsWith('EBC ')) && !etiqueta_mayusculas.includes('%') && !claves_ya_vistas.has('ebc')) return 'ebc';
  if ((compact === 'CI' || etiqueta_mayusculas === 'CI' || clean_spaces === 'CI') && !claves_ya_vistas.has('ci')) return 'ci';
  if ((compact === 'RCI' || etiqueta_mayusculas === 'RCI' || clean_spaces === 'RCI') && !claves_ya_vistas.has('rci')) return 'rci';
  if (etiqueta_mayusculas.includes('CORE') && !claves_ya_vistas.has('core')) return 'core';
  if (etiqueta_mayusculas.includes('OBS') && !claves_ya_vistas.has('observaciones')) return 'observaciones';

  // Integrado / Gobierno
  if (etiqueta_mayusculas.includes('MES') && !claves_ya_vistas.has('mes')) return 'mes';
  if (etiqueta_mayusculas.includes('SEMANA') && !claves_ya_vistas.has('semana')) return 'semana';
  if ((etiqueta_mayusculas.includes('AÑO') || etiqueta_mayusculas.includes('ANO')) && !claves_ya_vistas.has('ano')) return 'ano';
  if (etiqueta_mayusculas.includes('FILTRO') && !claves_ya_vistas.has('filtro')) return 'filtro';
  if (etiqueta_mayusculas.includes('LOTE SILICA') || etiqueta_mayusculas.includes('LOTE DE SILICA')) return 'lote_silica';
  if (etiqueta_mayusculas.includes('LOTE') && !claves_ya_vistas.has('lote')) return 'lote';
  if (etiqueta_mayusculas.includes('RELACION SILICA')) return 'relacion_silica';
  if (etiqueta_mayusculas.includes('GR SILICA')) return 'gr_silica';
  if (etiqueta_mayusculas.includes('CONDUCTIVIDAD')) return 'conductividad';
  if (etiqueta_mayusculas.includes('TURBIEDAD') || compact.includes('UH') || compact.includes('UHS')) return 'turbiedad';
  if (etiqueta_mayusculas.includes('POLIFENOL') && !claves_ya_vistas.has('polifenoles')) return 'polifenoles';
  if ((etiqueta_mayusculas.includes('IBU') || etiqueta_mayusculas.includes('AMARGOR') || etiqueta_mayusculas.includes('TBU')) && !claves_ya_vistas.has('ibu')) return 'ibu';
  if (etiqueta_mayusculas.includes('NIBEM') && !claves_ya_vistas.has('nibem')) return 'nibem';
  if (etiqueta_mayusculas.includes('ITT') && !claves_ya_vistas.has('itts')) return 'itts';

  let clave_generada = etiqueta_columna.toLowerCase().replace(/[^a-z0-9]+/g, '_').replace(/^_+|_+$/g, '') || `col_${indice_columna}`;
  if (claves_ya_vistas.has(clave_generada)) clave_generada = `${clave_generada}_${indice_columna}`;
  return clave_generada;
}

/**
 * Normaliza y limpia una celda individual de Excel.
 * @param {any} valor_crudo - Valor original de celda
 * @param {string} clave_columna - Clave canónica de la columna
 * @returns {any} Valor limpio y tipado
 */
export function normalize_cell_value(valor_crudo, clave_columna) {
  let valor_final = valor_crudo;
  if (valor_final instanceof Date) {
    valor_final = valor_final.toISOString().slice(0, 10);
  } else if (typeof valor_final === 'string') {
    valor_final = valor_final.trim();
    if (valor_final.includes('#REF!') || valor_final.includes('#VALUE!') || valor_final === '') {
      valor_final = null;
    } else if (!clave_columna.includes('turno')) {
      const numero_parseado = parsear_numero_seguro(valor_final);
      if (numero_parseado !== null) {
        valor_final = numero_parseado;
      }
    }
  }
  // En esta parte convertí fechas seriales numéricas de Excel/Office Scripts (ej. 46352) a formato ISO YYYY-MM-DD.
  if (clave_columna === 'fecha' && typeof valor_final === 'number' && valor_final > 30000 && valor_final < 80000) {
    const fecha_utc = new Date((Math.floor(valor_final) - 25569) * 86400 * 1000);
    if (!isNaN(fecha_utc.getTime())) valor_final = fecha_utc.toISOString().slice(0, 10);
  }
  if ((clave_columna === 'supervisor_lac' || clave_columna === 'operador_quas') && typeof valor_final === 'string') {
    if (['SUPERVISOR LAC', 'SUPERVISOR', 'OPERADOR QUAS', 'OPERADOR', 'ANALISTA', '—', '-', 'NAN', 'NONE'].includes(valor_final.toUpperCase())) {
      valor_final = null;
    }
  }
  return valor_final;
}
