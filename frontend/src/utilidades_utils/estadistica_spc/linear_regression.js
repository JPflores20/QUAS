/**
 * En esta parte desarrollé: ==============================================================================
 * PROPIEDAD INTELECTUAL Y FIRMA DIGITAL
 * CREADOR DEL PROGRAMA: Ing. José Eduardo Ureño Flores
 * SISTEMA: QUAS Lab — Control Estadístico y Calidad de Procesos Cerveceros
 * 
 * linear_regression.js
 * Cálculo de regresión lineal con diagnósticos estadísticos completos (R², Se, pendiente).
 * Cumple con estándar snake_case y límite estricto de menos de 200 líneas.
 * ==============================================================================
 */

/**
 * Calcula el modelo de regresión lineal por mínimos cuadrados ordinarios.
 * @param {Array<{x: number, y: number}>} puntos_datos - Vector de pares ordenados (x, y)
 * @returns {Object} Diagnóstico con coeficiente r, r², pendiente m, intercepto b y línea de tendencia
 */
export function calculate_regression(puntos_datos) {
  const cantidad_puntos = puntos_datos?.length || 0;
  if (!puntos_datos || cantidad_puntos < 2) {
    return {
      r: 0,
      r2: 0,
      r_squared: 0,
      m: 0,
      slope: 0,
      b: 0,
      intercept: 0,
      se: 0,
      formula: 'y = 0',
      trendlineData: []
    };
  }

  const suma_coordenadas_x = puntos_datos.reduce((acumulado, punto) => acumulado + punto.x, 0);
  const suma_coordenadas_y = puntos_datos.reduce((acumulado, punto) => acumulado + punto.y, 0);
  const media_coordenada_x = suma_coordenadas_x / cantidad_puntos;
  const media_coordenada_y = suma_coordenadas_y / cantidad_puntos;

  let suma_cuadrados_x = 0;
  let suma_cuadrados_y = 0;
  let suma_productos_cruzados = 0;

  puntos_datos.forEach(punto => {
    const delta_x = punto.x - media_coordenada_x;
    const delta_y = punto.y - media_coordenada_y;
    suma_cuadrados_x += delta_x * delta_x;
    suma_cuadrados_y += delta_y * delta_y;
    suma_productos_cruzados += delta_x * delta_y;
  });

  if (suma_cuadrados_x === 0 || suma_cuadrados_y === 0) {
    return {
      r: 0,
      r2: 0,
      r_squared: 0,
      m: 0,
      slope: 0,
      b: media_coordenada_y,
      intercept: media_coordenada_y,
      se: 0,
      formula: `y = ${media_coordenada_y.toFixed(4)}`,
      trendlineData: []
    };
  }

  const pendiente_m = suma_productos_cruzados / suma_cuadrados_x;
  const intercepto_b = media_coordenada_y - pendiente_m * media_coordenada_x;
  const correlacion_r = suma_productos_cruzados / Math.sqrt(suma_cuadrados_x * suma_cuadrados_y);
  const r_cuadrada = correlacion_r * correlacion_r;

  // Error estándar de la estimación: Se = sqrt( sum(y - y_hat)^2 / (n - 2) )
  let suma_residuos_cuadrados = 0;
  puntos_datos.forEach(punto => {
    const valor_estimado_y = pendiente_m * punto.x + intercepto_b;
    suma_residuos_cuadrados += Math.pow(punto.y - valor_estimado_y, 2);
  });
  const error_estandar = cantidad_puntos > 2 ? Math.sqrt(suma_residuos_cuadrados / (cantidad_puntos - 2)) : 0;

  let minimo_coordenada_x = puntos_datos.length > 0 ? puntos_datos[0].x : 0;
  let maximo_coordenada_x = puntos_datos.length > 0 ? puntos_datos[0].x : 10;
  for (let indice = 1; indice < puntos_datos.length; indice++) {
    const valor_x_actual = puntos_datos[indice].x;
    if (valor_x_actual < minimo_coordenada_x) minimo_coordenada_x = valor_x_actual;
    if (valor_x_actual > maximo_coordenada_x) maximo_coordenada_x = valor_x_actual;
  }

  const signo_operador = intercepto_b >= 0 ? '+' : '-';
  const cadena_formula = `y = ${pendiente_m.toFixed(4)}x ${signo_operador} ${Math.abs(intercepto_b).toFixed(4)}`;

  return {
    r: Number(correlacion_r.toFixed(4)),
    r2: Number(r_cuadrada.toFixed(4)),
    r_squared: Number(r_cuadrada.toFixed(4)),
    m: Number(pendiente_m.toFixed(4)),
    slope: Number(pendiente_m.toFixed(4)),
    b: Number(intercepto_b.toFixed(4)),
    intercept: Number(intercepto_b.toFixed(4)),
    se: Number(error_estandar.toFixed(4)),
    formula: cadena_formula,
    trendlineData: [
      { x: minimo_coordenada_x, y: Number((pendiente_m * minimo_coordenada_x + intercepto_b).toFixed(4)) },
      { x: maximo_coordenada_x, y: Number((pendiente_m * maximo_coordenada_x + intercepto_b).toFixed(4)) }
    ]
  };
}
