/**
 * ==============================================================================
 * PROPIEDAD INTELECTUAL Y FIRMA DIGITAL
 * CREADOR DEL PROGRAMA: Ing. José Eduardo Ureño Flores
 * SISTEMA: QUAS Lab — Control Estadístico y Calidad de Procesos Cerveceros
 * Queda prohibida la remoción o alteración de esta firma sin la clave autorizada.
 * ==============================================================================
 *
 * user_claims_trigger.js
 * [ES] Trigger optimizado en Firestore (users/{userId}) que evita escrituras
 *      redundantes y omite ejecución si no cambiaron rol o estado relevante.
 * [EN] Cost-optimized Firestore trigger syncing custom claims only on relevant diffs.
 */

import { extract_corporate_domain } from '../../utilidades_utils/pin_crypto.js';

const VALID_ROLES = new Set(['admin', 'supervisor', 'operator']);

/**
 * Sincroniza Custom Claims de Auth cuando cambia role, status o emailVerified en users/{userId}.
 * @param {import('firebase-functions/v2/firestore').FirestoreEvent} event
 * @param {{ auth: any, logger?: any }} deps
 * @returns {Promise<{ synced: boolean, reason: string }>}
 */
export async function handle_user_profile_written(event, { auth, logger = console }) {
  const after_data = event?.data?.after?.data?.();
  if (!after_data) {
    return { synced: false, reason: 'document_deleted' };
  }

  const before_data = event?.data?.before?.data?.() || null;
  if (before_data) {
    const unchanged =
      before_data.role === after_data.role &&
      before_data.status === after_data.status &&
      before_data.emailVerified === after_data.emailVerified;
    if (unchanged) {
      return { synced: false, reason: 'no_relevant_field_changes' };
    }
  }

  const user_id = event?.params?.userId;
  if (!user_id) return { synced: false, reason: 'missing_user_id' };

  const raw_role = String(after_data.role || 'operator').trim().toLowerCase();
  const target_role = VALID_ROLES.has(raw_role) ? raw_role : 'operator';

  const user_record = await auth.getUser(user_id).catch(() => null);
  if (!user_record) return { synced: false, reason: 'auth_user_not_found' };

  const current_claims = user_record.customClaims || {};
  const corp_domain = extract_corporate_domain(user_record.email) || 'ab-inbev.com';
  const claims_already_match =
    current_claims.role === target_role &&
    current_claims.corporateDomain === corp_domain;

  if (claims_already_match) {
    return { synced: false, reason: 'claims_already_synced' };
  }

  await auth.setCustomUserClaims(user_id, {
    ...current_claims,
    role: target_role,
    corporateDomain: corp_domain
  });

  logger.info(`[CLAIMS SYNC] Claims actualizados para ${user_id} -> role=${target_role}`);
  return { synced: true, reason: 'claims_updated' };
}
