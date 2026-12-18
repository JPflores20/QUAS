/**
 * En esta parte desarrollé: ==============================================================================
 * PROPIEDAD INTELECTUAL Y FIRMA DIGITAL
 * CREADOR DEL PROGRAMA: Ing. José Eduardo Ureño Flores
 * SISTEMA: QUAS Lab — Control Estadístico y Calidad de Procesos Cerveceros
 * 
 * normality_tests.js
 * Diagnóstico de forma de distribución: Asimetría, Curtosis y prueba Anderson-Darling.
 * Cumple con estándar snake_case y límite estricto de menos de 200 líneas.
 * ==============================================================================
 */

import { calculate_mean, calculate_std_dev } from './statistics_core.js';

/**
 * Calcula la asimetría muestral insesgada (Skewness).
 * @param {number[]} valores_datos - Vector de mediciones
 * @param {number} [valor_media] - Media pre-calculada
 * @param {number} [valor_desviacion] - Desviación estándar
 * @returns {number} Coeficiente de asimetría
 */
export function calculate_skewness(valores_datos, valor_media, valor_desviacion) {
  const cantidad_muestras = valores_datos?.length || 0;
  if (!valores_datos || cantidad_muestras < 3) return 0;
  const media_mu = valor_media ?? calculate_mean(valores_datos);
  const desviacion_s = valor_desviacion ?? calculate_std_dev(valores_datos, media_mu);
  if (desviacion_s === 0) return 0;

  let suma_cubica = 0;
  for (const valor_individual of valores_datos) {
    suma_cubica += Math.pow((valor_individual - media_mu) / desviacion_s, 3);
  }
  return (cantidad_muestras / ((cantidad_muestras - 1) * (cantidad_muestras - 2))) * suma_cubica;
}

/**
 * Calcula la curtosis en exceso muestral insesgada (Excess Kurtosis).
 * Normal = 0, Leptocúrtica > 0, Platicúrtica < 0.
 * @param {number[]} valores_datos - Vector de mediciones
 * @param {number} [valor_media] - Media pre-calculada
 * @param {number} [valor_desviacion] - Desviación estándar
 * @returns {number} Curtosis en exceso
 */
export function calculate_kurtosis(valores_datos, valor_media, valor_desviacion) {
  const cantidad_muestras = valores_datos?.length || 0;
  if (!valores_datos || cantidad_muestras < 4) return 0;
  const media_mu = valor_media ?? calculate_mean(valores_datos);
  const desviacion_s = valor_desviacion ?? calculate_std_dev(valores_datos, media_mu);
  if (desviacion_s === 0) return 0;

  let suma_cuarta_potencia = 0;
  for (const valor_individual of valores_datos) {
    suma_cuarta_potencia += Math.pow((valor_individual - media_mu) / desviacion_s, 4);
  }
  const factor_c1 = (cantidad_muestras * (cantidad_muestras + 1)) / ((cantidad_muestras - 1) * (cantidad_muestras - 2) * (cantidad_muestras - 3));
  const factor_c2 = (3 * Math.pow(cantidad_muestras - 1, 2)) / ((cantidad_muestras - 2) * (cantidad_muestras - 3));
  return factor_c1 * suma_cuarta_potencia - factor_c2;
}

/**
 * Prueba de normalidad Anderson-Darling (A² ajustado y p-valor empírico de Stephens).
 * @param {number[]} valores_datos - Vector de mediciones
 * @returns {{a2: number, p_value: number, is_normal: boolean}}
 */
export function calculate_anderson_darling(valores_datos) {
  if (!valores_datos || valores_datos.length < 5) {
    return { a2: 0, p_value: 0.5, is_normal: true };
  }

  let vector_muestra = valores_datos;
  if (valores_datos.length > 2000) {
    const paso_salto = valores_datos.length / 2000;
    vector_muestra = [];
    for (let indice = 0; indice < 2000; indice++) {
      vector_muestra.push(valores_datos[Math.floor(indice * paso_salto)]);
    }
  }

  const cantidad_elementos = vector_muestra.length;
  const ordenados = [...vector_muestra].sort((val_a, val_b) => val_a - val_b);
  const media_mu = calculate_mean(ordenados);
  const desviacion_s = calculate_std_dev(ordenados, media_mu);
  if (desviacion_s === 0) return { a2: 0, p_value: 1.0, is_normal: true };

  const aproximacion_erf = (coordenada_x) => {
    const constante_a1 = 0.254829592, constante_a2 = -0.284496736, constante_a3 = 1.421413741;
    const constante_a4 = -1.453152027, constante_a5 = 1.061405429, constante_p = 0.3275911;
    const signo = coordenada_x < 0 ? -1 : 1;
    const abs_x = Math.abs(coordenada_x);
    const variable_t = 1.0 / (1.0 + constante_p * abs_x);
    const resultado_y = 1.0 - (((((constante_a5 * variable_t + constante_a4) * variable_t) + constante_a3) * variable_t + constante_a2) * variable_t + constante_a1) * variable_t * Math.exp(-abs_x * abs_x);
    return signo * resultado_y;
  };
  const cdf_normal = (coordenada_x) => 0.5 * (1 + aproximacion_erf((coordenada_x - media_mu) / (desviacion_s * Math.SQRT2)));

  let estadistico_s = 0;
  for (let indice = 1; indice <= cantidad_elementos; indice++) {
    const prob_i = cdf_normal(ordenados[indice - 1]);
    const prob_rev = cdf_normal(ordenados[cantidad_elementos - indice]);
    const p1 = Math.max(1e-10, Math.min(1 - 1e-10, prob_i));
    const p2 = Math.max(1e-10, Math.min(1 - 1e-10, prob_rev));
    estadistico_s += (2 * indice - 1) * (Math.log(p1) + Math.log(1 - p2));
  }
  const a2_bruto = -cantidad_elementos - (estadistico_s / cantidad_elementos);
  const a2_modificado = a2_bruto * (1 + 0.75 / cantidad_elementos + 2.25 / (cantidad_elementos * cantidad_elementos));

  let valor_p = 0.5;
  if (a2_modificado >= 0.600) {
    valor_p = Math.exp(1.2937 - 5.709 * a2_modificado + 0.0186 * a2_modificado * a2_modificado);
  } else if (a2_modificado >= 0.340) {
    valor_p = Math.exp(0.9177 - 4.279 * a2_modificado - 1.38 * a2_modificado * a2_modificado);
  } else if (a2_modificado >= 0.200) {
    valor_p = 1 - Math.exp(-8.318 + 42.796 * a2_modificado - 59.938 * a2_modificado * a2_modificado);
  } else {
    valor_p = 1 - Math.exp(-13.436 + 101.14 * a2_modificado - 223.73 * a2_modificado * a2_modificado);
  }
  valor_p = Math.max(0.001, Math.min(0.999, valor_p));

  return {
    a2: Number(a2_modificado.toFixed(4)),
    p_value: Number(valor_p.toFixed(4)),
    is_normal: valor_p >= 0.05
  };
}
