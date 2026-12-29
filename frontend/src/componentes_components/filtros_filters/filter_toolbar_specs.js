/**
 * En esta parte desarrollé: ==============================================================================
 * PROPIEDAD INTELECTUAL Y FIRMA DIGITAL
 * CREADOR DEL PROGRAMA: Ing. José Eduardo Ureño Flores
 * SISTEMA: QUAS Lab — Control Estadístico y Calidad de Procesos Cerveceros
 * Queda prohibida la remoción o alteración de esta firma sin la clave autorizada.
 * ==============================================================================
 * 
 * filter_toolbar_specs.js
 * Validaciones analíticas y normalización de fechas para filtros.
 * Desarrollado por: Ing. José Eduardo Ureño Flores
 */

import { BEER_BRANDS_SPECIFICATIONS } from '../../utilidades_utils/especificaciones_pts/constants.js';
import { get_brand_specifications_master } from '../../utilidades_utils/especificaciones_pts/quality_brand_normalizer.js';
import { parsear_numero_seguro } from '../../utilidades_utils/nucleo_core/numeric_parser.js';

/**
 * Valida que año, mes y día formen una fecha calendario real dentro del rango operativo.
 * En esta parte descarté años imposibles (ej. 2255, 2029, 1899) para bajarlos al final de la tabla.
 * @param {number} anio
 * @param {number} mes
 * @param {number} dia
 * @returns {string} Fecha YYYY-MM-DD válida o '' si es inválida
 */
function validar_fecha_iso_real(anio, mes, dia) {
  const anio_max = Math.max(2027, new Date().getFullYear() + 1);
  if (!Number.isInteger(anio) || !Number.isInteger(mes) || !Number.isInteger(dia)) return '';
  if (anio < 2000 || anio > anio_max || mes < 1 || mes > 12 || dia < 1 || dia > 31) return '';
  const fecha_utc = new Date(Date.UTC(anio, mes - 1, dia));
  if (fecha_utc.getUTCFullYear() !== anio || fecha_utc.getUTCMonth() !== mes - 1 || fecha_utc.getUTCDate() !== dia) return '';
  return `${anio}-${String(mes).padStart(2, '0')}-${String(dia).padStart(2, '0')}`;
}

/**
 * Normaliza fechas provenientes de Excel o Date a formato YYYY-MM-DD.
 * Retorna '' para textos corruptos, letras o años fuera de rango para que queden al final.
 * @param {string|Date} date_value - Valor crudo de fecha
 * @returns {string} Fecha estandarizada YYYY-MM-DD o ''
 */
export function normalize_filter_date(date_value) {
  if (!date_value) return '';
  if (date_value instanceof Date) {
    if (isNaN(date_value.getTime())) return '';
    return validar_fecha_iso_real(date_value.getUTCFullYear(), date_value.getUTCMonth() + 1, date_value.getUTCDate());
  }
  const date_string = String(date_value).trim();
  const match_iso = date_string.match(/^(\d{4})[\/\-](\d{1,2})[\/\-](\d{1,2})(?:[\sT].*)?$/);
  if (match_iso) {
    return validar_fecha_iso_real(Number(match_iso[1]), Number(match_iso[2]), Number(match_iso[3]));
  }
  const match_latam = date_string.match(/^(\d{1,2})[\/\-](\d{1,2})[\/\-](\d{2}|\d{4})$/);
  if (match_latam) {
    const parte_uno = Number(match_latam[1]);
    const parte_dos = Number(match_latam[2]);
    const anio = match_latam[3].length === 2 ? 2000 + Number(match_latam[3]) : Number(match_latam[3]);
    const [dia, mes] = (parte_dos > 12 && parte_uno <= 12) ? [parte_dos, parte_uno] : [parte_uno, parte_dos];
    return validar_fecha_iso_real(anio, mes, dia);
  }
  return '';
}

/**
 * Verifica si algún parámetro analítico del registro está fuera de las especificaciones de marca.
 * @param {Object} record_entry - Fila con analíticas
 * @returns {boolean} True si está fuera de rango
 */
export function is_record_out_of_specification(record_entry) {
  const brand_name = (record_entry.marca || record_entry.categoria || 'CORONA').toUpperCase();
  const proc_rec = record_entry.proceso || record_entry.tipo_proceso || 'fermentaciones';
  const brand_specification = proc_rec === 'mostos'
    ? get_brand_specifications_master(brand_name, 'mostos')
    : (BEER_BRANDS_SPECIFICATIONS[brand_name] || BEER_BRANDS_SPECIFICATIONS['CORONA'] || {});

  const verify_out_of_bounds = (raw_param, spec_limits) => {
    if (!spec_limits) return false;
    const numeric_value = parsear_numero_seguro(raw_param);
    if (numeric_value === null) return false;
    return (spec_limits.min !== undefined && numeric_value < spec_limits.min) || (spec_limits.max !== undefined && numeric_value > spec_limits.max);
  };

  if (verify_out_of_bounds(record_entry.ea ?? record_entry.extracto_aparente, brand_specification.extracto_aparente)) return true;
  if (verify_out_of_bounds(record_entry.ph, brand_specification.ph)) return true;
  if (verify_out_of_bounds(record_entry.color, brand_specification.color)) return true;
  if (verify_out_of_bounds(record_entry.av ?? record_entry.alcohol_volumen, brand_specification.alcohol_volumen)) return true;
  if (verify_out_of_bounds(record_entry.ap ?? record_entry.alcohol_peso, brand_specification.alcohol_peso)) return true;
  if (verify_out_of_bounds(record_entry.emo, brand_specification.emo)) return true;
  if (verify_out_of_bounds(record_entry.fr, brand_specification.fr)) return true;
  if (verify_out_of_bounds(record_entry.rdf, brand_specification.rdf)) return true;

  return false;
}
