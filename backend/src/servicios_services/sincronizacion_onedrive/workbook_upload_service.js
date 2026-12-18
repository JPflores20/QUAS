/**
 * En esta parte desarrollé: ==============================================================================
 * PROPIEDAD INTELECTUAL Y FIRMA DIGITAL
 * CREADOR DEL PROGRAMA: Ing. José Eduardo Ureño Flores
 * SISTEMA: QUAS Lab — Control Estadístico y Calidad de Procesos Cerveceros
 * Queda prohibida la remoción o alteración de esta firma sin la clave autorizada.
 * ==============================================================================
 *
 * workbook_upload_service.js
 * Servicio compartido de lectura ultrarrápida de libros Excel (.xlsx/.xlsm),
 * fusión histórica multi-año y publicación ultracompacta GZIP en Cloud Firestore.
 * Desarrollado por: Ing. José Eduardo Ureño Flores
 */

import * as XLSX from 'xlsx';
import { firestore_admin_db } from '../nube_firebase/firebase_admin_service.js';
import { extract_sheet_rows } from '../../scripts_herramientas/sheet_data_extractor.js';
import { detect_header_row_index_backend } from '../../scripts_herramientas/firestore_uploader_helper.js';
import { es_hoja_sistema_ignorada } from './onedrive_data_cleaner.js';
import { CONSOLIDATED_COLLECTION, sync_consolidated_chunks_to_firestore } from './onedrive_firestore_writer.js';
import { compute_content_hash, decode_chunk_records } from '../../utilidades_utils/dataset_codec.js';
import { extraer_clave_libro, fusionar_registros_historicos } from './workbook_merge_service.js';
import { extract_mostos_resultados_rows } from './mostos_sheet_extractor.js';

const PESTANIAS_IGNORADAS = new Set(['HOJA1']);
const PROCESOS_VALIDOS = new Set(['mostos', 'fermentaciones', 'reposos', 'integrado']);

/** Valida firma binaria PK (OpenXML) para aceptar únicamente .xlsx / .xlsm reales. */
export function es_buffer_excel_openxml_valido(buffer_excel) {
  return Buffer.isBuffer(buffer_excel) && buffer_excel.length >= 4 && buffer_excel[0] === 0x50 && buffer_excel[1] === 0x4B;
}

