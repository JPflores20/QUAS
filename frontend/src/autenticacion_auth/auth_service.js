/**
 * En esta parte desarrollé: ==============================================================================
 * PROPIEDAD INTELECTUAL Y FIRMA DIGITAL
 * CREADOR DEL PROGRAMA: Ing. José Eduardo Ureño Flores
 * SISTEMA: QUAS Lab — Control Estadístico y Calidad de Procesos Cerveceros
 * Queda prohibida la remoción o alteración de esta firma sin la clave autorizada.
 * ==============================================================================
 *
 * auth_service.js
 * [ES] Servicio de autenticación corporativa con verificación y recuperación
 *      mediante códigos PIN de 6 dígitos vía Cloud Functions (cero enlaces en correo).
 * [EN] Corporate Firebase Auth service using 6-digit email PINs via Cloud Functions.
 */

import { signInWithEmailAndPassword, createUserWithEmailAndPassword, signOut, onAuthStateChanged, updateProfile } from 'firebase/auth';
import { doc, setDoc, serverTimestamp } from 'firebase/firestore';
import { auth_service, firestore_database, is_firebase_configured } from '../configuracion_config/firebase_config.js';
import { is_valid_login_email, is_valid_password, get_email_error, get_password_error } from './validators.js';
import { invoke_pin_callable } from './auth_pin_client.js';
export { verify_email_pin, request_password_reset_pin, verify_password_reset_pin, confirm_password_reset_with_pin } from './auth_pin_client.js';

const LOCAL_SESSION_STORAGE_KEY = 'quas_active_user_session';

function clear_local_session() {
  if (typeof localStorage !== 'undefined') localStorage.removeItem(LOCAL_SESSION_STORAGE_KEY);
}

/** Obtiene el usuario activo verificado. */
export function get_current_user() {
  if (!is_firebase_configured) {
    clear_local_session();
    return null;
  }
  if (auth_service?.currentUser) {
    return auth_service.currentUser.emailVerified ? auth_service.currentUser : null;
  }
  const local_user_json = typeof localStorage !== 'undefined' ? localStorage.getItem(LOCAL_SESSION_STORAGE_KEY) : null;
  if (!local_user_json) return null;
  try {
    const parsed_user = JSON.parse(local_user_json);
    if (String(parsed_user?.uid || '').startsWith('local_') || parsed_user?.emailVerified !== true) {
      clear_local_session();
      return null;
    }
    return parsed_user;
  } catch (err) {
    return null;
  }
}

/** Construye metadatos opcionales limpios de perfil sin roles de usuario. */
function build_optional_profile_meta(profile_meta = {}) {
  const fields = {
    firstName: String(profile_meta.firstName || '').trim().slice(0, 80),
    paternalLastName: String(profile_meta.paternalLastName || '').trim().slice(0, 80),
    maternalLastName: String(profile_meta.maternalLastName || '').trim().slice(0, 80),
    area: String(profile_meta.area || '').trim().slice(0, 80),
    plant: String(profile_meta.plant || '').trim().slice(0, 80),
    phone: String(profile_meta.phone || '').trim().slice(0, 40)
  };
  return Object.fromEntries(Object.entries(fields).filter(([, val]) => Boolean(val)));
}

/** Registra usuario, guarda perfil inicial en Firestore, envía PIN y cierra sesión temporal. */
export async function register_user(email_address, password_value, display_name_value, deps = {}) {
  const email_error = get_email_error(email_address);
  if (email_error) throw new Error(email_error);
  const password_error = get_password_error(password_value);
  if (password_error) throw new Error(password_error);

  const clean_email = email_address.trim().toLowerCase();
  const clean_name = (display_name_value || '').trim() || clean_email.split('@')[0];
  const extra_meta = build_optional_profile_meta(deps.profile_meta);
  const use_firebase = deps.firebase_configured ?? is_firebase_configured;
  const active_auth = deps.auth || auth_service;
  const active_db = deps.db || firestore_database;

  if (!use_firebase || !active_auth) {
    throw new Error('Firebase no está configurado en frontend/.env (VITE_FIREBASE_*). No es posible registrar usuarios ni enviar el PIN de verificación.');
  }

  const create_fn = deps.create_user || ((email, pass) => createUserWithEmailAndPassword(active_auth, email, pass));
  const credential = await create_fn(clean_email, password_value);
  let pin_sent = false;
  let pin_error = null;

  try {
    const updater = deps.update_profile || ((u, p) => updateProfile(u, p));
    await updater(credential.user, { displayName: clean_name }).catch(() => {});
    const base_profile = {
      uid: credential.user.uid, email: clean_email, displayName: clean_name,
      role: 'operator', status: 'pending_verification', emailVerified: false, ...extra_meta
    };
    if (deps.save_profile) {
      await deps.save_profile(credential.user.uid, base_profile);
    } else if (active_db) {
      const ts = serverTimestamp();
      await setDoc(doc(active_db, 'users', credential.user.uid), { ...base_profile, createdAt: ts, updatedAt: ts });
    }
    try {
      await invoke_pin_callable('requestEmailVerificationPin', {}, deps);
      pin_sent = true;
    } catch (callable_err) {
      pin_error = callable_err;
    }
  } finally {
    const sign_out_fn = deps.sign_out || (() => signOut(active_auth));
    await sign_out_fn().catch(() => {});
    clear_local_session();
  }

  return { uid: credential.user.uid, email: clean_email, displayName: clean_name, verificationRequired: true, pinSent: pin_sent, pinError: pin_error };
}

