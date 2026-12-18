/**
 * En esta parte desarrollé: pROPIEDAD INTELECTUAL: Ing. José Eduardo Ureño Flores
 * SISTEMA: QUAS Lab — Control Estadístico y Calidad de Procesos Cerveceros
 */

/**
 * firebase_config.js
 * Configuración e inicialización segura de Firebase SDK mediante variables de entorno Vite
 * Soporta Auth, Firestore, Cloud Functions y fallback automático para modo de desarrollo local simulado
 */

import { initializeApp } from 'firebase/app';
import { getAuth, setPersistence, browserLocalPersistence, connectAuthEmulator } from 'firebase/auth';
import { getFirestore, connectFirestoreEmulator } from 'firebase/firestore';
import { getFunctions, connectFunctionsEmulator } from 'firebase/functions';

/**
 * Carga de credenciales desde variables de entorno Vite (VITE_FIREBASE_*)
 * Si no están definidas en .env, se asignan valores vacíos para activar modo simulado
 */
const has_vite_env = typeof import.meta !== 'undefined' && typeof import.meta.env !== 'undefined';

const firebase_configuration = {
  apiKey: (has_vite_env ? import.meta.env.VITE_FIREBASE_API_KEY : '') || '',
  authDomain: (has_vite_env ? import.meta.env.VITE_FIREBASE_AUTH_DOMAIN : '') || '',
  projectId: (has_vite_env ? import.meta.env.VITE_FIREBASE_PROJECT_ID : '') || '',
  storageBucket: (has_vite_env ? import.meta.env.VITE_FIREBASE_STORAGE_BUCKET : '') || '',
  messagingSenderId: (has_vite_env ? import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID : '') || '',
  appId: (has_vite_env ? import.meta.env.VITE_FIREBASE_APP_ID : '') || '',
  measurementId: (has_vite_env ? import.meta.env.VITE_FIREBASE_MEASUREMENT_ID : '') || ''
};

/**
 * Indica si las credenciales de Firebase configuradas en .env son válidas y reales
 */
export const is_firebase_configured = Boolean(
  firebase_configuration.apiKey &&
  firebase_configuration.apiKey !== 'tu_api_key_aqui' &&
  firebase_configuration.apiKey !== 'TU_API_KEY_AQUI' &&
  !firebase_configuration.apiKey.includes('tu_api_key')
);

const use_emulators = has_vite_env && String(import.meta.env.VITE_USE_FIREBASE_EMULATORS || '').toLowerCase() === 'true';

let firebase_app = null;
let auth_service = null;
let firestore_database = null;
let functions_service = null;

if (is_firebase_configured) {
  try {
    firebase_app = initializeApp(firebase_configuration);
    auth_service = getAuth(firebase_app);
    firestore_database = getFirestore(firebase_app);
    functions_service = getFunctions(firebase_app, 'us-central1');

    if (use_emulators) {
      connectAuthEmulator(auth_service, 'http://127.0.0.1:9099', { disableWarnings: true });
      connectFirestoreEmulator(firestore_database, '127.0.0.1', 8080);
      connectFunctionsEmulator(functions_service, '127.0.0.1', 5001);
    }

    setPersistence(auth_service, browserLocalPersistence).catch((persistence_error) => {
      console.warn('Advertencia de persistencia de sesión remota:', persistence_error);
    });
  } catch (initialization_error) {
    console.warn('Inicialización de Firebase omitida en modo local:', initialization_error.message);
  }
}

export { firebase_app, auth_service, firestore_database, functions_service };
