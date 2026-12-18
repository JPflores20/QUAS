/**
 * En esta parte desarrollé: ==============================================================================
 * PROPIEDAD INTELECTUAL Y FIRMA DIGITAL
 * CREADOR DEL PROGRAMA: Ing. José Eduardo Ureño Flores
 * SISTEMA: QUAS Lab — Control Estadístico y Calidad de Procesos Cerveceros
 * Queda prohibida la remoción o alteración de esta firma sin la clave autorizada.
 * ==============================================================================
 *
 * home_modal_table_brands.js
 * Tabla comparativa multimarca de cuartiles, dispersión y cumplimiento PTS.
 * Desarrollado por: Ing. José Eduardo Ureño Flores
 */

import { format_param_name, extract_raw_value } from '../home_data_extractor.js';
import { get_all_brand_definitions } from '../../../utilidades_utils/especificaciones_pts/constants.js';
import { normalize_brand_key, get_brand_specifications_master } from '../../../utilidades_utils/especificaciones_pts/quality_brand_normalizer.js';
import { get_mostos_data, get_fermentaciones_data, get_reposos_data, get_integrado_data } from '../../../servicios_datos_services/data_service.js';
import { calculate_percentile } from '../../../utilidades_utils/estadistica_spc/statistics.js';

/**
 * Construye el HTML de la tabla comparativa multimarca del modal expandido.
 * @param {Object} parametros - Contexto analítico activo
 * @returns {string} HTML de tabla comparativa
 */
