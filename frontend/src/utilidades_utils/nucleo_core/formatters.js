/**
 * En esta parte desarrollé: ==============================================================================
 * PROPIEDAD INTELECTUAL Y FIRMA DIGITAL
 * CREADOR DEL PROGRAMA: Ing. José Eduardo Ureño Flores
 * SISTEMA: QUAS Lab — Control Estadístico y Calidad de Procesos Cerveceros
 * Queda prohibida la remoción o alteración de esta firma sin la clave autorizada.
 * ==============================================================================
 * 
 * formatters.js
 * Funciones de formateo para números, fechas y valores de la app
 * Creado y desarrollado por: Ing. José Eduardo Ureño Flores
 */

/**
 * Formatea un número con la cantidad de decimales especificada
 * @param {number} numeric_value - Valor a formatear
 * @param {number} [decimal_places=2] - Cantidad de decimales
 * @returns {string} Valor formateado
 */
export function format_number(numeric_value, decimal_places = 2) {
  if (numeric_value === null || numeric_value === undefined || numeric_value === '' || isNaN(numeric_value)) {
    return '';
  }
  return Number(numeric_value).toFixed(decimal_places);
}

/**
 * Normaliza el turno exclusivamente a 1, 2 o 3
 * @param {any} turno_val - Valor crudo del turno
 * @returns {string} '1', '2' o '3'
 */
export function format_turno(turno_val) {
  const str = String(turno_val || '').trim();
  if (str === '1' || str === '1.0') return '1';
  if (str === '2' || str === '2.0') return '2';
  if (str === '3' || str === '3.0') return '3';
  return '1';
}


/**
 * Formatea una fecha a formato local (dd/mm/yyyy)
 * @param {Date|string|Object} date_value - Fecha a formatear
 * @returns {string} Fecha formateada
 */
export function format_date(date_value) {
  if (!date_value) return '—';

  let date_object;

  /* Manejar Timestamp de Firestore */
  if (date_value.toDate) {
    date_object = date_value.toDate();
  } else if (typeof date_value === 'string') {
    date_object = new Date(date_value);
  } else {
    date_object = new Date(date_value);
  }

  if (isNaN(date_object.getTime())) return '—';

  return date_object.toLocaleDateString('es-MX', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric'
  });
}

/**
 * Formatea un porcentaje
 * @param {number} percentage_value - Valor del porcentaje
 * @param {number} [decimal_places=2] - Decimales
 * @returns {string} Porcentaje formateado
 */
export function format_percentage(percentage_value, decimal_places = 2) {
  if (percentage_value === null || percentage_value === undefined) return '—';
  return `${Number(percentage_value).toFixed(decimal_places)}%`;
}

/**
 * Determina la clase CSS según si un valor está dentro del rango
 * @param {number} value - Valor a evaluar
 * @param {number} range_min - Límite inferior
 * @param {number} range_max - Límite superior
 * @param {number} [tolerance=0.1] - Tolerancia para "cerca del límite"
 * @returns {string} Clase CSS: cell_in_range, cell_out_of_range, cell_near_limit
 */
export function get_range_class(value, range_min, range_max, tolerance = 0.1) {
  if (value === null || value === undefined || isNaN(value)) return '';

  const range_width = range_max - range_min;
  const tolerance_value = range_width * tolerance;

  if (value < range_min || value > range_max) {
    return 'cell_out_of_range';
  }

  if (value <= range_min + tolerance_value || value >= range_max - tolerance_value) {
    return 'cell_near_limit';
  }

  return 'cell_in_range';
}

/**
 * Obtiene la etiqueta de salud del proceso según Cpk
 * @param {number} cpk_value - Valor de Cpk
 * @returns {Object} { label, css_class }
 */
export function get_health_label(cpk_value) {
  if (cpk_value >= 1.33) {
    return { label: 'EXCELENTE', css_class: 'health_excellent' };
  }
  if (cpk_value >= 1.0) {
    return { label: 'BUENO', css_class: 'health_good' };
  }
  if (cpk_value >= 0.67) {
    return { label: 'REGULAR', css_class: 'health_regular' };
  }
  return { label: 'DEFICIENTE', css_class: 'health_poor' };
}

/**
 * Obtiene la clase CSS del indicador de capacidad
 * @param {number} capability_value - Valor Cp/Cpk/Pp/Ppk
 * @returns {string} Clase CSS del indicador
 */
export function get_capability_indicator_class(capability_value) {
  if (capability_value >= 1.33) return 'indicator_good';
  if (capability_value >= 1.0) return 'indicator_warning';
  return 'indicator_bad';
}
