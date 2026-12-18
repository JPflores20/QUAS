/**
 * En esta parte desarrollé: ==============================================================================
 * PROPIEDAD INTELECTUAL Y FIRMA DIGITAL
 * CREADOR DEL PROGRAMA: Ing. José Eduardo Ureño Flores
 * SISTEMA: QUAS Lab — Control Estadístico y Calidad de Procesos Cerveceros
 * Queda prohibida la remoción o alteración de esta firma sin la clave autorizada.
 * ==============================================================================
 *
 * dynamic_table_state.js
 * Helpers de estado de paginación, filtros y ocultamiento de columnas IBU/Amargo.
 * Desarrollado por: Ing. José Eduardo Ureño Flores
 */

import { create_default_filter_state } from '../filtros_filters/advanced_filter_toolbar.js';
import { normalize_filter_date } from '../filtros_filters/filter_toolbar_specs.js';

const CLAVES_ANALITICAS_CLAVE = [
  'ea', 'extracto_aparente', 'ph', 'color', 'av', 'alcohol_volumen', 'ap', 'alcohol_peso',
  'emo', 'rdf', 'er', 'extracto_real', 'ebc', 'co2', 'turbiedad', 'turbidez', 'o2',
  'ea_gob', 'av_gob', 'color_gob', 'sg', 'fr'
];

/**
 * Determina si una columna corresponde a IBU / Amargo / TBU (oculta por norma Módulo 1/2/3).
 * @param {Object} columna_def - Definición de columna { key, label }
 * @returns {boolean}
 */
export function es_columna_amargo_oculta(columna_def) {
  if (!columna_def) return false;
  const clave_mayus = String(columna_def.key || '').trim().toUpperCase();
  const etiqueta_mayus = String(columna_def.label || '').trim().toUpperCase();
  return (
    clave_mayus === 'IBU' || clave_mayus === 'IBUS' || clave_mayus === 'AMARGO' ||
    clave_mayus === 'AMARGOR' || clave_mayus === 'TBU' ||
    etiqueta_mayus.includes('IBU') || etiqueta_mayus.includes('AMARGO') ||
    etiqueta_mayus === 'TBU' || etiqueta_mayus.startsWith('TBU ') || etiqueta_mayus.endsWith(' TBU')
  );
}

/**
 * Determina si una celda contiene un dato real (incluye 0 numérico válido; descarta vacíos/guiones/errores Excel).
 * @param {any} valor_celda - Valor crudo de la celda
 * @returns {boolean}
 */
export function valor_celda_tiene_dato(valor_celda) {
  if (valor_celda === null || valor_celda === undefined) return false;
  if (typeof valor_celda === 'number') return !isNaN(valor_celda) && isFinite(valor_celda);
  if (typeof valor_celda === 'boolean') return true;
  const texto = String(valor_celda).trim();
  if (!texto) return false;
  const texto_mayus = texto.toUpperCase();
  if (
    texto === '-' || texto === '—' || texto === '--' ||
    texto_mayus === 'N/A' || texto_mayus === 'NONE' || texto_mayus === 'NULL' ||
    texto.startsWith('#')
  ) {
    return false;
  }
  return true;
}

/**
 * Filtra las columnas visibles de la tabla: oculta IBU/Amargo y cualquier columna completamente vacía.
 * Si posteriormente aparece al menos un dato en esa columna, vuelve a mostrarse automáticamente.
 * @param {Array<Object>} columnas_crudas - Definiciones de columnas del esquema
 * @param {Array<Object>} registros_evaluacion - Registros actualmente evaluados
 * @returns {Array<Object>} Columnas activas con al menos un valor real
 */
export function filtrar_columnas_visibles_con_datos(columnas_crudas, registros_evaluacion) {
  const columnas_base = (columnas_crudas || []).filter(columna_def => !es_columna_amargo_oculta(columna_def));
  if (!Array.isArray(registros_evaluacion) || registros_evaluacion.length === 0) {
    return columnas_base;
  }

  const columnas_con_datos = columnas_base.filter(columna_def => {
    const clave = columna_def.key;
    const clave_min = String(clave || '').toLowerCase();
    const etiqueta_min = String(columna_def.label || '').toLowerCase();
    const es_col_marca = clave_min.includes('marca') || etiqueta_min.includes('marca');

    for (let indice = 0; indice < registros_evaluacion.length; indice += 1) {
      const registro = registros_evaluacion[indice];
      if (!registro) continue;
      if (valor_celda_tiene_dato(registro[clave])) return true;
      if (es_col_marca && registro.categoria !== 'LISTAS' && registro.pestaña !== 'LISTAS' && valor_celda_tiene_dato(registro.categoria)) {
        return true;
      }
    }
    return false;
  });

  return columnas_con_datos.length > 0 ? columnas_con_datos : columnas_base;
}

/**
 * Ordena SIEMPRE (con o sin filtro): filas completas con fecha más reciente arriba -> antiguas abajo,
 * y envía filas sin fecha o catálogos (LISTAS / huecos) hasta el final de la tabla.
 * @param {Array<Object>} registros_entrada - Registros a ordenar (sin mutar el original)
 * @param {Array<Object>} [columnas_visibles=[]] - Columnas visibles para evaluar completitud
 * @returns {Array<Object>} Nuevo arreglo ordenado
 */
