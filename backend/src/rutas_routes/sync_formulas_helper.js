/**
 * En esta parte desarrollé: ==============================================================================
 * PROPIEDAD INTELECTUAL Y FIRMA DIGITAL
 * CREADOR DEL PROGRAMA: Ing. José Eduardo Ureño Flores
 * SISTEMA: QUAS Lab — Control Estadístico y Calidad de Procesos Cerveceros
 * Queda prohibida la remoción o alteración de esta firma sin la clave autorizada.
 * ==============================================================================
 *
 * sync_formulas_helper.js
 * Catálogo Target EMO por marca (Módulo 3) y cálculo de campos derivados en sincronización Excel.
 * Desarrollado por: Ing. José Eduardo Ureño Flores
 */

import { normalize_brand_key } from '../scripts_herramientas/firestore_uploader_helper.js';
import { parsear_numero_seguro } from '../utilidades_utils/numeric_parser.js';

/** Target EMO oficial por marca (idéntico a ObtenerTargetEMOMarca en Módulo 3) */
export const TARGET_EMO_POR_MARCA = {
  CORONA: 11.3,
  'CORONA E': 11.3,
  VICTORIA: 10.0,
  MODELO: 10.9,
  BARRILITO: 7.8,
  'CORONA LIGHT': 8.0,
  'BUD LIGHT': 8.55,
  'MICHELOB ULTRA': 7.4,
  BUDWEISER: 11.0,
  PACIFICO: 10.6,
  'PACIFICO LIGHT': 7.0,
  'COR GOLDEN LIGHT': 8.9,
  ESTRELLA: 10.7,
  'NEGRA MODELO': 13.0,
  'MODELO PM': 11.0,
  'FLYING FISH': 9.46,
  'CHOCOLATE NEGRA': 11.39,
  'PACIFICO SUAVE': 8.0,
  'SAL LIMON': 11.7,
  'BASE PIÑA': 6.925,
  'MANGO CHAMOY': 6.95,
  'VICKY CHAMOY': 6.95,
  TAJIN: 10.0
};

/**
 * Calcula ABS 430, EBC, alcohol volumen y proyecciones GOB sin referencias circulares.
 * @param {Object} payload_data - Datos recibidos desde Excel
 * @param {string} [pestania_default='CORONA'] - Hoja de origen
 * @returns {Object} Datos enriquecidos con campos derivados
 */
export function calcular_campos_derivados_quas(payload_data, pestania_default = 'CORONA') {
  const calculated = { ...payload_data };
  const marca_norm = normalize_brand_key(calculated.marca || pestania_default || 'CORONA');
  calculated.marca = marca_norm;

  if (calculated.color !== undefined && calculated.color !== null) {
    const color_numerico = parsear_numero_seguro(calculated.color);
    if (color_numerico !== null && color_numerico > 0) {
      if (calculated.abs_430 === undefined || calculated.abs_430 === null) {
        calculated.abs_430 = Number((color_numerico / 12.7).toFixed(4));
      }
      if (calculated.ebc === undefined || calculated.ebc === null) {
        calculated.ebc = Number((color_numerico * 1.97).toFixed(3));
      }
    }
  }

  if (calculated.turbiedad !== undefined && calculated.turbiedad !== null) {
    const turbiedad_numerica = parsear_numero_seguro(calculated.turbiedad);
    if (turbiedad_numerica !== null && turbiedad_numerica > 0 && (calculated.ebc_turb === undefined || calculated.ebc_turb === null)) {
      calculated.ebc_turb = Number((turbiedad_numerica / 40).toFixed(3));
    }
  }

  if (calculated.alcohol_peso !== undefined && calculated.alcohol_peso !== null) {
    const alcohol_peso_num = parsear_numero_seguro(calculated.alcohol_peso);
    if (alcohol_peso_num !== null && alcohol_peso_num > 0 && (calculated.alcohol_volumen === undefined || calculated.alcohol_volumen === null)) {
      calculated.alcohol_volumen = Number((alcohol_peso_num * 1.25).toFixed(2));
    }
  }

  if (calculated.emo !== undefined && calculated.emo !== null) {
    const extracto_original = parsear_numero_seguro(calculated.emo);
    const emo_dilucion = parsear_numero_seguro(calculated.emo_dil);
    const target_emo = (emo_dilucion !== null && emo_dilucion > 0)
      ? emo_dilucion
      : (TARGET_EMO_POR_MARCA[marca_norm] || 11.3);

    if (extracto_original !== null && extracto_original > 0 && target_emo > 0) {
      const fd = Number((extracto_original / target_emo).toFixed(3));
      calculated.fd = fd;
      if (calculated.emo_dil === undefined || calculated.emo_dil === null) {
        calculated.emo_dil = target_emo;
      }
      // Usar parser estricto para evitar que parseFloat("-0,6") produzca -0 y corrompa ea_gob a 0.
      const ea_numerico = parsear_numero_seguro(calculated.extracto_aparente);
      if (ea_numerico !== null) {
        calculated.ea_gob = Number((ea_numerico / fd).toFixed(3));
      }
      const ph_numerico = parsear_numero_seguro(calculated.ph);
      if (ph_numerico !== null && (calculated.ph_gob === undefined || calculated.ph_gob === null)) {
        calculated.ph_gob = Number(ph_numerico.toFixed(2));
      }
      const color_gob_num = parsear_numero_seguro(calculated.color);
      if (color_gob_num !== null) {
        calculated.color_gob = Number((color_gob_num / fd).toFixed(3));
      }
      const ap_gob_num = parsear_numero_seguro(calculated.alcohol_peso);
      if (ap_gob_num !== null) {
        calculated.ap_gob = Number((ap_gob_num / fd).toFixed(3));
      }
      const av_gob_num = parsear_numero_seguro(calculated.alcohol_volumen);
      if (av_gob_num !== null) {
        calculated.av_gob = Number((av_gob_num / fd).toFixed(3));
      }
    }
  }

  return calculated;
}
