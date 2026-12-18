/**
 * En esta parte desarrollé: pROPIEDAD INTELECTUAL: Ing. José Eduardo Ureño Flores
 * SISTEMA: QUAS Lab — Control Estadístico y Calidad de Procesos Cerveceros
 */

/**
 * chart_prob_dispersion.js
 * Curva Normal de Probabilidad (Gráfico Q-Q Plot) y Diagnóstico de Normalidad
 */

import Chart from 'chart.js/auto';
import { calculate_mean, calculate_std_dev } from '../estadistica_spc/statistics.js';
import { get_chart_theme_colors, attach_chart_zoom_reset, create_scrollable_html_tooltip } from './chart_plugins.js';
import { configurar_inspector_lateral_dispersion } from './chart_generic_inspector.js';
import { calcular_limites_encuadre } from './chart_bounds_helper.js';

const BASE_FONT_FAMILY = "'Inter', -apple-system, BlinkMacSystemFont, sans-serif";

/**
 * Crea la Curva Normal de Probabilidad (Q-Q Plot) con índice de ajuste R²
 * @param {HTMLCanvasElement} canvas_element
 * @param {number[]} values - Muestras observadas
 * @param {string} [unit='°P']
 * @param {Array<Object>} [records=[]] - Registros fuente alineados a values
 * @returns {Chart}
 */