export function build_brand_comparison_table(parametros) {
  let base_datos = [];
  if (parametros.is_tank_filtered && Array.isArray(parametros.raw_records)) {
    base_datos = parametros.raw_records.map(r => r?.raw_record || r);
  } else {
    try {
      if (parametros.proceso === 'mostos') base_datos = get_mostos_data('TODAS') || [];
      else if (parametros.proceso === 'reposos') base_datos = get_reposos_data('TODAS') || [];
      else if (parametros.proceso === 'integrado') base_datos = get_integrado_data('TODAS') || [];
      else if (parametros.proceso === 'Todos') {
        base_datos = [
          ...(get_mostos_data('TODAS') || []), ...(get_fermentaciones_data('TODAS') || []),
          ...(get_reposos_data('TODAS') || []), ...(get_integrado_data('TODAS') || [])
        ];
      } else base_datos = get_fermentaciones_data('TODAS') || [];
    } catch (data_error) {
      base_datos = [];
    }
  }

  const hojas_no_marca = new Set(['LISTAS', 'CATALOGOS', 'BD', 'RESTOS', 'CMF', 'CARATULA', 'RESUMEN', 'HOJA1', 'TABLA', 'SIC']);
  const registros_limpios = base_datos.filter(registro => {
    const hoja = String(registro.categoria || registro.pestaña || '').trim().toUpperCase();
    return !(hojas_no_marca.has(hoja) && !registro.marca);
  });

  const definiciones_marcas = get_all_brand_definitions();
  const param_activo = parametros.active_modal_param || parametros.parameter_key;

  const mapa_valores = new Map();
  definiciones_marcas.forEach(def => mapa_valores.set(def.key, []));

  registros_limpios.forEach(registro => {
    const raw_marca = registro.marca || registro.categoria || registro.pestaña;
    const marca_norm = normalize_brand_key(String(raw_marca || ''));
    if (!marca_norm) return;
    const def = definiciones_marcas.find(d => d.key === marca_norm || d.aliases.includes(marca_norm) || d.aliases.includes(String(raw_marca).trim().toUpperCase()));
    if (!def) return;
    const valor_num = extract_raw_value(registro, param_activo, parametros.proceso || 'fermentacion');
    if (valor_num !== null) mapa_valores.get(def.key).push(valor_num);
  });

  const marcas_vis = parametros.is_tank_filtered
    ? definiciones_marcas.filter(m => (mapa_valores.get(m.key) || []).length > 0)
    : definiciones_marcas;
  const lista_m = marcas_vis.length > 0 ? marcas_vis : definiciones_marcas;

  let rows_html = '';
  lista_m.forEach((marca_def) => {
    let valores_marca = [];
    if (!parametros.is_tank_filtered && marca_def.key === parametros.brand_key && param_activo === parametros.parameter_key && parametros.values && parametros.values.length > 0) {
      valores_marca = parametros.values.filter(v => typeof v === 'number' && !isNaN(v));
    } else {
      valores_marca = (mapa_valores.get(marca_def.key) || []).filter(v => typeof v === 'number' && !isNaN(v));
    }

    const sample_count = valores_marca.length;
    const esp_marca = get_brand_specifications_master(marca_def.key, parametros.proceso || 'fermentaciones') || {};
    const esp_param = esp_marca[param_activo] || parametros.limits || {};
    const li_val = esp_param.min != null && !isNaN(esp_param.min) ? Number(esp_param.min) : null;
    const ls_val = esp_param.max != null && !isNaN(esp_param.max) ? Number(esp_param.max) : null;

    if (sample_count === 0) {
      rows_html += `
        <tr>
          <td class="font_semibold">${marca_def.label}</td>
          <td class="text_center text_muted">0</td>
          <td class="text_center text_muted">—</td>
          <td class="text_center text_muted">—</td>
          <td class="text_center text_muted">—</td>
          <td class="text_center text_muted">—</td>
          <td class="text_center text_muted">—</td>
          <td class="text_center text_muted">${li_val != null ? li_val.toFixed(2) : '-'} — ${ls_val != null ? ls_val.toFixed(2) : '-'}</td>
          <td class="text_center"><span class="table_status_badge status_muted">⚪ Sin Muestras</span></td>
        </tr>
      `;
      return;
    }

    const ordenados = [...valores_marca].sort((first_val, second_val) => first_val - second_val);
    const min_val = ordenados[0];
    const max_val = ordenados[ordenados.length - 1];
    const mean_val = ordenados.reduce((acc, current_val) => acc + current_val, 0) / sample_count;
    const q1_val = calculate_percentile(ordenados, 0.25);
    const median_val = calculate_percentile(ordenados, 0.50);
    const q3_val = calculate_percentile(ordenados, 0.75);

    const tiene_limites = li_val != null || ls_val != null;
    const fuera_norma = tiene_limites && ((li_val != null && min_val < li_val) || (ls_val != null && max_val > ls_val));
    const status_badge = fuera_norma
      ? '<span class="table_status_badge status_danger">🔴 Fuera de Norma</span>'
      : '<span class="table_status_badge status_success">🟢 Conforme</span>';

    rows_html += `
      <tr>
        <td class="font_semibold text_cyan">${marca_def.label}</td>
        <td class="text_center font_bold">${sample_count}</td>
        <td class="text_right font_bold text_primary">${median_val.toFixed(3)} ${parametros.unit}</td>
        <td class="text_right font_medium">${mean_val.toFixed(3)}</td>
        <td class="text_center">${q1_val.toFixed(3)} — ${q3_val.toFixed(3)}</td>
        <td class="text_right">${min_val.toFixed(3)}</td>
        <td class="text_right">${max_val.toFixed(3)}</td>
        <td class="text_center font_bold">${li_val != null ? li_val.toFixed(2) : '-'} — ${ls_val != null ? ls_val.toFixed(2) : '-'}</td>
        <td class="text_center">${status_badge}</td>
      </tr>
    `;
  });

  return `
    <div class="modal_table_scroll_container">
      <div class="modal_table_toolbar">
        <span class="modal_table_badge">🍺 Comparativo Multimarca: <strong>${format_param_name(param_activo)} (${parametros.unit})</strong></span>
        <span class="modal_table_info">${lista_m.length} Marcas Analizadas</span>
      </div>
      <table class="modal_data_table">
        <thead>
          <tr>
            <th>Marca Comercial</th>
            <th class="text_center">N° Muestras</th>
            <th class="text_right">Mediana (Q2)</th>
            <th class="text_right">Media (x̄)</th>
            <th class="text_center">Caja (Q1 — Q3)</th>
            <th class="text_right">Mínimo</th>
            <th class="text_right">Máximo</th>
            <th class="text_center">Límites (LI — LS)</th>
            <th class="text_center">Estatus Metrológico</th>
          </tr>
        </thead>
        <tbody>${rows_html}</tbody>
      </table>
    </div>
  `;
}
