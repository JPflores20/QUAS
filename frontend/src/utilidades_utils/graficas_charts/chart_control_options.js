/**
 * En esta parte desarrollé: ==============================================================================
 * PROPIEDAD INTELECTUAL Y FIRMA DIGITAL
 * CREADOR DEL PROGRAMA: Ing. José Eduardo Ureño Flores
 * SISTEMA: QUAS Lab — Control Estadístico y Calidad de Procesos Cerveceros
 * 
 * chart_control_options.js
 * Opciones de configuración visual, ejes y tooltips interactivos para cartas de control SPC.
 * Cumple con estándar snake_case y límite estricto de menos de 200 líneas.
 * ==============================================================================
 */

import { get_chart_theme_colors, create_scrollable_html_tooltip } from './chart_plugins.js';

const FAMILIA_FUENTE_BASE = "'Inter', -apple-system, BlinkMacSystemFont, sans-serif";

/**
 * Genera la configuración de opciones para una gráfica de control (X̄ o S).
 * @param {string} titulo_texto - Nombre descriptivo de la gráfica
 * @param {string} unidad_medicion - Unidad física del parámetro cervecero
 * @param {number} limite_superior_control - Límite de control superior (LSC)
 * @param {number} limite_inferior_control - Límite de control inferior (LIC)
 * @param {number} linea_central - Línea central de proceso (CL / Media)
 * @returns {Object} Configuración completa para Chart.js
 */
export function get_control_chart_options(
  titulo_texto,
  unidad_medicion,
  limite_superior_control,
  limite_inferior_control,
  linea_central
) {
  const tema_colores = get_chart_theme_colors();

  return {
    responsive: true,
    maintainAspectRatio: false,
    animation: false,
    layout: { padding: { left: 6, right: 14, top: 4 } },
    interaction: {
      mode: 'index',
      intersect: false,
      axis: 'x'
    },
    plugins: {
      legend: {
        display: true,
        position: 'top',
        labels: {
          color: tema_colores.text,
          font: { family: FAMILIA_FUENTE_BASE, size: 8.5, weight: '600' },
          boxWidth: 7,
          boxHeight: 7,
          padding: 4,
          usePointStyle: true
        }
      },
      zoom: {
        limits: {
          x: { min: 'original', max: 'original', minRange: 3 }
        },
        pan: {
          enabled: true,
          mode: 'x',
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
          mode: 'x'
        }
      },
      tooltip: {
        enabled: false,
        external: create_scrollable_html_tooltip({
          custom_renderer: (grafica_instancia, tooltip_evento) => {
            const indice_activo = tooltip_evento.dataPoints?.[0]?.dataIndex;
            if (indice_activo === undefined || indice_activo === null) return null;
            const conjunto_datos = grafica_instancia.data.datasets?.[0];
            const valor_punto = conjunto_datos?.data?.[indice_activo];
            if (valor_punto === undefined || valor_punto === null || isNaN(valor_punto)) return null;

            const etiqueta_punto = grafica_instancia.data.labels?.[indice_activo] || `Subgrupo #${indice_activo + 1}`;
            const esta_fuera_de_control = valor_punto > limite_superior_control || valor_punto < limite_inferior_control;
            const texto_estatus = esta_fuera_de_control ? '🔴 Fuera de Control (3σ)' : '🟢 En Control Estadístico';
            const color_estatus = esta_fuera_de_control ? '#EF4444' : '#10B981';

            return {
              icon: '📈',
              title: `${titulo_texto}: ${etiqueta_punto}`,
              badge: esta_fuera_de_control ? '⚠ Alerta' : '✓ En Control',
              card_title: 'Parámetros de Control Estadístico (3σ)',
              pin_index: indice_activo,
              detail_btn_label: '🔬 Ver muestras del subgrupo ▸',
              rows: [
                {
                  label: 'Medición Subgrupo:',
                  val: `${valor_punto.toFixed(3)} ${unidad_medicion}`,
                  color: esta_fuera_de_control ? '#EF4444' : '#0284C7'
                },
                {
                  label: 'Línea Central (CL):',
                  val: `${linea_central.toFixed(3)} ${unidad_medicion}`,
                  color: '#10B981'
                },
                {
                  label: 'Límite Superior (LSC):',
                  val: `${limite_superior_control.toFixed(3)} ${unidad_medicion}`,
                  color: '#DC2626'
                },
                {
                  label: 'Límite Inferior (LIC):',
                  val: `${limite_inferior_control.toFixed(3)} ${unidad_medicion}`,
                  color: '#F59E0B'
                },
                {
                  label: 'Estatus Metrológico:',
                  val: texto_estatus,
                  color: color_estatus
                }
              ]
            };
          }
        })
      }
    },
    scales: {
      x: {
        offset: true,
        grid: { color: tema_colores.grid },
        ticks: { color: tema_colores.ticks, font: { size: 8.5, family: FAMILIA_FUENTE_BASE }, maxRotation: 40 }
      },
      y: {
        beginAtZero: String(titulo_texto).includes('Carta S'),
        grace: '6%',
        grid: { color: tema_colores.grid },
        ticks: { color: tema_colores.ticks, maxTicksLimit: 6, font: { size: 8.5, family: FAMILIA_FUENTE_BASE } },
        title: {
          display: true,
          text: `${titulo_texto} (${unidad_medicion})`,
          color: tema_colores.is_dark ? '#93C5FD' : '#1E293B',
          font: { size: 9, weight: 'bold' }
        }
      }
    }
  };
}
