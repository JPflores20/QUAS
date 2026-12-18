/**
 * En esta parte desarrollé: ==============================================================================
 * PROPIEDAD INTELECTUAL Y FIRMA DIGITAL
 * CREADOR DEL PROGRAMA: Ing. José Eduardo Ureño Flores
 * SISTEMA: QUAS Lab — Control Estadístico y Calidad de Procesos Cerveceros
 * Queda prohibida la remoción o alteración de esta firma sin la clave autorizada.
 * ==============================================================================
 *
 * index.js (seguridad_security)
 * [ES] Punto de exportación unificado (barrel) de la capa de ciberseguridad Backend.
 * [EN] Unified barrel export for the Backend security and authorization layer.
 */

export {
  helmet_security_middleware,
  permissions_policy_middleware,
  api_rate_limiter,
  auth_rate_limiter,
  sync_rate_limiter,
  detect_payload_security_threat,
  input_sanitizer_middleware
} from './security_middleware.js';
export { cors_middleware, build_allowed_cors_origins } from './cors_middleware.js';
export {
  require_firebase_auth,
  require_sync_or_firebase_auth,
  create_auth_guard,
  es_autenticacion_obligatoria
} from './auth_middleware.js';
export {
  require_authorized_roles,
  require_supervisor_or_admin
} from './role_guard_middleware.js';
export {
  is_valid_corporate_email,
  is_valid_corporate_password,
  validate_process_module_param,
  validate_document_id_param,
  validate_corporate_auth_payload,
  validate_sample_record_payload
} from './request_validators.js';