export function ordenar_registros_tabla_inteligente(registros_entrada, columnas_visibles = []) {
  if (!Array.isArray(registros_entrada) || registros_entrada.length <= 1) return registros_entrada || [];

  const claves_visibles = (columnas_visibles || []).map(col => col.key).filter(Boolean);
  const envueltos = registros_entrada.map((registro, indice_original) => {
    const categoria_up = String(registro?.categoria || registro?.pestaña || '').trim().toUpperCase();
    const es_catalogo_lista = categoria_up === 'LISTAS' || categoria_up === 'CATALOGOS';
    const fecha_iso = (!es_catalogo_lista && registro) ? (normalize_filter_date(registro.fecha) || '') : '';
    let tiene_dato_analitico = Boolean(registro && !es_catalogo_lista && CLAVES_ANALITICAS_CLAVE.some(clave => valor_celda_tiene_dato(registro[clave])));
    let campos_llenos = 0;

    const es_mosto = String(registro?.proceso || '').toLowerCase() === 'mostos' || valor_celda_tiene_dato(registro?.cocto);
    if (registro && claves_visibles.length > 0) {
      for (let i = 0; i < claves_visibles.length; i += 1) {
        if (valor_celda_tiene_dato(registro[claves_visibles[i]])) campos_llenos += 1;
      }
      if (!es_mosto && !tiene_dato_analitico && !es_catalogo_lista && campos_llenos >= 4) tiene_dato_analitico = true;
    }

    const nivel = fecha_iso ? (tiene_dato_analitico ? 0 : 1) : (es_catalogo_lista ? 3 : 2);
    const cocto_num = Number(String(registro?.cocto || '').replace(/[^0-9]/g, '')) || 0;
    const turno_num = Number(String(registro?.turno || '').replace(/[^0-9]/g, '')) || 0;
    const fila_excel = Number(registro?.excel_row) || 0;
    return { registro, nivel, fecha_iso, cocto_num, turno_num, campos_llenos, fila_excel, indice_original };
  });

  envueltos.sort((a, b) => {
    if (a.nivel !== b.nivel) return a.nivel - b.nivel;
    if (a.fecha_iso !== b.fecha_iso) return b.fecha_iso.localeCompare(a.fecha_iso);
    if (a.nivel <= 1 && (a.cocto_num || b.cocto_num) && a.cocto_num !== b.cocto_num) return b.cocto_num - a.cocto_num;
    if (a.nivel <= 1 && a.turno_num !== b.turno_num) return b.turno_num - a.turno_num;
    if (a.campos_llenos !== b.campos_llenos) return b.campos_llenos - a.campos_llenos;
    if (a.nivel <= 1 && a.fila_excel !== b.fila_excel) return b.fila_excel - a.fila_excel;
    return a.indice_original - b.indice_original;
  });

  return envueltos.map(item => item.registro);
}

/**
 * Inicializa o restablece el estado interno de filtros y paginación en el nodo DOM.
 * @param {HTMLElement} contenedor_elemento - Contenedor de la tabla
 * @param {Array<Object>} registros_recibidos - Registros actuales
 */
export function inicializar_estados_tabla(contenedor_elemento, registros_recibidos) {
  if (!contenedor_elemento.__filter_state) {
    contenedor_elemento.__filter_state = create_default_filter_state();
  }
  if (!contenedor_elemento.__table_state) {
    contenedor_elemento.__table_state = { current_page: 1, page_size: 100, last_records: null };
  }
  const registros_totales = registros_recibidos || [];
  if (contenedor_elemento.__table_state.last_records !== registros_totales) {
    contenedor_elemento.__table_state.last_records = registros_totales;
    contenedor_elemento.__table_state.current_page = 1;
  }
}

/**
 * Calcula los índices de recorte y registros visibles de la página activa.
 * @param {HTMLElement} contenedor_elemento - Contenedor de tabla con __table_state
 * @param {Array<Object>} registros_filtrados - Registros tras aplicar filtros
 * @param {number} total_filtrados - Cantidad total filtrada
 * @returns {Object} Metadatos de paginación y registros visibles
 */
export function calcular_indices_paginacion(contenedor_elemento, registros_filtrados, total_filtrados) {
  const tamano_pagina = contenedor_elemento.__table_state.page_size;
  let pagina_actual = contenedor_elemento.__table_state.current_page;
  let total_paginas = 1;
  let indice_inicio = 0;
  let indice_fin = total_filtrados;
  let registros_visibles = registros_filtrados;

  if (tamano_pagina !== 'all') {
    const tamano_numerico = Number(tamano_pagina) || 100;
    total_paginas = Math.max(1, Math.ceil(total_filtrados / tamano_numerico));
    if (pagina_actual > total_paginas) pagina_actual = total_paginas;
    if (pagina_actual < 1) pagina_actual = 1;
    contenedor_elemento.__table_state.current_page = pagina_actual;

    indice_inicio = (pagina_actual - 1) * tamano_numerico;
    indice_fin = Math.min(indice_inicio + tamano_numerico, total_filtrados);
    registros_visibles = registros_filtrados.slice(indice_inicio, indice_fin);
  }

  return { tamano_pagina, pagina_actual, total_paginas, indice_inicio, indice_fin, registros_visibles };
}
