/**
 * En esta parte desarrollé: ==============================================================================
 * PROPIEDAD INTELECTUAL Y FIRMA DIGITAL
 * CREADOR DEL PROGRAMA: Ing. José Eduardo Ureño Flores
 * SISTEMA: QUAS Lab — Control Estadístico y Calidad de Procesos Cerveceros
 * Queda prohibida la remoción o alteración de esta firma sin la clave autorizada.
 * ==============================================================================
 * 
 * home_data_extractor.js
 * Extracción, mapeo y sanitización analítica de parámetros fisicoquímicos en laboratorio Cervecero.
 * Desarrollado por: Ing. José Eduardo Ureño Flores
 */

import {
  FERMENTACIONES_SPECIFICATIONS,
  GOB_FINISHED_SPECIFICATIONS
} from '../../utilidades_utils/especificaciones_pts/constants.js';
import { calculate_rdf } from '../../utilidades_utils/estadistica_spc/analytical_formulas.js';
import { normalize_process_key, normalize_brand_key } from '../../utilidades_utils/especificaciones_pts/quality_semaphorization.js';
import { sanitizar_valor_fisico_parametro } from '../../utilidades_utils/especificaciones_pts/value_sanitizer.js';
import { parsear_numero_seguro } from '../../utilidades_utils/nucleo_core/numeric_parser.js';

/** Retorna el primer valor no nulo ni cadena vacía para evitar que "" bloquee respaldos con ??. */
function obtener_primer_presente(...candidatos) {
  return candidatos.find((candidato) => candidato !== null && candidato !== undefined && candidato !== '');
}

/**
 * Obtiene el contexto activo de especificaciones según marca, etapa e indicador
 * @param {Array<string>} active_indicator_keys
 * @returns {Object} Contexto con custom_key, stage, brand_key, parameter_key, brand_filter
 */
export function get_active_spec_context(active_indicator_keys = ['extracto_aparente']) {
  const elemento_marca = document.getElementById('filter_marca');
  const elemento_etapa = document.getElementById('filter_etapa');
  const elemento_proceso = document.getElementById('filter_proceso');
  const clave_parametro = active_indicator_keys[0] || 'extracto_aparente';
  const filtro_marca = elemento_marca?.value || 'Todas';
  const clave_marca = normalize_brand_key((filtro_marca !== 'Todas' && filtro_marca) ? filtro_marca : 'CORONA');
  const etapa_val = elemento_etapa?.value;
  const proceso_val = elemento_proceso?.value || 'fermentaciones';
  const proc = normalize_process_key(etapa_val === 'gob' ? 'integrado' : proceso_val);
  const etapa_proceso = (etapa_val && etapa_val !== 'Todas') ? etapa_val : proc;
  const clave_personalizada = `${proc}_${clave_marca}_${clave_parametro}`;
  return {
    custom_key: clave_personalizada,
    stage: etapa_proceso,
    proc,
    brand_key: clave_marca,
    parameter_key: clave_parametro,
    brand_filter: filtro_marca
  };
}

/**
 * Obtiene la unidad física de medida para un parámetro analítico
 * @param {string} clave_parametro
 * @returns {string} Unidad física (°P, pH, °ASBC, % v/v, etc.)
 */
const PARAM_UNITS = {
  extracto_aparente: '°P', extracto_real: '°P', er: '°P', ph: 'pH', color: '°ASBC', alcohol_volumen: '% v/v',
  alcohol_peso: '% p/p', emo: '°P', rdf: '%', sg: 'SG', fr: '°P', co2: '% v/v', turbidez: 'UH',
  turbiedad: 'UH', o2: 'ppb', aire: 'mL'
};

export function get_parameter_unit(clave_parametro) {
  return PARAM_UNITS[clave_parametro] || 'unidades';
}

const PARAM_NAMES = {
  extracto_aparente: 'Extracto Aparente', extracto_real: 'Extracto Real (ER)', er: 'Extracto Real (ER)',
  ph: 'pH', color: 'Color', alcohol_volumen: 'Alcohol Volumen', alcohol_peso: 'Alcohol Peso',
  emo: 'E.M.O', rdf: 'Atenuación Real (RDF)', sg: 'SG (Gravedad Específica)', fr: 'FR', co2: 'CO2 (% v/v)',
  turbidez: 'Turbiedad', turbiedad: 'Turbiedad', o2: 'Oxígeno Disuelto (O2)', aire: 'Aire en Envase'
};

export function format_param_name(clave_parametro) {
  return PARAM_NAMES[clave_parametro] || clave_parametro;
}

/**
 * Extrae y sanitiza el valor numérico analítico de un registro cervecero
 * @param {Object} registro
 * @param {string} clave_parametro
 * @param {string} etapa_proceso
 * @returns {number|null} Valor numérico sanitizado o null
 */
