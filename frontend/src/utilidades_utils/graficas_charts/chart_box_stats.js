/**
 * En esta parte desarrollé: ==============================================================================
 * PROPIEDAD INTELECTUAL Y FIRMA DIGITAL
 * CREADOR DEL PROGRAMA: Ing. José Eduardo Ureño Flores
 * SISTEMA: QUAS Lab — Control Estadístico y Calidad de Procesos Cerveceros
 * 
 * chart_box_stats.js
 * Cálculo de resumen de 5 números (Min, Q1, Mediana, Q3, Max) y datasets para Box Plots.
 * Cumple con estándar snake_case y límite estricto de menos de 200 líneas.
 * ==============================================================================
 */

import { calculate_percentile, calculate_mean } from '../estadistica_spc/statistics.js';

/**
 * Calcula el resumen de 5 números y media para cada grupo de datos.
 * @param {Array<string>} etiquetas_grupos - Nombres de los grupos o categorías
 * @param {Array<Array<number>>} datos_por_grupo - Arreglo de vectores numéricos
 * @returns {Array<Object>} Estadísticos { min, q1, median, q3, max, mean, iqr, n }
 */
export function calcular_estadisticas_box_plots(etiquetas_grupos, datos_por_grupo) {
  return etiquetas_grupos.map((_, indice_grupo) => {
    const datos_brutos = (datos_por_grupo[indice_grupo] || []).filter(val => typeof val === 'number' && !isNaN(val));
    if (datos_brutos.length === 0) {
      return { min: null, q1: null, median: null, q3: null, max: null, mean: null, iqr: null, n: 0 };
    }
    const ordenados = [...datos_brutos].sort((val_a, val_b) => val_a - val_b);
    const q1 = calculate_percentile(ordenados, 0.25);
    const median = calculate_percentile(ordenados, 0.50);
    const q3 = calculate_percentile(ordenados, 0.75);
    const min = ordenados[0];
    const max = ordenados[ordenados.length - 1];
    const mean = calculate_mean(ordenados);
    const iqr = q3 - q1;

    return { min, q1, median, q3, max, mean, iqr, n: ordenados.length };
  });
}

/**
 * Construye los datasets de Chart.js para representar cajas, mediana, media y límites de especificación.
 * @param {Array<string>} etiquetas_grupos - Etiquetas del eje X
 * @param {Array<Object>} estadisticas_cajas - Resumen de 5 números
 * @param {boolean} tiene_limites - Indica si existen límites
 * @param {number} limite_inferior - Límite inferior (LI)
 * @param {number} limite_superior - Límite superior (LS)
 * @param {Object} tema_colores - Paleta de colores del tema activo
 * @returns {Array<Object>} Lista de datasets para Chart.js
 */
export function construir_datasets_box_plot(
  etiquetas_grupos,
  estadisticas_cajas,
  tiene_limites,
  limite_inferior,
  limite_superior,
  tema_colores
) {
  const datasets_resultado = [
    {
      label: 'Caja Intercuartil (Q1 - Q3)',
      data: estadisticas_cajas.map(s => (s.n > 0 ? [s.q1, s.q3] : null)),
      backgroundColor: tema_colores.is_dark ? 'rgba(96, 165, 250, 0.25)' : 'rgba(37, 99, 235, 0.18)',
      borderColor: tema_colores.is_dark ? '#60A5FA' : '#2563EB',
      borderWidth: 2,
      borderSkipped: false,
      barPercentage: 0.5
    },
    {
      type: 'scatter',
      label: 'Mediana (Q2)',
      data: estadisticas_cajas.map((s, idx) => ({ x: idx, y: s.n > 0 ? s.median : null })),
      backgroundColor: tema_colores.is_dark ? '#F8FAFC' : '#1E293B',
      borderColor: tema_colores.is_dark ? '#38BDF8' : '#2563EB',
      borderWidth: 1.5,
      pointRadius: 5.5,
      pointHoverRadius: 8,
      pointStyle: 'rectRot'
    },
    {
      type: 'scatter',
      label: 'Media (Promedio)',
      data: estadisticas_cajas.map((s, idx) => ({ x: idx, y: s.n > 0 ? s.mean : null })),
      backgroundColor: '#10B981',
      borderColor: '#FFFFFF',
      borderWidth: 1.5,
      pointRadius: 4.5,
      pointHoverRadius: 7.5,
      pointStyle: 'circle'
    }
  ];

  if (tiene_limites && limite_superior != null && !isNaN(limite_superior)) {
    datasets_resultado.push({
      type: 'line',
      label: `LS (${Number(limite_superior).toFixed(2)})`,
      data: Array(etiquetas_grupos.length).fill(Number(limite_superior)),
      borderColor: '#DC2626',
      borderWidth: 1.5,
      borderDash: [5, 4],
      pointRadius: 0,
      fill: false
    });
  }

  if (tiene_limites && limite_inferior != null && !isNaN(limite_inferior)) {
    datasets_resultado.push({
      type: 'line',
      label: `LI (${Number(limite_inferior).toFixed(2)})`,
      data: Array(etiquetas_grupos.length).fill(Number(limite_inferior)),
      borderColor: '#DC2626',
      borderWidth: 1.5,
      borderDash: [5, 4],
      pointRadius: 0,
      fill: false
    });
  }

  return datasets_resultado;
}

/**
 * Calcula límites Y robustos basados en las cajas visibles (Q1-Q3, mediana, media) y límites LI/LS,
 * evitando que un dato atípico extremo aplaste los diagramas de caja.
 */
export function calcular_limites_eje_y_box(estadisticas_cajas, tiene_limites, limite_inferior, limite_superior) {
  const valores_y = [];
  (estadisticas_cajas || []).forEach(s => {
    if (!s || s.n === 0) return;
    [s.q1, s.q3, s.median, s.mean].forEach(v => {
      if (typeof v === 'number' && !isNaN(v)) valores_y.push(v);
    });
  });
  if (tiene_limites) {
    if (limite_inferior != null && !isNaN(Number(limite_inferior))) valores_y.push(Number(limite_inferior));
    if (limite_superior != null && !isNaN(Number(limite_superior))) valores_y.push(Number(limite_superior));
  }
  if (valores_y.length === 0) return {};
  const min_v = Math.min(...valores_y);
  const max_v = Math.max(...valores_y);
  const span = Math.max(0.06, max_v - min_v);
  const pad = span * 0.22;
  return {
    min: Number((min_v - pad).toFixed(4)),
    max: Number((max_v + pad).toFixed(4))
  };
}
