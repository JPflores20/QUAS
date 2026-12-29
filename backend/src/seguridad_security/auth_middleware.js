/**
 * En esta parte desarrollé: ==============================================================================
 * PROPIEDAD INTELECTUAL Y FIRMA DIGITAL
 * CREADOR DEL PROGRAMA: Ing. José Eduardo Ureño Flores
 * SISTEMA: QUAS Lab — Control Estadístico y Calidad de Procesos Cerveceros
 * Queda prohibida la remoción o alteración de esta firma sin la clave autorizada.
 * ==============================================================================
 * 
 * auth_middleware.js
 * Middleware de autenticación JWT (Firebase ID Token) y clave API para webhooks Excel/VBA.
 * Desarrollado por: Ing. José Eduardo Ureño Flores
 */

import crypto from 'crypto';
import { firebase_admin_auth } from '../servicios_services/nube_firebase/firebase_admin_service.js';

/**
 * Compara dos secretos en tiempo constante para evitar ataques de temporización.
 * @param {string} valor_recibido - Clave enviada en la cabecera HTTP
 * @param {string} secreto_esperado - Clave configurada en el servidor
 * @returns {boolean}
 */
export function comparar_clave_segura(valor_recibido, secreto_esperado) {
  if (!valor_recibido || !secreto_esperado) return false;
  const buf_recibido = Buffer.from(String(valor_recibido), 'utf8');
  const buf_esperado = Buffer.from(String(secreto_esperado), 'utf8');
  if (buf_recibido.length !== buf_esperado.length) return false;
  return crypto.timingSafeEqual(buf_recibido, buf_esperado);
}

/**
 * Determina si el entorno actual exige autenticación obligatoria en endpoints protegidos.
 * Se activa automáticamente en NODE_ENV=production o cuando REQUIRE_AUTH=true.
 * @returns {boolean}
 */
export function es_autenticacion_obligatoria() {
  if (process.env.REQUIRE_AUTH === 'true') return true;
  if (process.env.REQUIRE_AUTH === 'false') return false;
  return process.env.NODE_ENV === 'production';
}

/**
 * Valida dominio corporativo de correo cuando ALLOWED_EMAIL_DOMAINS está definido.
 * @param {string|undefined} email - Correo verificado en el JWT
 * @returns {boolean}
 */
function es_dominio_autorizado(email) {
  const dominios_raw = process.env.ALLOWED_EMAIL_DOMAINS || '';
  if (!dominios_raw.trim()) return true;
  if (!email) return false;
  const dominios_permitidos = dominios_raw
    .split(',')
    .map(d => d.trim().replace(/^@+/, '').toLowerCase())
    .filter(Boolean);
  const dominio_usuario = String(email).split('@')[1]?.toLowerCase() || '';
  return dominios_permitidos.includes(dominio_usuario);
}

/**
 * Crea un middleware Express para verificar Firebase JWT y/o x-quas-sync-key.
 * [ES] SEÑALES DE ERROR QUE EMITE ESTE MÓDULO:
 *  - HTTP 401 (INVALID_SYNC_API_KEY): cabecera x-quas-sync-key no coincide con QUAS_SYNC_API_KEY
 *  - HTTP 401 (INVALID_AUTH_TOKEN): token Bearer expirado, alterado o malformado
 *  - HTTP 401 (AUTH_REQUIRED): petición sin token cuando NODE_ENV=production o REQUIRE_AUTH=true
 *  - HTTP 403 (FORBIDDEN_EMAIL_DOMAIN): token válido pero dominio fuera de ALLOWED_EMAIL_DOMAINS
 *  - HTTP 503 (AUTH_SERVICE_UNAVAILABLE): falta service_account_key.json en backend/
 * [EN] Express auth guard verifying Firebase ID Tokens and VBA sync API keys.
 * @param {Object} [opciones] - Configuración del guard
 * @param {boolean} [opciones.allow_sync_key=false] - Permite autenticar webhooks VBA con x-quas-sync-key
 * @returns {Function} Middleware Express
 */
export function create_auth_guard({ allow_sync_key = false } = {}) {
  return async function auth_guard_middleware(req, res, next) {
    // 1. Verificar clave API para sincronización automatizada desde Excel/VBA si aplica
    const sync_key_header = req.headers['x-quas-sync-key'];
    const configured_sync_key = process.env.QUAS_SYNC_API_KEY || '';
    if (allow_sync_key && sync_key_header) {
      if (comparar_clave_segura(sync_key_header, configured_sync_key)) {
        req.authenticated_user = { uid: 'excel_sync_service', role: 'sync_webhook' };
        return next();
      }
      return res.status(401).json({
        success: false,
        error: 'Clave de sincronización x-quas-sync-key inválida.',
        code: 'INVALID_SYNC_API_KEY'
      });
    }

    // 2. Extraer y validar token Bearer de Firebase Auth
    const auth_header = req.headers.authorization || '';
    const has_bearer = auth_header.startsWith('Bearer ');
    const id_token = has_bearer ? auth_header.slice(7).trim() : '';

    if (id_token) {
      if (!firebase_admin_auth) {
        return res.status(503).json({
          success: false,
          error: 'Servicio de verificación Firebase Auth no inicializado en el servidor.',
          code: 'AUTH_SERVICE_UNAVAILABLE'
        });
      }

      try {
        // Check token revocation alongside signature so disabled/revoked sessions fail immediately.
        const decoded_claims = await firebase_admin_auth.verifyIdToken(id_token, true);
        if (!es_dominio_autorizado(decoded_claims.email)) {
          return res.status(403).json({
            success: false,
            error: 'Dominio de correo no autorizado para acceder a QUAS Lab.',
            code: 'FORBIDDEN_EMAIL_DOMAIN'
          });
        }
        // Require confirmed corporate email PIN verification before allowing authenticated API operations.
        if (decoded_claims.email_verified !== true) {
          return res.status(403).json({
            success: false,
            code: 'EMAIL_NOT_VERIFIED',
            error: 'Debes verificar tu correo con el PIN antes de operar datos.'
          });
        }
        req.authenticated_user = decoded_claims;
        return next();
      } catch (error_token) {
        return res.status(401).json({
          success: false,
          error: 'Token de sesión inválido o expirado.',
          code: 'INVALID_AUTH_TOKEN'
        });
      }
    }

    // 3. Bloquear peticiones anónimas cuando la autenticación es obligatoria
    if (es_autenticacion_obligatoria()) {
      return res.status(401).json({
        success: false,
        error: 'Autenticación requerida. Incluya cabecera Authorization: Bearer <token>.',
        code: 'AUTH_REQUIRED'
      });
    }

    return next();
  };
}

export const require_firebase_auth = create_auth_guard({ allow_sync_key: false });
export const require_sync_or_firebase_auth = create_auth_guard({ allow_sync_key: true });
