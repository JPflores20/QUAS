/**
 * En esta parte desarrollé: ==============================================================================
 * PROPIEDAD INTELECTUAL Y FIRMA DIGITAL
 * CREADOR DEL PROGRAMA: Ing. José Eduardo Ureño Flores
 * SISTEMA: QUAS Lab — Control Estadístico y Calidad de Procesos Cerveceros
 * Queda prohibida la remoción o alteración de esta firma sin la clave autorizada.
 * ==============================================================================
 * 
 * chart_trend_datasets.js
 * Generador de conjuntos de datos y series de límites para gráficas de tendencia.
 * Desarrollado por: Ing. José Eduardo Ureño Flores
 */

import { CHART_COLORS, format_parameter_name } from './chart_constants_colors.js';

export function build_trend_datasets(dataset_config) {
  const {
    values,
    total_points,
    parameter_key,
    unit,
    has_multi,
    multi_indicators,
    is_dual,
    compare_values,
    compare_param_key,
    point_colors,
    point_borders,
    point_radii,
    moving_averages,
    has_upper_limit,
    upper_limit,
    has_target,
    target,
    has_lower_limit,
    lower_limit,
    upper_control_limit,
    lower_control_limit,
    theme_tokens
  } = dataset_config;

  const secondary_datasets = [];

  if (has_multi) {
    for (let ind_idx = 1; ind_idx < multi_indicators.length; ind_idx++) {
      const indicator_item = multi_indicators[ind_idx];
      secondary_datasets.push({
        label: `${indicator_item.label} (${indicator_item.unit || ''})`,
        data: indicator_item.values,
        yAxisID: (indicator_item.unit === unit) ? 'y' : 'y1',
        borderColor: indicator_item.color || '#06B6D4',
        backgroundColor: 'transparent',
        borderWidth: 2.2,
        borderDash: [5, 4],
        pointBackgroundColor: indicator_item.color || '#06B6D4',
        pointBorderColor: '#FFFFFF',
        pointBorderWidth: 1.5,
        pointRadius: 4.5,
        pointHoverRadius: 7.5,
        fill: false,
        tension: 0.2,
        spanGaps: true,
        order: 0
      });
    }
  } else if (is_dual) {
    secondary_datasets.push({
      label: `${format_parameter_name(compare_param_key)} (Comparación)`,
      data: compare_values,
      yAxisID: 'y1',
      borderColor: '#06B6D4',
      backgroundColor: 'transparent',
      borderWidth: 2.2,
      borderDash: [5, 4],
      pointBackgroundColor: '#06B6D4',
      pointBorderColor: '#FFFFFF',
      pointBorderWidth: 1.5,
      pointRadius: 4.5,
      pointHoverRadius: 7.5,
      fill: false,
      tension: 0.2,
      spanGaps: true,
      order: 0
    });
  }

  return [
    {
      label: (has_multi || is_dual) ? `${format_parameter_name(parameter_key)} (Principal)` : 'Valor Medido',
      data: values,
      yAxisID: 'y',
      borderColor: theme_tokens.is_dark ? '#60A5FA' : CHART_COLORS.primary,
      backgroundColor: theme_tokens.is_dark ? 'rgba(96, 165, 250, 0.12)' : CHART_COLORS.primary_fill,
      borderWidth: 2,
      pointBackgroundColor: point_colors,
      pointBorderColor: point_borders,
      pointBorderWidth: 1.5,
      pointRadius: point_radii,
      pointHoverRadius: 8,
      pointHoverBorderWidth: 2.5,
      fill: false,
      tension: 0.15,
      spanGaps: true,
      order: 1
    },
    ...secondary_datasets,
    {
      label: 'Media Móvil (n=5)',
      data: moving_averages,
      yAxisID: 'y',
      borderColor: theme_tokens.is_dark ? '#FBBF24' : CHART_COLORS.accent,
      borderWidth: 1.8,
      pointRadius: 0,
      borderDash: [3, 2],
      fill: false,
      tension: 0.3,
      spanGaps: true,
      order: 2
    },
    ...(has_upper_limit ? [{ label: `LS (${upper_limit.toFixed(2)})`, data: Array(total_points).fill(upper_limit), borderColor: CHART_COLORS.danger, borderWidth: 1.8, borderDash: [6, 4], pointRadius: 0, fill: false, order: 3 }] : []),
    ...(has_target ? [{ label: `Objetivo (${target.toFixed(2)})`, data: Array(total_points).fill(target), borderColor: CHART_COLORS.success, borderWidth: 1.5, borderDash: [4, 4], pointRadius: 0, fill: false, order: 4 }] : []),
    ...(has_lower_limit ? [{ label: `LI (${lower_limit.toFixed(2)})`, data: Array(total_points).fill(lower_limit), borderColor: CHART_COLORS.danger, borderWidth: 1.8, borderDash: [6, 4], pointRadius: 0, fill: false, order: 5 }] : []),
    { label: `LSC (+3σ: ${upper_control_limit.toFixed(2)})`, data: Array(total_points).fill(upper_control_limit), borderColor: theme_tokens.is_dark ? '#CBD5E1' : '#64748B', borderWidth: 1.4, borderDash: [3, 3], pointRadius: 0, fill: false, order: 6 },
    { label: `LIC (-3σ: ${lower_control_limit.toFixed(2)})`, data: Array(total_points).fill(lower_control_limit), borderColor: theme_tokens.is_dark ? '#CBD5E1' : '#64748B', borderWidth: 1.4, borderDash: [3, 3], pointRadius: 0, fill: false, order: 7 }
  ];
}