export function extract_raw_value(registro, clave_parametro, etapa_proceso = 'fermentacion') {
  if (!registro) return null;
  let valor_extraido = null;

  if (etapa_proceso === 'gob' || etapa_proceso === 'integrado') {
    if (clave_parametro === 'extracto_aparente') {
      valor_extraido = obtener_primer_presente(registro.ea_gob, registro.ea_proy, registro.ea, registro.extracto_aparente);
      if (valor_extraido == null) {
        const coincidencia = Object.entries(registro).find(([llave, val]) => (llave.startsWith('e_a') || llave.includes('extracto')) && val != null && val !== '');
        if (coincidencia) valor_extraido = coincidencia[1];
      }
    } else if (clave_parametro === 'ph') {
      valor_extraido = registro.ph_gob ?? registro.ph;
    } else if (clave_parametro === 'color') {
      valor_extraido = registro.color_gob ?? registro.col_proy ?? registro.color ?? registro.ebc;
    } else if (clave_parametro === 'alcohol_volumen') {
      valor_extraido = registro.av_gob ?? registro.av_proy ?? registro.av ?? registro.alcohol_volumen;
      if (valor_extraido == null) {
        const coincidencia = Object.entries(registro).find(([llave, val]) => (llave.startsWith('alcohol_vol') || llave.startsWith('av_')) && val != null && val !== '');
        if (coincidencia) valor_extraido = coincidencia[1];
      }
    } else if (clave_parametro === 'alcohol_peso') {
      valor_extraido = registro.ap_gob ?? registro.ap ?? registro.aw ?? registro.alcohol_peso;
      if (valor_extraido == null) {
        const coincidencia = Object.entries(registro).find(([llave, val]) => (llave.startsWith('alcohol_peso') || llave.startsWith('ap_')) && val != null && val !== '');
        if (coincidencia) valor_extraido = coincidencia[1];
      }
    } else if (clave_parametro === 'emo') {
      valor_extraido = registro.emo_gob ?? registro.emo_dil ?? registro.emo;
      if (valor_extraido == null) {
        const coincidencia = Object.entries(registro).find(([llave, val]) => (llave.startsWith('e_m_o') || llave.startsWith('emo')) && val != null && val !== '');
        if (coincidencia) valor_extraido = coincidencia[1];
      }
    } else if (clave_parametro === 'rdf') {
      valor_extraido = registro.rdf;
    } else if (clave_parametro === 'extracto_real' || clave_parametro === 'er') {
      valor_extraido = registro.er ?? registro.extracto_real;
    } else if (clave_parametro === 'turbidez' || clave_parametro === 'turbiedad') {
      valor_extraido = registro.turbidez ?? registro.turbiedad;
    } else if (clave_parametro === 'o2' || clave_parametro === 'oxigeno') {
      valor_extraido = registro.o2 ?? registro.oxigeno;
    } else {
      valor_extraido = registro[clave_parametro];
    }
  } else {
    if (clave_parametro === 'extracto_aparente') {
      valor_extraido = obtener_primer_presente(registro.ea, registro.extracto_aparente);
      if (valor_extraido == null) {
        const coincidencia = Object.entries(registro).find(([llave, val]) => (llave.startsWith('e_a') || llave.includes('extracto')) && val != null && val !== '');
        if (coincidencia) valor_extraido = coincidencia[1];
      }
    } else if (clave_parametro === 'ph') {
      valor_extraido = registro.ph;
    } else if (clave_parametro === 'color') {
      valor_extraido = registro.color ?? registro.ebc;
    } else if (clave_parametro === 'alcohol_volumen') {
      valor_extraido = registro.av ?? registro.alcohol_volumen;
      if (valor_extraido == null) {
        const coincidencia = Object.entries(registro).find(([llave, val]) => (llave.startsWith('alcohol_vol') || llave.startsWith('av_')) && val != null && val !== '');
        if (coincidencia) valor_extraido = coincidencia[1];
      }
    } else if (clave_parametro === 'alcohol_peso') {
      valor_extraido = registro.aw ?? registro.ap ?? registro.alcohol_peso;
      if (valor_extraido == null) {
        const coincidencia = Object.entries(registro).find(([llave, val]) => (llave.startsWith('alcohol_peso') || llave.startsWith('ap_')) && val != null && val !== '');
        if (coincidencia) valor_extraido = coincidencia[1];
      }
    } else if (clave_parametro === 'emo') {
      valor_extraido = registro.emo;
      if (valor_extraido == null) {
        const coincidencia = Object.entries(registro).find(([llave, val]) => (llave.startsWith('e_m_o') || llave.startsWith('emo')) && val != null && val !== '');
        if (coincidencia) valor_extraido = coincidencia[1];
      }
    } else if (clave_parametro === 'rdf') {
      valor_extraido = registro.rdf;
    } else if (clave_parametro === 'extracto_real' || clave_parametro === 'er') {
      valor_extraido = registro.er ?? registro.extracto_real;
    } else if (clave_parametro === 'turbidez' || clave_parametro === 'turbiedad') {
      valor_extraido = registro.turbidez ?? registro.turbiedad;
    } else if (clave_parametro === 'o2' || clave_parametro === 'oxigeno') {
      valor_extraido = registro.o2 ?? registro.oxigeno;
    } else {
      valor_extraido = registro[clave_parametro];
    }
  }

  // Cálculo estequiométrico de RDF si no se encuentra capturado
  if (clave_parametro === 'rdf' && (valor_extraido === null || valor_extraido === undefined || valor_extraido === '' || Number(valor_extraido) === 0)) {
    const raw_emo = (etapa_proceso === 'gob') ? (registro.emo_gob ?? registro.emo) : registro.emo;
    const raw_ea = (etapa_proceso === 'gob')
      ? obtener_primer_presente(registro.ea_gob, registro.ea_proy, registro.ea, registro.extracto_aparente)
      : obtener_primer_presente(registro.ea, registro.extracto_aparente);
    let emo_normalizado = parsear_numero_seguro(raw_emo);
    let ea_normalizado = parsear_numero_seguro(raw_ea);
    if (emo_normalizado !== null && ea_normalizado !== null) {
      if (emo_normalizado > 50) emo_normalizado = emo_normalizado / 10;
      if (ea_normalizado > 25) ea_normalizado = ea_normalizado / 10;
      const rdf_calculado = calculate_rdf(emo_normalizado, ea_normalizado);
      if (rdf_calculado > 0) valor_extraido = rdf_calculado;
    }
  }

  const numero_final = parsear_numero_seguro(valor_extraido);
  if (numero_final === null) return null;
  return sanitizar_valor_fisico_parametro(clave_parametro, numero_final);
}
