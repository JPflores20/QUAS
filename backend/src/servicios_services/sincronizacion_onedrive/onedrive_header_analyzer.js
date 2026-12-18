/**
 * En esta parte desarrollé: ==============================================================================
 * PROPIEDAD INTELECTUAL Y FIRMA DIGITAL
 * CREADOR DEL PROGRAMA: Ing. José Eduardo Ureño Flores
 * SISTEMA: QUAS Lab — Control Estadístico y Calidad de Procesos Cerveceros
 * Queda prohibida la remoción o alteración de esta firma sin la clave autorizada.
 * ==============================================================================
 * 
 * onedrive_header_analyzer.js
 * Analizador dinámico de cabeceras de columnas y metadatos en hojas de cálculo Excel
 * 
 * Desarrollado por: Ing. José Eduardo Ureño Flores
 */

import { generar_identificador_slug } from './onedrive_data_cleaner.js';

/**
 * Analiza dinámicamente las cabeceras de cualquier hoja de Excel y genera mapeos
 * @param {Array} fila_cabecera - Arreglo de celdas con nombres de columnas
 * @returns {Object} Columnas mapeadas y bandera de proyecciones
 */
export function analyze_sheet_headers(fila_cabecera) {
  const columnas_detectadas = [];
  const conjunto_claves_vistas = new Set();
  const tiene_proyecciones = fila_cabecera.some(celda => celda !== null && celda !== undefined && (String(celda).includes('0.35') || String(celda).includes('0.3')));
  let factor_dilucion_visto = false;

  for (let indice_columna = 0; indice_columna < fila_cabecera.length; indice_columna++) {
    const valor_celda = fila_cabecera[indice_columna];
    if (valor_celda === null || valor_celda === undefined) continue;
    const encabezado_texto = String(valor_celda).trim();
    const encabezado_mayusculas = encabezado_texto.toUpperCase();
    const compact = encabezado_mayusculas.replace(/[^A-Z0-9°]/g, '');
    if (!encabezado_texto || encabezado_mayusculas === 'NONE' || encabezado_mayusculas === 'NAN') continue;

    let clave_normalizada = null;
    let etiqueta_visual = encabezado_texto;

    if ((encabezado_mayusculas.includes('0.35') || encabezado_mayusculas.includes('0.3')) && !encabezado_mayusculas.includes('EA') && !encabezado_mayusculas.includes('AV')) {
      continue;
    }

    if (encabezado_mayusculas.includes('FECHA') || encabezado_mayusculas.includes('MM/DD')) {
      if (!conjunto_claves_vistas.has('fecha')) { clave_normalizada = 'fecha'; etiqueta_visual = 'Fecha'; }
    } else if (encabezado_mayusculas.includes('CO2')) {
      if (!conjunto_claves_vistas.has('co2')) { clave_normalizada = 'co2'; etiqueta_visual = encabezado_texto; }
    } else if (encabezado_mayusculas.includes('TURB') || encabezado_mayusculas === 'UH' || encabezado_mayusculas.includes('U.H')) {
      if (!conjunto_claves_vistas.has('turbiedad')) { clave_normalizada = 'turbiedad'; etiqueta_visual = encabezado_texto; }
    } else if (encabezado_mayusculas.includes('TURNO')) {
      if (!conjunto_claves_vistas.has('turno')) { clave_normalizada = 'turno'; etiqueta_visual = 'Turno'; }
    } else if (encabezado_mayusculas.includes('SUP') && !encabezado_mayusculas.includes('OP')) {
      if (!conjunto_claves_vistas.has('supervisor_lac')) { clave_normalizada = 'supervisor_lac'; etiqueta_visual = 'SUP LAC'; }
    } else if (encabezado_mayusculas.includes('OP') || encabezado_mayusculas.includes('ANALISTA')) {
      if (!conjunto_claves_vistas.has('operador_quas')) { clave_normalizada = 'operador_quas'; etiqueta_visual = 'OP QUAS'; }
    } else if (encabezado_mayusculas.includes('TCC') || encabezado_mayusculas.includes('BBT') || encabezado_mayusculas.includes('TANQUE')) {
      if (!conjunto_claves_vistas.has('tanque')) { clave_normalizada = 'tanque'; etiqueta_visual = encabezado_mayusculas.includes('TCC') ? 'Tanque (TCC)' : (encabezado_mayusculas.includes('BBT') ? 'No. BBT' : 'Tanque'); }
    } else if (encabezado_mayusculas.includes('MARCA')) {
      if (!conjunto_claves_vistas.has('marca')) { clave_normalizada = 'marca'; etiqueta_visual = 'Marca'; }
    } else if (encabezado_mayusculas.includes('OBS')) {
      if (!conjunto_claves_vistas.has('observaciones')) { clave_normalizada = 'observaciones'; etiqueta_visual = 'Observaciones'; }
    } else if (encabezado_mayusculas === 'FD') {
      clave_normalizada = 'fd'; etiqueta_visual = 'FD'; factor_dilucion_visto = true;
    } else if (encabezado_mayusculas.includes('EMO DIL')) {
      if (!conjunto_claves_vistas.has('emo_dil')) { clave_normalizada = 'emo_dil'; etiqueta_visual = 'EMO DIL'; }
    } else if (encabezado_mayusculas.includes('EA GOB') || encabezado_mayusculas.includes('EA2') || (factor_dilucion_visto && encabezado_mayusculas.includes('EA') && encabezado_mayusculas.includes('GOB'))) {
      if (!conjunto_claves_vistas.has('ea_gob')) { clave_normalizada = 'ea_gob'; etiqueta_visual = 'EA GOB'; }
    } else if (encabezado_mayusculas.includes('PH GOB') || (factor_dilucion_visto && encabezado_mayusculas.includes('PH') && encabezado_mayusculas.includes('GOB'))) {
      if (!conjunto_claves_vistas.has('ph_gob')) { clave_normalizada = 'ph_gob'; etiqueta_visual = 'pH GOB'; }
    } else if (encabezado_mayusculas.includes('COLOR GOB') || (factor_dilucion_visto && encabezado_mayusculas.includes('COLOR') && encabezado_mayusculas.includes('GOB'))) {
      if (!conjunto_claves_vistas.has('color_gob')) { clave_normalizada = 'color_gob'; etiqueta_visual = 'Color GOB'; }
    } else if (encabezado_mayusculas.includes('AP GOB')) {
      if (!conjunto_claves_vistas.has('ap_gob')) { clave_normalizada = 'ap_gob'; etiqueta_visual = 'AP GOB'; }
    } else if (encabezado_mayusculas.includes('AV GOB')) {
      if (!conjunto_claves_vistas.has('av_gob')) { clave_normalizada = 'av_gob'; etiqueta_visual = 'AV GOB'; }
    } else if (!factor_dilucion_visto && !encabezado_mayusculas.includes('EMO') && !compact.startsWith('EMO') && (encabezado_mayusculas.includes('EA') || compact.startsWith('EA') || encabezado_mayusculas.includes('EXTRACTO'))) {
      if (!conjunto_claves_vistas.has('extracto_aparente')) { clave_normalizada = 'extracto_aparente'; etiqueta_visual = encabezado_texto; }
    } else if (!factor_dilucion_visto && (encabezado_mayusculas.includes('PH') || compact.startsWith('PH'))) {
      if (!conjunto_claves_vistas.has('ph')) { clave_normalizada = 'ph'; etiqueta_visual = encabezado_texto; }
    } else if (!factor_dilucion_visto && encabezado_mayusculas.includes('COLOR')) {
      if (!conjunto_claves_vistas.has('color')) { clave_normalizada = 'color'; etiqueta_visual = encabezado_texto; }
    } else if (encabezado_mayusculas.includes('ABS 430') || compact.includes('ABS430')) {
      if (!conjunto_claves_vistas.has('abs_430')) { clave_normalizada = 'abs_430'; etiqueta_visual = 'ABS 430'; }
    } else if (encabezado_mayusculas.includes('ABS 700') || compact.includes('ABS700')) {
      if (!conjunto_claves_vistas.has('abs_700')) { clave_normalizada = 'abs_700'; etiqueta_visual = 'ABS 700'; }
    } else if (compact === 'AW') {
      if (!conjunto_claves_vistas.has('aw')) { clave_normalizada = 'aw'; etiqueta_visual = 'AW'; }
    } else if (compact === 'ER') {
      if (!conjunto_claves_vistas.has('er')) { clave_normalizada = 'er'; etiqueta_visual = 'ER (°P)'; }
    } else if (!factor_dilucion_visto && !encabezado_mayusculas.includes('SAP') && (encabezado_mayusculas.includes('AP') || compact === 'AP' || encabezado_mayusculas.includes('PESO'))) {
      if (!conjunto_claves_vistas.has('alcohol_peso')) { clave_normalizada = 'alcohol_peso'; etiqueta_visual = encabezado_texto; }
    } else if (!factor_dilucion_visto && (encabezado_mayusculas.includes('AV') || compact === 'AV' || encabezado_mayusculas.includes('V/V'))) {
      if (!conjunto_claves_vistas.has('alcohol_volumen')) { clave_normalizada = 'alcohol_volumen'; etiqueta_visual = encabezado_texto; }
    } else if (encabezado_mayusculas.includes('EMO') || compact.startsWith('EMO')) {
      if (!conjunto_claves_vistas.has('emo')) { clave_normalizada = 'emo'; etiqueta_visual = encabezado_texto; }
    } else if (encabezado_mayusculas.includes('RDF') || encabezado_mayusculas.includes('GRF')) {
      if (!conjunto_claves_vistas.has('rdf')) { clave_normalizada = 'rdf'; etiqueta_visual = encabezado_texto; }
    } else if (encabezado_mayusculas.includes('HRS') || encabezado_mayusculas.includes('HORAS')) {
      if (!conjunto_claves_vistas.has('horas_fermentacion')) { clave_normalizada = 'horas_fermentacion'; etiqueta_visual = 'HRS'; }
    } else if (encabezado_mayusculas === 'O2' || encabezado_mayusculas === 'OD' || encabezado_mayusculas.includes('OXIGENO') || encabezado_mayusculas.includes('OXÍGENO')) {
      if (!conjunto_claves_vistas.has('o2')) { clave_normalizada = 'o2'; etiqueta_visual = encabezado_texto; }
    } else if (encabezado_mayusculas === 'EBC' && !encabezado_mayusculas.includes('%')) {
      if (!conjunto_claves_vistas.has('ebc')) { clave_normalizada = 'ebc'; etiqueta_visual = 'EBC'; }
    } else if (encabezado_mayusculas === 'CI') {
      if (!conjunto_claves_vistas.has('ci')) { clave_normalizada = 'ci'; etiqueta_visual = 'CI'; }
    } else if (encabezado_mayusculas === 'RCI') {
      if (!conjunto_claves_vistas.has('rci')) { clave_normalizada = 'rci'; etiqueta_visual = 'RCI'; }
    } else if (encabezado_mayusculas === 'CORE') {
      if (!conjunto_claves_vistas.has('core')) { clave_normalizada = 'core'; etiqueta_visual = 'CORE'; }
    } else if (encabezado_mayusculas.includes('MES')) {
      if (!conjunto_claves_vistas.has('mes')) { clave_normalizada = 'mes'; etiqueta_visual = 'Mes'; }
    } else if (encabezado_mayusculas.includes('SEMANA')) {
      if (!conjunto_claves_vistas.has('semana')) { clave_normalizada = 'semana'; etiqueta_visual = 'Semana'; }
    } else if (encabezado_mayusculas.includes('AÑO')) {
      if (!conjunto_claves_vistas.has('año')) { clave_normalizada = 'año'; etiqueta_visual = 'Año'; }
    } else if (encabezado_mayusculas.includes('SAP')) {
      if (!conjunto_claves_vistas.has('sap')) { clave_normalizada = 'sap'; etiqueta_visual = 'SAP'; }
    } else {
      let identificador_personalizado = generar_identificador_slug(encabezado_texto);
      if (conjunto_claves_vistas.has(identificador_personalizado)) {
        identificador_personalizado = `${identificador_personalizado}_${indice_columna}`;
      }
      clave_normalizada = identificador_personalizado;
      etiqueta_visual = encabezado_texto;
    }

    if (clave_normalizada) {
      conjunto_claves_vistas.add(clave_normalizada);
      columnas_detectadas.push({
        key: clave_normalizada,
        label: etiqueta_visual,
        col_idx: indice_columna,
        is_custom: clave_normalizada.startsWith('col_')
      });
    }
  }

  if (tiene_proyecciones && conjunto_claves_vistas.has('av_gob')) {
    columnas_detectadas.push({ key: 'ea_proy', label: 'EA Proy', col_idx: -1, is_proj: true });
    columnas_detectadas.push({ key: 'col_proy', label: 'Col Proy', col_idx: -1, is_proj: true });
    columnas_detectadas.push({ key: 'av_proy', label: 'AV Proy', col_idx: -1, is_proj: true });
  }

  return { columns: columnas_detectadas, has_proj: tiene_proyecciones };
}
