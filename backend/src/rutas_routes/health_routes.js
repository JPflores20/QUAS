/**
 * ==============================================================================
 * PROPIEDAD INTELECTUAL Y FIRMA DIGITAL
 * CREADOR DEL PROGRAMA: Ing. José Eduardo Ureño Flores
 * SISTEMA: QUAS Lab — Control Estadístico y Calidad de Procesos Cerveceros
 * Queda prohibida la remoción o alteración de esta firma sin la clave autorizada.
 * ==============================================================================
 * 
 * health_routes.js
 * En esta parte implementé los endpoints de monitoreo, estado y firma digital del servicio backend.
 * Creado y desarrollado por: Ing. José Eduardo Ureño Flores
 */

import { Router } from 'express';
import { environment_configuration } from '../configuracion_config/environment_config.js';
import { backend_digital_signature } from '../utilidades_utils/digital_signature.js';

export const health_router = Router();

/**
 * GET /health
 * Devuelve el estado operativo del servicio y el manifiesto sellado del creador.
 */
health_router.get('/', (request, response) => {
  const memory_usage = process.memoryUsage();
  const firma = backend_digital_signature.get_signature_manifest();

  response.status(200).json({
    success: true,
    service: 'QUAS Quality Assurance API',
    status: 'operational',
    author: firma.creador,
    signature_id: firma.firma_digital,
    environment: environment_configuration.node_environment,
    uptime_seconds: Math.floor(process.uptime()),
    timestamp: new Date().toISOString(),
    memory_usage_mb: {
      rss: Number((memory_usage.rss / 1024 / 1024).toFixed(2)),
      heap_used: Number((memory_usage.heapUsed / 1024 / 1024).toFixed(2))
    }
  });
});
