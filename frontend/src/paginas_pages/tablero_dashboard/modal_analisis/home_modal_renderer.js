/**
 * En esta parte desarrollé: ==============================================================================
 * PROPIEDAD INTELECTUAL Y FIRMA DIGITAL
 * CREADOR DEL PROGRAMA: Ing. José Eduardo Ureño Flores
 * SISTEMA: QUAS Lab — Control Estadístico y Calidad de Procesos Cerveceros
 * Queda prohibida la remoción o alteración de esta firma sin la clave autorizada.
 * ==============================================================================
 *
 * home_modal_renderer.js
 * Generador de gráficos analíticos de alta resolución para la ventana modal.
 * Desarrollado por: Ing. José Eduardo Ureño Flores
 */

import { render_correlation_matrix } from '../../../utilidades_utils/estadistica_spc/correlation_matrix.js';
import { calculate_rational_subgroups } from '../../../utilidades_utils/estadistica_spc/statistics.js';
import { calculate_regression } from '../../../utilidades_utils/estadistica_spc/capability.js';
import { create_trend_chart, create_histogram_chart } from '../../../utilidades_utils/graficas_charts/chart_helpers.js';
import { create_box_plot_chart } from '../../../utilidades_utils/graficas_charts/chart_box_plots.js';
import { agrupar_muestras_por_equipo } from '../../../utilidades_utils/graficas_charts/chart_equipment_groups.js';
import { create_x_bar_s_charts } from '../../../utilidades_utils/graficas_charts/chart_control_x_s.js';
import { create_probability_plot } from '../../../utilidades_utils/graficas_charts/chart_prob_dispersion.js';
import { create_scatter_chart, create_regression_chart } from '../../../utilidades_utils/graficas_charts/chart_advanced.js';
import { format_param_name } from '../home_data_extractor.js';
import { get_correlation_variables } from '../../../utilidades_utils/especificaciones_pts/constants.js';
import { render_modal_stats_summary, render_modal_box_brands } from './home_modal_panels.js';

export { render_modal_stats_summary };

/**
 * Renderiza la matriz de correlación multivariada dentro del modal.
 * @param {HTMLElement} content_box - Contenedor DOM destino
 * @param {Array<Object>} raw_records - Registros del proceso activo
 */
export function render_modal_correlation_matrix(content_box, raw_records, proceso = 'fermentaciones') {
  const contenedor_matriz = document.createElement('div');
  contenedor_matriz.className = 'matrix_body_wrap';
  contenedor_matriz.style.height = '100%';
  content_box.appendChild(contenedor_matriz);
  const vars_corr = get_correlation_variables(proceso);
  render_correlation_matrix(contenedor_matriz, vars_corr, raw_records);
}

/**
 * Renderiza las cartas de control dobles X-barra y S en la ventana modal.
 * @param {HTMLElement} content_box - Contenedor DOM destino
 * @param {Object} parametros - Datos y límites de control
 * @param {Array} modal_chart_instances - Registro de instancias Chart.js
 */
