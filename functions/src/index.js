/**
 * ==============================================================================
 * PROPIEDAD INTELECTUAL Y FIRMA DIGITAL
 * CREADOR DEL PROGRAMA: Ing. José Eduardo Ureño Flores
 * SISTEMA: QUAS Lab — Control Estadístico y Calidad de Procesos Cerveceros
 * Queda prohibida la remoción o alteración de esta firma sin la clave autorizada.
 * ==============================================================================
 *
 * index.js
 * [ES] Punto de entrada de Cloud Functions v2 para QUAS Lab con opciones globales
 *      de costo mínimo (minInstances: 0, maxInstances acotado, timeoutSeconds corto).
 * [EN] Cloud Functions v2 entrypoint exporting callable PIN auth & trigger functions.
 */

import { setGlobalOptions } from 'firebase-functions/v2/options';
import { onCall } from 'firebase-functions/v2/https';
import { onDocumentWritten } from 'firebase-functions/v2/firestore';
import {
  GLOBAL_FUNCTION_OPTIONS,
  resolve_required_pin_pepper
} from './configuracion_config/functions_config.js';
import { get_admin_auth, get_admin_firestore } from './servicios_services/nube_firebase/firebase_admin_app.js';
import { send_pin_email } from './servicios_services/correo_mail/email_service.js';
import { create_pin_service } from './servicios_services/autenticacion_pin/pin_service.js';
import {
  handle_request_email_verification_pin,
  handle_verify_email_pin,
  handle_request_password_reset_pin,
  handle_verify_password_reset_pin,
  handle_confirm_password_reset_with_pin
} from './servicios_services/autenticacion_pin/auth_pin_handlers.js';
import { handle_user_profile_written } from './servicios_services/autenticacion_pin/user_claims_trigger.js';

setGlobalOptions(GLOBAL_FUNCTION_OPTIONS);

/** Construye dependencias bajo demanda para acelerar arranque en frío (cold start). */
function build_runtime_deps() {
  const db = get_admin_firestore();
  const auth = get_admin_auth();
  const pepper = resolve_required_pin_pepper();
  const pin_service = create_pin_service({ db, send_email: send_pin_email, pepper });
  return { db, auth, pin_service };
}

export const requestEmailVerificationPin = onCall(async (request) => (
  handle_request_email_verification_pin(request.auth, build_runtime_deps())
));

export const verifyEmailPin = onCall(async (request) => (
  handle_verify_email_pin(request.data, build_runtime_deps())
));

export const requestPasswordResetPin = onCall(async (request) => (
  handle_request_password_reset_pin(request.data, build_runtime_deps())
));

export const verifyPasswordResetPin = onCall(async (request) => (
  handle_verify_password_reset_pin(request.data, build_runtime_deps())
));

export const confirmPasswordResetWithPin = onCall(async (request) => (
  handle_confirm_password_reset_with_pin(request.data, build_runtime_deps())
));

export const syncUserRoleClaimsOnWrite = onDocumentWritten('users/{userId}', async (event) => (
  handle_user_profile_written(event, { auth: get_admin_auth() })
));
