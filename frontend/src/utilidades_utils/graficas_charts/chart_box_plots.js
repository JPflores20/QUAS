/**
 * En esta parte desarrollé: ==============================================================================
 * PROPIEDAD INTELECTUAL Y FIRMA DIGITAL
 * CREADOR DEL PROGRAMA: Ing. José Eduardo Ureño Flores
 * SISTEMA: QUAS Lab — Control Estadístico y Calidad de Procesos Cerveceros
 * Queda prohibida la remoción o alteración de esta firma sin la clave autorizada.
 * ==============================================================================
 * 
 * chart_box_plots.js
 * Diagramas de Caja y Bigotes (Box Plots) de Alta Precisión.
 * Para Equipos, Marcas y Responsables con resumen de 5 números (Min, Q1, Mediana, Q3, Max)
 * y líneas de especificación LI / LS.
 * Cumple con estándar snake_case y límite estricto de menos de 200 líneas.
 */

import Chart from 'chart.js/auto';
import { get_chart_theme_colors, attach_chart_zoom_reset, create_scrollable_html_tooltip } from './chart_plugins.js';
import { calcular_estadisticas_box_plots, construir_datasets_box_plot, calcular_limites_eje_y_box } from './chart_box_stats.js';
import { configurar_inspector_lateral_box } from './chart_box_inspector.js';

const FAMILIA_FUENTE_BASE = "'Inter', -apple-system, BlinkMacSystemFont, sans-serif";

/**
 * Crea un gráfico Box Plot interactivo con zona sombreada y bigotes.
 * @param {HTMLCanvasElement} canvas_elemento - Canvas para renderizado
 * @param {Object} datos_grafico - { labels, data_by_group, lower_limit, upper_limit, unit }
 * @returns {Chart} Instancia creada de Chart.js
 */