export function render_modal_xs_charts(content_box, parametros, modal_chart_instances) {
  const contenedor_doble = document.createElement('div');
  contenedor_doble.className = 'modal_xs_double_column';
  contenedor_doble.style.cssText = 'flex: 1 1 0; min-width: 0; min-height: 0; display: flex; flex-direction: column; gap: 0.75rem; height: 100%; overflow: hidden;';

  const crear_envoltura_canvas = () => {
    const wrap = document.createElement('div');
    wrap.style.cssText = 'flex: 1 1 0; min-height: 0; min-width: 0; position: relative; overflow: hidden;';
    const canvas = document.createElement('canvas');
    canvas.className = 'modal_canvas';
    wrap.appendChild(canvas);
    return { wrap, canvas };
  };
  const { wrap: envoltura_media, canvas: lienzo_media } = crear_envoltura_canvas();
  const { wrap: envoltura_desv, canvas: lienzo_desv } = crear_envoltura_canvas();
  contenedor_doble.append(envoltura_media, envoltura_desv);
  content_box.appendChild(contenedor_doble);

  const pares_validos = [];
  (parametros.values || []).forEach((v, idx) => {
    if (typeof v === 'number' && !isNaN(v)) {
      pares_validos.push({ valor: v, registro: parametros.raw_records?.[idx] || null, etiqueta: parametros.labels?.[idx] || `L${idx + 1}` });
    }
  });
  const valores_validos_xs = pares_validos.map(p => p.valor);
  const datos_subgrupos = calculate_rational_subgroups(valores_validos_xs, 4);
  const etiquetas_sub = datos_subgrupos.means.map((_, indice) => `Sub ${indice + 1} (L${indice * 4 + 1}-${indice * 4 + 4})`);
  const muestras_por_subgrupo = datos_subgrupos.means.map((_, indice) => pares_validos.slice(indice * 4, indice * 4 + 4));
  const resultado_xs = create_x_bar_s_charts(lienzo_media, lienzo_desv, {
    subgroup_labels: etiquetas_sub.length > 0 ? etiquetas_sub : ['Sub 1'],
    means: datos_subgrupos.means.length > 0 ? datos_subgrupos.means : [parametros.mean],
    s_values: datos_subgrupos.s_values.length > 0 ? datos_subgrupos.s_values : [parametros.std_dev],
    overall_mean: datos_subgrupos.overall_mean || parametros.mean,
    s_mean: datos_subgrupos.s_mean || parametros.std_dev,
    limits: parametros.limits,
    unit: parametros.unit,
    subgroup_samples: muestras_por_subgrupo,
    proceso: parametros.proceso,
    parameter_key: parametros.parameter_key
  });
  modal_chart_instances.push(resultado_xs.chart_x, resultado_xs.chart_s);
}

/**
 * Despacha la creación de una gráfica individual en alta resolución dentro del modal.
 * @param {string} target_id - Identificador de gráfica solicitada
 * @param {HTMLCanvasElement} canvas - Lienzo destino
 * @param {Object} parametros - Datos y especificaciones
 * @param {number} target_nominal - Valor objetivo nominal
 * @param {Array} modal_chart_instances - Registro de instancias Chart.js
 */
