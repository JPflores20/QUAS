/**
 * En esta parte desarrollé: ==============================================================================
 * PROPIEDAD INTELECTUAL Y FIRMA DIGITAL
 * CREADOR DEL PROGRAMA: Ing. José Eduardo Ureño Flores
 * SISTEMA: QUAS Lab — Control Estadístico y Calidad de Procesos Cerveceros
 * Queda prohibida la remoción o alteración de esta firma sin la clave autorizada.
 * ==============================================================================
 *
 * role_guard_middleware.js
 * Control de Acceso Basado en Roles (RBAC) sobre Firebase Auth + Firestore users/{uid}.
 * Control de acceso por roles (RBAC) endurecido para el entorno QUAS Lab.
 *
 * Desarrollado por: Ing. José Eduardo Ureño Flores
 */

import { firestore_admin_db } from '../servicios_services/nube_firebase/firebase_admin_service.js';
import { es_autenticacion_obligatoria } from './auth_middleware.js';

/**
 * Resuelve el rol operativo del usuario autenticado desde claims del JWT o Firestore.
 * @param {Object} authenticated_user - Claims decodificados de Firebase Auth
 * @returns {Promise<string>} Nombre del rol en minúsculas ('admin', 'supervisor', 'operator')
 */
async function resolve_user_role(authenticated_user) {
  if (authenticated_user?.role) {
    return String(authenticated_user.role).trim().toLowerCase();
  }
  if (authenticated_user?.admin === true) {
    return 'admin';
  }
  if (firestore_admin_db && authenticated_user?.uid) {
    try {
      const user_doc_snapshot = await firestore_admin_db.collection('users').doc(authenticated_user.uid).get();
      if (user_doc_snapshot.exists && user_doc_snapshot.data()?.role) {
        return String(user_doc_snapshot.data().role).trim().toLowerCase();
      }
    } catch (firestore_error) {
      console.warn('[RBAC] No se pudo leer el perfil del usuario en Firestore:', firestore_error.message);
    }
  }
  return 'operator';
}

/**
 * Fábrica de middleware RBAC que restringe un endpoint a roles autorizados.
 * @param {...string} allowed_roles - Lista de roles permitidos (ej. 'admin', 'supervisor')
 * @returns {Function} Middleware Express
 */
export function require_authorized_roles(...allowed_roles) {
  const normalized_allowed = allowed_roles.map(role_name => String(role_name).trim().toLowerCase());

  return async function role_guard_middleware(request, response, next_function) {
    const authenticated_user = request.authenticated_user;

    if (!authenticated_user) {
      if (!es_autenticacion_obligatoria()) {
        return next_function();
      }
      return response.status(401).json({
        success: false,
        code: 'AUTH_REQUIRED',
        error: 'No autorizado: sesión no válida.'
      });
    }

    const resolved_role = await resolve_user_role(authenticated_user);
    if (!normalized_allowed.includes(resolved_role)) {
      return response.status(403).json({
        success: false,
        code: 'INSUFFICIENT_ROLE_PERMISSIONS',
        error: 'Acceso denegado: permisos de rol insuficientes para esta operación.'
      });
    }

    request.authenticated_role = resolved_role;
    return next_function();
  };
}

/** Middleware listo para operaciones administrativas (sincronización forzada, mantenimiento) */
export const require_supervisor_or_admin = require_authorized_roles('admin', 'supervisor');
