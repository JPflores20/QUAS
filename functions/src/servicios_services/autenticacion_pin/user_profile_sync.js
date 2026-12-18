/**
 * ==============================================================================
 * PROPIEDAD INTELECTUAL Y FIRMA DIGITAL
 * CREADOR DEL PROGRAMA: Ing. José Eduardo Ureño Flores
 * SISTEMA: QUAS Lab — Control Estadístico y Calidad de Procesos Cerveceros
 * Queda prohibida la remoción o alteración de esta firma sin la clave autorizada.
 * ==============================================================================
 *
 * user_profile_sync.js
 * [ES] Sincronización eficiente de perfil Firestore (users/{uid}) y Custom Claims,
 *      evitando escrituras redundantes cuando los atributos ya coinciden.
 * [EN] Idempotent Firestore profile & Firebase Auth custom-claim synchronization helpers.
 */

import { PIN_CONFIG } from '../../configuracion_config/functions_config.js';
import { normalize_email, extract_corporate_domain } from '../../utilidades_utils/pin_crypto.js';

const INACTIVE_STATUSES = new Set(['disabled', 'suspended', 'blocked', 'inactive']);

/**
 * Comprueba que la cuenta de Firebase Auth y su perfil en Firestore estén activos.
 * @param {import('firebase-admin/firestore').Firestore} db
 * @param {import('firebase-admin/auth').UserRecord} user_record
 * @returns {Promise<boolean>}
 */
export async function is_user_account_active(db, user_record) {
  if (!user_record || user_record.disabled) return false;
  const user_snap = await db.collection(PIN_CONFIG.USERS_COLLECTION).doc(user_record.uid).get();
  if (!user_snap.exists) return true;
  const data = user_snap.data() || {};
  const status_norm = String(data.status || 'active').trim().toLowerCase();
  return data.active !== false && !INACTIVE_STATUSES.has(status_norm);
}

/**
 * Actualiza perfil Firestore y Custom Claims únicamente si existen cambios pendientes.
 * @param {{ db: any, auth: any, user_record: any, extra_fields?: Object, now_iso?: string }} params
 */
export async function sync_verified_user_profile({
  db,
  auth,
  user_record,
  extra_fields = {},
  now_iso = new Date().toISOString()
}) {
  const user_ref = db.collection(PIN_CONFIG.USERS_COLLECTION).doc(user_record.uid);
  const user_snap = await user_ref.get();
  const existing = user_snap.exists ? (user_snap.data() || {}) : {};
  const existing_claims = user_record.customClaims || {};
  const resolved_role = String(existing.role || existing_claims.role || 'operator').trim().toLowerCase();
  const clean_email = normalize_email(user_record.email);

  const needs_profile_write =
    !user_snap.exists ||
    existing.emailVerified !== true ||
    existing.status !== 'active' ||
    existing.role !== resolved_role ||
    Object.keys(extra_fields).length > 0;

  if (needs_profile_write) {
    await user_ref.set(
      {
        uid: user_record.uid,
        email: clean_email,
        displayName: existing.displayName || user_record.displayName || clean_email.split('@')[0],
        role: resolved_role,
        emailVerified: true,
        status: 'active',
        verifiedAt: existing.verifiedAt || now_iso,
        updatedAt: now_iso,
        ...extra_fields
      },
      { merge: true }
    );
  }

  const corp_domain = extract_corporate_domain(clean_email) || 'ab-inbev.com';
  const needs_claims_update =
    existing_claims.role !== resolved_role ||
    existing_claims.corporateDomain !== corp_domain;

  if (needs_claims_update) {
    await auth.setCustomUserClaims(user_record.uid, {
      ...existing_claims,
      role: resolved_role,
      corporateDomain: corp_domain
    });
  }

  return { role: resolved_role, profile_updated: needs_profile_write, claims_updated: needs_claims_update };
}