export function render_modal_single_chart(target_id, canvas, parametros, target_nominal, modal_chart_instances) {
  if (target_id === 'chart_trend') {
    modal_chart_instances.push(create_trend_chart(canvas, {
      labels: parametros.labels, values: parametros.values, compare_values: parametros.compare_values,
      compare_param_key: parametros.compare_param_key, parameter_key: parametros.parameter_key,
      compare_unit: parametros.compare_unit, multi_indicators: parametros.multi_indicators,
      lower_limit: parametros.limits.min, upper_limit: parametros.limits.max, target: target_nominal,
      mean: parametros.mean, std_dev: parametros.std_dev, records: parametros.raw_records, unit: parametros.unit,
      proceso: parametros.proceso
    }));
  } else if (target_id === 'chart_histogram') {
    const pares_h = [];
    (parametros.values || []).forEach((v, idx) => { if (typeof v === 'number' && !isNaN(v)) pares_h.push({ v, r: parametros.raw_records?.[idx] || null }); });
    modal_chart_instances.push(create_histogram_chart(canvas, pares_h.map(p => p.v), parametros.limits.min, parametros.limits.max, target_nominal, parametros.unit, { records: pares_h.map(p => p.r), proceso: parametros.proceso }));
  } else if (target_id === 'chart_box_equipment') {
    const grupos = agrupar_muestras_por_equipo(parametros.raw_records || [], parametros.values || [], parametros.proceso);
    modal_chart_instances.push(create_box_plot_chart(canvas, {
      labels: grupos.map(g => g.label), data_by_group: grupos.map(g => g.data), samples_by_group: grupos.map(g => g.samples),
      lower_limit: parametros.limits.min, upper_limit: parametros.limits.max, unit: parametros.unit, proceso: parametros.proceso
    }));
  } else if (target_id === 'chart_regression' || target_id === 'chart_scatter') {
    const es_comp = parametros.compare_param_key && parametros.parameter_key && parametros.compare_param_key !== parametros.parameter_key;
    const extraer_meta = (reg) => {
      const r = reg?.raw_record || reg || {};
      const tk = r.tcc ?? r.bbt ?? r.tanque;
      const c_lim = String(r.cocto || '').replace(/^#+/, '').trim();
      const id = c_lim ? `Cocto #${c_lim}` : r.id;
      return { tk, id, record: reg };
    };
    const puntos = es_comp
      ? parametros.raw_records.map((reg, i) => ({ x: parametros.values[i], y: parametros.compare_values?.[i], ...extraer_meta(reg) })).filter(p => typeof p.x === 'number' && !isNaN(p.x) && typeof p.y === 'number' && !isNaN(p.y))
      : parametros.values.map((val, idx) => ({ x: idx + 1, y: val, ...extraer_meta(parametros.raw_records[idx]) })).filter(p => typeof p.y === 'number' && !isNaN(p.y));
    const etiqueta_eje_x = es_comp ? `${format_param_name(parametros.parameter_key)} (${parametros.unit})` : 'Lote Consecutivo';
    const etiqueta_eje_y = es_comp ? `${format_param_name(parametros.compare_param_key)} (${parametros.compare_unit})` : `Medición (${parametros.unit})`;
    const unidad_activa = es_comp ? parametros.compare_unit : parametros.unit;
    if (target_id === 'chart_regression') {
      modal_chart_instances.push(create_regression_chart(canvas, puntos, calculate_regression(puntos), unidad_activa, etiqueta_eje_x, etiqueta_eje_y));
    } else {
      modal_chart_instances.push(create_scatter_chart(canvas, puntos, etiqueta_eje_x, etiqueta_eje_y, unidad_activa));
    }
  } else if (target_id === 'chart_normal_prob') {
    const entradas_qq = [];
    (parametros.values || []).forEach((v, idx) => {
      if (typeof v === 'number' && !isNaN(v)) entradas_qq.push({ valor: v, record: parametros.raw_records?.[idx] || null });
    });
    modal_chart_instances.push(create_probability_plot(canvas, entradas_qq.map(e => e.valor), parametros.unit, entradas_qq.map(e => e.record)));
  } else if (target_id === 'chart_box_responsible') {
    const es_m = parametros.proceso === 'mostos';
    const labels_r = es_m ? ['Línea 1', 'Línea 2', 'Línea 3', 'Línea 4'] : ['Turno 1 (Matutino)', 'Turno 2 (Vespertino)', 'Turno 3 (Nocturno)'];
    const data_r = labels_r.map(() => []), samples_r = labels_r.map(() => []);
    parametros.raw_records.forEach((reg, idx) => {
      const val = parametros.values[idx];
      if (typeof val !== 'number' || isNaN(val)) return;
      const idxs = es_m ? (String((reg?.raw_record || reg)?.linea ?? '').match(/[1-4]/g) || []).map(t => Number(t) - 1) : [parseInt(reg.turno, 10) - 1].filter(n => n >= 0 && n <= 2);
      idxs.forEach(i => { data_r[i].push(val); samples_r[i].push({ valor: val, registro: reg }); });
    });
    modal_chart_instances.push(create_box_plot_chart(canvas, {
      labels: labels_r, data_by_group: data_r, samples_by_group: samples_r,
      lower_limit: parametros.limits.min, upper_limit: parametros.limits.max, unit: parametros.unit, proceso: parametros.proceso
    }));
  } else if (target_id === 'chart_box_brand') {
    render_modal_box_brands(canvas, parametros, target_nominal, modal_chart_instances);
  }
}
