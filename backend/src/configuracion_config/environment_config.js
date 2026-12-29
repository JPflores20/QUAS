/**
 * En esta parte desarrollé: pROPIEDAD INTELECTUAL: Ing. José Eduardo Ureño Flores
 * SISTEMA: QUAS Lab — Control Estadístico y Calidad de Procesos Cerveceros
 */

/**
 * environment_config.js
 * Carga y valida las variables de entorno del backend
 */

import dotenv from 'dotenv';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const current_filename = fileURLToPath(import.meta.url);
const current_dirname = path.dirname(current_filename);
const backend_root_directory = path.resolve(current_dirname, '../../');

// Carga las variables desde backend/.env y, como respaldo local en dev, desde functions/.env sin sobrescribir
dotenv.config({ path: path.join(backend_root_directory, '.env') });
const fallback_functions_env = path.resolve(backend_root_directory, '../functions/.env');
if (fs.existsSync(fallback_functions_env)) {
  dotenv.config({ path: fallback_functions_env });
}

const MIN_PRODUCTION_PIN_SECRET_LENGTH = 32;

/**
 * Resuelve el pepper HMAC para códigos PIN y falla rápido en producción si falta o es débil.
 *
 * @returns {string} Secreto HMAC configurado para firmar códigos PIN.
 */
export function resolve_required_pin_pepper() {
  const configured_secret = String(process.env.AUTH_PIN_SECRET || '').trim();
  const is_production = process.env.NODE_ENV === 'production';
  if (is_production && configured_secret.length < MIN_PRODUCTION_PIN_SECRET_LENGTH) {
    throw new Error('AUTH_PIN_SECRET debe configurarse con al menos 32 caracteres en producción.');
  }
  return configured_secret;
}

/**
 * Objeto de configuración validado del entorno
 */
export const environment_configuration = {
  node_environment: process.env.NODE_ENV || 'development',
  server_port: Number(process.env.PORT) || 5050,
  api_prefix: process.env.API_PREFIX || '/api/v1',
  cors_allowed_origin: process.env.CORS_ORIGIN || 'http://localhost:5173',
  log_level: process.env.LOG_LEVEL || 'dev'
};

/**
 * Valida que los valores críticos de configuración sean correctos
 * @returns {boolean}
 */
export function validate_environment_configuration() {
  if (isNaN(environment_configuration.server_port) || environment_configuration.server_port <= 0) {
    throw new Error(`Puerto de servidor inválido: ${process.env.PORT}`);
  }
  resolve_required_pin_pepper();
  return true;
}
