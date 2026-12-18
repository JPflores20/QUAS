/**
 * En esta parte desarrollé: pROPIEDAD INTELECTUAL: Ing. José Eduardo Ureño Flores
 * SISTEMA: QUAS Lab — Control Estadístico y Calidad de Procesos Cerveceros
 */

/**
 * analytical_formulas.js
 * Motor matemático de fórmulas cerveceras analíticas utilizadas en los laboratorios de calidad
 * Implementa conversiones de absorbancia, color, alcohol y grado de fermentación
 */

/**
 * Calcula la absorbancia a 430 nm (ABS 430) a partir del color
 * Fórmula institucional de cervecería: ABS 430 = Color / 12.7
 * @param {number} color_value - Valor de color
 * @returns {number} Absorbancia redondeada a 3 decimales
 */
export function calculate_abs_430(color_value) {
  if (color_value === null || color_value === undefined || isNaN(color_value)) return 0;
  return Number((Number(color_value) / 12.7).toFixed(3));
}

/**
 * Convierte unidades de color SRM/ASBC a escala EBC
 * Fórmula estándar: EBC = SRM * 1.97
 * @param {number} srm_value - Valor en escala SRM o ASBC
 * @returns {number} Color en escala EBC
 */
export function calculate_ebc_from_srm(srm_value) {
  if (srm_value === null || srm_value === undefined || isNaN(srm_value)) return 0;
  return Number((Number(srm_value) * 1.97).toFixed(2));
}

/**
 * Estima el Alcohol en Volumen (% v/v) a partir del Alcohol en Peso (% p/p)
 * Relación cervecera de densidad: Alcohol (% v/v) ≈ Alcohol (% peso) * 1.25
 * @param {number} alcohol_peso - Alcohol en porcentaje de peso
 * @returns {number} Alcohol en volumen (% v/v)
 */
export function calculate_alcohol_volume(alcohol_peso) {
  if (alcohol_peso === null || alcohol_peso === undefined || isNaN(alcohol_peso)) return 0;
  return Number((Number(alcohol_peso) * 1.25).toFixed(2));
}

/**
 * Calcula el Grado Real de Fermentación (RDF - Real Degree of Fermentation)
 * @param {number} original_extract - Extracto original del mosto (°P)
 * @param {number} apparent_extract - Extracto aparente actual (°P)
 * @returns {number} Porcentaje de atenuación real (RDF %)
 */
export function calculate_rdf(original_extract, apparent_extract) {
  const original_num = Number(original_extract);
  const apparent_num = Number(apparent_extract);
  if (!original_num || original_num <= 0 || isNaN(apparent_num)) return 0;
  const real_extract = (0.1808 * original_num) + (0.8192 * apparent_num);
  const rdf_percentage = ((original_num - real_extract) / original_num) * 100;
  return Number(rdf_percentage.toFixed(2));
}

/**
 * Evalúa si una medición está fuera del rango de especificación de calidad
 * @param {number} measured_value - Valor medido
 * @param {number} lower_limit - Límite inferior de especificación (LSL)
 * @param {number} upper_limit - Límite superior de especificación (USL)
 * @returns {boolean} true si está fuera de norma, false si es conforme
 */
export function is_out_of_specification(measured_value, lower_limit, upper_limit) {
  if (measured_value === null || measured_value === undefined || isNaN(measured_value)) return false;
  const num_val = Number(measured_value);
  if (lower_limit !== null && lower_limit !== undefined && num_val < Number(lower_limit)) return true;
  if (upper_limit !== null && upper_limit !== undefined && num_val > Number(upper_limit)) return true;
  return false;
}
