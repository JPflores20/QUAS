/**
 * En esta parte desarrollé: ==============================================================================
 * PROPIEDAD INTELECTUAL Y FIRMA DIGITAL
 * CREADOR DEL PROGRAMA: Ing. José Eduardo Ureño Flores
 * SISTEMA: QUAS Lab — Control Estadístico y Calidad de Procesos Cerveceros
 * Queda prohibida la remoción o alteración de esta firma sin la clave autorizada.
 * ==============================================================================
 * 
 * server.js
 * Punto de entrada del servidor backend QUAS Lab
 */

import { init_backend_signature } from './utilidades_utils/digital_signature.js';
import { express_application } from './app.js';
import {
  environment_configuration,
  validate_environment_configuration
} from './configuracion_config/environment_config.js';

// Inicializar firma digital del creador Ing. José Eduardo Ureño Flores
init_backend_signature();

try {
  validate_environment_configuration();
} catch (configuration_error) {
  console.error('[QUAS-FATAL] Error de configuración en entorno:', configuration_error.message);
  process.exit(1);
}

const active_port = environment_configuration.server_port;
const node_env = environment_configuration.node_environment;
const api_prefix = environment_configuration.api_prefix;

const server_instance = express_application.listen(active_port, '0.0.0.0', () => {
  const strict_auth_active = process.env.REQUIRE_AUTH === 'true' || (process.env.REQUIRE_AUTH !== 'false' && node_env === 'production');
  console.log('====================================================');
  console.log('🍺 PROYECTO QUAS — API BACKEND OPERACIONAL');
  console.log(`📡 Puerto de escucha: http://localhost:${active_port}`);
  console.log(`🩺 Endpoint de salud: http://localhost:${active_port}${api_prefix}/health`);
  console.log(`🔑 Auth PIN API:      http://localhost:${active_port}${api_prefix}/auth/pin`);
  console.log(`🔄 Sync Botón Excel:  http://localhost:${active_port}${api_prefix}/sync/status`);
  console.log(`🔐 Auth JWT estricta: ${strict_auth_active ? 'ACTIVADA' : 'MODO DESARROLLO'}`);
  console.log(`🌐 Entorno:           ${node_env}`);
  console.log('📘 Diagnóstico HTTP:  ../GUIA_DESARROLLADOR_ERRORES.md');
  console.log('====================================================');
});

server_instance.on('error', (listen_err) => {
  if (listen_err?.code === 'EADDRINUSE') {
    console.error(`[QUAS-FATAL] El puerto ${active_port} ya está ocupado por otra instancia. Cierra el proceso anterior y reinicia npm run dev.`);
  } else {
    console.error('[QUAS-FATAL] Error en servidor HTTP:', listen_err?.message || listen_err);
  }
  process.exit(1);
});

// Manejo de apagado elegante (graceful shutdown)
function handle_graceful_shutdown(signal_name) {
  console.log(`\n[QUAS-SHUTDOWN] Señal ${signal_name} recibida. Cerrando conexiones...`);
  server_instance.close(() => {
    console.log('[QUAS-SHUTDOWN] Servidor cerrado correctamente.');
    process.exit(0);
  });
}

process.on('SIGTERM', () => handle_graceful_shutdown('SIGTERM'));
process.on('SIGINT', () => handle_graceful_shutdown('SIGINT'));
