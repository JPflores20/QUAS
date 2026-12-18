/**
 * En esta parte desarrollé: ==============================================================================
 * PROPIEDAD INTELECTUAL Y FIRMA DIGITAL
 * CREADOR DEL PROGRAMA: Ing. José Eduardo Ureño Flores
 * SISTEMA: QUAS Lab — Control Estadístico y Calidad de Procesos Cerveceros
 * 
 * histogram_generator.js
 * Generador de intervalos de clase, frecuencias y curva Gaussiana para histogramas.
 * Cumple con estándar snake_case y límite estricto de menos de 200 líneas.
 * ==============================================================================
 */

import { calculate_mean, calculate_std_dev } from './statistics_core.js';

/**
 * Genera bins precisos, frecuencias observadas y curva Gaussiana continua para el histograma.
 * @param {number[]} valores_datos - Datos observados
 * @param {number} rango_minimo - Límite inferior de la ventana
 * @param {number} rango_maximo - Límite superior de la ventana
 * @param {number} [cantidad_intervalos=12] - Número de bins
 * @returns {Object} { bins, bin_centers, frequencies, curve, step_size, mu, sigma }
 */
export function generate_histogram(valores_datos, rango_minimo, rango_maximo, cantidad_intervalos = 12) {
  if (!valores_datos || valores_datos.length === 0) {
    return { bins: [], frequencies: [], curve: [], expected_counts: [], step_size: 1 };
  }

  const cantidad_total = valores_datos.length;
  let valor_minimo = valores_datos[0];
  let valor_maximo = valores_datos[0];
  for (let indice = 1; indice < cantidad_total; indice++) {
    const valor_actual = valores_datos[indice];
    if (valor_actual < valor_minimo) valor_minimo = valor_actual;
    if (valor_actual > valor_maximo) valor_maximo = valor_actual;
  }

  const minimo_efectivo = Math.min(rango_minimo, valor_minimo);
  const maximo_efectivo = Math.max(rango_maximo, valor_maximo);
  const relleno_margen = (maximo_efectivo - minimo_efectivo) * 0.08 || 0.1;
  const valor_inicio = minimo_efectivo - relleno_margen;
  const valor_fin = maximo_efectivo + relleno_margen;
  const tamano_paso = (valor_fin - valor_inicio) / cantidad_intervalos;

  const etiquetas_bins = [];
  const centros_bins = [];
  const frecuencias = new Array(cantidad_intervalos).fill(0);

  for (let indice = 0; indice < cantidad_intervalos; indice++) {
    const limite_izquierdo = valor_inicio + indice * tamano_paso;
    const centro_intervalo = limite_izquierdo + tamano_paso / 2;
    centros_bins.push(centro_intervalo);
    etiquetas_bins.push(centro_intervalo.toFixed(3));
  }

  valores_datos.forEach(valor_leido => {
    let indice_bin = Math.floor((valor_leido - valor_inicio) / tamano_paso);
    if (indice_bin >= cantidad_intervalos) indice_bin = cantidad_intervalos - 1;
    if (indice_bin < 0) indice_bin = 0;
    frecuencias[indice_bin]++;
  });

  const media_mu = calculate_mean(valores_datos);
  const desviacion_sigma = calculate_std_dev(valores_datos, media_mu) || 1;

  // Curva Gaussiana continua escalada a frecuencias de conteo:
  const curva_gaussiana = centros_bins.map(coordenada_x => {
    const z_puntaje = (coordenada_x - media_mu) / desviacion_sigma;
    const densidad_pdf = (1 / (desviacion_sigma * Math.sqrt(2 * Math.PI))) * Math.exp(-0.5 * z_puntaje * z_puntaje);
    return Number((densidad_pdf * cantidad_total * tamano_paso).toFixed(3));
  });

  return {
    bins: etiquetas_bins,
    bin_centers: centros_bins,
    frequencies: frecuencias,
    curve: curva_gaussiana,
    step_size: Number(tamano_paso.toFixed(4)),
    mu: Number(media_mu.toFixed(4)),
    sigma: Number(desviacion_sigma.toFixed(4))
  };
}

/**
 * Calcula rango dinámico de ejes garantizando visibilidad de especificaciones.
 * @param {{min: number, max: number}} rango_valores - Rango mínimo y máximo
 * @param {Array<number>} vector_limites - Límites de control / especificación
 * @param {number} [factor_relleno=0.15] - Margen porcentual
 * @returns {{min: number, max: number}}
 */
export function calculate_axis_range(rango_valores, vector_limites, factor_relleno = 0.15) {
  const valores_limpios = [rango_valores.min, rango_valores.max, ...vector_limites]
    .map(val => (val !== undefined && val !== null && val !== '') ? Number(val) : NaN)
    .filter(val => !isNaN(val));

  if (valores_limpios.length === 0) return { min: 0, max: 10 };
  let minimo_detectado = valores_limpios[0];
  let maximo_detectado = valores_limpios[0];
  for (let indice = 1; indice < valores_limpios.length; indice++) {
    const valor_item = valores_limpios[indice];
    if (valor_item < minimo_detectado) minimo_detectado = valor_item;
    if (valor_item > maximo_detectado) maximo_detectado = valor_item;
  }
  const amplitud_span = maximo_detectado - minimo_detectado || 1;
  const margen_adicional = amplitud_span * factor_relleno;

  return {
    min: Number((minimo_detectado - margen_adicional).toFixed(3)),
    max: Number((maximo_detectado + margen_adicional).toFixed(3))
  };
}
