/**
 * En esta parte desarrollé: ==============================================================================
 * PROPIEDAD INTELECTUAL Y FIRMA DIGITAL
 * CREADOR DEL PROGRAMA: Ing. José Eduardo Ureño Flores
 * SISTEMA: QUAS Lab — Control Estadístico y Calidad de Procesos Cerveceros
 * 
 * chart_scatter_view.js
 * Generador de gráfica de dispersión (Scatter Plot) con línea de media horizontal.
 * Cumple con estándar snake_case y límite estricto de menos de 200 líneas.
 * ==============================================================================
 */

import Chart from 'chart.js/auto';
import { get_chart_theme_colors, attach_chart_zoom_reset, create_scrollable_html_tooltip } from './chart_plugins.js';
import { calcular_limites_encuadre } from './chart_bounds_helper.js';
import { configurar_inspector_lateral_dispersion } from './chart_generic_inspector.js';

const FAMILIA_FUENTE_BASE = "'Inter', -apple-system, BlinkMacSystemFont, sans-serif";

/**
 * Crea una gráfica de dispersión con línea de referencia para la media.
 * @param {HTMLCanvasElement} canvas_elemento - Elemento canvas en el DOM
 * @param {Array<{x: number, y: number}>} puntos_medicion - Datos observados
 * @param {string} etiqueta_eje_x - Nombre descriptivo para eje X
 * @param {string} etiqueta_eje_y - Nombre descriptivo para eje Y
 * @param {string} unidad_medida - Unidad técnica (°P, ASBC, pH, etc.)
 * @returns {Chart} Instancia de Chart.js
 */
export function create_scatter_chart(
  canvas_elemento,
  puntos_medicion,
  etiqueta_eje_x = 'Muestra N°',
  etiqueta_eje_y = 'Medición',
  unidad_medida = '°P'
) {
  const total_puntos = puntos_medicion.length;
  const media_eje_y = total_puntos > 0 ? puntos_medicion.reduce((acumulador, punto) => acumulador + (punto.y || 0), 0) / total_puntos : 0;
  const tema_colores = get_chart_theme_colors();

  const valores_eje_x = puntos_medicion.map(punto => Number(punto.x)).filter(valor => !isNaN(valor));
  const valores_eje_y = puntos_medicion.map(punto => Number(punto.y)).filter(valor => !isNaN(valor));

  const {
    bound_min_x,
    bound_max_x,
    bound_min_y,
    bound_max_y,
    view_min_y,
    view_max_y,
    span_x,
    span_y
  } = calcular_limites_encuadre(valores_eje_x, valores_eje_y);

  const grafica_dispersion = new Chart(canvas_elemento, {
    type: 'scatter',
    data: {
      datasets: [
        {
          label: 'Muestras Observadas',
          data: puntos_medicion,
          backgroundColor: tema_colores.is_dark ? 'rgba(96, 165, 250, 0.85)' : 'rgba(26, 35, 126, 0.75)',
          borderColor: tema_colores.is_dark ? '#60A5FA' : '#1A237E',
          borderWidth: 1,
          pointRadius: 4.5,
          pointHoverRadius: 7
        },
        {
          type: 'line',
          label: `Media Y (${media_eje_y.toFixed(3)})`,
          data: [
            { x: bound_min_x, y: media_eje_y },
            { x: bound_max_x, y: media_eje_y }
          ],
          borderColor: '#10B981',
          borderWidth: 1.5,
          borderDash: [4, 4],
          pointRadius: 0,
          fill: false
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
            title_prefix: 'Línea de Muestras',
            x_label: etiqueta_eje_x,
            y_label: etiqueta_eje_y,
            is_regression: false,
            unit: unidad_medida
          })
        }
      },
      scales: {
        x: {
          title: {
            display: true,
            text: etiqueta_eje_x,
            color: tema_colores.is_dark ? '#93C5FD' : '#1E293B',
            font: { size: 9.5, weight: 'bold' }
          },
          grid: { color: tema_colores.grid },
          ticks: { color: tema_colores.ticks, font: { size: 8.5 } },
          min: bound_min_x,
          max: bound_max_x
        },
        y: {
          title: {
            display: true,
            text: etiqueta_eje_y,
            color: tema_colores.is_dark ? '#93C5FD' : '#1E293B',
            font: { size: 9.5, weight: 'bold' }
          },
          grid: { color: tema_colores.grid },
          ticks: { color: tema_colores.ticks, font: { size: 8.5 } },
          min: view_min_y ?? bound_min_y,
          max: view_max_y ?? bound_max_y
        }
      }
    }
  });

  configurar_inspector_lateral_dispersion(grafica_dispersion, canvas_elemento, {
    title_prefix: 'Línea de Muestras', x_label: etiqueta_eje_x, y_label: etiqueta_eje_y, is_regression: false, unit: unidad_medida
  });
  attach_chart_zoom_reset(canvas_elemento, grafica_dispersion);
  return grafica_dispersion;
}
