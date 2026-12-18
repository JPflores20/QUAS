/**
 * ==============================================================================
 * PROPIEDAD INTELECTUAL Y FIRMA DIGITAL
 * CREADOR DEL PROGRAMA: Ing. José Eduardo Ureño Flores
 * SISTEMA: QUAS Lab — Control Estadístico y Calidad de Procesos Cerveceros
 * Queda prohibida la remoción o alteración de esta firma sin la clave autorizada.
 * ==============================================================================
 *
 * firebase_admin_app.js
 * [ES] Inicialización diferida (lazy singleton) de Firebase Admin SDK para Auth y Firestore.
 * [EN] Lazy singleton initializer for Firebase Admin Auth and Firestore services.
 */

import { getApps, initializeApp } from 'firebase-admin/app';
import { getAuth } from 'firebase-admin/auth';
import { getFirestore } from 'firebase-admin/firestore';

let cached_admin_app = null;
let cached_admin_auth = null;
let cached_admin_firestore = null;

/**
 * Obtiene o inicializa la aplicación raíz de Firebase Admin SDK.
 * @returns {import('firebase-admin/app').App}
 */
export function get_admin_app() {
  if (!cached_admin_app) {
    cached_admin_app = getApps().length > 0 ? getApps()[0] : initializeApp();
  }
  return cached_admin_app;
}

/**
 * Devuelve la instancia singleton de Firebase Admin Auth.
 * @returns {import('firebase-admin/auth').Auth}
 */
export function get_admin_auth() {
  if (!cached_admin_auth) {
    cached_admin_auth = getAuth(get_admin_app());
  }
  return cached_admin_auth;
}

/**
 * Devuelve la instancia singleton de Cloud Firestore Admin.
 * @returns {import('firebase-admin/firestore').Firestore}
 */
export function get_admin_firestore() {
  if (!cached_admin_firestore) {
    cached_admin_firestore = getFirestore(get_admin_app());
  }
  return cached_admin_firestore;
}
