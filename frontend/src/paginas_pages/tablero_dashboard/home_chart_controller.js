/**
 * En esta parte desarrollé: ==============================================================================
 * PROPIEDAD INTELECTUAL Y FIRMA DIGITAL
 * CREADOR DEL PROGRAMA: Ing. José Eduardo Ureño Flores
 * SISTEMA: QUAS Lab — Control Estadístico y Calidad de Procesos Cerveceros
 * Queda prohibida la remoción o alteración de esta firma sin la clave autorizada.
 * ==============================================================================
 * 
 * home_chart_controller.js
 * Coordinación de gráficas en el dashboard, navegadores horizontales y temas visuales.
 * Desarrollado por: Ing. José Eduardo Ureño Flores
 */

import Chart from 'chart.js/auto';
import html2canvas from 'html2canvas';
import { render_all_dashboard_charts } from '../../utilidades_utils/graficas_charts/dashboard_charts.js';
import { attach_horizontal_chart_navigator } from '../../utilidades_utils/graficas_charts/chart_navigator.js';
import { apply_chart_global_defaults } from '../../utilidades_utils/graficas_charts/chart_plugins.js';
import { stamp_author_watermark_on_canvas } from '../../utilidades_utils/seguridad_security/dom_author_seal.js';

let active_charts = [];

export function cleanup_dashboard_charts() {
  active_charts.forEach(grafica => {
    try { grafica?.destroy(); } catch (err) {}
  });
  active_charts = [];

  const canvas_elements = document.querySelectorAll('canvas:not(.modal_canvas)');
  canvas_elements.forEach(canvas => {
    try {
      const existente = Chart.getChart(canvas);
      if (existente) existente.destroy();
    } catch (err) {}
  });

  document.querySelectorAll('.quas_scrollable_html_tooltip:not(#precision_chart_modal *)').forEach(el => el.remove());
  document.querySelectorAll('.quas_tooltip_pinned').forEach(el => el.remove());
}

export function get_active_charts() {
  return active_charts;
}

export function render_dashboard_charts_with_navigators(parametros) {
  if (!parametros) return [];
  cleanup_dashboard_charts();
  active_charts = render_all_dashboard_charts(parametros);

  const total_lotes = parametros.values.length;
  const total_subgrupos = Math.max(1, Math.ceil(total_lotes / 4));

  const win_trend = total_lotes <= 12 ? Math.max(1, total_lotes) : 12;
  const mapas_hnav = [
    { id_hnav: 'hnav_trend', id_chart: 'chart_trend', tam: total_lotes, win: win_trend, unit: parametros.proceso === 'mostos' ? 'Puntos' : 'Lotes' },
    { id_hnav: 'hnav_x_bar', id_chart: 'chart_x_bar', tam: total_subgrupos, win: 25, unit: 'Subgrupos' },
    { id_hnav: 'hnav_s_bar', id_chart: 'chart_s_bar', tam: total_subgrupos, win: 25, unit: 'Subgrupos' },
    { id_hnav: 'hnav_normal_prob', id_chart: 'chart_normal_prob', tam: total_lotes, win: 'all', unit: 'Muestras' },
    { id_hnav: 'hnav_regression', id_chart: 'chart_regression', tam: total_lotes, win: 'all', unit: 'Muestras' },
    { id_hnav: 'hnav_scatter', id_chart: 'chart_scatter', tam: total_lotes, win: 'all', unit: 'Muestras' }
  ];

  mapas_hnav.forEach(item => {
    const el_hnav = document.getElementById(item.id_hnav);
    const inst_chart = Chart.getChart(item.id_chart);
    if (el_hnav && inst_chart) {
      try {
        attach_horizontal_chart_navigator(el_hnav, inst_chart, item.tam, { default_window: item.win, unit: item.unit });
      } catch (nav_err) {
        console.error(`[NAVIGATOR] Error en ${item.id_hnav}:`, nav_err);
      }
    }
  });

  return active_charts;
}

export function init_theme_mode() {
  const tema_guardado = localStorage.getItem('quas_theme_mode');
  const es_oscuro = tema_guardado === 'dark' || document.body.classList.contains('dark_mode_active');
  if (es_oscuro) document.body.classList.add('dark_mode_active');
  else document.body.classList.remove('dark_mode_active');
  update_theme_icon(es_oscuro);
}

export function update_theme_icon(es_oscuro) {
  const buttons = [
    [document.getElementById('navbar_btn_toggle_theme'), document.getElementById('navbar_theme_icon')],
    [document.getElementById('home_btn_toggle_theme'), document.getElementById('home_theme_icon')]
  ];
  buttons.forEach(([btn, icon]) => {
    if (!btn) return;
    const target_icon = icon || btn.querySelector('span') || btn;
    target_icon.textContent = es_oscuro ? '☀️' : '🌙';
    btn.title = es_oscuro ? 'Cambiar a Modo Claro' : 'Cambiar a Modo Oscuro';
  });
}

export function toggle_theme_mode(re_render_callback) {
  const es_oscuro = document.body.classList.toggle('dark_mode_active');
  try { localStorage.setItem('quas_theme_mode', es_oscuro ? 'dark' : 'light'); } catch (err) {}
  update_theme_icon(es_oscuro);
  apply_chart_global_defaults();
  if (typeof re_render_callback === 'function') re_render_callback();}

export function toggle_filter_drawer() {
  const drawer = document.getElementById('precision_filter_drawer');
  const icon = document.getElementById('icon_toggle_filters');
  const text = document.getElementById('text_toggle_filters');
  if (!drawer) return;

  drawer.classList.toggle('is_collapsed');
  const esta_colapsado = drawer.classList.contains('is_collapsed');
  if (icon) icon.textContent = esta_colapsado ? '🎛️' : '👁️';
  if (text) text.textContent = esta_colapsado ? 'Mostrar Filtros' : 'Ocultar Filtros';
}

export async function capture_dashboard_png() {
  const btn = document.getElementById('btn_capture_dashboard');
  const target = document.getElementById('dashboard_content_flow');
  if (!target) return;

  const texto_original = btn ? btn.innerHTML : '';
  if (btn) btn.innerHTML = '<span>⏳</span> Generando...';

  try {
    const canvas = await html2canvas(target, { scale: 2, useCORS: true, logging: false, backgroundColor: '#EEF2F6' });
    stamp_author_watermark_on_canvas(canvas);
    const enlace = document.createElement('a');
    const cadena_fecha = new Date().toISOString().slice(0, 10);
    enlace.download = `dashboard-${cadena_fecha}.png`;
    enlace.href = canvas.toDataURL('image/png');
    document.body.appendChild(enlace);
    enlace.click();
    document.body.removeChild(enlace);
  } catch (err) {
    console.error('Error al capturar dashboard en PNG:', err);
  } finally {
    if (btn) btn.innerHTML = texto_original;
  }
}
