/**
 * En esta parte desarrollé: ==============================================================================
 * PROPIEDAD INTELECTUAL Y FIRMA DIGITAL
 * CREADOR DEL PROGRAMA: Ing. José Eduardo Ureño Flores
 * SISTEMA: QUAS Lab — Control Estadístico y Calidad de Procesos Cerveceros
 * Queda prohibida la remoción o alteración de esta firma sin la clave autorizada.
 * ==============================================================================
 *
 * sync_routes.js
 * Endpoints para sincronización desde Excel (Botón VBA / Office Script) hacia Firestore.
 * Desarrollado por: Ing. José Eduardo Ureño Flores
 */

import express, { Router } from 'express';
import { firestore_admin_db } from '../servicios_services/nube_firebase/firebase_admin_service.js';
import { limpiar_valor_fecha } from '../servicios_services/sincronizacion_onedrive/onedrive_data_cleaner.js';
import {
  es_buffer_excel_openxml_valido,
  publicar_libro_excel_en_firestore,
  publicar_hojas_json_en_firestore
} from '../servicios_services/sincronizacion_onedrive/workbook_upload_service.js';
import { TARGET_EMO_POR_MARCA, calcular_campos_derivados_quas } from './sync_formulas_helper.js';

export { TARGET_EMO_POR_MARCA, calcular_campos_derivados_quas };
export const sync_router = Router();

const excel_binary_parser = express.raw({
  type: [
    'application/octet-stream',
    'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    'application/vnd.ms-excel.sheet.macroEnabled.12'
  ],
  limit: '65mb'
});

const office_script_text_parser = express.text({
  type: ['text/plain', 'application/vnd.quas.sync+json'],
  limit: '25mb'
});

/**
 * POST /api/v1/sync/excel-cell
 * Recibe modificaciones realizadas en celdas o filas de Excel y las guarda en Firestore.
 */
sync_router.post('/excel-cell', async (request, response) => {
  try {
    const { proceso = 'fermentaciones', pestaña = 'CORONA', fila = 8, data = {} } = request.body;
    if (!data || Object.keys(data).length === 0) {
      return response.status(400).json({ success: false, message: 'Se requiere el objeto data con los valores de la celda/fila' });
    }

    const processed_data = calcular_campos_derivados_quas(data, pestaña);
    const fecha_norm = limpiar_valor_fecha(processed_data.fecha) || processed_data.fecha || new Date().toISOString().slice(0, 10);
    const tank = processed_data.tanque || processed_data.bbt || 'TK';
    const brand = (processed_data.marca || pestaña || 'CORONA').toUpperCase();
    const doc_id = processed_data.id || `${proceso.slice(0, 3).toUpperCase()}_${brand.replace(/[^A-Z0-9]+/g, '_')}_${String(tank).replace(/[^A-Z0-9]+/g, '_')}_${fecha_norm}_${fila}`;

    processed_data.id = doc_id;
    processed_data.excel_row = Number(fila) || 8;
    processed_data.proceso = proceso;
    processed_data.categoria = pestaña.toUpperCase();
    processed_data.pestaña = pestaña.toUpperCase();
    processed_data.updated_at = new Date().toISOString();
    processed_data.sync_source = 'excel_live_sync';

    if (firestore_admin_db) {
      await firestore_admin_db.collection(proceso).doc(doc_id).set(processed_data, { merge: true });
    }

    return response.status(200).json({
      success: true,
      message: 'Modificación sincronizada exitosamente en la nube',
      id: doc_id,
      proceso,
      fila,
      data: processed_data
    });
  } catch (error) {
    console.error('[SYNC ERROR]:', error);
    return response.status(500).json({ success: false, message: 'Error interno al sincronizar celda', error: error.message });
  }
});

/**
 * POST /api/v1/sync/upload-workbook
 * Recibe un libro Excel (.xlsx/.xlsm) desde el botón VBA y sincroniza cambios en Firestore (GZIP).
 */
sync_router.post('/upload-workbook', excel_binary_parser, async (request, response) => {
  try {
    if (!es_buffer_excel_openxml_valido(request.body)) {
      return response.status(400).json({
        success: false,
        message: 'Se requiere el contenido binario válido de un libro Excel (.xlsx o .xlsm).'
      });
    }

    const resumen = await publicar_libro_excel_en_firestore(request.body, {
      proceso: request.query.proceso || '',
      nombre_archivo: request.headers['x-workbook-name'] || ''
    });

    return response.status(200).json({
      success: true,
      message: resumen.sin_cambios
        ? 'Sin cambios nuevos: la nube Firebase ya estaba actualizada (0 escrituras).'
        : 'Sincronizacion completada exitosamente en Firebase Firestore.',
      ...resumen
    });
  } catch (error_carga) {
    console.error('[SYNC WORKBOOK ERROR]:', error_carga.message);
    return response.status(500).json({
      success: false,
      message: 'Error al sincronizar libro Excel con Firebase',
      error: error_carga.message
    });
  }
});

/**
 * POST /api/v1/sync/office-script
 * Recibe hojas JSON desde Office Scripts (Excel Web / OneDrive) y sincroniza cambios en Firestore (GZIP).
 */
sync_router.post('/office-script', office_script_text_parser, async (request, response) => {
  try {
    let payload = request.body;
    if (typeof payload === 'string') {
      if (payload.includes('"__proto__"') || payload.includes('"constructor"') || payload.includes('"prototype"')) {
        return response.status(400).json({ success: false, message: 'Carga bloqueada por política anti Prototype Pollution.' });
      }
      payload = JSON.parse(payload);
    }

    if (!payload || !Array.isArray(payload.hojas) || payload.hojas.length === 0) {
      return response.status(400).json({
        success: false,
        message: 'Se requiere el arreglo "hojas" enviado por el Office Script de Excel Web.'
      });
    }

    const resumen = await publicar_hojas_json_en_firestore(payload.hojas, {
      proceso: payload.proceso || request.query.proceso || '',
      nombre_archivo: payload.nombre_archivo || request.headers['x-workbook-name'] || ''
    });

    return response.status(200).json({
      success: true,
      message: resumen.sin_cambios
        ? 'Sin cambios nuevos: la nube Firebase ya estaba actualizada (0 escrituras).'
        : 'Sincronizacion desde OneDrive/Excel Web completada exitosamente en Firebase Firestore.',
      ...resumen
    });
  } catch (error_script) {
    console.error('[OFFICE SCRIPT SYNC ERROR]:', error_script.message);
    return response.status(500).json({
      success: false,
      message: 'Error al sincronizar desde Office Script (OneDrive)',
      error: error_script.message
    });
  }
});

/**
 * GET /api/v1/sync/status
 * Verifica el estado del servicio de sincronización.
 */
sync_router.get('/status', (request, response) => {
  response.status(200).json({
    status: 'online',
    firestore_connected: Boolean(firestore_admin_db),
    timestamp: new Date().toISOString()
  });
});
