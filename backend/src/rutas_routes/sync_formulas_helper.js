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
    const c = parseFloat(calculated.color);
    if (!isNaN(c) && c > 0) {
      if (calculated.abs_430 === undefined || calculated.abs_430 === null) {
        calculated.abs_430 = Number((c / 12.7).toFixed(4));
      }
      if (calculated.ebc === undefined || calculated.ebc === null) {
        calculated.ebc = Number((c * 1.97).toFixed(3));
      }
    }
  }

  if (calculated.turbiedad !== undefined && calculated.turbiedad !== null) {
    const t = parseFloat(calculated.turbiedad);
    if (!isNaN(t) && t > 0 && (calculated.ebc_turb === undefined || calculated.ebc_turb === null)) {
      calculated.ebc_turb = Number((t / 40).toFixed(3));
    }
  }

  if (calculated.alcohol_peso !== undefined && calculated.alcohol_peso !== null) {
    const ap = parseFloat(calculated.alcohol_peso);
    if (!isNaN(ap) && ap > 0 && (calculated.alcohol_volumen === undefined || calculated.alcohol_volumen === null)) {
      calculated.alcohol_volumen = Number((ap * 1.25).toFixed(2));
    }
  }

  if (calculated.emo !== undefined && calculated.emo !== null) {
    const emo = parseFloat(calculated.emo);
    const emo_dil_num = parseFloat(calculated.emo_dil);
    const target_emo = (!isNaN(emo_dil_num) && emo_dil_num > 0)
      ? emo_dil_num
      : (TARGET_EMO_POR_MARCA[marca_norm] || 11.3);

    if (!isNaN(emo) && emo > 0 && target_emo > 0) {
      const fd = Number((emo / target_emo).toFixed(3));
      calculated.fd = fd;
      if (calculated.emo_dil === undefined || calculated.emo_dil === null) {
        calculated.emo_dil = target_emo;
      }
      if (calculated.extracto_aparente !== undefined && calculated.extracto_aparente !== null && !isNaN(parseFloat(calculated.extracto_aparente))) {
        calculated.ea_gob = Number((parseFloat(calculated.extracto_aparente) / fd).toFixed(3));
      }
      if (calculated.ph !== undefined && calculated.ph !== null && !isNaN(parseFloat(calculated.ph)) && (calculated.ph_gob === undefined || calculated.ph_gob === null)) {
        calculated.ph_gob = Number(parseFloat(calculated.ph).toFixed(2));
      }
      if (calculated.color !== undefined && calculated.color !== null && !isNaN(parseFloat(calculated.color))) {
        calculated.color_gob = Number((parseFloat(calculated.color) / fd).toFixed(3));
      }
      if (calculated.alcohol_peso !== undefined && calculated.alcohol_peso !== null && !isNaN(parseFloat(calculated.alcohol_peso))) {
        calculated.ap_gob = Number((parseFloat(calculated.alcohol_peso) / fd).toFixed(3));
      }
      if (calculated.alcohol_volumen !== undefined && calculated.alcohol_volumen !== null && !isNaN(parseFloat(calculated.alcohol_volumen))) {
        calculated.av_gob = Number((parseFloat(calculated.alcohol_volumen) / fd).toFixed(3));
      }
    }
  }

  return calculated;
}
