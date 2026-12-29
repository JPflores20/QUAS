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
import { require_authorized_roles } from '../seguridad_security/role_guard_middleware.js';
import { TARGET_EMO_POR_MARCA, calcular_campos_derivados_quas } from './sync_formulas_helper.js';

export { TARGET_EMO_POR_MARCA, calcular_campos_derivados_quas };
export const sync_router = Router();

// Restrict live Excel writes to legitimate process collections and safe Firestore IDs.
const PROCESOS_SYNC_PERMITIDOS = Object.freeze(['mostos', 'fermentaciones', 'reposos', 'integrado']);
const REGEX_ID_DOCUMENTO_SYNC = /^[A-Za-z0-9_-]{3,80}$/;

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
sync_router.post(
  '/excel-cell',
  require_authorized_roles('admin', 'supervisor', 'sync_webhook'),
  async (request, response, next_middleware) => {
    try {
      const {
        proceso = 'fermentaciones',
        pestaña = 'CORONA',
        fila = 8,
        data: celda_payload = {}
      } = request.body || {};

      // Enforce process collection whitelist so callers cannot target users, auth_pins or manifests.
      const proceso_normalizado = typeof proceso === 'string' ? proceso.trim() : '';
      if (!PROCESOS_SYNC_PERMITIDOS.includes(proceso_normalizado)) {
        return response.status(400).json({
          success: false,
          code: 'INVALID_PROCESS',
          message: `Proceso '${proceso_normalizado}' inválido. Permitidos: ${PROCESOS_SYNC_PERMITIDOS.join(', ')}.`
        });
      }

      if (!celda_payload || typeof celda_payload !== 'object' || Array.isArray(celda_payload) || Object.keys(celda_payload).length === 0) {
        return response.status(400).json({
          success: false,
          code: 'INVALID_SYNC_PAYLOAD',
          message: 'Se requiere el objeto data con los valores de la celda/fila'
        });
      }

      // Reject path-like or malformed custom document IDs before building Firestore refs.
      if (celda_payload.id !== undefined && celda_payload.id !== null && celda_payload.id !== '') {
        if (typeof celda_payload.id !== 'string' || !REGEX_ID_DOCUMENTO_SYNC.test(celda_payload.id)) {
          return response.status(400).json({
            success: false,
            code: 'INVALID_DOCUMENT_ID',
            message: 'El identificador data.id no cumple el formato permitido [A-Za-z0-9_-]{3,80}.'
          });
        }
      }

      const processed_data = calcular_campos_derivados_quas(celda_payload, pestaña);
      const fecha_norm = limpiar_valor_fecha(processed_data.fecha) || processed_data.fecha || new Date().toISOString().slice(0, 10);
      const tank = processed_data.tanque || processed_data.bbt || 'TK';
      const brand = (processed_data.marca || pestaña || 'CORONA').toUpperCase();
      const auto_doc_id = `${proceso_normalizado.slice(0, 3).toUpperCase()}_${brand.replace(/[^A-Z0-9]+/g, '_')}_${String(tank).replace(/[^A-Z0-9]+/g, '_')}_${String(fecha_norm).replace(/[^A-Za-z0-9_-]+/g, '_')}_${Number(fila) || 8}`.slice(0, 80);
      const doc_id = typeof celda_payload.id === 'string' && celda_payload.id ? celda_payload.id : auto_doc_id;

      processed_data.id = doc_id;
      processed_data.excel_row = Number(fila) || 8;
      processed_data.proceso = proceso_normalizado;
      processed_data.categoria = String(pestaña).toUpperCase();
      processed_data.pestaña = String(pestaña).toUpperCase();
      processed_data.updated_at = new Date().toISOString();
      processed_data.sync_source = 'excel_live_sync';

      if (firestore_admin_db) {
        await firestore_admin_db.collection(proceso_normalizado).doc(doc_id).set(processed_data, { merge: true });
      }

      return response.status(200).json({
        success: true,
        message: 'Modificación sincronizada exitosamente en la nube',
        id: doc_id,
        proceso: proceso_normalizado,
        fila,
        data: processed_data
      });
    } catch (error_sincronizacion) {
      return next_middleware(error_sincronizacion);
    }
  }
);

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
