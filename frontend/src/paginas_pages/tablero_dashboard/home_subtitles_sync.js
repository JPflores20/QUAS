/**
 * En esta parte desarrollé: ==============================================================================
 * PROPIEDAD INTELECTUAL Y FIRMA DIGITAL
 * CREADOR DEL PROGRAMA: Ing. José Eduardo Ureño Flores
 * SISTEMA: QUAS Lab — Control Estadístico y Calidad de Procesos Cerveceros
 * Queda prohibida la remoción o alteración de esta firma sin la clave autorizada.
 * ==============================================================================
 *
 * home_subtitles_sync.js
 * Sincronización de subtítulos y badges multi-indicador de las tarjetas del Dashboard.
 * Desarrollado por: Ing. José Eduardo Ureño Flores
 */

import { format_param_name } from './home_data_extractor.js';
import { get_correlation_variables } from '../../utilidades_utils/especificaciones_pts/constants.js';

/**
 * Actualiza los subtítulos y etiquetas VS de todas las tarjetas analíticas en /home.
 * @param {string} param_key - Parámetro principal activo
 * @param {string|null} comp_key - Parámetro secundario de comparación
 * @param {Array<string>} multi_ind - Lista de indicadores seleccionados
 */
export function sincronizar_subtitulos_tarjetas(param_key, comp_key, multi_ind, proceso = 'mostos') {
  const tiene_multi = multi_ind.length > 1;
  const es_dual = tiene_multi && Boolean(comp_key);
  const badge_trend = document.getElementById('badge_vs_trend');
  const badge_reg = document.getElementById('badge_vs_regression');
  const badge_scat = document.getElementById('badge_vs_scatter');

  if (badge_trend) {
    badge_trend.style.display = tiene_multi ? 'inline-flex' : 'none';
    if (tiene_multi) badge_trend.textContent = `🔄 MULTI-INDICADOR (${multi_ind.length} LÍNEAS ACTIVAS)`;
  }
  if (badge_reg) badge_reg.style.display = es_dual ? 'inline-flex' : 'none';
  if (badge_scat) badge_scat.style.display = es_dual ? 'inline-flex' : 'none';

  const sub_trend = document.getElementById('subtitle_trend');
  if (sub_trend) sub_trend.textContent = tiene_multi ? `Multi-Línea: ${multi_ind.map(indicador => format_param_name(indicador)).join(' vs ')}` : `${format_param_name(param_key)} vs Lote`;

  const sub_hist = document.getElementById('subtitle_histogram');
  if (sub_hist) sub_hist.textContent = `Distribución de Frecuencias de ${format_param_name(param_key)}`;

  const sub_reg = document.getElementById('subtitle_regression');
  if (sub_reg) sub_reg.textContent = es_dual ? `Ajuste Bivariable: ${format_param_name(param_key)} vs ${format_param_name(comp_key)}` : `Ajuste de Tendencia: ${format_param_name(param_key)} vs Lote Consecutivo`;

  const sub_scat = document.getElementById('subtitle_scatter');
  if (sub_scat) sub_scat.textContent = es_dual ? `Dispersión: ${format_param_name(param_key)} vs ${format_param_name(comp_key)}` : `Dispersión de Muestras: ${format_param_name(param_key)} por Lote`;

  const badge_brand_hint = document.getElementById('badge_brand_multi_hint');
  const sub_box_brand = document.getElementById('subtitle_box_brand');
  if (sub_box_brand) sub_box_brand.textContent = `Box Plot Multimarca (${format_param_name(param_key)})`;
  if (badge_brand_hint) {
    if (tiene_multi && comp_key) {
      badge_brand_hint.style.display = 'inline-flex';
      badge_brand_hint.innerHTML = `💡 Mostrando <strong>${format_param_name(param_key)}</strong> · Para ver <strong>${format_param_name(comp_key)}</strong> entra al expandido ⛶`;
    } else {
      badge_brand_hint.style.display = 'none';
    }
  }
  const sub_corr = document.getElementById('subtitle_correlation_matrix');
  if (sub_corr) {
    const siglas = { ph: 'pH', emo: 'EMO', color: 'Color', fr: 'FR', rdf: 'RDF', extracto_aparente: 'EA', extracto_real: 'ER', alcohol_volumen: 'AV', co2: 'CO2', o2: 'O2' };
    sub_corr.textContent = `Coeficientes de Pearson (${get_correlation_variables(proceso).map(clave => siglas[clave] || clave).join(', ')})`;
  }
  const tit_resp = document.getElementById('title_box_responsible');
  const sub_resp = document.getElementById('subtitle_box_responsible');
  if (tit_resp) tit_resp.textContent = proceso === 'mostos' ? 'VARIABILIDAD POR LÍNEA DE PRODUCCIÓN' : 'VARIABILIDAD POR TURNO';
  if (sub_resp) sub_resp.textContent = proceso === 'mostos' ? 'Línea 1, Línea 2, Línea 3 y Línea 4' : 'Matutino, Vespertino y Nocturno';
  const sub_equip = document.getElementById('subtitle_box_equipment');
  if (sub_equip) {
    const mapa_equip = {
      mostos: 'Box Plot por Tanques TCC (Mostos)',
      fermentaciones: 'Box Plot por Tanques de Fermentación (TK)',
      reposos: 'Box Plot por Tanques de Reposo (TK)',
      integrado: 'Box Plot por Tanques de Cerveza Brillante (BBT)'
    };
    sub_equip.textContent = mapa_equip[proceso] || 'Box Plot por Equipos / Tanques';
  }
}
