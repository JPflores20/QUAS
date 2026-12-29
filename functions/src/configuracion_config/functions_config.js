/**
 * ==============================================================================
 * PROPIEDAD INTELECTUAL Y FIRMA DIGITAL
 * CREADOR DEL PROGRAMA: Ing. José Eduardo Ureño Flores
 * SISTEMA: QUAS Lab — Control Estadístico y Calidad de Procesos Cerveceros
 * Queda prohibida la remoción o alteración de esta firma sin la clave autorizada.
 * ==============================================================================
 *
 * functions_config.js
 * [ES] Parámetros centralizados y opciones globales de costo mínimo para Cloud Functions v2.
 * [EN] Centralized PIN security constants and cost-optimized Cloud Functions v2 global options.
 */

/** Opciones globales para escalado a cero en reposo y límite de concurrencia/tiempo. */
export const GLOBAL_FUNCTION_OPTIONS = Object.freeze({
  region: 'us-central1',
  minInstances: 0,
  maxInstances: 10,
  timeoutSeconds: 30,
  memory: '256MiB'
});

/** Configuración de ciclo de vida, seguridad y límites de tasa para PINs y tokens. */
export const PIN_CONFIG = Object.freeze({
  COLLECTION: 'auth_pins',
  USERS_COLLECTION: 'users',
  PIN_LENGTH: 6,
  PIN_EXPIRY_MS: 15 * 60 * 1000,
  RESET_TOKEN_EXPIRY_MS: 10 * 60 * 1000,
  MAX_ATTEMPTS: 5,
  COOLDOWN_MS: 60 * 1000,
  HOURLY_WINDOW_MS: 60 * 60 * 1000,
  MAX_SENDS_PER_HOUR: 5
});

/** Dominios corporativos autorizados en QUAS Lab (espejo de frontend/backend/firestore.rules). */
export const ALLOWED_CORPORATE_DOMAINS = Object.freeze(['@ab-inbev.com', '@gmodelo.com.mx']);

const MIN_PRODUCTION_PIN_SECRET_LENGTH = 32;

/**
 * Resuelve el pepper HMAC requerido para firmar PINs y falla rápido en producción si falta o es débil.
 *
 * @returns {string} Secreto HMAC configurado para códigos PIN.
 */
export function resolve_required_pin_pepper() {
  const configured_secret = String(process.env.AUTH_PIN_SECRET || '').trim();
  const is_production_runtime =
    process.env.NODE_ENV === 'production' &&
    String(process.env.FUNCTIONS_EMULATOR || '').toLowerCase() !== 'true';
  if (is_production_runtime && configured_secret.length < MIN_PRODUCTION_PIN_SECRET_LENGTH) {
    throw new Error('AUTH_PIN_SECRET debe configurarse con al menos 32 caracteres en producción.');
  }
  return configured_secret;
}
