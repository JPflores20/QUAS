/**
 * En esta parte desarrollé: ==============================================================================
 * PROPIEDAD INTELECTUAL Y FIRMA DIGITAL
 * CREADOR DEL PROGRAMA: Ing. José Eduardo Ureño Flores
 * SISTEMA: QUAS Lab — Control Estadístico y Calidad de Procesos Cerveceros
 * Queda prohibida la remoción o alteración de esta firma sin la clave autorizada.
 * ==============================================================================
 * 
 * chart_histogram_builder.js
 * Constructor de histogramas de frecuencia con curva gaussiana teórica superpuesta.
 * Desarrollado por: Ing. José Eduardo Ureño Flores
 */

import Chart from 'chart.js/auto';
import { get_chart_theme_colors, attach_chart_zoom_reset, create_scrollable_html_tooltip } from './chart_plugins.js';
import { CHART_COLORS, BASE_FONT_FAMILY } from './chart_constants_colors.js';
import { configurar_inspector_lateral_histograma } from './chart_generic_inspector.js';

export function create_histogram_chart(canvas_element, values, lower_limit, upper_limit, target, unit = '°P', opciones_extra = {}) {
  const sample_count = values.length;
  const sample_mean = values.reduce((accum_sum, current_val) => accum_sum + current_val, 0) / (sample_count || 1);
  const sum_squares = values.reduce((accum_sq, current_val) => accum_sq + Math.pow(current_val - sample_mean, 2), 0);
  const raw_std_dev = sample_count > 1 ? Math.sqrt(sum_squares / (sample_count - 1)) : 0;
  const sample_std_dev = raw_std_dev > 1e-6 ? raw_std_dev : 1e-6;

  const sorted_values = [...values].sort((val_a, val_b) => val_a - val_b);
  const observed_min = sorted_values[0] ?? 0;
  const observed_max = sorted_values[sample_count - 1] ?? 0;
  const p01_val = sorted_values[Math.floor(0.01 * Math.max(0, sample_count - 1))] ?? observed_min;
  const p99_val = sorted_values[Math.floor(0.99 * Math.max(0, sample_count - 1))] ?? observed_max;
  const core_span = Math.max(0.05, p99_val - p01_val);
  const full_span = Math.max(0.05, observed_max - observed_min);
  const use_robust_bounds = sample_count >= 25 && full_span > core_span * 2.4;

  const has_both_limits = lower_limit != null && upper_limit != null && !isNaN(lower_limit) && !isNaN(upper_limit);
  const base_min = use_robust_bounds ? p01_val : observed_min;
  const base_max = use_robust_bounds ? p99_val : observed_max;
  const limit_span = has_both_limits ? Math.max(0.05, upper_limit - lower_limit) : Math.max(0.1, base_max - base_min || 0.2);
  let min_bound = has_both_limits ? Math.min(lower_limit - 0.25 * limit_span, base_min) : (base_min - 0.1 * limit_span);
  let max_bound = has_both_limits ? Math.max(upper_limit + 0.25 * limit_span, base_max) : (base_max + 0.1 * limit_span);
  if (max_bound <= min_bound) { min_bound -= 0.1; max_bound += 0.1; }
  const clipped_low = observed_min < min_bound;
  const clipped_high = observed_max > max_bound;
  const total_bins = 14;
  const bin_width = (max_bound - min_bound) / total_bins;

  const bin_labels = [];
  const bin_frequencies = new Array(total_bins).fill(0);
  const bin_samples = Array.from({ length: total_bins }, () => []);
  const bin_centers = [];

  for (let bin_idx = 0; bin_idx < total_bins; bin_idx++) {
    const center_point = min_bound + (bin_idx + 0.5) * bin_width;
    bin_centers.push(center_point);
    const label_num = center_point.toFixed(2);
    if (bin_idx === 0 && clipped_low) bin_labels.push(`≤${label_num}`);
    else if (bin_idx === total_bins - 1 && clipped_high) bin_labels.push(`≥${label_num}`);
    else bin_labels.push(label_num);
  }

  const registros_hist = opciones_extra?.records || [];
  values.forEach((observed_value, idx) => {
    let target_bin = Math.floor((observed_value - min_bound) / bin_width);
    if (target_bin >= total_bins) target_bin = total_bins - 1;
    if (target_bin < 0) target_bin = 0;
    bin_frequencies[target_bin]++;
    bin_samples[target_bin].push({ valor: observed_value, registro: registros_hist[idx] || null });
  });

  const gaussian_density_curve = bin_centers.map(center_x => {
    const standardized_z = (center_x - sample_mean) / sample_std_dev;
    const probability_density = (1 / (sample_std_dev * Math.sqrt(2 * Math.PI))) * Math.exp(-0.5 * standardized_z * standardized_z);
    return Number((probability_density * sample_count * bin_width).toFixed(2));
  });

  const theme_tokens = get_chart_theme_colors();

  const bar_background_colors = bin_centers.map(center_point => {
    if (center_point < lower_limit || center_point > upper_limit) {
      return theme_tokens.is_dark ? 'rgba(239, 68, 68, 0.75)' : 'rgba(220, 38, 38, 0.75)';
    }
    return theme_tokens.is_dark ? 'rgba(59, 130, 246, 0.65)' : 'rgba(37, 99, 235, 0.72)';
  });

  const bar_border_colors = bin_centers.map(center_point => {
    if (center_point < lower_limit || center_point > upper_limit) {
      return theme_tokens.is_dark ? '#F87171' : '#DC2626';
    }
    return theme_tokens.is_dark ? '#60A5FA' : '#1D4ED8';
  });

  const chart = new Chart(canvas_element, {
    data: {
      labels: bin_labels,
      datasets: [
        {
          type: 'line',
          label: 'Ajuste Gaussiano Normal',
          data: gaussian_density_curve,
          borderColor: CHART_COLORS.danger,
          borderWidth: 2.2,
          pointRadius: 0,
          tension: 0.4,
          fill: false,
          order: 1
        },
        {
          type: 'bar',
          label: 'Frecuencia Observada',
          data: bin_frequencies,
          backgroundColor: bar_background_colors,
          borderColor: bar_border_colors,
          borderWidth: 1.5,
          borderRadius: 4,
          order: 2
        }
      ]
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      animation: false,
      interaction: { mode: 'index', intersect: false },
      plugins: {
        legend: {
          display: true,
          position: 'top',
          labels: { color: theme_tokens.text, font: { family: BASE_FONT_FAMILY, size: 9.5, weight: '600' }, boxWidth: 8, boxHeight: 8, padding: 8, usePointStyle: true }
        },
        zoom: {
          limits: { x: { min: 'original', max: 'original', minRange: 2 } },
          pan: { enabled: true, mode: 'x', threshold: 8 },
          zoom: { wheel: { enabled: true, speed: 0.08 }, pinch: { enabled: true }, mode: 'x' }
        },
        tooltip: {
          enabled: false,
          external: create_scrollable_html_tooltip({
            custom_renderer: (chart_ref, tooltip_model) => {
              const active_bin_idx = tooltip_model.dataPoints?.[0]?.dataIndex;
              if (active_bin_idx === undefined || active_bin_idx === null) return null;
              const range_from = (min_bound + active_bin_idx * bin_width).toFixed(3);
              const range_to = (min_bound + (active_bin_idx + 1) * bin_width).toFixed(3);
              const observed_count = bin_frequencies[active_bin_idx] || 0;
              const relative_pct = sample_count > 0 ? ((observed_count / sample_count) * 100).toFixed(1) : '0.0';
              const theoretical_calc = gaussian_density_curve[active_bin_idx] !== undefined ? gaussian_density_curve[active_bin_idx].toFixed(2) : '-';
              const bin_center_val = bin_centers[active_bin_idx];
              const is_out = (lower_limit !== null && bin_center_val < lower_limit) || (upper_limit !== null && bin_center_val > upper_limit);

              return {
                icon: '📊',
                title: `Intervalo: [${range_from} — ${range_to} ${unit}]`,
                badge: `${observed_count} ${observed_count === 1 ? 'muestra' : 'muestras'}`,
                card_title: 'Distribución de Frecuencia (Histograma)',
                pin_index: active_bin_idx,
                detail_btn_label: '📊 Ver detalle de clase ▸',
                rows: [
                  { label: 'Frecuencia Observada:', val: `${observed_count} muestras`, color: '#0284C7' },
                  { label: 'Frecuencia Relativa:', val: `${relative_pct}%`, color: '#10B981' },
                  { label: 'Ajuste Gaussiano Normal:', val: `${theoretical_calc} calc.`, color: '#DC2626' },
                  ...((lower_limit !== null || upper_limit !== null) ? [
                    { label: 'Límites (LI — LS):', val: `${lower_limit?.toFixed(2) ?? '-'} — ${upper_limit?.toFixed(2) ?? '-'} ${unit}` },
                    { label: 'Estatus Metrológico:', val: is_out ? '🔴 Fuera de Especificación' : '🟢 Conforme', color: is_out ? '#EF4444' : '#10B981' }
                  ] : [])
                ]
              };
            }
          })
        }
      },
      scales: {
        x: { grid: { color: theme_tokens.grid }, ticks: { color: theme_tokens.ticks, font: { size: 9, family: BASE_FONT_FAMILY }, maxRotation: 45 }, title: { display: true, text: `Centro de Clase (${unit})`, color: theme_tokens.is_dark ? '#93C5FD' : '#1E293B', font: { size: 9.5, weight: 'bold' } } },
        y: { grid: { color: theme_tokens.grid }, ticks: { color: theme_tokens.ticks, font: { size: 9, family: BASE_FONT_FAMILY }, precision: 0 }, title: { display: true, text: 'Frecuencia (N)', color: theme_tokens.is_dark ? '#93C5FD' : '#1E293B', font: { size: 9.5, weight: 'bold' } } }
      }
    }
  });

  configurar_inspector_lateral_histograma(chart, canvas_element, {
    min_bound, bin_width, bin_frequencies, bin_samples, gaussian_density_curve, bin_centers,
    sample_count, lower_limit, upper_limit, unit, proceso: opciones_extra?.proceso || 'fermentaciones'
  });

  attach_chart_zoom_reset(canvas_element, chart);
  return chart;
}
