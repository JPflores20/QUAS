/**
 * En esta parte desarrollé: ==============================================================================
 * PROPIEDAD INTELECTUAL Y FIRMA DIGITAL
 * CREADOR DEL PROGRAMA: Ing. José Eduardo Ureño Flores
 * SISTEMA: QUAS Lab — Control Estadístico y Calidad de Procesos Cerveceros
 * Queda prohibida la remoción o alteración de esta firma sin la clave autorizada.
 * ==============================================================================
 * 
 * dashboard_charts.js
 * Coordinador de los 12 paneles analíticos y gráficas de alta precisión del Dashboard de Calidad.
 * Cumple con estándar snake_case y límite estricto de menos de 200 líneas.
 */

import { create_trend_chart, create_histogram_chart } from './chart_helpers.js';
import { create_box_plot_chart } from './chart_box_plots.js';
import { create_x_bar_s_charts } from './chart_control_x_s.js';
import { render_correlation_matrix } from '../estadistica_spc/correlation_matrix.js';
import { calculate_rational_subgroups } from '../estadistica_spc/statistics.js';
import { get_correlation_variables } from '../especificaciones_pts/constants.js';
import { render_box_plot_por_marca, render_box_plot_por_turno } from './dashboard_charts_brand_box.js';
import { render_paneles_bivariados_y_probabilidad } from './dashboard_charts_bivariate.js';
import { agrupar_muestras_por_equipo } from './chart_equipment_groups.js';

/**
 * Renderiza los 12 paneles estadísticos de alta precisión del tablero de control cervecero.
 * @param {Object} parametros_dashboard - Conjunto integral de datos, límites y parámetros
 * @returns {Array<Chart>} Colección de instancias creadas para su gestión y actualización
 */
