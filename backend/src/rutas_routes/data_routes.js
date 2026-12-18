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
import {
  calculate_arithmetic_mean,
  calculate_sample_standard_deviation,
  calculate_process_capability_cp,
  BEER_SPECIFICATIONS_CATALOG
} from '../servicios_services/calidad_quality/quality_service.js';

export const data_router = Router();

/**
 * GET /data/:module_name/:document_id
 * Consulta un registro individual validando formato seguro de ID antes de tocar Firestore.
 */
data_router.get(
  '/:module_name/:document_id',
  validate_process_module_param,
  validate_document_id_param('document_id'),
  async (request, response) => {
    const { module_name, document_id } = request.params;
    if (!firestore_admin_db) {
      return response.status(404).json({ success: false, message: 'Documento no encontrado.' });
    }
    const document_snapshot = await firestore_admin_db.collection(module_name).doc(document_id).get();
    if (!document_snapshot.exists) {
      return response.status(404).json({ success: false, message: 'Registro no encontrado en Firestore.' });
    }
    return response.status(200).json({ success: true, data: { id: document_snapshot.id, ...document_snapshot.data() } });
  }
);

/**
 * GET /data/:module_name
 * Obtiene registros reales del módulo especificado (fermentaciones, integrado, reposos)
 * directamente de la base de datos sincronizada con OneDrive.
 */
data_router.get('/:module_name', validate_process_module_param, async (request, response) => {
  const { module_name } = request.params;
  const brand_query = (request.query.brand || 'TODAS').toUpperCase();

  const valid_modules = ['mostos', 'fermentaciones', 'reposos', 'integrado'];
  if (!valid_modules.includes(module_name)) {
    return response.status(404).json({
      success: false,
      message: `Módulo '${module_name}' no encontrado. Válidos: mostos, fermentaciones, reposos, integrado.`
    });
  }

  try {
    if (!firestore_admin_db) {
      return response.status(200).json({
        success: true,
        module: module_name,
        brand: brand_query,
        count: 0,
        data: []
      });
    }

    let query_ref = firestore_admin_db.collection(module_name);
    if (brand_query && brand_query !== 'TODAS') {
      query_ref = query_ref.where('categoria', '==', brand_query);
    }

    const snapshot = await query_ref.get();
    const records = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));

    return response.status(200).json({
      success: true,
      module: module_name,
      brand: brand_query,
      count: records.length,
      data: records
    });
  } catch (error) {
    return response.status(500).json({
      success: false,
      message: `Error al consultar datos en Firestore: ${error.message}`
    });
  }
});

/**
 * POST /data/:module_name
 * Agrega un nuevo registro analítico directamente en Firestore
 */
data_router.post('/:module_name', validate_process_module_param, validate_sample_record_payload, async (request, response) => {
  const { module_name } = request.params;
  const new_record_payload = request.body;

  const valid_modules = ['mostos', 'fermentaciones', 'reposos', 'integrado'];
  if (!valid_modules.includes(module_name)) {
    return response.status(404).json({
      success: false,
      message: `Módulo '${module_name}' no encontrado.`
    });
  }

  if (!new_record_payload || (!new_record_payload.brand_name && !new_record_payload.marca)) {
    return response.status(400).json({
      success: false,
      message: 'El registro debe incluir al menos la marca de cerveza.'
    });
  }

  const generated_record_id = `${module_name.slice(0, 3).toUpperCase()}_MANUAL_${Date.now()}`;
  const completed_record = {
    id: generated_record_id,
    record_id: generated_record_id,
    proceso: module_name,
    categoria: (new_record_payload.marca || new_record_payload.brand_name || 'CORONA').toUpperCase(),
    sampling_date: new Date().toISOString().slice(0, 10),
    ...new_record_payload,
    _last_synced_at: new Date().toISOString()
  };

  try {
    if (firestore_admin_db) {
      await firestore_admin_db.collection(module_name).doc(generated_record_id).set(completed_record, { merge: true });
    }

    return response.status(201).json({
      success: true,
      message: 'Registro guardado exitosamente en la base de datos en la nube',
      data: completed_record
    });
  } catch (err) {
    return response.status(500).json({
      success: false,
      message: `Error al guardar registro: ${err.message}`
    });
  }
});

/**
 * GET /data/stats/capability
 * Calcula Cp y estadísticas para una serie de datos
 */
data_router.post('/stats/capability', (request, response) => {
  const { values, parameter_name, brand_name = 'CORONA' } = request.body;

  if (!Array.isArray(values) || values.length === 0) {
    return response.status(400).json({
      success: false,
      message: 'Se requiere un arreglo numérico de valores en la propiedad values.'
    });
  }

  const brand_specification = BEER_SPECIFICATIONS_CATALOG[brand_name] || BEER_SPECIFICATIONS_CATALOG.CORONA;
  const parameter_spec = brand_specification[parameter_name] || { lower_spec_limit: 0, upper_spec_limit: 10 };

  const arithmetic_mean = calculate_arithmetic_mean(values);
  const standard_deviation = calculate_sample_standard_deviation(values, arithmetic_mean);
  const capability_cp = calculate_process_capability_cp(
    parameter_spec.lower_spec_limit,
    parameter_spec.upper_spec_limit,
    standard_deviation
  );

  response.status(200).json({
    success: true,
    parameter: parameter_name,
    brand: brand_name,
    sample_size: values.length,
    mean: arithmetic_mean,
    standard_deviation,
    cp: capability_cp,
    specifications: parameter_spec
  });
});