export function create_probability_plot(canvas_element, values, unit = '°P', records = []) {
  const paired = (values || [])
    .map((val, idx) => ({ val, record: records?.[idx] || null }))
    .filter(p => typeof p.val === 'number' && !isNaN(p.val))
    .sort((a, b) => a.val - b.val);
  if (paired.length === 0) return null;

  const sorted_values = paired.map(p => p.val);
  const total_n = sorted_values.length;
  const mean_val = calculate_mean(sorted_values);
  const std_val = calculate_std_dev(sorted_values, mean_val) || 1;

  const qq_points = paired.map(({ val, record }, idx) => {
    const probability = (idx + 0.5) / total_n;
    const theoretical_z = Math.sqrt(2) * _approximate_inverse_error(2 * probability - 1);
    const raw = record?.raw_record || record || {};
    const c_lim = String(raw.cocto || '').replace(/^#+/, '').trim();
    return { x: Number(theoretical_z.toFixed(3)), y: Number(val.toFixed(3)), tk: raw.tcc ?? raw.bbt ?? raw.tanque, id: c_lim ? `Cocto #${c_lim}` : raw.id, record: record || undefined };
  });

  /* Línea de referencia teórica normal: y = mu + z * sigma */
  const min_z = Math.min(-3.5, (qq_points[0]?.x ?? -3) - 0.2);
  const max_z = Math.max(3.5, (qq_points[qq_points.length - 1]?.x ?? 3) + 0.2);
  const reference_line = [
    { x: Number(min_z.toFixed(3)), y: Number((mean_val + min_z * std_val).toFixed(3)) },
    { x: 0.0, y: Number(mean_val.toFixed(3)) },
    { x: Number(max_z.toFixed(3)), y: Number((mean_val + max_z * std_val).toFixed(3)) }
  ];

  /* Coeficiente de correlación de normalidad R² */
  const mean_z = qq_points.reduce((a, p) => a + p.x, 0) / total_n;
  const mean_y = qq_points.reduce((a, p) => a + p.y, 0) / total_n;
  let s_zz = 0, s_yy = 0, s_zy = 0;
  qq_points.forEach(p => {
    s_zz += Math.pow(p.x - mean_z, 2);
    s_yy += Math.pow(p.y - mean_y, 2);
    s_zy += (p.x - mean_z) * (p.y - mean_y);
  });
  const r_norm = (s_zz > 0 && s_yy > 0) ? Math.pow(s_zy / Math.sqrt(s_zz * s_yy), 2) : 1;

  const theme = get_chart_theme_colors();

  const all_y = [...qq_points.map(p => p.y), ...reference_line.map(p => p.y)];
  const { bound_min_y, bound_max_y, view_min_y, view_max_y, span_y } = calcular_limites_encuadre([min_z, max_z], all_y);
  const bound_min_x = Number(min_z.toFixed(2));
  const bound_max_x = Number(max_z.toFixed(2));

  const chart = new Chart(canvas_element, {
    type: 'scatter',
    data: {
      datasets: [
        {
          label: `Ajuste Normal (R² = ${r_norm.toFixed(4)})`,
          data: reference_line,
          type: 'line',
          borderColor: '#DC2626',
          borderWidth: 1.8,
          borderDash: [5, 4],
          pointRadius: 0,
          fill: false,
          order: 1
        },
        {
          label: 'Cuantiles Muestrales',
          data: qq_points,
          backgroundColor: theme.is_dark ? '#38BDF8' : '#1E88E5',
          borderColor: theme.is_dark ? '#60A5FA' : '#0D47A1',
          borderWidth: 1,
          pointRadius: 4,
          pointHoverRadius: 7,
          pointHoverBackgroundColor: '#38BDF8',
          pointHoverBorderColor: '#FFFFFF',
          pointHoverBorderWidth: 2,
          order: 2
        }
      ]
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      animation: false,
      interaction: {
        mode: 'nearest',
        axis: 'x',
        intersect: false
      },
      plugins: {
        legend: {
          display: true,
          position: 'top',
          labels: {
            color: theme.text,
            font: { family: BASE_FONT_FAMILY, size: 9.5, weight: '600' },
            boxWidth: 8,
            boxHeight: 8,
            usePointStyle: true
          }
        },
        zoom: {
          limits: {
            x: { min: bound_min_x, max: bound_max_x, minRange: 0.5 },
            y: { min: bound_min_y, max: bound_max_y, minRange: span_y * 0.04 }
          },
          pan: {
            enabled: true,
            mode: 'xy',
            threshold: 8
          },
          zoom: {
            wheel: {
              enabled: true,
              speed: 0.08
            },
            pinch: {
              enabled: true
            },
            mode: 'xy'
          }
        },
        tooltip: {
          enabled: false,
          external: create_scrollable_html_tooltip({
            title_prefix: 'Cuantil Normal',
            is_probability_plot: true,
            unit
          })
        }
      },
      scales: {
        x: {
          title: { display: true, text: 'Cuantiles Teóricos Estándar (Z)', color: theme.is_dark ? '#93C5FD' : '#1E293B', font: { size: 9.5, weight: 'bold' } },
          grid: { color: theme.grid },
          ticks: { color: theme.ticks, font: { size: 8.5 } },
          min: bound_min_x,
          max: bound_max_x
        },
        y: {
          title: { display: true, text: `Valor Medido (${unit})`, color: theme.is_dark ? '#93C5FD' : '#1E293B', font: { size: 9.5, weight: 'bold' } },
          grid: { color: theme.grid },
          ticks: { color: theme.ticks, font: { size: 8.5 } },
          min: view_min_y ?? bound_min_y,
          max: view_max_y ?? bound_max_y
        }
      }
    }
  });

  configurar_inspector_lateral_dispersion(chart, canvas_element, {
    title_prefix: 'Cuantil Normal', is_probability_plot: true, unit
  });
  attach_chart_zoom_reset(canvas_element, chart);
  return chart;
}

function _approximate_inverse_error(x_val) {
  const a_const = 0.147;
  const log_term = Math.log(1 - x_val * x_val);
  const term1 = 2 / (Math.PI * a_const) + log_term / 2;
  const inside_sqrt = Math.pow(term1, 2) - log_term / a_const;
  const sign = x_val < 0 ? -1 : 1;
  return sign * Math.sqrt(Math.sqrt(inside_sqrt) - term1);
}
