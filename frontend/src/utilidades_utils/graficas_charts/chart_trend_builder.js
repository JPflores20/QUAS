/**
 * En esta parte desarrollé: ==============================================================================
 * PROPIEDAD INTELECTUAL Y FIRMA DIGITAL
 * CREADOR DEL PROGRAMA: Ing. José Eduardo Ureño Flores
 * SISTEMA: QUAS Lab — Control Estadístico y Calidad de Procesos Cerveceros
 * Queda prohibida la remoción o alteración de esta firma sin la clave autorizada.
 * ==============================================================================
 * 
 * chart_trend_builder.js
 * Constructor de gráficas de línea de tendencia para control estadístico cervecero.
 * Desarrollado por: Ing. José Eduardo Ureño Flores
 */

import Chart from 'chart.js/auto';
import { get_chart_theme_colors, attach_chart_zoom_reset, create_scrollable_html_tooltip } from './chart_plugins.js';
import { CHART_COLORS, BASE_FONT_FAMILY, format_parameter_name } from './chart_constants_colors.js';
import { setup_chart_inspector_interactions } from './chart_trend_inspector.js';
import { build_trend_tooltip_data, resolve_indicator_spec_for_record } from './chart_trend_tooltip.js';
import { build_trend_datasets } from './chart_trend_datasets.js';