/** Inicia sesión exigiendo correo corporativo verificado en Firebase Auth. */
export async function login_user(email_address, password_value, deps = {}) {
  if (!is_valid_login_email(email_address)) throw new Error('Solo se permiten correos corporativos (@ab-inbev.com o @gmodelo.com.mx)');
  if (!is_valid_password(password_value)) throw new Error('La contraseña no cumple con los requisitos de seguridad');

  const clean_email = email_address.trim().toLowerCase();
  const use_firebase = deps.firebase_configured ?? is_firebase_configured;
  const active_auth = deps.auth || auth_service;

  if (!use_firebase || !active_auth) {
    throw new Error('Firebase no está configurado en frontend/.env (VITE_FIREBASE_*). Configura las credenciales antes de iniciar sesión.');
  }

  const sign_in_fn = deps.sign_in || ((email, pass) => signInWithEmailAndPassword(active_auth, email, pass));
  const sign_out_fn = deps.sign_out || (() => signOut(active_auth));
  const credential = await sign_in_fn(clean_email, password_value);

  if (!credential?.user?.emailVerified) {
    await sign_out_fn().catch(() => {});
    clear_local_session();
    const unverified_error = new Error('Tu correo corporativo aún no ha sido verificado con el PIN de 6 dígitos.');
    unverified_error.code = 'auth/email-not-verified';
    throw unverified_error;
  }

  const user_info = { uid: credential.user.uid, email: clean_email, displayName: credential.user.displayName || clean_email.split('@')[0], emailVerified: true };
  if (typeof localStorage !== 'undefined') localStorage.setItem(LOCAL_SESSION_STORAGE_KEY, JSON.stringify(user_info));
  return user_info;
}

/** Autentica brevemente en try/finally { signOut } para reenviar el PIN de verificación. */
export async function resend_email_verification_pin(email_address, password_value, deps = {}) {
  const email_error = get_email_error(email_address);
  if (email_error) throw new Error(email_error);
  if (!password_value) throw new Error('Ingresa tu contraseña para reenviar el PIN de verificación');

  const clean_email = email_address.trim().toLowerCase();
  const active_auth = deps.auth || auth_service;
  const use_firebase = deps.firebase_configured ?? is_firebase_configured;
  if (!use_firebase || !active_auth) throw new Error('El reenvío de PIN no está disponible en modo local');

  const sign_in_fn = deps.sign_in || ((email, pass) => signInWithEmailAndPassword(active_auth, email, pass));
  const sign_out_fn = deps.sign_out || (() => signOut(active_auth));
  const credential = await sign_in_fn(clean_email, password_value);

  try {
    if (credential?.user?.emailVerified) return { sent: false, alreadyVerified: true, email: clean_email };
    return await invoke_pin_callable('requestEmailVerificationPin', {}, deps);
  } finally {
    await sign_out_fn().catch(() => {});
    clear_local_session();
  }
}

/** Cierra sesión. */
export async function logout_user() {
  clear_local_session();
  if (is_firebase_configured && auth_service) {
    try { await signOut(auth_service); } catch (e) { /* ignore */ }
  }
}

/** Obtiene datos básicos del usuario activo. */
export async function get_user_data() {
  const current_user = get_current_user();
  if (!current_user) return null;
  return { display_name: current_user.displayName || current_user.email?.split('@')[0] || 'Operador', email: current_user.email };
}

/** Observador de cambio de autenticación. */
export function on_auth_state_changed(callback_function) {
  callback_function(get_current_user());
  if (is_firebase_configured && auth_service) {
    return onAuthStateChanged(auth_service, () => callback_function(get_current_user()));
  }
  return () => {};
}
