/**
 * En esta parte desarrollé: ==============================================================================
 * PROPIEDAD INTELECTUAL Y FIRMA DIGITAL
 * CREADOR DEL PROGRAMA: Ing. José Eduardo Ureño Flores
 * SISTEMA: QUAS Lab — Control Estadístico y Calidad de Procesos Cerveceros
 * 
 * normal_distribution.js
 * Función de Distribución Acumulada Normal Estándar Φ(z) de alta precisión.
 * Cumple con estándar snake_case y límite estricto de menos de 200 líneas.
 * ==============================================================================
 */

/**
 * Función de Distribución Acumulada Normal Estándar Φ(z)
 * Aproximación analítica de alta precisión (Abramowitz & Stegun 26.2.17, error < 7.5e-8)
 * @param {number} puntuacion_z - Puntuación Z estandarizada
 * @returns {number} Probabilidad acumulada P(Z <= z)
 */
export function standard_normal_cdf(puntuacion_z) {
  if (isNaN(puntuacion_z)) return 0.5;
  if (puntuacion_z > 6) return 1.0;
  if (puntuacion_z < -6) return 0.0;

  const es_negativo = puntuacion_z < 0;
  const valor_absoluto_z = Math.abs(puntuacion_z);

  const constante_p = 0.2316419;
  const coeficiente_b1 = 0.319381530;
  const coeficiente_b2 = -0.356563782;
  const coeficiente_b3 = 1.781477937;
  const coeficiente_b4 = -1.821255978;
  const coeficiente_b5 = 1.330274429;

  const factor_t = 1.0 / (1.0 + constante_p * valor_absoluto_z);
  const densidad_pdf = (1.0 / Math.sqrt(2 * Math.PI)) * Math.exp(-0.5 * valor_absoluto_z * valor_absoluto_z);
  const polinomio = ((((coeficiente_b5 * factor_t + coeficiente_b4) * factor_t + coeficiente_b3) * factor_t + coeficiente_b2) * factor_t + coeficiente_b1) * factor_t;
  const acumulada_cdf = 1.0 - densidad_pdf * polinomio;

  return es_negativo ? (1.0 - acumulada_cdf) : acumulada_cdf;
}
