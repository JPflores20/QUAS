/**
 * En esta parte desarrollé: ==============================================================================
 * PROPIEDAD INTELECTUAL Y FIRMA DIGITAL
 * CREADOR DEL PROGRAMA: Ing. José Eduardo Ureño Flores
 * SISTEMA: QUAS Lab — Control Estadístico y Calidad de Procesos Cerveceros
 * Queda prohibida la remoción o alteración de esta firma sin la clave autorizada.
 * ==============================================================================
 *
 * home_modal_panels.js
 * Paneles especializados del modal expandido: resumen estadístico y Box Plot multimarca.
 * Desarrollado por: Ing. José Eduardo Ureño Flores
 */

import { create_box_plot_chart } from '../../../utilidades_utils/graficas_charts/chart_box_plots.js';
import { get_mostos_data, get_fermentaciones_data, get_reposos_data, get_integrado_data } from '../../../servicios_datos_services/data_service.js';
import { get_all_brand_definitions } from '../../../utilidades_utils/especificaciones_pts/constants.js';
import { extract_raw_value } from '../home_data_extractor.js';
import { render_descriptive_stats_table, render_capacity_stats_table } from '../../../componentes_components/indicadores_kpi/stats_cards.js';
import { normalize_brand_key, get_brand_specifications_master } from '../../../utilidades_utils/especificaciones_pts/quality_brand_normalizer.js';

/**
 * Renderiza el resumen dual de estadística descriptiva y capacidad dentro del modal.
 * @param {HTMLElement} content_box - Contenedor DOM del modal
 * @param {Object} parametros - Parámetros estadísticos calculados
 */
export function render_modal_stats_summary(content_box, parametros) {
  const container = document.createElement('div');
  container.className = 'modal_stats_summary_wrapper';
  container.style.cssText = 'display: grid; grid-template-columns: repeat(auto-fit, minmax(360px, 1fr)); gap: 1.5rem; width: 100%; height: 100%; overflow-y: auto; padding: 1.25rem; box-sizing: border-box;';

  const desc_card = document.createElement('div');
  desc_card.className = 'modal_stats_card_box';
  desc_card.style.cssText = 'background: rgba(15, 23, 42, 0.4); border: 1px solid rgba(255, 255, 255, 0.1); border-radius: 12px; padding: 1.25rem;';
  desc_card.innerHTML = `
    <h3 class="modal_table_title" style="margin-top: 0; margin-bottom: 0.75rem; color: #38BDF8; font-size: 0.95rem;">📊 Estadística Descriptiva (ISO 7870 / Metrología)</h3>
    <div id="modal_stats_desc_inner"></div>
  `;

  const cap_card = document.createElement('div');
  cap_card.className = 'modal_stats_card_box';
  cap_card.style.cssText = 'background: rgba(15, 23, 42, 0.4); border: 1px solid rgba(255, 255, 255, 0.1); border-radius: 12px; padding: 1.25rem;';
  cap_card.innerHTML = `
    <h3 class="modal_table_title" style="margin-top: 0; margin-bottom: 0.75rem; color: #38BDF8; font-size: 0.95rem;">🎯 Capacidad y Desempeño del Proceso (SPC)</h3>
    <div id="modal_stats_cap_inner"></div>
  `;

  container.appendChild(desc_card);
  container.appendChild(cap_card);
  content_box.appendChild(container);

  const stats = parametros.stats;
  if (stats) {
    const desc_inner = desc_card.querySelector('#modal_stats_desc_inner');
    if (desc_inner) desc_inner.innerHTML = render_descriptive_stats_table(stats, parametros.unit);
    const cap_inner = cap_card.querySelector('#modal_stats_cap_inner');
    if (cap_inner) cap_inner.innerHTML = render_capacity_stats_table(stats);
  }
}

/**
 * Renderiza el gráfico Box Plot comparativo multimarca dentro del modal expandido.
 * @param {HTMLCanvasElement} canvas - Lienzo destino
 * @param {Object} parametros - Parámetros del dashboard
 * @param {number} target_nominal - Valor objetivo nominal
 * @param {Array} modal_chart_instances - Registro de instancias Chart.js activas
 */
export function render_modal_box_brands(canvas, parametros, target_nominal, modal_chart_instances) {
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

  const definiciones_marcas = get_all_brand_definitions();
  const mapa_alias_a_marca = new Map();
  const mapa_valores_por_marca = new Map();
  const mapa_muestras_por_marca = new Map();

  definiciones_marcas.forEach(marca_def => {
    mapa_valores_por_marca.set(marca_def.key, []);
    mapa_muestras_por_marca.set(marca_def.key, []);
    marca_def.aliases.forEach(alias_nombre => mapa_alias_a_marca.set(alias_nombre.toUpperCase(), marca_def));
    mapa_alias_a_marca.set(marca_def.key.toUpperCase(), marca_def);
  });

  const param_activo = parametros.active_modal_param || parametros.parameter_key;

  for (let indice = 0; indice < base_datos.length; indice++) {
    const registro = base_datos[indice];
    const raw_marca = registro.marca || registro.categoria || registro.pestaña || '';
    const marca_normalizada = normalize_brand_key(String(raw_marca));
    if (!marca_normalizada) continue;

    let definicion = mapa_alias_a_marca.get(marca_normalizada) || mapa_alias_a_marca.get(String(raw_marca).trim().toUpperCase());
    if (!definicion) {
      definicion = definiciones_marcas.find(d => d.key === marca_normalizada || d.aliases.includes(marca_normalizada));
    }
    if (!definicion) continue;

    const valor_num = extract_raw_value(registro, param_activo, parametros.proceso || 'fermentacion');
    if (valor_num !== null && !isNaN(valor_num)) {
      mapa_valores_por_marca.get(definicion.key).push(valor_num);
      mapa_muestras_por_marca.get(definicion.key).push({ valor: valor_num, registro });
    }
  }

  const marcas_vis = parametros.is_tank_filtered
    ? definiciones_marcas.filter(m => (mapa_valores_por_marca.get(m.key) || []).length > 0)
    : definiciones_marcas;
  const lista_m = marcas_vis.length > 0 ? marcas_vis : definiciones_marcas;
  const datos_marcas = lista_m.map((marca_def) => {
    if (!parametros.is_tank_filtered && marca_def.key === parametros.brand_key && param_activo === parametros.parameter_key && parametros.values && parametros.values.length > 0) {
      const filtrados = parametros.values.filter(v => typeof v === 'number' && !isNaN(v));
      return filtrados.length > 0 ? filtrados : (mapa_valores_por_marca.get(marca_def.key) || []);
    }
    return mapa_valores_por_marca.get(marca_def.key) || [];
  });
  const samples_by_group = lista_m.map(marca_def => mapa_muestras_por_marca.get(marca_def.key) || []);

  const limits_by_group = lista_m.map(marca_item => {
    const esp_marca = get_brand_specifications_master(marca_item.key, parametros.proceso || 'fermentaciones') || {};
    const esp_parametro = esp_marca[param_activo] || parametros.limits;
    return {
      min: esp_parametro.min ?? parametros.limits?.min,
      max: esp_parametro.max ?? parametros.limits?.max,
      target: esp_parametro.target ?? target_nominal
    };
  });

  modal_chart_instances.push(create_box_plot_chart(canvas, {
    labels: lista_m.map(marca_def => marca_def.label),
    data_by_group: datos_marcas,
    samples_by_group,
    proceso: parametros.proceso,
    lower_limit: parametros.limits?.min,
    upper_limit: parametros.limits?.max,
    unit: parametros.unit,
    limits_by_group,
    is_multibrand: true
  }));
}
