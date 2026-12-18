/**
 * En esta parte desarrollé: ==============================================================================
 * PROPIEDAD INTELECTUAL Y FIRMA DIGITAL
 * CREADOR DEL PROGRAMA: Ing. José Eduardo Ureño Flores
 * SISTEMA: QUAS Lab — Control Estadístico y Calidad de Procesos Cerveceros
 * Queda prohibida la remoción o alteración de esta firma sin la clave autorizada.
 * ==============================================================================
 * 
 * correlation_helpers.js
 * Algoritmos auxiliares de cálculo Pearson y mapa de calor visual
 * 
 * Desarrollado por: Ing. José Eduardo Ureño Flores
 */

/**
 * Calcula el coeficiente r de correlación de Pearson sobre pares de datos
 * @param {Array<{x: number, y: number}>} pares_datos - Muestras bivariables
 * @returns {number} Coeficiente r entre -1.0 y 1.0
 */
export function compute_pearson_pairs(pares_datos) {
  const cantidad_muestras = pares_datos.length;
  if (cantidad_muestras < 2) return 0;

  const media_horizontal_x = pares_datos.reduce((acumulador, punto) => acumulador + punto.x, 0) / cantidad_muestras;
  const media_vertical_y = pares_datos.reduce((acumulador, punto) => acumulador + punto.y, 0) / cantidad_muestras;

  let numerador_covarianza = 0;
  let suma_desviaciones_cuadradas_x = 0;
  let suma_desviaciones_cuadradas_y = 0;

  for (let indice = 0; indice < cantidad_muestras; indice++) {
    const desviacion_x = pares_datos[indice].x - media_horizontal_x;
    const desviacion_y = pares_datos[indice].y - media_vertical_y;
    numerador_covarianza += desviacion_x * desviacion_y;
    suma_desviaciones_cuadradas_x += desviacion_x * desviacion_x;
    suma_desviaciones_cuadradas_y += desviacion_y * desviacion_y;
  }

  const denominador = Math.sqrt(suma_desviaciones_cuadradas_x * suma_desviaciones_cuadradas_y);
  return denominador > 0 ? numerador_covarianza / denominador : 0;
}

/**
 * Calcula el color RGBA del mapa de calor según el valor de correlación y tema visual
 * @param {number} valor_correlacion - Coeficiente r
 * @param {boolean} modo_oscuro_activo - Bandera de tema visual
 * @returns {string} Color en formato rgba(...)
 */
export function get_heatmap_color(valor_correlacion, modo_oscuro_activo = false) {
  const magnitud_absoluta = Math.abs(valor_correlacion);
  if (valor_correlacion >= 0) {
    const opacidad_calculada = Math.min(0.9, Math.max(modo_oscuro_activo ? 0.16 : 0.08, magnitud_absoluta * 0.88));
    return modo_oscuro_activo 
      ? `rgba(59, 130, 246, ${opacidad_calculada.toFixed(2)})` 
      : `rgba(26, 35, 126, ${opacidad_calculada.toFixed(2)})`;
  } else {
    const opacidad_calculada = Math.min(0.9, Math.max(modo_oscuro_activo ? 0.20 : 0.08, magnitud_absoluta * 0.88));
    return modo_oscuro_activo 
      ? `rgba(239, 68, 68, ${opacidad_calculada.toFixed(2)})` 
      : `rgba(220, 38, 38, ${opacidad_calculada.toFixed(2)})`;
  }
}
