/**
 * En esta parte desarrollé: ==============================================================================
 * PROPIEDAD INTELECTUAL Y FIRMA DIGITAL
 * CREADOR DEL PROGRAMA: Ing. José Eduardo Ureño Flores
 * SISTEMA: QUAS Lab — Control Estadístico y Calidad de Procesos Cerveceros
 * Queda prohibida la remoción o alteración de esta firma sin la clave autorizada.
 * ==============================================================================
 * 
 * onedrive_row_processor.js
 * Procesador de filas y mapeo dimensional de registros analíticos de calidad
 * 
 * Desarrollado por: Ing. José Eduardo Ureño Flores
 */

import {
  NOMBRES_PLACEHOLDER_INVALIDOS,
  limpiar_valor_flotante,
  limpiar_valor_fecha,
  limpiar_valor_turno
} from './onedrive_data_cleaner.js';
import { analyze_sheet_headers } from './onedrive_header_analyzer.js';
import { detect_header_row_index_backend, normalize_brand_key } from '../../scripts_herramientas/firestore_uploader_helper.js';

const HOJAS_MULTIMARCA_ONEDRIVE = new Set(['AL LLENAR', 'MONITOREOS', 'MONITOREO', 'FILTROS', 'FILTRO', 'BD', 'CMF', 'RESTOS']);

/**
 * Procesa las filas de una hoja de Fermentaciones, Reposos o Integrado
 * (soporta encabezados en filas 1..15 incluyendo fila 6 MICHELOB y fila 13 FILTROS,
 * encabezados combinados multi-fila y fechas cortas d-mmm).
 */
