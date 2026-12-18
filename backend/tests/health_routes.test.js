/**
 * ==============================================================================
 * PROPIEDAD INTELECTUAL Y FIRMA DIGITAL
 * CREADOR DEL PROGRAMA: Ing. José Eduardo Ureño Flores
 * SISTEMA: QUAS Lab — Control Estadístico y Calidad de Procesos Cerveceros
 * Queda prohibida la remoción o alteración de esta firma sin la clave autorizada.
 * ==============================================================================
 * health_routes.test.js — En esta parte implementé las pruebas automatizadas para validar health routes.
 */

/**
 * health_routes.test.js
 * Pruebas unitarias para servicios y lógica del backend
 */

import test from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import vercel_app from '../api/index.js';
import {
  parse_env_content,
  upsert_env_line,
  extract_vercel_production_url,
  extract_canonical_alias,
  build_vercel_env_entries
} from '../../scripts/deploy_backend_vercel.mjs';
import {
  calculate_arithmetic_mean,
  calculate_sample_standard_deviation,
  calculate_process_capability_cp,
  generate_process_records
} from '../src/servicios_services/calidad_quality/quality_service.js';

test('Cálculo de media aritmética en backend', () => {
  const sample_values = [1.5, 1.6, 1.4, 1.5, 1.5];
  const calculated_mean = calculate_arithmetic_mean(sample_values);
  assert.equal(calculated_mean, 1.5);
});

test('Cálculo de desviación estándar en backend', () => {
  const sample_values = [2, 4, 4, 4, 5, 5, 7, 9];
  const sample_mean = calculate_arithmetic_mean(sample_values);
  const standard_deviation = calculate_sample_standard_deviation(sample_values, sample_mean);
  assert.ok(standard_deviation > 2.0 && standard_deviation < 2.2);
});

test('Cálculo de capacidad de proceso (Cp) en backend', () => {
  const lower_spec = 1.0;
  const upper_spec = 2.0;
  const standard_deviation = 0.1;
  const cp_value = calculate_process_capability_cp(lower_spec, upper_spec, standard_deviation);
  // Cp = (2.0 - 1.0) / (6 * 0.1) = 1.0 / 0.6 = 1.67
  assert.equal(cp_value, 1.67);
});

test('Generación de registros de prueba con estructura correcta', () => {
  const records = generate_process_records('fermentaciones', 'CORONA', 5);
  assert.equal(records.length, 5);
  assert.equal(records[0].process_type, 'fermentaciones');
  assert.equal(records[0].brand_name, 'CORONA');
  assert.ok(typeof records[0].extracto_aparente === 'number');
});

test('Entrypoint Serverless (Vercel) expone /api/v1/health y /api/v1/auth/pin sin 404', async () => {
  assert.equal(typeof vercel_app, 'function');
  const server = await new Promise((resolve) => { const s = http.createServer(vercel_app).listen(0, '127.0.0.1', () => resolve(s)); });
  try {
    const base = `http://127.0.0.1:${server.address().port}/api/v1`;
    const health = await fetch(`${base}/health`);
    assert.equal(health.status, 200);
    const pin_res = await fetch(`${base}/auth/pin/request-verification`, { method: 'POST' });
    assert.notEqual(pin_res.status, 404);
  } finally { server.close(); }
});

test('Helpers de deploy directo Vercel parsean URL, actualizan .env y minifican Firebase SA', () => {
  const parsed = parse_env_content('# comentario\nSMTP_HOST="smtp.gmail.com"\nSMTP_PORT=587');
  assert.equal(parsed.SMTP_HOST, 'smtp.gmail.com');
  const updated = upsert_env_line('# header\nVITE_API_BASE_URL=https://old.onrender.com/api/v1\n', 'VITE_API_BASE_URL', 'https://quas-api.vercel.app/api/v1');
  assert.match(updated, /# header\nVITE_API_BASE_URL=https:\/\/quas-api\.vercel\.app\/api\/v1\n/);
  assert.equal(extract_vercel_production_url('https://backend-abc.vercel.app\n', 'Aliased: https://quas-api.vercel.app\n'), 'https://quas-api.vercel.app');
  assert.equal(extract_canonical_alias(JSON.stringify({ aliases: ['backend-pepejlfc16-7085s-projects.vercel.app', 'backend-git-main.vercel.app', 'backend-rho-six.vercel.app'] }), 'https://backend-rapw4.vercel.app'), 'https://backend-rho-six.vercel.app');
  const envs = Object.fromEntries(build_vercel_env_entries({ service_account_raw: '{"project_id":"proyecto-quas"}', functions_env: parsed, auth_pin_secret: 'sec123' }));
  assert.equal(envs.FIREBASE_SERVICE_ACCOUNT_JSON, '{"project_id":"proyecto-quas"}');
  assert.equal(envs.SMTP_HOST, 'smtp.gmail.com');
});
