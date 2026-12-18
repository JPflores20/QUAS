/**
 * En esta parte desarrollé: ==============================================================================
 * PROPIEDAD INTELECTUAL Y FIRMA DIGITAL
 * CREADOR DEL PROGRAMA: Ing. José Eduardo Ureño Flores
 * SISTEMA: QUAS Lab — Control Estadístico y Calidad de Procesos Cerveceros
 * 
 * dashboard_charts_brand_box.js
 * Generador de gráficas Box Plot agrupadas por marcas y turnos de operación.
 * Cumple con estándar snake_case y límite estricto de menos de 200 líneas.
 * ==============================================================================
 */

import { create_box_plot_chart } from './chart_box_plots.js';
import { get_mostos_data, get_fermentaciones_data, get_reposos_data, get_integrado_data } from '../../servicios_datos_services/data_service.js';
import { get_all_brand_definitions } from '../especificaciones_pts/constants.js';
import { normalize_brand_key, get_brand_specifications_master } from '../especificaciones_pts/quality_brand_normalizer.js';
import { extract_raw_value } from '../../paginas_pages/tablero_dashboard/home_data_extractor.js';

/**
 * Renderiza el gráfico de caja comparativo entre todas las marcas comerciales.
 */
export function render_box_plot_por_marca(elemento_canvas, parametros_configuracion) {
  const {
    proceso, parametro_clave, marca_activa_clave, valores_parametro,
    limites_especificacion, unidad_medida, valor_objetivo,
    is_tank_filtered = false, registros_crudos = []
  } = parametros_configuracion;

  let registros_totales = [];
  if (is_tank_filtered && Array.isArray(registros_crudos)) {
    registros_totales = registros_crudos.map(r => r?.raw_record || r);
  } else {
    try {
      if (proceso === 'mostos') registros_totales = get_mostos_data('TODAS') || [];
      else if (proceso === 'reposos') registros_totales = get_reposos_data('TODAS') || [];
      else if (proceso === 'integrado') registros_totales = get_integrado_data('TODAS') || [];
      else if (proceso === 'Todos') {
        registros_totales = [
          ...(get_mostos_data('TODAS') || []), ...(get_fermentaciones_data('TODAS') || []),
          ...(get_reposos_data('TODAS') || []), ...(get_integrado_data('TODAS') || [])
        ];
      } else registros_totales = get_fermentaciones_data('TODAS') || [];
    } catch (error_lectura) {
      registros_totales = [];
    }
  }

  const pestanas_sin_marca = new Set(['LISTAS', 'CATALOGOS', 'BD', 'RESTOS', 'CMF', 'CARATULA', 'RESUMEN', 'HOJA1', 'TABLA', 'SIC']);
  const registros_validos = registros_totales.filter(reg => {
    const hoja = String(reg.categoria || reg.pestaña || '').trim().toUpperCase();
    return !(pestanas_sin_marca.has(hoja) && !reg.marca);
  });
  const definiciones_marcas = get_all_brand_definitions();

  const mapa_alias_a_marca = new Map();
  const mapa_valores_por_marca = new Map();
  definiciones_marcas.forEach(marca_def => {
    mapa_valores_por_marca.set(marca_def.key, []);
    marca_def.aliases.forEach(alias_nombre => mapa_alias_a_marca.set(alias_nombre.toUpperCase(), marca_def));
    mapa_alias_a_marca.set(marca_def.key.toUpperCase(), marca_def);
  });

  const etapa_extraccion = proceso === 'integrado' ? 'integrado' : (proceso || 'fermentacion');
  for (let indice = 0; indice < registros_validos.length; indice++) {
    const registro_fila = registros_validos[indice];
    const raw_marca = registro_fila.marca || registro_fila.categoria || registro_fila.pestaña || '';
    const marca_normalizada = normalize_brand_key(String(raw_marca));
    if (!marca_normalizada) continue;

    let definicion_encontrada = mapa_alias_a_marca.get(marca_normalizada) || mapa_alias_a_marca.get(String(raw_marca).trim().toUpperCase());
    if (!definicion_encontrada) {
      definicion_encontrada = definiciones_marcas.find(d => d.key === marca_normalizada || d.aliases.includes(marca_normalizada));
    }
    if (!definicion_encontrada) continue;

    const valor_numerico = extract_raw_value(registro_fila, parametro_clave, etapa_extraccion);
    if (valor_numerico !== null && !isNaN(valor_numerico)) {
      mapa_valores_por_marca.get(definicion_encontrada.key).push(valor_numerico);
    }
  }

  const marcas_visibles = is_tank_filtered
    ? definiciones_marcas.filter(m => (mapa_valores_por_marca.get(m.key) || []).length > 0)
    : definiciones_marcas;
  const lista_marcas = marcas_visibles.length > 0 ? marcas_visibles : definiciones_marcas;
  const etiquetas_marcas = lista_marcas.map(marca_item => marca_item.label);

  const datos_distribucion_marcas = lista_marcas.map(marca_item => {
    if (!is_tank_filtered && marca_item.key === marca_activa_clave && valores_parametro && valores_parametro.length > 0) {
      return valores_parametro.filter(v => typeof v === 'number' && !isNaN(v));
    }
    return mapa_valores_por_marca.get(marca_item.key) || [];
  });

  const limits_by_group = lista_marcas.map(marca_item => {
    const esp_marca = get_brand_specifications_master(marca_item.key, proceso || 'fermentaciones') || {};
    const esp_parametro = esp_marca[parametro_clave] || limites_especificacion;
    return {
      min: esp_parametro.min ?? limites_especificacion.min,
      max: esp_parametro.max ?? limites_especificacion.max,
      target: esp_parametro.target ?? valor_objetivo
    };
  });

  return create_box_plot_chart(elemento_canvas, {
    labels: etiquetas_marcas,
    data_by_group: datos_distribucion_marcas,
    lower_limit: limites_especificacion.min,
    upper_limit: limites_especificacion.max,
    unit: unidad_medida,
    limits_by_group,
    proceso,
    is_multibrand: true
  });
}

