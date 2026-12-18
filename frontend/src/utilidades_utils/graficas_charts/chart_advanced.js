/**
 * En esta parte desarrollé: ==============================================================================
 * PROPIEDAD INTELECTUAL Y FIRMA DIGITAL
 * CREADOR DEL PROGRAMA: Ing. José Eduardo Ureño Flores
 * SISTEMA: QUAS Lab — Control Estadístico y Calidad de Procesos Cerveceros
 * Queda prohibida la remoción o alteración de esta firma sin la clave autorizada.
 * ==============================================================================
 * 
 * chart_advanced.js
 * Gráficas analíticas avanzadas: Dispersión y Regresión Lineal de Mínimos Cuadrados.
 * Cumple con estándar snake_case y límite estricto de menos de 200 líneas.
 */

import Chart from 'chart.js/auto';
import { get_chart_theme_colors, attach_chart_zoom_reset, create_scrollable_html_tooltip } from './chart_plugins.js';
import { calcular_limites_encuadre } from './chart_bounds_helper.js';
import { create_scatter_chart } from './chart_scatter_view.js';
import { configurar_inspector_lateral_dispersion } from './chart_generic_inspector.js';

export { create_scatter_chart };

const FAMILIA_FUENTE_BASE = "'Inter', -apple-system, BlinkMacSystemFont, sans-serif";

/**
 * Crea gráfica de regresión lineal con recta ajustada y residuales.
 * @param {HTMLCanvasElement} canvas_elemento - Canvas de renderizado
 * @param {Array<{x: number, y: number}>} puntos_medicion - Puntos observados
 * @param {Object} info_regresion - Datos de regresión { m, b, r2, r, se, trendlineData }
 * @param {string} unidad_medida - Unidad física
 * @param {string} etiqueta_eje_x - Título de escala horizontal
 * @param {string} etiqueta_eje_y - Título de escala vertical
 * @returns {Chart} Instancia de Chart.js
 */
export function create_regression_chart(
  canvas_elemento,
  puntos_medicion,
  info_regresion = {},
  unidad_medida = '°P',
  etiqueta_eje_x = 'Lote Consecutivo',
  etiqueta_eje_y = 'Medición'
) {
  const pendiente_m = Number(info_regresion?.m ?? info_regresion?.slope ?? 0);
  const intercepto_b = Number(info_regresion?.b ?? info_regresion?.intercept ?? 0);
  const coeficiente_r2 = Number(info_regresion?.r2 ?? info_regresion?.r_squared ?? 0);
  const correlacion_r = Number(info_regresion?.r ?? 0);
  const error_estandar_se = Number(info_regresion?.se ?? 0);
  const datos_linea_tendencia = Array.isArray(info_regresion?.trendlineData) ? info_regresion.trendlineData : [];
  const tema_colores = get_chart_theme_colors();

  const todos_valores_x = [...puntos_medicion.map(p => Number(p.x)), ...datos_linea_tendencia.map(p => Number(p.x))].filter(v => !isNaN(v));
  const todos_valores_y = [...puntos_medicion.map(p => Number(p.y)), ...datos_linea_tendencia.map(p => Number(p.y))].filter(v => !isNaN(v));

  const {
    bound_min_x,
    bound_max_x,
    bound_min_y,
    bound_max_y,
    view_min_y,
    view_max_y,
    span_x,
    span_y
  } = calcular_limites_encuadre(todos_valores_x, todos_valores_y);

  const etiqueta_ajuste = `Ajuste: y = ${pendiente_m.toFixed(4)}x ${intercepto_b >= 0 ? '+' : ''}${intercepto_b.toFixed(3)} (R²: ${coeficiente_r2.toFixed(3)} | r: ${correlacion_r.toFixed(3)})`;

  const grafica_regresion = new Chart(canvas_elemento, {
    type: 'scatter',
    data: {
      datasets: [
        {
          type: 'line',
          label: etiqueta_ajuste,
          data: datos_linea_tendencia,
          borderColor: '#DC2626',
          borderWidth: 2,
          pointRadius: 0,
          fill: false,
          order: 1
        },
        {
          type: 'scatter',
          label: 'Valores Observados',
          data: puntos_medicion,
          backgroundColor: tema_colores.is_dark ? 'rgba(96, 165, 250, 0.85)' : 'rgba(26, 35, 126, 0.75)',
          borderColor: tema_colores.is_dark ? '#60A5FA' : '#1A237E',
          borderWidth: 1,
          pointRadius: 4,
          pointHoverRadius: 6,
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
            color: tema_colores.text,
            font: { family: FAMILIA_FUENTE_BASE, size: 9.5, weight: '600' },
            usePointStyle: true,
            boxWidth: 7,
            padding: 6
          }
        },
        zoom: {
          limits: {
            x: { min: bound_min_x, max: bound_max_x, minRange: span_x * 0.04 },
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
            title_prefix: 'Línea Vertical',
            x_label: etiqueta_eje_x,
            y_label: etiqueta_eje_y,
            is_regression: true,
            unit: unidad_medida,
            m: pendiente_m,
            b: intercepto_b,
            se: error_estandar_se
          })
        }
      },
      scales: {
        x: {
          title: { display: true, text: etiqueta_eje_x, color: tema_colores.is_dark ? '#93C5FD' : '#1E293B', font: { size: 9.5, weight: 'bold' } },
          grid: { color: tema_colores.grid },
          ticks: { color: tema_colores.ticks, font: { size: 8.5 } },
          min: bound_min_x,
          max: bound_max_x
        },
        y: {
          title: { display: true, text: etiqueta_eje_y, color: tema_colores.is_dark ? '#93C5FD' : '#1E293B', font: { size: 9.5, weight: 'bold' } },
          grid: { color: tema_colores.grid },
          ticks: { color: tema_colores.ticks, font: { size: 8.5 } },
          min: view_min_y ?? bound_min_y,
          max: view_max_y ?? bound_max_y
        }
      }
    }
  });

  configurar_inspector_lateral_dispersion(grafica_regresion, canvas_elemento, {
    title_prefix: 'Línea Vertical', x_label: etiqueta_eje_x, y_label: etiqueta_eje_y,
    is_regression: true, unit: unidad_medida, m: pendiente_m, b: intercepto_b, se: error_estandar_se
  });
  attach_chart_zoom_reset(canvas_elemento, grafica_regresion);
  return grafica_regresion;
}
