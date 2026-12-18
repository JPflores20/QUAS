/**
 * En esta parte desarrollé: ==============================================================================
 * PROPIEDAD INTELECTUAL Y FIRMA DIGITAL
 * CREADOR DEL PROGRAMA: Ing. José Eduardo Ureño Flores
 * SISTEMA: QUAS Lab — Control Estadístico y Calidad de Procesos Cerveceros
 * 
 * chart_bounds_helper.js
 * Cálculo de márgenes y límites de encuadre para gráficas de dispersión y regresión.
 * Cumple con estándar snake_case y límite estricto de menos de 200 líneas.
 * ==============================================================================
 */

/**
 * Calcula los límites de encuadre con un margen holgado para evitar recortes en bordes.
 * @param {Array<number>} valores_eje_x - Valores numéricos del eje X
 * @param {Array<number>} valores_eje_y - Valores numéricos del eje Y
 * @returns {Object} Límites calculados { min_x, max_x, min_y, max_y, span_x, span_y }
 */
export function calcular_limites_encuadre(valores_eje_x, valores_eje_y) {
  let minimo_x = valores_eje_x.length ? valores_eje_x[0] : 0;
  let maximo_x = valores_eje_x.length ? valores_eje_x[0] : 10;
  for (let indice = 1; indice < valores_eje_x.length; indice++) {
    const valor_x = valores_eje_x[indice];
    if (valor_x < minimo_x) minimo_x = valor_x;
    if (valor_x > maximo_x) maximo_x = valor_x;
  }

  let minimo_y = valores_eje_y.length ? valores_eje_y[0] : 0;
  let maximo_y = valores_eje_y.length ? valores_eje_y[0] : 10;
  for (let indice = 1; indice < valores_eje_y.length; indice++) {
    const valor_y = valores_eje_y[indice];
    if (valor_y < minimo_y) minimo_y = valor_y;
    if (valor_y > maximo_y) maximo_y = valor_y;
  }

  let vista_min_y = minimo_y;
  let vista_max_y = maximo_y;
  if (valores_eje_y.length >= 20) {
    const ordenados_y = [...valores_eje_y].sort((a, b) => a - b);
    const p01_y = ordenados_y[Math.floor(0.01 * (ordenados_y.length - 1))];
    const p99_y = ordenados_y[Math.floor(0.99 * (ordenados_y.length - 1))];
    if ((maximo_y - minimo_y) > Math.max(0.08, p99_y - p01_y) * 2.5) {
      vista_min_y = p01_y;
      vista_max_y = p99_y;
    }
  }

  if (minimo_x === maximo_x) { minimo_x -= 1; maximo_x += 1; }
  if (minimo_y === maximo_y) { minimo_y -= 1; maximo_y += 1; vista_min_y = minimo_y; vista_max_y = maximo_y; }
  if (vista_min_y === vista_max_y) { vista_min_y -= 0.2; vista_max_y += 0.2; }

  const rango_span_x = maximo_x - minimo_x;
  const rango_span_y = maximo_y - minimo_y;
  const margen_relleno_x = Math.max(rango_span_x * 0.06, 0.05);
  const margen_relleno_y = Math.max(rango_span_y * 0.06, 0.05);
  const margen_vista_y = Math.max((vista_max_y - vista_min_y) * 0.12, 0.05);

  return {
    bound_min_x: Number((minimo_x - margen_relleno_x).toFixed(4)),
    bound_max_x: Number((maximo_x + margen_relleno_x).toFixed(4)),
    bound_min_y: Number((minimo_y - margen_relleno_y).toFixed(4)),
    bound_max_y: Number((maximo_y + margen_relleno_y).toFixed(4)),
    view_min_y: Number((vista_min_y - margen_vista_y).toFixed(4)),
    view_max_y: Number((vista_max_y + margen_vista_y).toFixed(4)),
    span_x: rango_span_x,
    span_y: rango_span_y
  };
}
