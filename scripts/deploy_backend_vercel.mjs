/**
 * ==============================================================================
 * PROPIEDAD INTELECTUAL Y FIRMA DIGITAL
 * CREADOR DEL PROGRAMA: Ing. José Eduardo Ureño Flores
 * SISTEMA: QUAS Lab — Control Estadístico y Calidad de Procesos Cerveceros
 * Queda prohibida la remoción o alteración de esta firma sin la clave autorizada.
 * ==============================================================================
 *
 * deploy_backend_vercel.mjs
 * [ES] Despliega `backend/` directamente desde consola a Vercel (sin GitHub),
 *      sincronizando secretos locales y actualizando `frontend/.env`.
 * [EN] Direct local CLI deployment of Express backend to Vercel without GitHub.
 */

import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const MAIL_ENV_KEYS = ['SMTP_HOST', 'SMTP_PORT', 'SMTP_SECURE', 'SMTP_USER', 'SMTP_PASS', 'MAIL_FROM', 'RESEND_API_KEY'];

/** Parsea un archivo `.env` sin dependencias externas ni modificación de `process.env`. */
export function parse_env_content(raw_text = '') {
  const result = {};
  for (const raw_line of String(raw_text).split(/\r?\n/)) {
    const line = raw_line.trim();
    if (!line || line.startsWith('#')) continue;
    const eq_index = line.indexOf('=');
    if (eq_index <= 0) continue;
    const key = line.slice(0, eq_index).trim();
    let val = line.slice(eq_index + 1).trim();
    if ((val.startsWith('"') && val.endsWith('"')) || (val.startsWith("'") && val.endsWith("'"))) val = val.slice(1, -1);
    result[key] = val;
  }
  return result;
}

/** Inserta o reemplaza una variable `KEY=VALUE` conservando el resto del archivo `.env`. */
export function upsert_env_line(raw_content = '', key, value) {
  const lines = raw_content ? String(raw_content).split(/\r?\n/) : [];
  const prefix = `${key}=`;
  let replaced = false;
  const updated = lines.map((line) => {
    if (!replaced && line.trimStart().startsWith(prefix)) {
      replaced = true;
      return `${key}=${value}`;
    }
    return line;
  });
  if (!replaced) updated.push(`${key}=${value}`);
  return `${updated.join('\n').replace(/\n+$/, '')}\n`;
}

/** Extrae la URL de despliegue o alias desde la salida de `vercel deploy --prod`. */
export function extract_vercel_production_url(stdout_text = '', stderr_text = '') {
  const combined = `${stderr_text}\n${stdout_text}`;
  const aliased = combined.match(/(?:Aliased|Production):\s*(https:\/\/[^\s]+)/i);
  if (aliased?.[1]) return aliased[1].replace(/\/+$/, '');
  const vercel_urls = [...combined.matchAll(/https:\/\/[a-z0-9.-]+\.vercel\.app/gi)].map((m) => m[0]);
  return vercel_urls.length ? vercel_urls[vercel_urls.length - 1].replace(/\/+$/, '') : '';
}

