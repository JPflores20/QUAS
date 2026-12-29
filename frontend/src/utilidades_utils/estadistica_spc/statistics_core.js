/**
 * En esta parte desarrollé: ==============================================================================
 * PROPIEDAD INTELECTUAL Y FIRMA DIGITAL
 * CREADOR DEL PROGRAMA: Ing. José Eduardo Ureño Flores
 * SISTEMA: QUAS Lab — Control Estadístico y Calidad de Procesos Cerveceros
 * 
 * statistics_core.js
 * Funciones fundamentales de estadística descriptiva: media, desviación estándar, varianza.
 * Cumple con estándar snake_case y límite estricto de menos de 200 líneas.
 * ==============================================================================
 */

/**
 * Extrae únicamente valores numéricos finitos evitando que nulls se sumen como 0.
 * @param {Array} valores_datos
 * @returns {number[]}
 */
function filtrar_valores_finitos(valores_datos) {
  if (!Array.isArray(valores_datos)) return [];
  return valores_datos.filter((valor_actual) => typeof valor_actual === 'number' && Number.isFinite(valor_actual));
}

/**
 * Calcula la media aritmética exacta de un vector de datos.
 * @param {number[]} valores_datos - Vector de valores numéricos
 * @returns {number} Media aritmética
 */
export function calculate_mean(valores_datos) {
  const valores_finitos = filtrar_valores_finitos(valores_datos);
  if (valores_finitos.length === 0) return 0;
  const suma_total = valores_finitos.reduce((acumulador, valor_actual) => acumulador + valor_actual, 0);
  return suma_total / valores_finitos.length;
}

/**
 * Calcula la desviación estándar muestral (s con n - 1 grados de libertad).
 * @param {number[]} valores_datos - Vector de valores numéricos
 * @param {number} [valor_media] - Media pre-calculada
 * @returns {number} Desviación estándar muestral
 */
export function calculate_std_dev(valores_datos, valor_media) {
  const valores_finitos = filtrar_valores_finitos(valores_datos);
  if (valores_finitos.length < 2) return 0;
  const media_mu = (typeof valor_media === 'number' && Number.isFinite(valor_media)) ? valor_media : calculate_mean(valores_finitos);
  const suma_cuadrados = valores_finitos.reduce((acumulador, valor_actual) => acumulador + Math.pow(valor_actual - media_mu, 2), 0);
  return Math.sqrt(suma_cuadrados / (valores_finitos.length - 1));
}

/**
 * Calcula la desviación estándar poblacional (sigma con divisor n).
 * @param {number[]} valores_datos - Vector numérico
 * @param {number} [valor_media] - Media pre-calculada
 * @returns {number} Desviación poblacional
 */
export function calculate_population_std_dev(valores_datos, valor_media) {
  const valores_finitos = filtrar_valores_finitos(valores_datos);
  if (valores_finitos.length === 0) return 0;
  const media_mu = (typeof valor_media === 'number' && Number.isFinite(valor_media)) ? valor_media : calculate_mean(valores_finitos);
  const suma_cuadrados = valores_finitos.reduce((acumulador, valor_actual) => acumulador + Math.pow(valor_actual - media_mu, 2), 0);
  return Math.sqrt(suma_cuadrados / valores_finitos.length);
}

/**
 * Calcula la varianza muestral (s²).
 * @param {number[]} valores_datos - Vector numérico
 * @param {number} [valor_media] - Media pre-calculada
 * @returns {number} Varianza
 */
export function calculate_variance(valores_datos, valor_media) {
  const desviacion_s = calculate_std_dev(valores_datos, valor_media);
  return desviacion_s * desviacion_s;
}

/**
 * Calcula el Error Estándar de la Media (SE = s / sqrt(n)).
 * @param {number[]} valores_datos - Vector numérico
 * @param {number} [valor_desviacion] - Desviación estándar
 * @returns {number} Error estándar
 */
export function calculate_standard_error(valores_datos, valor_desviacion) {
  if (!valores_datos || valores_datos.length === 0) return 0;
  const desviacion_s = valor_desviacion ?? calculate_std_dev(valores_datos);
  return desviacion_s / Math.sqrt(valores_datos.length);
}

/**
 * Calcula el Intervalo de Confianza al 95% para la media: [mu - 1.96*SE, mu + 1.96*SE].
 * @param {number} valor_media - Media aritmética
 * @param {number} error_estandar - Error estándar de la media
 * @returns {{lower: number, upper: number}} Límites del intervalo
 */
export function calculate_confidence_interval_95(valor_media, error_estandar) {
  const margen_error = 1.96 * error_estandar;
  return {
    lower: valor_media - margen_error,
    upper: valor_media + margen_error
  };
}
