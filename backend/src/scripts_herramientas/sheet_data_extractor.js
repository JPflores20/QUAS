/**
 * En esta parte desarrollé: ==============================================================================
 * PROPIEDAD INTELECTUAL Y FIRMA DIGITAL
 * CREADOR DEL PROGRAMA: Ing. José Eduardo Ureño Flores
 * SISTEMA: QUAS Lab — Control Estadístico y Calidad de Procesos Cerveceros
 * Queda prohibida la remoción o alteración de esta firma sin la clave autorizada.
 * ==============================================================================
 * 
 * sheet_data_extractor.js
 * Extracción e indexación de filas para carga a base de datos Firestore
 * 
 * Desarrollado por: Ing. José Eduardo Ureño Flores
 */

import { assign_canonical_key, normalize_cell_value, normalize_brand_key } from './firestore_uploader_helper.js';

function es_fila_con_datos_reales(fila, columnas_detectadas, es_listas) {
  if (!fila || !Array.isArray(fila)) return false;
  if (es_listas) {
    return fila.slice(0, 15).some(c => c !== null && c !== undefined && String(c).trim() !== '' && !String(c).includes('#REF!'));
  }

  let tiene_fecha = false;
  let datos_operacionales = 0;

  for (const col of columnas_detectadas) {
    const val = fila[col.col_idx];
    if (val === null || val === undefined) continue;
    const txt = String(val).trim();
    if (txt === '' || txt === 'None' || txt.includes('#REF!') || txt.includes('#VALUE!')) continue;

    if (col.key === 'fecha') {
      if (txt !== '0' && txt !== '-' && txt !== '0.0') tiene_fecha = true;
    } else if (col.key !== 'marca') {
      if (txt !== '0' && txt !== '0.0' && txt !== '0.00' && txt !== '-' && txt !== 'N/A') {
        datos_operacionales++;
      }
    }
  }

  if (tiene_fecha && datos_operacionales >= 1) return true;
  if (!tiene_fecha && datos_operacionales >= 2) return true;
  return false;
}

export function extract_sheet_rows(filas_hoja, indice_cabecera, prefijo_proceso, nombre_pestania, nombre_proceso) {
  const columnas_detectadas = [];
  const claves_vistas = new Set();
  const fila_encabezados = filas_hoja[indice_cabecera] || [];
  let limite_columnas = fila_encabezados.length;
  let es_despues_fd = false;

  for (let r = indice_cabecera; r < Math.min(filas_hoja.length, indice_cabecera + 60); r++) {
    if (filas_hoja[r] && filas_hoja[r].length > limite_columnas) limite_columnas = filas_hoja[r].length;
  }

  for (let col = 0; col < limite_columnas; col++) {
    let texto_crudo = fila_encabezados[col];
    if ((texto_crudo === null || texto_crudo === undefined || String(texto_crudo).trim() === '') && indice_cabecera >= 1) {
      texto_crudo = filas_hoja[indice_cabecera - 1]?.[col];
    }
    if ((texto_crudo === null || texto_crudo === undefined || String(texto_crudo).trim() === '') && indice_cabecera >= 2) {
      texto_crudo = filas_hoja[indice_cabecera - 2]?.[col];
    }
    let valor_limpio = (texto_crudo !== null && texto_crudo !== undefined) ? String(texto_crudo).trim().replace(/\s+/g, ' ') : '';
    if (valor_limpio.includes('1900-01') || valor_limpio.includes('1899-')) valor_limpio = 'FECHA MM/DD/AA';

    let tiene_datos = false;
    for (let r = indice_cabecera + 1; r < Math.min(filas_hoja.length, indice_cabecera + 60); r++) {
      const celda = filas_hoja[r]?.[col];
      if (celda !== null && celda !== undefined && String(celda).trim() !== '' && !String(celda).includes('#REF!')) {
        tiene_datos = true;
        break;
      }
    }
    if (!valor_limpio && !tiene_datos) continue;

    const clave_asignada = assign_canonical_key(valor_limpio, col, claves_vistas, es_despues_fd);
    if (clave_asignada === 'fd') es_despues_fd = true;
    claves_vistas.add(clave_asignada);
    columnas_detectadas.push({ col_idx: col, key: clave_asignada, label: valor_limpio });
  }

  const pestania_upper = nombre_pestania.trim().toUpperCase();
  const es_listas = pestania_upper === 'LISTAS';
  const multimarca_sheets = new Set(['AL LLENAR', 'MONITOREOS', 'MONITOREO', 'FILTROS', 'FILTRO', 'BD', 'CMF', 'RESTOS']);
  const registros_extraidos = [];
  let contador_filas_vacias = 0;

  for (let r = indice_cabecera + 1; r < filas_hoja.length; r++) {
    const fila = filas_hoja[r];
    if (!fila) {
      if (++contador_filas_vacias > 40) break;
      continue;
    }

    const tiene_datos_reales = es_fila_con_datos_reales(fila, columnas_detectadas, es_listas);
    if (!tiene_datos_reales) {
      if (++contador_filas_vacias > 40) break;
      continue;
    }

    contador_filas_vacias = 0;
    const registro = {
      id: `${prefijo_proceso}_${nombre_pestania.replace(/[^A-Z0-9]+/g, '_')}_${r + 1}`,
      excel_row: r + 1,
      categoria: nombre_pestania,
      pestaña: nombre_pestania,
      proceso: nombre_proceso
    };

    columnas_detectadas.forEach(col => {
      registro[col.key] = normalize_cell_value(fila[col.col_idx], col.key);
    });

    // Normalización de marca en multimarca e inferencia en monomarca
    if (registro.marca && String(registro.marca).trim() !== '') {
      registro.marca = normalize_brand_key(registro.marca);
    } else if (!es_listas && !multimarca_sheets.has(pestania_upper)) {
      registro.marca = normalize_brand_key(pestania_upper);
    }

    registros_extraidos.push(registro);
  }

  return { columns: columnas_detectadas, records: registros_extraidos };
}