export function create_box_plot_chart(canvas_elemento, datos_grafico) {
  const {
    labels: etiquetas_grupos,
    data_by_group: datos_por_grupo,
    lower_limit: limite_inferior,
    upper_limit: limite_superior,
    unit: unidad_medida = '°P',
    limits_by_group = null,
    is_multibrand = false,
    samples_by_group = null,
    proceso = 'fermentaciones'
  } = datos_grafico;

  const tiene_limites = !is_multibrand && ((limite_inferior != null && !isNaN(limite_inferior)) || (limite_superior != null && !isNaN(limite_superior)));
  const estadisticas_cajas = calcular_estadisticas_box_plots(etiquetas_grupos, datos_por_grupo);
  const tema_colores = get_chart_theme_colors();

  const datasets_cajas = construir_datasets_box_plot(
    etiquetas_grupos,
    estadisticas_cajas,
    tiene_limites,
    limite_inferior,
    limite_superior,
    tema_colores
  );

  const limites_y_box = calcular_limites_eje_y_box(estadisticas_cajas, tiene_limites, limite_inferior, limite_superior);
  const grafica_caja = new Chart(canvas_elemento, {
    type: 'bar',
    data: {
      labels: etiquetas_grupos,
      datasets: datasets_cajas
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      animation: false,
      interaction: {
        mode: 'index',
        intersect: false
      },
      plugins: {
        legend: {
          display: true,
          position: 'top',
          labels: {
            color: tema_colores.text,
            font: { family: FAMILIA_FUENTE_BASE, size: 9, weight: '600' },
            usePointStyle: true,
            boxWidth: 7,
            padding: 6
          }
        },
        zoom: {
          limits: { x: { min: 'original', max: 'original' } },
          pan: { enabled: true, mode: 'xy', threshold: 8 },
          zoom: { wheel: { enabled: true, speed: 0.08 }, pinch: { enabled: true }, mode: 'xy' }
        },
        tooltip: {
          enabled: false,
          external: create_scrollable_html_tooltip({
            custom_renderer: (_, tooltip_evento) => {
              const indice_activo = tooltip_evento.dataPoints?.[0]?.dataIndex;
              if (indice_activo === undefined || indice_activo === null || indice_activo < 0 || indice_activo >= estadisticas_cajas.length) return null;
              const estadisticas = estadisticas_cajas[indice_activo];
              const nombre_etiqueta = etiquetas_grupos[indice_activo] || `Grupo #${indice_activo + 1}`;

              const lim_actual = (limits_by_group && limits_by_group[indice_activo])
                ? limits_by_group[indice_activo]
                : { min: limite_inferior, max: limite_superior };
              const li_val = lim_actual.min != null && !isNaN(lim_actual.min) ? Number(lim_actual.min) : null;
              const ls_val = lim_actual.max != null && !isNaN(lim_actual.max) ? Number(lim_actual.max) : null;
              const tiene_lims_grupo = li_val != null || ls_val != null;

              if (!estadisticas || estadisticas.n === 0) {
                return {
                  icon: '📊',
                  title: `Distribución: ${nombre_etiqueta}`,
                  badge: '0 muestras',
                  card_title: 'Distribución Estadística (Box Plot)',
                  pin_index: indice_activo,
                  rows: [
                    { label: 'Muestras analizadas:', val: '0 registros' },
                    ...(tiene_lims_grupo ? [
                      { label: 'Límites (LI — LS):', val: `${li_val != null ? li_val.toFixed(2) : '-'} — ${ls_val != null ? ls_val.toFixed(2) : '-'} ${unidad_medida}`, color: '#DC2626' }
                    ] : []),
                    { label: 'Estatus:', val: '⚪ Sin datos en el periodo', color: '#94A3B8' }
                  ]
                };
              }

              const esta_fuera = tiene_lims_grupo && (
                (li_val != null && estadisticas.min < li_val) ||
                (ls_val != null && estadisticas.max > ls_val)
              );
              const texto_estatus = esta_fuera ? '🔴 Fuera de Especificación' : '🟢 Conforme';
              const color_estatus = esta_fuera ? '#EF4444' : '#10B981';

              return {
                icon: '📊',
                title: `Distribución: ${nombre_etiqueta}`,
                badge: `${estadisticas.n} ${estadisticas.n === 1 ? 'muestra' : 'muestras'}`,
                card_title: 'Distribución Estadística (Box Plot)',
                pin_index: indice_activo,
                rows: [
                  { label: 'Mediana (Q2):', val: `${estadisticas.median != null && !isNaN(estadisticas.median) ? Number(estadisticas.median).toFixed(3) : '-'} ${unidad_medida}`, color: '#0284C7' },
                  { label: 'Media (Promedio):', val: `${estadisticas.mean != null && !isNaN(estadisticas.mean) ? Number(estadisticas.mean).toFixed(3) : '-'} ${unidad_medida}`, color: '#10B981' },
                  { label: 'Caja (Q1 — Q3):', val: `${estadisticas.q1 != null && !isNaN(estadisticas.q1) ? Number(estadisticas.q1).toFixed(3) : '-'} — ${estadisticas.q3 != null && !isNaN(estadisticas.q3) ? Number(estadisticas.q3).toFixed(3) : '-'} ${unidad_medida}` },
                  { label: 'Rango IQR:', val: `${estadisticas.iqr != null && !isNaN(estadisticas.iqr) ? Number(estadisticas.iqr).toFixed(3) : '-'} ${unidad_medida}` },
                  { label: 'Mínimo — Máximo:', val: `${estadisticas.min != null && !isNaN(estadisticas.min) ? Number(estadisticas.min).toFixed(3) : '-'} — ${estadisticas.max != null && !isNaN(estadisticas.max) ? Number(estadisticas.max).toFixed(3) : '-'} ${unidad_medida}` },
                  ...(tiene_lims_grupo ? [
                    { label: 'Límites (LI — LS):', val: `${li_val != null ? li_val.toFixed(2) : '-'} — ${ls_val != null ? ls_val.toFixed(2) : '-'} ${unidad_medida}`, color: esta_fuera ? '#DC2626' : '#10B981' }
                  ] : []),
                  { label: 'Estatus Metrológico:', val: texto_estatus, color: color_estatus }
                ]
              };
            }
          })
        }
      },
      scales: {
        x: {
          grid: { display: false },
          ticks: {
            color: tema_colores.ticks,
            font: { size: etiquetas_grupos.length > 12 ? 8 : 9, family: FAMILIA_FUENTE_BASE },
            autoSkip: false,
            minRotation: etiquetas_grupos.length > 8 ? 35 : 0,
            maxRotation: etiquetas_grupos.length > 8 ? 60 : 40
          }
        },
        y: {
          beginAtZero: false,
          ...(limites_y_box.min !== undefined ? { min: limites_y_box.min, max: limites_y_box.max } : {}),
          grid: { color: tema_colores.grid },
          ticks: { color: tema_colores.ticks, maxTicksLimit: 7, font: { size: 9, family: FAMILIA_FUENTE_BASE } },
          title: { display: true, text: unidad_medida, color: tema_colores.is_dark ? '#93C5FD' : '#1E293B', font: { size: 9.5, weight: 'bold' } }
        }
      }
    }
  });

  configurar_inspector_lateral_box(grafica_caja, canvas_elemento, {
    etiquetas_grupos,
    estadisticas_cajas,
    tiene_limites,
    limite_inferior,
    limite_superior,
    limits_by_group,
    samples_by_group,
    proceso,
    unidad_medida
  });

  attach_chart_zoom_reset(canvas_elemento, grafica_caja);
  return grafica_caja;
}
