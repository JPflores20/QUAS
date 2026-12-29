/**
 * En esta parte desarrollé: ==============================================================================
 * PROPIEDAD INTELECTUAL Y FIRMA DIGITAL
 * CREADOR DEL PROGRAMA: Ing. José Eduardo Ureño Flores
 * SISTEMA: QUAS Lab — Control Estadístico y Calidad de Procesos Cerveceros
 * Queda prohibida la remoción o alteración de esta firma sin la clave autorizada.
 * ==============================================================================
 *
 * quality_semaphorization.js
 * Motor Central de Semaforización Dinámica de Alto Contraste (WCAG AA/AAA)
 * sincronizado al 100% con la matriz de 5 valores de los Módulos 1, 2 y 3.
 *
 * Desarrollado por: Ing. José Eduardo Ureño Flores
 */

import { parsear_numero_seguro } from '../nucleo_core/numeric_parser.js';

export {
  extract_header_limits,
  build_spec_from_header_limits,
  build_workbook_header_limits_cache,
  map_column_to_spec_key
} from './header_limits_parser.js';

export {
  PTS_MASTER_CATALOG,
  normalize_process_key,
  normalize_brand_key,
  get_brand_specifications_master,
  get_active_parameter_specification
} from './quality_brand_normalizer.js';

export const SEMAPHORE_HIGH_CONTRAST_COLORS = {
  green: { bg: 'rgba(16, 185, 129, 0.15)', text: '#10b981', border: 'rgba(16, 185, 129, 0.3)' },
  yellow: { bg: 'rgba(245, 158, 11, 0.15)', text: '#f59e0b', border: 'rgba(245, 158, 11, 0.35)' },
  red: { bg: 'rgba(239, 68, 68, 0.15)', text: '#ef4444', border: 'rgba(239, 68, 68, 0.3)' }
};

const ZERO_EXCLUDED_UNITS = new Set([
  '°P', '% v/v', '% p/p', '°ASBC', 'EBC', 'pH', 'IBU', '%', 'vol', 'UH', 'ppb', 'mL'
]);

/**
 * Evalúa un valor numérico frente a una especificación PTS y devuelve su semáforo WCAG.
 * @param {number|string|null} value - Valor analítico medido
 * @param {Object} spec - Especificación de tolerancias PTS
 * @returns {Object} Resultado visual y diagnóstico del semáforo
 */
export function evaluate_value_semaphorization(value, spec) {
  if (value === null || value === undefined || value === '' || value === '-' || value === '—' || value === 'NA' || value === 'N/A') {
    return { status: 'neutral', className: 'cell_neutral', color: 'inherit', bg: 'transparent', label: 'Sin Dato / Vacío', is_blank: true };
  }

  const numeric_value = parsear_numero_seguro(value);
  if (numeric_value === null) {
    return { status: 'neutral', className: 'cell_neutral', color: 'inherit', bg: 'transparent', label: 'No Numérico', is_blank: true };
  }

  if (numeric_value === 0 && spec && ZERO_EXCLUDED_UNITS.has(spec.unit)) {
    return { status: 'neutral', className: 'cell_neutral', color: 'inherit', bg: 'transparent', label: 'Cero (No evaluado)', is_blank: true };
  }

  if (!spec || spec.min === undefined || spec.max === undefined) {
    return { status: 'neutral', className: 'cell_neutral', color: 'inherit', bg: 'transparent', label: 'Sin Especificación', is_blank: false };
  }

  const lower_limit = Number(spec.min);
  const upper_limit = Number(spec.max);
  const palette = SEMAPHORE_HIGH_CONTRAST_COLORS;

  // Caso especial unidireccional superior (Turbiedad UH/EBC, Oxígeno ppb, Aire mL)
  const is_unidirectional = Boolean(spec.unidirectional) || (lower_limit === 0 && spec.has_5_val && Number(spec.yellow_min_inf) <= -900000 && Number(spec.yellow_max_sup) > upper_limit);
  if (is_unidirectional) {
    if (numeric_value < 0) {
      return { status: 'red', className: 'cell_out_of_range', color: palette.red.text, bg: palette.red.bg, label: 'Fuera de Rango (Rechazo)', is_blank: false };
    }
    if (numeric_value <= upper_limit) {
      return { status: 'green', className: 'cell_in_range', color: palette.green.text, bg: palette.green.bg, label: 'Dentro de Norma (Óptimo)', is_blank: false };
    }
    if (spec.yellow_max_sup != null && numeric_value < Number(spec.yellow_max_sup)) {
      return { status: 'yellow', className: 'cell_near_limit', color: palette.yellow.text, bg: palette.yellow.bg, label: 'Zona de Advertencia (Alerta)', is_blank: false };
    }
    return { status: 'red', className: 'cell_out_of_range', color: palette.red.text, bg: palette.red.bg, label: 'Fuera de Rango (Rechazo)', is_blank: false };
  }

  // 1. VERDE [LIE, LSE] evaluado SIEMPRE ANTES que AMARILLO (regla exacta Módulo 3)
  if (numeric_value >= lower_limit && numeric_value <= upper_limit) {
    return { status: 'green', className: 'cell_in_range', color: palette.green.text, bg: palette.green.bg, label: 'Dentro de Norma (Óptimo)', is_blank: false };
  }

  // 2. AMARILLO: matriz de 5 valores sin brechas entre RL..LIE y LSE..RS
  if (spec.has_5_val) {
    const has_low_yellow = spec.yellow_min_inf !== undefined && Number(spec.yellow_min_inf) > -900000;
    const has_high_yellow = spec.yellow_max_sup !== undefined && Number(spec.yellow_max_sup) > -900000 && Number(spec.yellow_max_sup) > upper_limit;
    if (has_low_yellow && numeric_value > Number(spec.yellow_min_inf) && numeric_value < lower_limit) {
      return { status: 'yellow', className: 'cell_near_limit', color: palette.yellow.text, bg: palette.yellow.bg, label: 'Zona de Advertencia (Alerta)', is_blank: false };
    }
    if (has_high_yellow && numeric_value > upper_limit && numeric_value < Number(spec.yellow_max_sup)) {
      return { status: 'yellow', className: 'cell_near_limit', color: palette.yellow.text, bg: palette.yellow.bg, label: 'Zona de Advertencia (Alerta)', is_blank: false };
    }
  } else {
    const tolerance_delta = (upper_limit - lower_limit) * 0.1;
    if ((numeric_value >= lower_limit - tolerance_delta && numeric_value < lower_limit) || (numeric_value > upper_limit && numeric_value <= upper_limit + tolerance_delta)) {
      return { status: 'yellow', className: 'cell_near_limit', color: palette.yellow.text, bg: palette.yellow.bg, label: 'Tolerancia / Alerta', is_blank: false };
    }
  }

  // 3. ROJO: fuera de especificación / rechazo
  return { status: 'red', className: 'cell_out_of_range', color: palette.red.text, bg: palette.red.bg, label: 'Fuera de Rango (Rechazo)', is_blank: false };
}
