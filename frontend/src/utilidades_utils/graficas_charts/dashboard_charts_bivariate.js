/**
 * En esta parte desarrollé: ==============================================================================
 * PROPIEDAD INTELECTUAL Y FIRMA DIGITAL
 * CREADOR DEL PROGRAMA: Ing. José Eduardo Ureño Flores
 * SISTEMA: QUAS Lab — Control Estadístico y Calidad de Procesos Cerveceros
 * 
 * dashboard_charts_bivariate.js
 * Generador de paneles bivariados: Dispersión, Regresión Lineal y Probabilidad Normal Q-Q.
 * Cumple con estándar snake_case y límite estricto de menos de 200 líneas.
 * ==============================================================================
 */

import { create_scatter_chart, create_regression_chart } from './chart_advanced.js';
import { create_probability_plot } from './chart_prob_dispersion.js';
import { calculate_regression } from '../estadistica_spc/capability.js';

export function formatear_nombre_parametro(clave_parametro) {
  const mapa_nombres = {
    extracto_aparente: 'Extracto Aparente', extracto_real: 'Extracto Real (ER)',
    ph: 'pH', color: 'Color', alcohol_volumen: 'Alcohol Vol.', alcohol_peso: 'Alcohol Peso',
    emo: 'E.M.O', rdf: 'Atenuación Real (RDF)', sg: 'SG (Grav. Esp.)', fr: 'FR',
    co2: 'CO2', turbiedad: 'Turbiedad', o2: 'O2 Disuelto'
  };
  return mapa_nombres[clave_parametro] || (clave_parametro ? clave_parametro.toUpperCase() : 'Parámetro');
}

export function muestrear_vector_paso(vector_datos, objetivo_puntos = 1500) {
  if (!vector_datos || vector_datos.length <= objetivo_puntos) return vector_datos;
  const paso_salto = vector_datos.length / objetivo_puntos;
  const vector_muestreado = [];
  for (let indice = 0; indice < objetivo_puntos; indice++) {
    vector_muestreado.push(vector_datos[Math.floor(indice * paso_salto)]);
  }
  return vector_muestreado;
}

/**
 * Renderiza los tres paneles bivariados y de normalidad en el dashboard.
 */
export function render_paneles_bivariados_y_probabilidad(parametros_bivariados) {
  const {
    valores_parametro,
    registros_crudos,
    parametro_clave,
    parametro_comparacion_clave,
    unidad_medida,
    unidad_comparacion
  } = parametros_bivariados;

  const graficas_creadas = [];
  const es_comparacion_activa = parametro_comparacion_clave && parametro_clave && parametro_comparacion_clave !== parametro_clave;

  const extraer_meta = (reg) => {
    const r = reg?.raw_record || reg || {};
    const c_lim = String(r.cocto || '').replace(/^#+/, '').trim();
    return { tk: r.tcc ?? r.bbt ?? r.tanque, id: c_lim ? `Cocto #${c_lim}` : r.id, record: reg };
  };
  const puntos_bivariados = es_comparacion_activa
    ? registros_crudos
      .map(reg => ({ x: reg.value, y: reg.compare_value, ...extraer_meta(reg) }))
      .filter(p => typeof p.x === 'number' && !isNaN(p.x) && typeof p.y === 'number' && !isNaN(p.y))
    : valores_parametro
      .map((val, idx) => ({ x: idx + 1, y: val, ...extraer_meta(registros_crudos[idx]) }))
      .filter(p => typeof p.y === 'number' && !isNaN(p.y));

  const etiqueta_x = es_comparacion_activa ? `${formatear_nombre_parametro(parametro_clave)} (${unidad_medida})` : 'Lote Consecutivo';
  const etiqueta_y = es_comparacion_activa ? `${formatear_nombre_parametro(parametro_comparacion_clave)} (${unidad_comparacion})` : `Medición (${unidad_medida})`;
  const unidad_grafica = es_comparacion_activa ? unidad_comparacion : unidad_medida;
  const puntos_para_mostrar = muestrear_vector_paso(puntos_bivariados, 1500);

  // 1. Diagrama de Dispersión
  const elemento_dispersion = document.getElementById('chart_scatter');
  if (elemento_dispersion) {
    graficas_creadas.push(create_scatter_chart(elemento_dispersion, puntos_para_mostrar, etiqueta_x, etiqueta_y, unidad_grafica));
  }

  // 2. Gráfica de Probabilidad Normal (Q-Q Plot)
  const elemento_probabilidad = document.getElementById('chart_normal_prob');
  if (elemento_probabilidad) {
    const pares_qq = muestrear_vector_paso(
      valores_parametro.map((valor, idx) => ({ valor, reg: registros_crudos[idx] || null })),
      1500
    );
    const grafica_prob = create_probability_plot(elemento_probabilidad, pares_qq.map(p => p.valor), unidad_medida, pares_qq.map(p => p.reg));
    if (grafica_prob) graficas_creadas.push(grafica_prob);
  }

  // 3. Regresión Lineal de Mínimos Cuadrados
  const elemento_regresion = document.getElementById('chart_regression');
  if (elemento_regresion) {
    const info_regresion = calculate_regression(puntos_bivariados);
    graficas_creadas.push(create_regression_chart(
      elemento_regresion,
      puntos_para_mostrar,
      info_regresion,
      unidad_grafica,
      etiqueta_x,
      etiqueta_y
    ));
  }

  return graficas_creadas;
}
