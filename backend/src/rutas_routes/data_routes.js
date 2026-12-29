/**
 * En esta parte desarrollé: ==============================================================================
 * PROPIEDAD INTELECTUAL Y FIRMA DIGITAL
 * CREADOR DEL PROGRAMA: Ing. José Eduardo Ureño Flores
 * SISTEMA: QUAS Lab — Control Estadístico y Calidad de Procesos Cerveceros
 * Queda prohibida la remoción o alteración de esta firma sin la clave autorizada.
 * ==============================================================================
 * 
 * data_routes.js
 * Endpoints para consulta y persistencia de datos de calidad cervecera
 * Creado y desarrollado por: Ing. José Eduardo Ureño Flores
 */

import { Router } from 'express';
import { firestore_admin_db } from '../servicios_services/nube_firebase/firebase_admin_service.js';
import {
  validate_process_module_param,
  validate_document_id_param,
  validate_sample_record_payload
} from '../seguridad_security/request_validators.js';
import { parsear_numero_seguro } from '../utilidades_utils/numeric_parser.js';
import {
  calculate_arithmetic_mean,
  calculate_sample_standard_deviation,
  calculate_process_capability_cp,
  BEER_SPECIFICATIONS_CATALOG
} from '../servicios_services/calidad_quality/quality_service.js';

export const data_router = Router();

const DEFAULT_CONSULTA_LIMITE = 500;
const MAX_CONSULTA_LIMITE = 2000;

/**
 * GET /data/:module_name/:document_id
 * Consulta un registro individual validando formato seguro de ID antes de tocar Firestore.
 */
data_router.get(
  '/:module_name/:document_id',
  validate_process_module_param,
  validate_document_id_param('document_id'),
  async (request, response, next_middleware) => {
    const { module_name, document_id } = request.params;
    try {
      if (!firestore_admin_db) {
        return response.status(404).json({ success: false, message: 'Documento no encontrado.' });
      }
      const document_snapshot = await firestore_admin_db.collection(module_name).doc(document_id).get();
      if (!document_snapshot.exists) {
        return response.status(404).json({ success: false, message: 'Registro no encontrado en Firestore.' });
      }
      return response.status(200).json({ success: true, data: { id: document_snapshot.id, ...document_snapshot.data() } });
    } catch (error_consulta_documento) {
      return next_middleware(error_consulta_documento);
    }
  }
);

/**
 * GET /data/:module_name
 * Devuelve registros filtrados opcionalmente por marca con límite acotado de lectura.
 */
data_router.get('/:module_name', validate_process_module_param, async (request, response) => {
  const { module_name } = request.params;
  const brand_query = (request.query.brand || 'TODAS').toUpperCase();

  // Enforce bounded read limit to prevent unbounded full-collection scans.
  let limite_consulta = DEFAULT_CONSULTA_LIMITE;
  if (request.query.limit !== undefined) {
    const limite_solicitado = Number.parseInt(String(request.query.limit), 10);
    if (!Number.isInteger(limite_solicitado) || limite_solicitado < 1 || limite_solicitado > MAX_CONSULTA_LIMITE) {
      return response.status(400).json({
        success: false,
        code: 'INVALID_QUERY_LIMIT',
        message: `El parámetro limit debe ser un entero entre 1 y ${MAX_CONSULTA_LIMITE}.`
      });
    }
    limite_consulta = limite_solicitado;
  }

  try {
    if (!firestore_admin_db) {
      return response.status(200).json({ success: true, module: module_name, brand: brand_query, limit: limite_consulta, count: 0, data: [] });
    }

    let query_ref = firestore_admin_db.collection(module_name);
    if (brand_query && brand_query !== 'TODAS') {
      query_ref = query_ref.where('categoria', '==', brand_query);
    }

    const snapshot = await query_ref.limit(limite_consulta).get();
    const records = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));

    return response.status(200).json({
      success: true, module: module_name, brand: brand_query, limit: limite_consulta, count: records.length, data: records
    });
  } catch (error_listado) {
    return response.status(500).json({ success: false, message: `Error al consultar datos en Firestore: ${error_listado.message}` });
  }
});

/**
 * POST /data/:module_name
 * Agrega un nuevo registro analítico directamente en Firestore protegiendo campos del servidor.
 */
data_router.post('/:module_name', validate_process_module_param, validate_sample_record_payload, async (request, response) => {
  const { module_name } = request.params;
  const new_record_payload = request.body;

  if (!new_record_payload || (!new_record_payload.brand_name && !new_record_payload.marca)) {
    return response.status(400).json({ success: false, message: 'El registro debe incluir al menos la marca de cerveza.' });
  }

  // Strip server-owned keys and place authoritative fields after spread to block Mass Assignment.
  const {
    id: _id, record_id: _rid, proceso: _proc, categoria: _cat,
    sampling_date: _sd, _last_synced_at: _ls, ...sanitized_payload
  } = new_record_payload;

  const generated_record_id = `${module_name.slice(0, 3).toUpperCase()}_MANUAL_${Date.now()}`;
  const completed_record = {
    ...sanitized_payload,
    id: generated_record_id,
    record_id: generated_record_id,
    proceso: module_name,
    categoria: String(new_record_payload.marca || new_record_payload.brand_name || 'CORONA').toUpperCase(),
    sampling_date: new Date().toISOString().slice(0, 10),
    _last_synced_at: new Date().toISOString()
  };

  try {
    if (firestore_admin_db) {
      await firestore_admin_db.collection(module_name).doc(generated_record_id).set(completed_record, { merge: true });
    }
    return response.status(201).json({ success: true, message: 'Registro guardado exitosamente en la base de datos en la nube', data: completed_record });
  } catch (error_guardado) {
    return response.status(500).json({ success: false, message: `Error al guardar registro: ${error_guardado.message}` });
  }
});

/**
 * POST /data/stats/capability
 * Calcula Cp y estadísticas para una serie numérica filtrando NaN y valores no finitos.
 */
data_router.post('/stats/capability', (request, response) => {
  const { values, parameter_name, brand_name = 'CORONA' } = request.body;

  const numeric_values = Array.isArray(values)
    ? values
        .map((valor_entrada) => parsear_numero_seguro(valor_entrada))
        .filter((valor_numerico) => valor_numerico !== null)
    : [];

  if (numeric_values.length === 0) {
    return response.status(400).json({
      success: false,
      code: 'INVALID_NUMERIC_VALUES',
      message: 'Se requiere un arreglo con al menos un valor numérico finito en values.'
    });
  }

  const brand_specification = BEER_SPECIFICATIONS_CATALOG[brand_name] || BEER_SPECIFICATIONS_CATALOG.CORONA;
  const parameter_spec = brand_specification[parameter_name] || { lower_spec_limit: 0, upper_spec_limit: 10 };
  const arithmetic_mean = calculate_arithmetic_mean(numeric_values);
  const standard_deviation = calculate_sample_standard_deviation(numeric_values, arithmetic_mean);
  const capability_cp = calculate_process_capability_cp(
    parameter_spec.lower_spec_limit,
    parameter_spec.upper_spec_limit,
    standard_deviation
  );

  return response.status(200).json({
    success: true,
    parameter: parameter_name,
    brand: brand_name,
    sample_size: numeric_values.length,
    mean: arithmetic_mean,
    standard_deviation,
    cp: capability_cp,
    specifications: parameter_spec
  });
});