export function process_sheet_rows_internal(todas_las_filas, nombre_pestania, nombre_proceso) {
  const lista_registros = [];
  if (!Array.isArray(todas_las_filas) || todas_las_filas.length < 2) {
    return { records: [], columns: [] };
  }

  const pestania_upper = String(nombre_pestania || '').trim().toUpperCase();
  const indice_fila_cabecera = detect_header_row_index_backend(pestania_upper, todas_las_filas);
  const fila_hdr_base = Array.isArray(todas_las_filas[indice_fila_cabecera]) ? [...todas_las_filas[indice_fila_cabecera]] : [];

  // Rellenar celdas vacías en encabezados combinados consultando 1 y 2 filas arriba
  const max_c = Math.max(
    fila_hdr_base.length,
    indice_fila_cabecera >= 1 && Array.isArray(todas_las_filas[indice_fila_cabecera - 1]) ? todas_las_filas[indice_fila_cabecera - 1].length : 0
  );
  for (let c = 0; c < max_c; c++) {
    if (fila_hdr_base[c] === null || fila_hdr_base[c] === undefined || String(fila_hdr_base[c]).trim() === '') {
      if (indice_fila_cabecera >= 1 && todas_las_filas[indice_fila_cabecera - 1]?.[c]) {
        fila_hdr_base[c] = todas_las_filas[indice_fila_cabecera - 1][c];
      } else if (indice_fila_cabecera >= 2 && todas_las_filas[indice_fila_cabecera - 2]?.[c]) {
        fila_hdr_base[c] = todas_las_filas[indice_fila_cabecera - 2][c];
      }
    }
  }

  const resultado_analisis = analyze_sheet_headers(fila_hdr_base);
  const columnas_mapeadas = resultado_analisis.columns;
  const contiene_proyecciones = resultado_analisis.has_proj;
  if (!columnas_mapeadas || columnas_mapeadas.length === 0) {
    return { records: [], columns: [] };
  }

  for (let indice_fila = indice_fila_cabecera + 1; indice_fila < todas_las_filas.length; indice_fila++) {
    const fila_actual = todas_las_filas[indice_fila];
    const numero_fila_excel = indice_fila + 1;
    if (!fila_actual || !Array.isArray(fila_actual) || fila_actual.every(c => c === null || c === undefined || c === '')) continue;

    const columna_fecha = columnas_mapeadas.find(c => c.key === 'fecha');
    const indice_columna_fecha = columna_fecha ? columna_fecha.col_idx : 0;
    if (indice_columna_fecha >= fila_actual.length || fila_actual[indice_columna_fecha] === null || fila_actual[indice_columna_fecha] === undefined || String(fila_actual[indice_columna_fecha]).trim() === '') continue;

    const fecha_normalizada = limpiar_valor_fecha(fila_actual[indice_columna_fecha]);
    if (!fecha_normalizada) continue;

    const mapa_columnas = {};
    columnas_mapeadas.forEach(col => { if (col.col_idx >= 0) mapa_columnas[col.key] = col.col_idx; });

    const extraer_valor_campo = (clave_campo) => {
      if (mapa_columnas[clave_campo] !== undefined && mapa_columnas[clave_campo] < fila_actual.length) {
        const valor_obtenido = fila_actual[mapa_columnas[clave_campo]];
        if (valor_obtenido !== null && valor_obtenido !== undefined && String(valor_obtenido).trim() !== '') return valor_obtenido;
      }
      return null;
    };

    const valor_marca_celda = extraer_valor_campo('marca');
    const marca_cruda = valor_marca_celda !== null && String(valor_marca_celda).trim()
      ? String(valor_marca_celda).trim().toUpperCase()
      : (!HOJAS_MULTIMARCA_ONEDRIVE.has(pestania_upper) ? pestania_upper : '');
    const marca_final = marca_cruda ? normalize_brand_key(marca_cruda) : null;
    const tanque_final = extraer_valor_campo('tanque') !== null ? String(extraer_valor_campo('tanque')).trim() : null;

    let operador_final = extraer_valor_campo('operador_quas') !== null ? String(extraer_valor_campo('operador_quas')).trim() : null;
    if (operador_final && NOMBRES_PLACEHOLDER_INVALIDOS.has(operador_final.toUpperCase())) operador_final = null;

    let supervisor_final = null;
    if (mapa_columnas.supervisor_lac !== undefined) {
      const valor_sup = extraer_valor_campo('supervisor_lac') !== null ? String(extraer_valor_campo('supervisor_lac')).trim() : null;
      if (valor_sup && !NOMBRES_PLACEHOLDER_INVALIDOS.has(valor_sup.toUpperCase())) {
        supervisor_final = valor_sup;
      }
    }

    const valor_ea_gob = limpiar_valor_flotante(extraer_valor_campo('ea_gob'));
    const valor_color_gob = limpiar_valor_flotante(extraer_valor_campo('color_gob'));
    const valor_av_gob = limpiar_valor_flotante(extraer_valor_campo('av_gob'));

    let valor_ea_proy = null, valor_col_proy = null, valor_av_proy = null;
    if (contiene_proyecciones && mapa_columnas.av_gob !== undefined) {
      const indice_av = mapa_columnas.av_gob;
      const ea_detectado = limpiar_valor_flotante(fila_actual[indice_av + 1]);
      const col_detectado = limpiar_valor_flotante(fila_actual[indice_av + 2]);
      const av_detectado = limpiar_valor_flotante(fila_actual[indice_av + 3]);
      valor_ea_proy = ea_detectado !== null ? ea_detectado : (valor_ea_gob !== null ? limpiar_valor_flotante(valor_ea_gob - 0.35) : null);
      valor_col_proy = col_detectado !== null ? col_detectado : (valor_color_gob !== null ? limpiar_valor_flotante(valor_color_gob - 0.35) : null);
      valor_av_proy = av_detectado !== null ? av_detectado : (valor_av_gob !== null ? limpiar_valor_flotante(valor_av_gob - 0.35) : null);
    }

    const prefijo_proceso = nombre_proceso === 'fermentaciones' ? 'FER' : (nombre_proceso === 'integrado' ? 'INT' : 'REP');
    const registro_analitico = {
      excel_row: numero_fila_excel,
      id: `${prefijo_proceso}_${nombre_pestania.replace(/[^A-Z0-9]+/g, '_')}_${tanque_final ? tanque_final.replace(/[^A-Z0-9]+/g, '_') : 'TK'}_${fecha_normalizada}_${numero_fila_excel}`,
      categoria: nombre_pestania,
      pestaña: nombre_pestania,
      proceso: nombre_proceso,
      fecha: fecha_normalizada,
      turno: limpiar_valor_turno(extraer_valor_campo('turno')),
      supervisor_lac: supervisor_final,
      operador_quas: operador_final,
      tanque: tanque_final,
      marca: marca_final,
      extracto_aparente: limpiar_valor_flotante(extraer_valor_campo('extracto_aparente')),
      ph: limpiar_valor_flotante(extraer_valor_campo('ph')),
      color: limpiar_valor_flotante(extraer_valor_campo('color')),
      abs_430: limpiar_valor_flotante(extraer_valor_campo('abs_430'), 4),
      abs_700: limpiar_valor_flotante(extraer_valor_campo('abs_700'), 4),
      aw: limpiar_valor_flotante(extraer_valor_campo('aw')),
      er: limpiar_valor_flotante(extraer_valor_campo('er')),
      alcohol_peso: limpiar_valor_flotante(extraer_valor_campo('alcohol_peso')),
      alcohol_volumen: limpiar_valor_flotante(extraer_valor_campo('alcohol_volumen')),
      emo: limpiar_valor_flotante(extraer_valor_campo('emo')),
      rdf: limpiar_valor_flotante(extraer_valor_campo('rdf')),
      horas_fermentacion: limpiar_valor_flotante(extraer_valor_campo('horas_fermentacion'), 1),
      o2: limpiar_valor_flotante(extraer_valor_campo('o2')),
      ebc: limpiar_valor_flotante(extraer_valor_campo('ebc')),
      core: extraer_valor_campo('core') !== null ? String(extraer_valor_campo('core')).trim() : null,
      mes: extraer_valor_campo('mes') !== null ? String(extraer_valor_campo('mes')).trim() : null,
      sap: extraer_valor_campo('sap') !== null ? String(extraer_valor_campo('sap')).trim() : null,
      observaciones: extraer_valor_campo('observaciones') !== null ? String(extraer_valor_campo('observaciones')).trim() : null,
      emo_dil: limpiar_valor_flotante(extraer_valor_campo('emo_dil')),
      fd: limpiar_valor_flotante(extraer_valor_campo('fd')),
      ea_gob: valor_ea_gob,
      ph_gob: limpiar_valor_flotante(extraer_valor_campo('ph_gob')),
      color_gob: valor_color_gob,
      ap_gob: limpiar_valor_flotante(extraer_valor_campo('ap_gob')),
      av_gob: valor_av_gob,
      ea_proy: valor_ea_proy,
      col_proy: valor_col_proy,
      av_proy: valor_av_proy,
      a_v: valor_av_proy,
      sync_source: 'onedrive_live',
      updated_at: new Date().toISOString()
    };

    for (const columna_item of columnas_mapeadas) {
      if (columna_item.is_custom && columna_item.col_idx < fila_actual.length) {
        const valor_personalizado = fila_actual[columna_item.col_idx];
        if (valor_personalizado !== null && valor_personalizado !== undefined && String(valor_personalizado).trim() !== '') {
          const flotante_limpio = limpiar_valor_flotante(valor_personalizado);
          registro_analitico[columna_item.key] = flotante_limpio !== null ? flotante_limpio : String(valor_personalizado).trim();
        } else {
          registro_analitico[columna_item.key] = null;
        }
      }
    }

    lista_registros.push(registro_analitico);
  }

  const columnas_limpias = (columnas_mapeadas || []).map(col => ({ key: col.key, label: col.label }));
  return { records: lista_registros, columns: columnas_limpias };
}
