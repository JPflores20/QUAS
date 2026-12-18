/**
 * En esta parte desarrollé: ==============================================================================
 * PROPIEDAD INTELECTUAL Y FIRMA DIGITAL
 * CREADOR DEL PROGRAMA: Ing. José Eduardo Ureño Flores
 * SISTEMA: QUAS Lab — Control Estadístico y Calidad de Procesos Cerveceros
 * Queda prohibida la remoción o alteración de esta firma sin la clave autorizada.
 * ==============================================================================
 *
 * filter_toolbar_value_helpers.js
 * Auxiliares puros de extracción de parámetros, tanques y liberaciones SAP/CORE.
 * Desarrollado por: Ing. José Eduardo Ureño Flores
 */

const VALORES_OK_ESTATUS = new Set(['OK', 'SI', 'SÍ', 'LIBERADO', 'TRUE', '1']);
const VALORES_VACIOS_SAP = new Set(['', '0', 'NO', 'N/A', 'NA', 'NONE', 'NULL', '-', 'NO SAP', 'NO ESTA EN SAP', 'NO ESTA SAP']);

/**
 * Extrae y convierte a número un parámetro cervecero de un registro.
 * @param {Object} record_entry - Fila del proceso
 * @param {string} parameter_name - Nombre del parámetro
 * @returns {number|null} Valor numérico o null
 */
export function extract_parameter_value(record_entry, parameter_name) {
  let raw_value = null;
  switch (parameter_name) {
    case 'rdf':
      raw_value = record_entry.rdf ?? record_entry.grf ?? record_entry.rdf_proy ?? record_entry.rdf_porc ?? record_entry.rpf;
      break;
    case 'ea':
      raw_value = record_entry.ea ?? record_entry.ea_gob ?? record_entry.extracto_aparente;
      break;
    case 'ph':
      raw_value = record_entry.ph ?? record_entry.ph_gob;
      break;
    case 'color':
      raw_value = record_entry.color ?? record_entry.color_gob;
      break;
    case 'av':
      raw_value = record_entry.av ?? record_entry.av_gob ?? record_entry.alcohol_volumen;
      break;
    case 'ap':
      raw_value = record_entry.ap ?? record_entry.ap_gob ?? record_entry.alcohol_peso;
      break;
    case 'emo':
      raw_value = record_entry.emo ?? record_entry.emo_dil ?? record_entry.emo_filtro;
      break;
    default:
      raw_value = record_entry[parameter_name];
  }
  if (raw_value === null || raw_value === undefined || raw_value === '' || raw_value === '—') return null;
  const numeric_parsed = parseFloat(raw_value);
  return isNaN(numeric_parsed) ? null : numeric_parsed;
}

/**
 * Comprueba coincidencia exacta entre el tanque/TCC del registro y la búsqueda.
 * En esta parte corregí la coincidencia numérica estricta para que buscar "7" muestre
 * únicamente el tanque 7 (jamás 17, 27, 47, 70, 75, 127, etc.). Soporta lista "7, 138".
 * @param {any} record_tank_value - Valor de tanque/TCC del registro
 * @param {string} query_tank - Búsqueda de tanque
 * @returns {boolean} True si coincide exactamente
 */
export function matches_tank_number(record_tank_value, query_tank) {
  if (!query_tank) return true;
  if (record_tank_value === null || record_tank_value === undefined || record_tank_value === '') return false;

  const raw_normalized = String(record_tank_value).trim().toUpperCase();
  const raw_nums = raw_normalized.match(/\d+/g) || [];
  const consultas = String(query_tank).split(/[,;]+/).map(s => s.trim().toUpperCase()).filter(Boolean);

  return consultas.some(q => {
    if (raw_normalized === q) return true;
    const q_digits = q.replace(/[^0-9]/g, '');
    if (q_digits && /^[A-Z\s\-]*\d+$/.test(q)) {
      return raw_nums.length === 1 && Number(raw_nums[0]) === Number(q_digits);
    }
    return raw_normalized === q;
  });
}

/**
 * Evalúa si una muestra cuenta con liberación CORE válida.
 * @param {Object} record_entry - Registro analítico
 * @returns {boolean}
 */
export function es_registro_liberado_core(record_entry) {
  const estatus_core = String(record_entry?.core || record_entry?.estatus_core || '').trim().toUpperCase();
  return VALORES_OK_ESTATUS.has(estatus_core);
}

/**
 * Evalúa si una muestra está liberada en SAP (estatus OK o número de lote n_sap válido en Integrado).
 * @param {Object} record_entry - Registro analítico
 * @returns {boolean}
 */
export function es_registro_liberado_sap(record_entry) {
  const estatus_sap = String(record_entry?.sap || record_entry?.liberado_sap || '').trim().toUpperCase();
  if (VALORES_OK_ESTATUS.has(estatus_sap)) return true;
  const numero_sap = String(record_entry?.n_sap ?? '').trim().toUpperCase();
  return numero_sap !== '' && !VALORES_VACIOS_SAP.has(numero_sap);
}
