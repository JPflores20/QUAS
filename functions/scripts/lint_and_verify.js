/**
 * ==============================================================================
 * PROPIEDAD INTELECTUAL Y FIRMA DIGITAL
 * CREADOR DEL PROGRAMA: Ing. José Eduardo Ureño Flores
 * SISTEMA: QUAS Lab — Control Estadístico y Calidad de Procesos Cerveceros
 * Queda prohibida la remoción o alteración de esta firma sin la clave autorizada.
 * ==============================================================================
 *
 * lint_and_verify.js
 * [ES] Verificador de sintaxis ESM y límite estricto <= 200 líneas en functions/.
 * [EN] ESM syntax and <= 200 line-limit verifier for Cloud Functions source/tests.
 */

import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const current_file = fileURLToPath(import.meta.url);
const functions_root = path.resolve(path.dirname(current_file), '..');

/** Recorre recursivamente un directorio recolectando archivos .js. */
function collect_js_files(dir_path) {
  if (!fs.existsSync(dir_path)) return [];
  const entries = fs.readdirSync(dir_path, { withFileTypes: true });
  const files = [];
  for (const entry of entries) {
    const full_path = path.join(dir_path, entry.name);
    if (entry.isDirectory()) {
      files.push(...collect_js_files(full_path));
    } else if (entry.isFile() && entry.name.endsWith('.js')) {
      files.push(full_path);
    }
  }
  return files;
}

const target_files = [
  ...collect_js_files(path.join(functions_root, 'src')),
  ...collect_js_files(path.join(functions_root, 'tests'))
];

let failed = false;
for (const file_path of target_files) {
  const line_count = fs.readFileSync(file_path, 'utf8').split(/\r?\n/).length;
  if (line_count > 200) {
    console.error(`[LINE LIMIT EXCEEDED] ${path.relative(functions_root, file_path)}: ${line_count} líneas (>200)`);
    failed = true;
  }
  execFileSync(process.execPath, ['--check', file_path], { stdio: 'inherit' });
}

if (failed) process.exit(1);
console.log(`[FUNCTIONS LINT] ${target_files.length} archivos verificados (sintaxis ESM + <=200 líneas).`);