/** Detecta automáticamente a cuál de los 3 procesos pertenece el libro Excel. */
export function detectar_proceso_desde_nombre(nombre_archivo = '', nombres_hojas = []) {
  const normalizado = String(nombre_archivo || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toUpperCase();
  const hojas_upper = (nombres_hojas || []).map(h => String(h || '').trim().toUpperCase());
  if (normalizado.includes('MOSTO') || normalizado.includes('RESULTADOS') || hojas_upper.includes('RESULTADOS')) return 'mostos';
  if (normalizado.includes('FERMENT') || normalizado.startsWith('01.') || normalizado.includes('/01.') || normalizado.includes('\\01.')) return 'fermentaciones';
  if (normalizado.includes('MADUR') || normalizado.includes('REPOS') || normalizado.startsWith('02.') || normalizado.includes('/02.') || normalizado.includes('\\02.')) return 'reposos';
  if (normalizado.includes('TERMINAD') || normalizado.includes('INTEGR') || normalizado.includes('BBT') || normalizado.startsWith('03.') || normalizado.includes('/03.') || normalizado.includes('\\03.')) return 'integrado';

  if (hojas_upper.some(h => h === 'PTS_SIC' || h === 'PTS_CPK' || h === 'CMF' || h.includes('FILTRO') || h.includes('BBT'))) return 'integrado';
  if (hojas_upper.some(h => h === 'MONITOREOS' || h === 'SAL LIMON' || h.includes('REPOSO') || h.includes('MADUR'))) return 'reposos';
  return 'fermentaciones';
}

/** Procesa una lista estructurada de hojas [{ nombre, filas }] y extrae registros + esquemas. */
export function procesar_hojas_json_quas(hojas_entrada = [], opciones = {}) {
  const hojas_validas = Array.isArray(hojas_entrada) ? hojas_entrada : [];
  const nombres_hojas = hojas_validas.map(h => String(h?.nombre || ''));
  const proceso_solicitado = String(opciones.proceso || '').trim().toLowerCase();
  const nombre_proceso = PROCESOS_VALIDOS.has(proceso_solicitado)
    ? proceso_solicitado
    : detectar_proceso_desde_nombre(opciones.nombre_archivo || '', nombres_hojas);

  const prefijo_proceso = nombre_proceso.slice(0, 3).toUpperCase();
  const registros_totales = [];
  const ids_vistos = new Set();
  const esquemas_detectados = {};
  const detalle_hojas = [];

  hojas_validas.forEach(item_hoja => {
    const nombre_hoja = String(item_hoja?.nombre || '').trim();
    const hoja_mayusculas = nombre_hoja.toUpperCase();
    if (nombre_proceso === 'mostos') {
      if (hoja_mayusculas !== 'RESULTADOS') return;
    } else {
      if (!hoja_mayusculas || es_hoja_sistema_ignorada(hoja_mayusculas) || PESTANIAS_IGNORADAS.has(hoja_mayusculas)) return;
      if (nombre_proceso === 'reposos' && hoja_mayusculas === 'LISTAS') return;
    }

    const filas_hoja = Array.isArray(item_hoja?.filas) ? item_hoja.filas : [];
    if (filas_hoja.length < 2) return;

    const { columns, records } = nombre_proceso === 'mostos'
      ? extract_mostos_resultados_rows(filas_hoja)
      : extract_sheet_rows(filas_hoja, detect_header_row_index_backend(hoja_mayusculas, filas_hoja), prefijo_proceso, hoja_mayusculas, nombre_proceso);
    if (columns.length > 0) {
      esquemas_detectados[hoja_mayusculas] = columns;
      let agregados_hoja = 0;
      records.forEach(registro => {
        if (!ids_vistos.has(registro.id)) {
          ids_vistos.add(registro.id);
          registros_totales.push(registro);
          agregados_hoja += 1;
        }
      });
      detalle_hojas.push({ hoja: nombre_hoja, registros: agregados_hoja });
    }
  });

  const clave_libro = extraer_clave_libro(opciones.nombre_archivo || '', registros_totales);
  return { proceso: nombre_proceso, clave_libro, registros_totales, esquemas_detectados, hojas_procesadas: detalle_hojas.length, detalle_hojas };
}

/** Parsea un buffer Excel (.xlsx/.xlsm) en modo denso y extrae registros + esquemas. */
export function procesar_buffer_excel_quas(buffer_excel, opciones = {}) {
  if (!es_buffer_excel_openxml_valido(buffer_excel)) {
    throw new Error('El archivo recibido no es un libro Excel (.xlsx/.xlsm) válido.');
  }
  const libro_excel = XLSX.read(buffer_excel, {
    type: 'buffer', cellDates: true, dense: true,
    cellFormula: false, cellHTML: false, cellNF: false, cellStyles: false
  });
  const hojas_lista = libro_excel.SheetNames.map(nombre => ({
    nombre,
    filas: XLSX.utils.sheet_to_json(libro_excel.Sheets[nombre], { header: 1, defval: null })
  }));
  return procesar_hojas_json_quas(hojas_lista, opciones);
}

/** Lee los chunks GZIP ya guardados en Firestore para fusionar sin perder histórico. */
async function leer_registros_existentes_firestore(nombre_proceso) {
  const coleccion = firestore_admin_db.collection(CONSOLIDATED_COLLECTION);
  const manifest_snap = await coleccion.doc(`${nombre_proceso}_manifest`).get().catch(() => null);
  if (!manifest_snap?.exists) return [];

  const total_chunks = Number(manifest_snap.data()?.total_chunks || 0);
  if (total_chunks <= 0) return [];

  const lecturas = [];
  for (let idx = 0; idx < total_chunks; idx += 1) {
    lecturas.push(coleccion.doc(`${nombre_proceso}_chunk_${idx}`).get().catch(() => null));
  }
  const snapshots = await Promise.all(lecturas);
  const registros_existentes = [];
  for (const snap of snapshots) {
    if (snap?.exists) registros_existentes.push(...decode_chunk_records(snap.data()));
  }
  return registros_existentes;
}

/** Fusiona un libro ya procesado con Firestore (multi-año + anti-duplicado) y publica en GZIP. */
async function publicar_resultado_parseado(parsed) {
  if (!firestore_admin_db) {
    throw new Error('Firestore Admin DB no está inicializado. Verifica service_account_key.json.');
  }
  if (parsed.registros_totales.length === 0) {
    return {
      proceso: parsed.proceso, clave_libro: parsed.clave_libro, registros_totales: 0,
      hojas_procesadas: parsed.hojas_procesadas, filas_nuevas: 0, filas_actualizadas: 0,
      filas_preservadas_otros_libros: 0, proteccion_anti_borrado: false,
      chunks_publicados: 0, kb_comprimidos: 0, escrituras_firestore: 0, sin_cambios: true
    };
  }

  // En esta parte paralelicé la lectura de chunks previos y esquemas en Firestore para acelerar la respuesta HTTP.
  const schemas_ref = firestore_admin_db.collection('_metadata').doc('schemas');
  const [registros_nube, schemas_snap] = await Promise.all([
    leer_registros_existentes_firestore(parsed.proceso),
    schemas_ref.get().catch(() => null)
  ]);
  const fusion = fusionar_registros_historicos(registros_nube, parsed.registros_totales, parsed.clave_libro);
  const resultado = await sync_consolidated_chunks_to_firestore(fusion.registros_fusionados, parsed.proceso);

  const esquemas_previos = schemas_snap?.exists ? (schemas_snap.data()?.[parsed.proceso] || {}) : {};
  const esquemas_combinados = { ...esquemas_previos, ...parsed.esquemas_detectados };
  if (parsed.proceso === 'reposos') delete esquemas_combinados.LISTAS;
  const hash_esquema = compute_content_hash(JSON.stringify(esquemas_combinados));
  const hash_previo = schemas_snap?.exists ? schemas_snap.data()?.[`${parsed.proceso}_hash`] : null;

  let escritura_esquema = 0;
  if (hash_previo !== hash_esquema) {
    await schemas_ref.set({ [parsed.proceso]: esquemas_combinados, [`${parsed.proceso}_hash`]: hash_esquema }, { merge: true });
    escritura_esquema = 1;
  }

  return {
    proceso: parsed.proceso,
    clave_libro: fusion.clave_libro_aplicada,
    registros_totales: fusion.registros_fusionados.length,
    hojas_procesadas: parsed.hojas_procesadas,
    filas_nuevas: fusion.filas_nuevas,
    filas_actualizadas: fusion.filas_actualizadas,
    filas_preservadas_otros_libros: fusion.filas_preservadas_otros_libros,
    proteccion_anti_borrado: fusion.proteccion_anti_borrado,
    chunks_publicados: resultado.chunks_published,
    kb_comprimidos: Number((resultado.total_bytes / 1024).toFixed(1)),
    escrituras_firestore: resultado.writes_used + escritura_esquema,
    sin_cambios: Boolean(resultado.skipped_unchanged && escritura_esquema === 0)
  };
}

/** Parsea buffer binario (.xlsx/.xlsm), fusiona histórico y publica en Firestore. */
export async function publicar_libro_excel_en_firestore(buffer_excel, opciones = {}) {
  return publicar_resultado_parseado(procesar_buffer_excel_quas(buffer_excel, opciones));
}

/** Procesa JSON enviado por Office Scripts (Excel Web / OneDrive), fusiona histórico y publica en Firestore. */
export async function publicar_hojas_json_en_firestore(hojas_entrada, opciones = {}) {
  return publicar_resultado_parseado(procesar_hojas_json_quas(hojas_entrada, opciones));
}