export function render_all_dashboard_charts(parametros_dashboard) {
  const {
    labels: etiquetas_lotes,
    values: valores_parametro,
    compare_values: valores_comparacion = [],
    limits: limites_especificacion,
    mean: media_aritmetica,
    std_dev: desviacion_estandar,
    raw_records: registros_crudos = [],
    unit: unidad_medida = '°P',
    compare_unit: unidad_comparacion = '°P',
    brand_key: marca_clave = 'CORONA',
    parameter_key: parametro_clave = 'extracto_aparente',
    compare_param_key: parametro_comparacion_clave = 'extracto_aparente',
    multi_indicators: multiples_indicadores = null,
    proceso = 'fermentaciones',
    is_tank_filtered = false
  } = parametros_dashboard;

  const graficas_generadas = [];
  const valor_objetivo = limites_especificacion.target ?? ((limites_especificacion.min + limites_especificacion.max) / 2);

  /* 1. TENDENCIA & CARTA INDIVIDUAL (I-MR) */
  const elemento_tendencia = document.getElementById('chart_trend');
  if (elemento_tendencia) {
    const tiene_multiples = Array.isArray(multiples_indicadores) && multiples_indicadores.length > 1;
    graficas_generadas.push(create_trend_chart(elemento_tendencia, {
      labels: etiquetas_lotes,
      values: valores_parametro,
      compare_values: tiene_multiples ? valores_comparacion : [],
      compare_param_key: tiene_multiples ? parametro_comparacion_clave : null,
      parameter_key: parametro_clave,
      compare_unit: unidad_comparacion,
      multi_indicators: multiples_indicadores,
      lower_limit: limites_especificacion.min,
      upper_limit: limites_especificacion.max,
      target: valor_objetivo,
      mean: media_aritmetica,
      std_dev: desviacion_estandar,
      records: registros_crudos,
      unit: unidad_medida,
      proceso
    }));
  }

  /* 2. HISTOGRAMA + AJUSTE GAUSSIANO CONTINUO */
  const elemento_histograma = document.getElementById('chart_histogram');
  if (elemento_histograma) {
    const pares_hist = [];
    valores_parametro.forEach((v, idx) => { if (typeof v === 'number' && !isNaN(v)) pares_hist.push({ v, r: registros_crudos[idx] || null }); });
    graficas_generadas.push(create_histogram_chart(
      elemento_histograma, pares_hist.map(p => p.v), limites_especificacion.min, limites_especificacion.max, valor_objetivo, unidad_medida,
      { records: pares_hist.map(p => p.r), proceso }
    ));
  }

  /* 3. BOX PLOT POR EQUIPO (TCC / TK / BBT UNIFICADO PARA TODOS LOS PROCESOS) */
  const elemento_caja_tanques = document.getElementById('chart_box_equipment');
  if (elemento_caja_tanques) {
    const grupos_tanques = agrupar_muestras_por_equipo(registros_crudos, valores_parametro, proceso);
    graficas_generadas.push(create_box_plot_chart(elemento_caja_tanques, {
      labels: grupos_tanques.map(g => g.label),
      data_by_group: grupos_tanques.map(g => g.data),
      samples_by_group: grupos_tanques.map(g => g.samples),
      lower_limit: limites_especificacion.min,
      upper_limit: limites_especificacion.max,
      unit: unidad_medida,
      proceso
    }));
  }

  /* 4. GRÁFICAS DE CONTROL X̄ - S */
  const canvas_x = document.getElementById('chart_x_bar');
  const canvas_s = document.getElementById('chart_s_bar');
  if (canvas_x && canvas_s) {
    const pares_xs = [];
    valores_parametro.forEach((v, idx) => {
      if (typeof v === 'number' && !isNaN(v)) pares_xs.push({ valor: v, registro: registros_crudos[idx] || null, etiqueta: etiquetas_lotes?.[idx] || `L${idx + 1}` });
    });
    const datos_subgrupos = calculate_rational_subgroups(pares_xs.map(p => p.valor), 4);
    const etiquetas_subgrupos = datos_subgrupos.means.map((_, i) => `Sub ${i + 1} (L${i * 4 + 1}-${i * 4 + 4})`);
    const muestras_por_subgrupo = datos_subgrupos.means.map((_, i) => pares_xs.slice(i * 4, i * 4 + 4));

    const resultado_xs = create_x_bar_s_charts(canvas_x, canvas_s, {
      subgroup_labels: etiquetas_subgrupos.length > 0 ? etiquetas_subgrupos : ['Sub 1'],
      means: datos_subgrupos.means.length > 0 ? datos_subgrupos.means : [media_aritmetica],
      s_values: datos_subgrupos.s_values.length > 0 ? datos_subgrupos.s_values : [desviacion_estandar],
      overall_mean: datos_subgrupos.overall_mean || media_aritmetica,
      s_mean: datos_subgrupos.s_mean || desviacion_estandar,
      limits: limites_especificacion,
      unit: unidad_medida,
      subgroup_samples: muestras_por_subgrupo,
      proceso,
      parameter_key: parametro_clave
    });
    graficas_generadas.push(resultado_xs.chart_x, resultado_xs.chart_s);
  }

  /* 5, 6 y 7. DISPERSIÓN, PROBABILIDAD NORMAL Y REGRESIÓN LINEAL */
  const graficas_bivariadas = render_paneles_bivariados_y_probabilidad({
    valores_parametro,
    registros_crudos,
    parametro_clave,
    parametro_comparacion_clave,
    unidad_medida,
    unidad_comparacion
  });
  graficas_bivariadas.forEach(g => graficas_generadas.push(g));

  /* 8. MATRIZ DE CORRELACIONES MULTIPARÁMETRO (EXACTA POR ETAPA) */
  const contenedor_matriz = document.getElementById('correlation_matrix_container');
  if (contenedor_matriz) {
    render_correlation_matrix(contenedor_matriz, get_correlation_variables(proceso), registros_crudos);
  }

  /* 9. BOX PLOT POR MARCA */
  const elemento_caja_marca = document.getElementById('chart_box_brand');
  if (elemento_caja_marca) {
    const grafica_marca = render_box_plot_por_marca(elemento_caja_marca, {
      proceso, parametro_clave, marca_activa_clave: marca_clave, valores_parametro,
      limites_especificacion, unidad_medida, valor_objetivo, is_tank_filtered, registros_crudos
    });
    if (grafica_marca) graficas_generadas.push(grafica_marca);
  }

  /* 10. BOX PLOT POR LÍNEA DE PRODUCCIÓN (MOSTOS) O POR TURNO (RESTO) */
  const elemento_caja_turno = document.getElementById('chart_box_responsible');
  if (elemento_caja_turno) {
    const grafica_turno = render_box_plot_por_turno(
      elemento_caja_turno,
      registros_crudos,
      valores_parametro,
      limites_especificacion,
      unidad_medida,
      valor_objetivo,
      proceso
    );
    if (grafica_turno) graficas_generadas.push(grafica_turno);
  }

  return graficas_generadas;
}