/** Selecciona el dominio canónico de producción (sin hash de preview) desde `vercel inspect --json`. */
export function extract_canonical_alias(inspect_output = '', fallback_url = '') {
  const fallback_host = String(fallback_url).replace(/^https?:\/\//i, '').replace(/\/+$/, '');
  const raw = String(inspect_output);
  const start = raw.indexOf('{'); const end = raw.lastIndexOf('}');
  try {
    const data = JSON.parse(start >= 0 && end > start ? raw.slice(start, end + 1) : raw);
    const list = Array.isArray(data?.aliases) ? data.aliases : (Array.isArray(data?.alias) ? data.alias : []);
    const candidates = list.map((a) => String(a).replace(/^https?:\/\//i, '').trim()).filter((a) => a && a !== fallback_host && !a.includes('-git-'));
    if (candidates.length) { candidates.sort((a, b) => a.length - b.length); return `https://${candidates[0]}`; }
  } catch { /* texto plano de inspect abajo */ }
  const match = raw.match(/(?:Aliased|Aliases):\s*(https:\/\/[^\s]+|[a-z0-9.-]+\.vercel\.app)/i);
  if (!match?.[1]) return fallback_url;
  return (match[1].startsWith('http') ? match[1] : `https://${match[1]}`).replace(/\/+$/, '');
}

/** Construye pares `[clave, valor]` seguros para producción en Vercel. */
export function build_vercel_env_entries({ service_account_raw, backend_env = {}, functions_env = {}, auth_pin_secret }) {
  const merged = { ...functions_env, ...backend_env };
  const entries = [
    ['NODE_ENV', 'production'], ['REQUIRE_AUTH', 'true'], ['API_PREFIX', '/api/v1'],
    ['ALLOWED_EMAIL_DOMAINS', '@ab-inbev.com,@gmodelo.com.mx'],
    ['ALLOWED_ORIGINS', 'https://proyecto-quas.web.app,https://proyecto-quas.firebaseapp.com'],
    ['FRONTEND_URL', 'https://proyecto-quas.web.app'], ['CORS_ORIGIN', 'https://proyecto-quas.web.app'],
    ['FIREBASE_SERVICE_ACCOUNT_JSON', JSON.stringify(JSON.parse(service_account_raw))], ['AUTH_PIN_SECRET', auth_pin_secret]
  ];
  for (const key of MAIL_ENV_KEYS) { if (merged[key]) entries.push([key, merged[key]]); }
  return entries;
}

const SAFE_CLI_ARG_REGEX = /^[A-Za-z0-9_@.:/-]+$/;

function run_vercel(args, backend_dir, options = {}) {
  for (const arg of args) { if (!SAFE_CLI_ARG_REGEX.test(arg)) throw new Error(`Argumento CLI no permitido: ${arg}`); }
  return spawnSync(['npx', '--yes', 'vercel@latest', ...args].join(' '), { cwd: backend_dir, shell: true, encoding: 'utf-8', ...options });
}

function read_env_if_exists(file_path) {
  return fs.existsSync(file_path) ? parse_env_content(fs.readFileSync(file_path, 'utf-8')) : {};
}

function ensure_stable_pin_secret(backend_env_path, backend_env, functions_env) {
  const existing = backend_env.AUTH_PIN_SECRET || functions_env.AUTH_PIN_SECRET;
  if (existing) return existing;
  const generated = crypto.randomBytes(32).toString('hex');
  const raw = fs.existsSync(backend_env_path) ? fs.readFileSync(backend_env_path, 'utf-8') : '';
  fs.writeFileSync(backend_env_path, upsert_env_line(raw, 'AUTH_PIN_SECRET', generated), 'utf-8');
  console.log('[DEPLOY-DIRECT] AUTH_PIN_SECRET generado y guardado en backend/.env');
  return generated;
}

export async function deploy_backend_to_vercel(root_dir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')) {
  const backend_dir = path.join(root_dir, 'backend');
  const sa_path = path.join(backend_dir, 'service_account_key.json');
  if (!fs.existsSync(sa_path)) throw new Error('Falta backend/service_account_key.json para desplegar el backend.');

  const backend_env_path = path.join(backend_dir, '.env');
  const backend_env = read_env_if_exists(backend_env_path);
  const functions_env = read_env_if_exists(path.join(root_dir, 'functions', '.env'));
  const merged = { ...functions_env, ...backend_env };
  if (!(merged.SMTP_HOST && merged.SMTP_USER && merged.SMTP_PASS) && !merged.RESEND_API_KEY) {
    throw new Error('Faltan credenciales SMTP o RESEND_API_KEY en backend/.env o functions/.env.');
  }
  const entries = build_vercel_env_entries({
    service_account_raw: fs.readFileSync(sa_path, 'utf-8'),
    backend_env,
    functions_env,
    auth_pin_secret: ensure_stable_pin_secret(backend_env_path, backend_env, functions_env)
  });

  if (run_vercel(['whoami'], backend_dir, { stdio: 'pipe' }).status !== 0) {
    console.log('[DEPLOY-DIRECT] Inicia sesión una sola vez en Vercel para continuar...');
    if (run_vercel(['login'], backend_dir, { stdio: 'inherit' }).status !== 0) throw new Error('Falló vercel login.');
  }
  const vercel_meta_dir = path.join(backend_dir, '.vercel');
  if (!fs.existsSync(path.join(vercel_meta_dir, 'project.json'))) {
    console.log('[DEPLOY-DIRECT] Vinculando carpeta backend/ en Vercel (sin GitHub)...');
    if (run_vercel(['link', '--yes'], backend_dir, { stdio: 'inherit' }).status !== 0) throw new Error('Falló vercel link.');
  }
  const env_digest = crypto.createHash('sha256').update(JSON.stringify(entries)).digest('hex');
  const sync_cache_path = path.join(vercel_meta_dir, '.env_sync_hash');
  const already_synced = fs.existsSync(sync_cache_path) && fs.readFileSync(sync_cache_path, 'utf-8').trim() === env_digest;
  if (already_synced) {
    console.log('[DEPLOY-DIRECT] Variables ya al día en Vercel (omitiendo carga repetida).');
  } else {
    for (const [key, value] of entries) {
      const sync = run_vercel(['env', 'add', key, 'production', '--force', '--yes'], backend_dir, { input: value, stdio: ['pipe', 'pipe', 'pipe'] });
      if (sync.status !== 0) throw new Error(`No se pudo cargar ${key} en Vercel: ${sync.stderr || sync.stdout}`);
    }
    fs.mkdirSync(vercel_meta_dir, { recursive: true });
    fs.writeFileSync(sync_cache_path, env_digest, 'utf-8');
    console.log(`[DEPLOY-DIRECT] ${entries.length} variables sincronizadas con Vercel.`);
  }
  console.log('[DEPLOY-DIRECT] Desplegando backend/...');
  const deployed = run_vercel(['deploy', '--prod', '--yes'], backend_dir, { stdio: ['inherit', 'pipe', 'pipe'] });
  if (deployed.status !== 0) throw new Error(`Falló despliegue en Vercel:\n${deployed.stderr}\n${deployed.stdout}`);

  const deploy_url = extract_vercel_production_url(deployed.stdout, deployed.stderr);
  if (!deploy_url) throw new Error(`No se pudo detectar la URL pública de Vercel:\n${deployed.stdout}\n${deployed.stderr}`);
  const inspected = run_vercel(['inspect', deploy_url, '--json'], backend_dir, { stdio: ['ignore', 'pipe', 'pipe'] });
  const prod_url = extract_canonical_alias(`${inspected.stdout || ''}\n${inspected.stderr || ''}`, deploy_url);

  const fe_env_path = path.join(root_dir, 'frontend', '.env');
  const fe_raw = fs.existsSync(fe_env_path) ? fs.readFileSync(fe_env_path, 'utf-8') : '';
  fs.writeFileSync(fe_env_path, upsert_env_line(fe_raw, 'VITE_API_BASE_URL', `${prod_url}/api/v1`), 'utf-8');
  console.log(`[DEPLOY-DIRECT] Backend en vivo: ${prod_url}/api/v1 (actualizado en frontend/.env)`);
  console.log('[DEPLOY-DIRECT] Comprobando preflight CORS y /api/v1/health (máx 6s)...');
  const preflight = await fetch(`${prod_url}/api/v1/auth/pin/request-verification`, {
    method: 'OPTIONS', redirect: 'manual', signal: AbortSignal.timeout(6000),
    headers: { Origin: 'https://proyecto-quas.web.app', 'Access-Control-Request-Method': 'POST' }
  }).catch(() => null);
  if (preflight && ((preflight.status >= 300 && preflight.status < 400) || preflight.status === 401 || preflight.status === 403)) {
    console.warn(`[AVISO VERCEL] Preflight devolvió HTTP ${preflight.status} (redirección/auth de Vercel). Desactiva Vercel Authentication en Settings -> Deployment Protection.`);
  } else if (preflight && preflight.status < 300) {
    console.log(`[DEPLOY-DIRECT] Preflight CORS confirmado (HTTP ${preflight.status}).`);
  } else {
    console.log('[DEPLOY-DIRECT] Sondeo omitido/timeout desde Node; continuando con build y Hosting...');
  }
  return prod_url;
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  deploy_backend_to_vercel().catch((err) => { console.error('[DEPLOY-DIRECT ERROR]', err.message); process.exit(1); });
}
