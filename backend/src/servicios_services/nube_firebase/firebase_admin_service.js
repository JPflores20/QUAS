/**
 * ==============================================================================
 * PROPIEDAD INTELECTUAL Y FIRMA DIGITAL
 * CREADOR DEL PROGRAMA: Ing. José Eduardo Ureño Flores
 * SISTEMA: QUAS Lab — Control Estadístico y Calidad de Procesos Cerveceros
 * Queda prohibida la remoción o alteración de esta firma sin la clave autorizada.
 * ==============================================================================
 *
 * firebase_admin_service.js
 * En esta parte implementé la inicialización segura de Firebase Admin SDK con soporte
 * para variable de entorno FIREBASE_SERVICE_ACCOUNT_JSON (JSON o Base64), Secret Files
 * de Render (/etc/secrets) y archivo local service_account_key.json.
 */

import { initializeApp, cert, getApps } from 'firebase-admin/app';
import { getFirestore } from 'firebase-admin/firestore';
import { getAuth } from 'firebase-admin/auth';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const current_file = fileURLToPath(import.meta.url);
const current_dir = path.dirname(current_file);
const local_key_path = path.resolve(current_dir, '../../../service_account_key.json');

/** Normaliza saltos de línea escapados (\n) en la llave PEM al venir de variables de entorno. */
function normalizar_credencial_servicio(objeto_clave) {
  if (objeto_clave && typeof objeto_clave.private_key === 'string') {
    objeto_clave.private_key = objeto_clave.private_key.replace(/\\n/g, '\n');
  }
  return objeto_clave;
}

/** Carga el objeto JSON de Service Account desde env (JSON o Base64) o disco local/Secret File. */
function cargar_service_account_firebase() {
  const env_json_raw = (process.env.FIREBASE_SERVICE_ACCOUNT_JSON || '').trim();
  if (env_json_raw) {
    const texto_decodificado = env_json_raw.startsWith('{')
      ? env_json_raw
      : Buffer.from(env_json_raw, 'base64').toString('utf-8');
    return normalizar_credencial_servicio(JSON.parse(texto_decodificado));
  }

  const rutas_candidatas = [
    process.env.FIREBASE_SERVICE_ACCOUNT_KEY,
    process.env.GOOGLE_APPLICATION_CREDENTIALS,
    '/etc/secrets/service_account_key.json',
    local_key_path
  ].filter(Boolean);

  for (const ruta of rutas_candidatas) {
    const ruta_resuelta = path.isAbsolute(ruta) ? ruta : path.resolve(current_dir, '../../../', ruta);
    if (fs.existsSync(ruta_resuelta)) {
      return normalizar_credencial_servicio(JSON.parse(fs.readFileSync(ruta_resuelta, 'utf-8')));
    }
  }
  return null;
}

let firestore_admin_db = null;
let firebase_admin_auth = null;

try {
  const service_account = cargar_service_account_firebase();
  if (service_account) {
    if (!getApps().length) {
      initializeApp({ credential: cert(service_account) });
    }
    firestore_admin_db = getFirestore();
    firebase_admin_auth = getAuth();
    console.log('[FIREBASE ADMIN] Conectado exitosamente a Firestore en proyecto:', service_account.project_id);
  } else {
    console.warn('[FIREBASE ADMIN] Credenciales no encontradas (define FIREBASE_SERVICE_ACCOUNT_JSON o service_account_key.json).');
  }
} catch (error) {
  console.warn('[FIREBASE ADMIN] Error al inicializar Firebase Admin:', error.message);
}

export { firestore_admin_db, firebase_admin_auth };
