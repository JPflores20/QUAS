/**
 * En esta parte desarrollé: ==============================================================================
 * PROPIEDAD INTELECTUAL Y FIRMA DIGITAL
 * CREADOR DEL PROGRAMA: Ing. José Eduardo Ureño Flores
 * SISTEMA: QUAS Lab — Control Estadístico y Calidad de Procesos Cerveceros
 * Queda prohibida la remoción o alteración de esta firma sin la clave autorizada.
 * ==============================================================================
 * 
 * chart_control_x_s.js
 * Gráficas de Control Estadístico de Procesos (SPC) X̄ - S de Alta Precisión.
 * Carta X̄ de Promedios y Carta S de Desviaciones Estándar con constantes ASTM.
 * Cumple con estándar snake_case y límite estricto de menos de 200 líneas.
 */

import Chart from 'chart.js/auto';
import { attach_chart_zoom_reset } from './chart_plugins.js';
import { get_control_chart_options } from './chart_control_options.js';
import { construir_datasets_carta_x, construir_datasets_carta_s } from './chart_control_datasets.js';
import { configurar_inspector_lateral_xs } from './chart_control_inspector.js';

/**
 * Crea las dos subcartas de control para la Gráfica X̄ - S.
 * @param {HTMLCanvasElement} canvas_x - Elemento canvas para carta de promedios
 * @param {HTMLCanvasElement} canvas_s - Elemento canvas para carta de desviaciones
 * @param {Object} parametros_control - Parámetros estadísticos y límites
 * @returns {{chart_x: Chart, chart_s: Chart}} Instancias de Chart.js creadas
 */
export function create_x_bar_s_charts(canvas_x, canvas_s, parametros_control) {
  const {
    subgroup_labels: etiquetas_subgrupos,
    means: valores_promedio,
    s_values: valores_desviacion,
    overall_mean: media_global,
    s_mean: desviacion_media,
    limits: limites_especificacion,
    unit: unidad_medida = '°P'
  } = parametros_control;

  const cantidad_subgrupos = etiquetas_subgrupos.length;

  // Constantes de control ASTM para tamaño de subgrupo
  const constante_a3 = 1.628;
  const constante_b3 = 0.0;
  const constante_b4 = 2.266;

  const limite_superior_control_x = media_global + constante_a3 * desviacion_media;
  const limite_inferior_control_x = media_global - constante_a3 * desviacion_media;
  const limite_superior_control_s = constante_b4 * desviacion_media;
  const limite_inferior_control_s = Math.max(0, constante_b3 * desviacion_media);

  // Marcadores de alerta para puntos fuera de límites de control
  const colores_puntos_x = valores_promedio.map(promedio =>
    (promedio > limite_superior_control_x || promedio < limite_inferior_control_x) ? '#DC2626' : '#1E88E5'
  );
  const radios_puntos_x = valores_promedio.map(promedio =>
    (promedio > limite_superior_control_x || promedio < limite_inferior_control_x) ? 6 : 3.5
  );

  const colores_puntos_s = valores_desviacion.map(desviacion =>
    (desviacion > limite_superior_control_s || desviacion < limite_inferior_control_s) ? '#DC2626' : '#1E88E5'
  );
  const radios_puntos_s = valores_desviacion.map(desviacion =>
    (desviacion > limite_superior_control_s || desviacion < limite_inferior_control_s) ? 6 : 3.5
  );

  /* CARTA X̄ (PROMEDIOS) */
  const datasets_x = construir_datasets_carta_x({
    valores_promedio,
    colores_puntos_x,
    radios_puntos_x,
    limites_especificacion,
    limite_superior_control_x,
    limite_inferior_control_x,
    media_global,
    cantidad_subgrupos
  });

  const chart_x = new Chart(canvas_x, {
    type: 'line',
    data: {
      labels: etiquetas_subgrupos,
      datasets: datasets_x
    },
    options: get_control_chart_options(
      'Carta X̄ (Promedios)',
      unidad_medida,
      limite_superior_control_x,
      limite_inferior_control_x,
      media_global
    )
  });

  /* CARTA S (DESVIACIÓN ESTÁNDAR) */
  const datasets_s = construir_datasets_carta_s({
    valores_desviacion,
    colores_puntos_s,
    radios_puntos_s,
    limite_superior_control_s,
    limite_inferior_control_s,
    desviacion_media,
    cantidad_subgrupos
  });

  const chart_s = new Chart(canvas_s, {
    type: 'line',
    data: {
      labels: etiquetas_subgrupos,
      datasets: datasets_s
    },
    options: get_control_chart_options(
      'Carta S (Desviación)',
      unidad_medida,
      limite_superior_control_s,
      limite_inferior_control_s,
      desviacion_media
    )
  });

  configurar_inspector_lateral_xs(chart_x, chart_s, canvas_x, canvas_s, {
    etiquetas_subgrupos,
    valores_promedio,
    valores_desviacion,
    media_global,
    desviacion_media,
    limite_superior_control_x,
    limite_inferior_control_x,
    limite_superior_control_s,
    limite_inferior_control_s,
    unidad_medida,
    muestras_subgrupos: parametros_control.subgroup_samples || [],
    proceso: parametros_control.proceso || 'fermentaciones'
  });

  attach_chart_zoom_reset(canvas_x, chart_x);
  attach_chart_zoom_reset(canvas_s, chart_s);

  return { chart_x, chart_s };
}
