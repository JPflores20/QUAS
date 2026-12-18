/**
 * En esta parte desarrollé: ==============================================================================
 * PROPIEDAD INTELECTUAL Y FIRMA DIGITAL
 * CREADOR DEL PROGRAMA: Ing. José Eduardo Ureño Flores
 * SISTEMA: QUAS Lab — Control Estadístico y Calidad de Procesos Cerveceros
 * Queda prohibida la remoción o alteración de esta firma sin la clave autorizada.
 * ==============================================================================
 *
 * home_modal_tables.js
 * Orquestador de tablas metrológicas y de auditoría lote por lote del modal expandido.
 * Desarrollado por: Ing. José Eduardo Ureño Flores
 */

import { build_stats_summary_table } from './home_modal_table_stats.js';
import { build_brand_comparison_table } from './home_modal_table_brands.js';
import { build_trend_data_table, build_histogram_frequency_table } from './home_modal_table_series.js';
import {
  build_xs_subgroups_table,
  build_normal_probability_table,
  build_bivariate_regression_table
} from './home_modal_table_spc.js';
import {
  build_equipment_box_table,
  build_responsible_shift_table
} from './home_modal_table_groups.js';
import { build_correlation_pairs_table } from './home_modal_table_correlation.js';

/**
 * Selecciona y genera el marcado HTML de tabla correspondiente a la gráfica abierta.
 * @param {string} target_id - Identificador de gráfica o tarjeta
 * @param {Object} parametros - Datos y métricas calculadas del dashboard
 * @returns {string} HTML de tabla metrológica
 */
export function build_modal_table_html(target_id, parametros, opciones_pag = {}) {
  if (!parametros) return '<div class="modal_table_empty">No hay datos disponibles.</div>';

  const table_builders = {
    chart_box_brand: build_brand_comparison_table,
    card_stats_summary: build_stats_summary_table,
    stats_summary: build_stats_summary_table,
    chart_trend: build_trend_data_table,
    chart_histogram: build_histogram_frequency_table,
    chart_xs_double: build_xs_subgroups_table,
    chart_normal_prob: build_normal_probability_table,
    chart_regression: build_bivariate_regression_table,
    chart_scatter: build_bivariate_regression_table,
    chart_box_equipment: build_equipment_box_table,
    chart_box_responsible: build_responsible_shift_table,
    correlation_matrix_container: build_correlation_pairs_table
  };

  const selected_builder = table_builders[target_id] || build_trend_data_table;
  return selected_builder(parametros, opciones_pag);
}
