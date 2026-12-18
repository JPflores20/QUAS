/**
 * En esta parte desarrollé: ==============================================================================
 * PROPIEDAD INTELECTUAL Y FIRMA DIGITAL
 * CREADOR DEL PROGRAMA: Ing. José Eduardo Ureño Flores
 * SISTEMA: QUAS Lab — Control Estadístico y Calidad de Procesos Cerveceros
 * Queda prohibida la remoción o alteración de esta firma sin la clave autorizada.
 * ==============================================================================
 * 
 * statistics.js
 * Librería estadística de alta precisión para el Laboratorio de Control de Calidad.
 * Cumple con estándar snake_case y límite estricto de menos de 200 líneas.
 */

export { calculate_cp_cpk, calculate_regression, standard_normal_cdf } from './capability.js';
export {
  calculate_mean,
  calculate_std_dev,
  calculate_population_std_dev,
  calculate_variance,
  calculate_standard_error,
  calculate_confidence_interval_95
} from './statistics_core.js';
export {
  calculate_skewness,
  calculate_kurtosis,
  calculate_anderson_darling
} from './normality_tests.js';
export {
  calculate_moving_average,
  calculate_rational_subgroups
} from './rational_subgroups.js';
export {
  generate_histogram,
  calculate_axis_range
} from './histogram_generator.js';

/**
 * Calcula la mediana de una serie numérica.
 * @param {number[]} valores_datos - Vector de valores
 * @returns {number} Mediana
 */
export function calculate_median(valores_datos) {
  if (!valores_datos || valores_datos.length === 0) return 0;
  return calculate_percentile(valores_datos, 0.5);
}

/**
 * Calcula la moda estadística (valor más frecuente).
 * @param {number[]} valores_datos - Vector de valores
 * @param {number} [precision_redondeo=2] - Decimales de agrupación
 * @returns {number} Moda
 */
export function calculate_mode(valores_datos, precision_redondeo = 2) {
  if (!valores_datos || valores_datos.length === 0) return 0;
  const mapa_frecuencias = {};
  let maxima_frecuencia = 0;
  let valor_moda = valores_datos[0];

  valores_datos.forEach(valor_item => {
    const clave = Number(valor_item.toFixed(precision_redondeo));
    mapa_frecuencias[clave] = (mapa_frecuencias[clave] || 0) + 1;
    if (mapa_frecuencias[clave] > maxima_frecuencia) {
      maxima_frecuencia = mapa_frecuencias[clave];
      valor_moda = clave;
    }
  });

  return valor_moda;
}

/**
 * Calcula un percentil específico utilizando interpolación lineal estándar.
 * @param {number[]} valores_datos - Vector numérico
 * @param {number} razon_percentil - Entre 0 y 1 (ej. 0.25 para Q1, 0.75 para Q3)
 * @returns {number} Valor del percentil
 */
export function calculate_percentile(valores_datos, razon_percentil) {
  if (!valores_datos || valores_datos.length === 0) return 0;
  const ordenados = [...valores_datos].sort((val_a, val_b) => val_a - val_b);
  const posicion = (ordenados.length - 1) * razon_percentil;
  const base_entera = Math.floor(posicion);
  const residuo = posicion - base_entera;

  if (ordenados[base_entera + 1] !== undefined) {
    return ordenados[base_entera] + residuo * (ordenados[base_entera + 1] - ordenados[base_entera]);
  }
  return ordenados[base_entera];
}

/**
 * Calcula el Rango Intercuartílico (IQR = Q3 - Q1) y los cuartiles de la serie.
 * @param {number[]} valores_datos - Vector de valores
 * @returns {{q1: number, median: number, q3: number, iqr: number, min: number, max: number}}
 */
export function calculate_quartiles(valores_datos) {
  if (!valores_datos || valores_datos.length === 0) {
    return { q1: 0, median: 0, q3: 0, iqr: 0, min: 0, max: 0 };
  }
  const ordenados = [...valores_datos].sort((val_a, val_b) => val_a - val_b);
  const q1 = calculate_percentile(ordenados, 0.25);
  const median = calculate_percentile(ordenados, 0.50);
  const q3 = calculate_percentile(ordenados, 0.75);
  const iqr = q3 - q1;
  const min = ordenados[0];
  const max = ordenados[ordenados.length - 1];

  return { q1, median, q3, iqr, min, max };
}