/**
 * Renderiza el gráfico Box Plot por Líneas de Producción (L1-L4 en Mostos) o por Turnos (T1-T3).
 */
export function render_box_plot_por_turno(elemento_canvas, registros_crudos, valores_parametro, limites_especificacion, unidad_medida, valor_objetivo, proceso = 'fermentaciones') {
  if (proceso === 'mostos') {
    const etiquetas_lineas = ['Línea 1', 'Línea 2', 'Línea 3', 'Línea 4'];
    const datos_por_linea = [[], [], [], []];
    registros_crudos.forEach((reg, idx) => {
      const val = valores_parametro[idx];
      if (typeof val !== 'number' || isNaN(val)) return;
      const raw = reg?.raw_record || reg;
      const tokens = String(raw?.linea ?? '').match(/[1-4]/g) || [];
      tokens.forEach(t => { datos_por_linea[Number(t) - 1].push(val); });
    });
    return create_box_plot_chart(elemento_canvas, {
      labels: etiquetas_lineas,
      data_by_group: datos_por_linea,
      lower_limit: limites_especificacion.min,
      upper_limit: limites_especificacion.max,
      unit: unidad_medida,
      proceso
    });
  }

  const etiquetas_turnos = ['Turno 1 (Matutino)', 'Turno 2 (Vespertino)', 'Turno 3 (Nocturno)'];
  const datos_por_turno = [[], [], []];
  registros_crudos.forEach((registro_individual, indice_registro) => {
    const medicion_valor = valores_parametro[indice_registro];
    if (typeof medicion_valor !== 'number' || isNaN(medicion_valor)) return;
    const numero_turno = parseInt(registro_individual.turno, 10);
    if (numero_turno >= 1 && numero_turno <= 3) datos_por_turno[numero_turno - 1].push(medicion_valor);
  });

  return create_box_plot_chart(elemento_canvas, {
    labels: etiquetas_turnos,
    data_by_group: datos_por_turno,
    lower_limit: limites_especificacion.min,
    upper_limit: limites_especificacion.max,
    unit: unidad_medida,
    proceso
  });
}