export function create_trend_chart(canvas_element, chart_data) {
  const {
    labels,
    values,
    lower_limit,
    upper_limit,
    target = (lower_limit + upper_limit) / 2,
    mean,
    std_dev,
    records = [],
    unit = '°P',
    compare_values = null,
    compare_param_key = null,
    parameter_key = null,
    compare_unit = '',
    multi_indicators = null,
    proceso = 'mostos'
  } = chart_data;

  const total_points = labels.length;
  const upper_control_limit = mean + 3 * std_dev;
  const lower_control_limit = mean - 3 * std_dev;
  const has_multi = Array.isArray(multi_indicators) && multi_indicators.length > 1;
  const is_dual = !has_multi && compare_param_key && parameter_key && compare_param_key !== parameter_key && Array.isArray(compare_values) && compare_values.length > 0;

  const has_lower_limit = lower_limit !== null && lower_limit !== undefined && !isNaN(lower_limit);
  const has_upper_limit = upper_limit !== null && upper_limit !== undefined && !isNaN(upper_limit);
  const has_target = target !== null && target !== undefined && !isNaN(target) && (has_lower_limit || has_upper_limit);

  const point_colors = [];
  const point_borders = [];
  const point_radii = [];

  const fallback_lim = { min: has_lower_limit ? lower_limit : null, max: has_upper_limit ? upper_limit : null };
  values.forEach((sample_value, idx) => {
    const raw_rec = records[idx]?.raw_record || records[idx];
    const sp = resolve_indicator_spec_for_record(raw_rec, proceso, parameter_key, fallback_lim);
    const li = sp?.min, ls = sp?.max;
    const h_li = li != null && !isNaN(li), h_ls = ls != null && !isNaN(ls);
    const is_out = sample_value != null && !isNaN(sample_value) && ((h_li && sample_value < li) || (h_ls && sample_value > ls));
    const is_near = !is_out && sample_value != null && !isNaN(sample_value) && h_li && h_ls && (sample_value <= li + 0.1 * (ls - li) || sample_value >= ls - 0.1 * (ls - li));

    if (is_out) {
      point_colors.push(CHART_COLORS.danger);
      point_borders.push('#991B1B');
      point_radii.push(6.5);
    } else if (is_near) {
      point_colors.push(CHART_COLORS.accent);
      point_borders.push('#D97706');
      point_radii.push(5);
    } else {
      point_colors.push(CHART_COLORS.primary);
      point_borders.push('#FFFFFF');
      point_radii.push(4);
    }
  });

  const moving_averages = [];
  for (let sample_idx = 0; sample_idx < total_points; sample_idx++) {
    const window_start = Math.max(0, sample_idx - 4);
    const window_slice = values.slice(window_start, sample_idx + 1).filter(v => typeof v === 'number' && !isNaN(v));
    const window_sum = window_slice.reduce((acc_sum, current_val) => acc_sum + current_val, 0);
    moving_averages.push(window_slice.length > 0 ? Number((window_sum / window_slice.length).toFixed(3)) : null);
  }

  const theme_tokens = get_chart_theme_colors();

  const datasets = build_trend_datasets({
    values, total_points, parameter_key, unit, has_multi, multi_indicators,
    is_dual, compare_values, compare_param_key, point_colors, point_borders, point_radii,
    moving_averages, has_upper_limit, upper_limit, has_target, target,
    has_lower_limit, lower_limit, upper_control_limit, lower_control_limit, theme_tokens
  });

  // En esta parte uso percentiles robustos (P01-P99) cuando hay outliers extremos para que la serie no quede aplastada.
  const vals_num = values.filter(v => typeof v === 'number' && !isNaN(v)).sort((a, b) => a - b);
  let y_sug_min, y_sug_max;
  if (vals_num.length > 0) {
    const raw_min = vals_num[0], raw_max = vals_num[vals_num.length - 1];
    const p01 = vals_num[Math.floor(0.01 * (vals_num.length - 1))];
    const p99 = vals_num[Math.floor(0.99 * (vals_num.length - 1))];
    const usar_robusto = vals_num.length >= 20 && (raw_max - raw_min) > Math.max(0.08, p99 - p01) * 2.5;
    const refs = [usar_robusto ? p01 : raw_min, usar_robusto ? p99 : raw_max];
    if (has_lower_limit) refs.push(Number(lower_limit));
    if (has_upper_limit) refs.push(Number(upper_limit));
    if (!usar_robusto && !isNaN(lower_control_limit)) refs.push(lower_control_limit);
    if (!usar_robusto && !isNaN(upper_control_limit)) refs.push(upper_control_limit);
    const ymin = Math.min(...refs), ymax = Math.max(...refs);
    const pad_y = Math.max(0.04, (ymax - ymin) * 0.12);
    y_sug_min = Number((ymin - pad_y).toFixed(4));
    y_sug_max = Number((ymax + pad_y).toFixed(4));
  }

  const chart = new Chart(canvas_element, {
    type: 'line',
    data: { labels, datasets },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      animation: false,
      layout: { padding: { left: 4, right: 12, top: 2 } },
      interaction: { mode: 'index', intersect: false, axis: 'x' },
      plugins: {
        legend: {
          display: true,
          position: 'top',
          labels: { color: theme_tokens.text, font: { family: BASE_FONT_FAMILY, size: 8.5, weight: '600' }, boxWidth: 7, boxHeight: 7, padding: 5, usePointStyle: true }
        },
        zoom: {
          limits: { x: { min: 'original', max: 'original', minRange: 3 } },
          pan: { enabled: true, mode: 'x', threshold: 8 },
          zoom: { wheel: { enabled: true, speed: 0.08 }, pinch: { enabled: true }, mode: 'x' }
        },
        tooltip: {
          enabled: false,
          external: create_scrollable_html_tooltip({
            custom_renderer: (chart_ref, tooltip_model) => build_trend_tooltip_data({
              tooltip_model, values, records, labels, has_multi, multi_indicators, parameter_key,
              has_lower_limit, has_upper_limit, lower_limit, upper_limit, has_target, target,
              moving_averages, std_dev, mean, unit, is_dual, compare_values, compare_param_key, compare_unit, proceso
            })
          })
        }
      },
      scales: {
        x: { offset: true, min: 0, max: total_points <= 12 ? Math.max(0, total_points - 1) : 11, grid: { color: theme_tokens.grid }, ticks: { color: theme_tokens.ticks, font: { size: 8, family: BASE_FONT_FAMILY }, maxRotation: 35 } },
        y: { type: 'linear', display: true, position: 'left', beginAtZero: false, ...(y_sug_min !== undefined ? { min: y_sug_min, max: y_sug_max } : {}), grid: { color: theme_tokens.grid }, ticks: { color: theme_tokens.ticks, maxTicksLimit: 6, font: { size: 8.5, family: BASE_FONT_FAMILY } }, title: { display: true, text: `${format_parameter_name(parameter_key)} (${unit})`, color: theme_tokens.is_dark ? '#93C5FD' : '#1E293B', font: { size: 9.5, weight: 'bold' } } },
        ...((has_multi || is_dual) ? {
          y1: {
            type: 'linear', display: true, position: 'right', grid: { drawOnChartArea: false }, ticks: { color: '#06B6D4', font: { size: 9, family: BASE_FONT_FAMILY } },
            title: { display: true, text: has_multi ? (multi_indicators.length > 4 ? `${multi_indicators.slice(1, 3).map(ind => ind.label).join(' · ')} (+${multi_indicators.length - 3} más)` : multi_indicators.slice(1).map(ind => `${ind.label}${ind.unit ? ` (${ind.unit})` : ''}`).join(' | ')) : `${format_parameter_name(compare_param_key)} (${compare_unit || unit})`, color: '#22D3EE', font: { size: 9.5, weight: 'bold' } }
          }
        } : {})
      }
    }
  });

  setup_chart_inspector_interactions(chart, canvas_element, {
    values, labels, records, parameter_key, has_multi, multi_indicators, has_lower_limit, has_upper_limit, lower_limit, upper_limit, has_target, target, moving_averages, std_dev, mean, unit, proceso
  });

  attach_chart_zoom_reset(canvas_element, chart);
  return chart;
}
