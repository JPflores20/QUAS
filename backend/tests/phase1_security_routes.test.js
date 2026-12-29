/**
 * ==============================================================================
 * PROPIEDAD INTELECTUAL Y FIRMA DIGITAL
 * CREADOR DEL PROGRAMA: Ing. José Eduardo Ureño Flores
 * SISTEMA: QUAS Lab — Control Estadístico y Calidad de Procesos Cerveceros
 * Queda prohibida la remoción o alteración de esta firma sin la clave autorizada.
 * ==============================================================================
 *
 * phase1_security_routes.test.js
 * [ES] Pruebas de contención de seguridad (Fase 1): email_verified + checkRevoked,
 *      CORS sin origin null, RBAC y whitelist en sync, anti-Mass-Assignment y failsafe PIN pepper.
 * [EN] Phase 1 security hardening tests for Express auth, sync, data, CORS, and env config.
 */

import test, { after, before } from 'node:test';
import assert from 'node:assert/strict';
import express from 'express';
import { create_auth_guard } from '../src/seguridad_security/auth_middleware.js';
import { cors_middleware } from '../src/seguridad_security/cors_middleware.js';
import { error_handler_middleware } from '../src/middlewares_http/error_handler.js';
import { resolve_required_pin_pepper } from '../src/configuracion_config/environment_config.js';
import { sync_router } from '../src/rutas_routes/sync_routes.js';
import { data_router } from '../src/rutas_routes/data_routes.js';
import { firebase_admin_auth, firestore_admin_db } from '../src/servicios_services/nube_firebase/firebase_admin_service.js';

let server_instance;
let base_url;
let original_verify_id_token;
let original_collection;
let current_claims = { uid: 'op_1', email: 'op@ab-inbev.com', role: 'operator', email_verified: true };
let throw_on_get_doc = false;
let captured_limit = null;

before(async () => {
  original_verify_id_token = firebase_admin_auth?.verifyIdToken;
  if (firebase_admin_auth) {
    firebase_admin_auth.verifyIdToken = async (_token, check_revoked) => {
      assert.strictEqual(check_revoked, true, 'verifyIdToken debe invocar checkRevoked=true');
      return current_claims;
    };
  }
  original_collection = firestore_admin_db?.collection;
  if (firestore_admin_db) {
    firestore_admin_db.collection = () => ({
      where: () => ({ limit: (n) => ({ get: async () => { captured_limit = n; return { docs: [] }; } }) }),
      limit: (n) => ({ get: async () => { captured_limit = n; return { docs: [] }; } }),
      doc: () => ({
        async get() {
          if (throw_on_get_doc) throw new Error('DB_UNAVAILABLE');
          return { exists: false };
        },
        async set() {}
      })
    });
  }

  const test_app = express();
  test_app.use(cors_middleware);
  test_app.use(express.json());
  test_app.use('/guarded-data', create_auth_guard({ allow_sync_key: false }), data_router);
  test_app.use('/guarded-sync', create_auth_guard({ allow_sync_key: true }), sync_router);
  test_app.use(error_handler_middleware);

  await new Promise((resolve) => {
    server_instance = test_app.listen(0, () => {
      base_url = `http://127.0.0.1:${server_instance.address().port}`;
      resolve();
    });
  });
});

after(() => {
  if (firebase_admin_auth && original_verify_id_token) firebase_admin_auth.verifyIdToken = original_verify_id_token;
  if (firestore_admin_db && original_collection) firestore_admin_db.collection = original_collection;
  server_instance?.close();
});

test('Auth Guard: exige email_verified === true y verifyIdToken(token, true)', async () => {
  if (!firebase_admin_auth) return;
  current_claims = { uid: 'unv_1', email: 'op@ab-inbev.com', role: 'operator', email_verified: false };
  const unverified_res = await fetch(`${base_url}/guarded-data/fermentaciones`, {
    headers: { Authorization: 'Bearer fake_jwt_token' }
  });
  assert.strictEqual(unverified_res.status, 403);
  assert.strictEqual((await unverified_res.json()).code, 'EMAIL_NOT_VERIFIED');

  current_claims = { uid: 'ver_1', email: 'op@gmodelo.com.mx', role: 'operator', email_verified: true };
  const verified_res = await fetch(`${base_url}/guarded-data/fermentaciones?limit=10`, {
    headers: { Authorization: 'Bearer fake_jwt_token' }
  });
  assert.strictEqual(verified_res.status, 200);
  if (firestore_admin_db) assert.strictEqual(captured_limit, 10);
});

test('CORS: rechaza Origin null cuando credentials está habilitado', async () => {
  const null_origin_res = await fetch(`${base_url}/guarded-data/fermentaciones`, {
    headers: { Origin: 'null' }
  });
  assert.strictEqual(null_origin_res.status, 403);
  assert.strictEqual((await null_origin_res.json()).code, 'CORS_ORIGIN_DENIED');
});

test('Sync /excel-cell: exige rol autorizado y valida whitelist de proceso y formato de data.id', async () => {
  if (!firebase_admin_auth) return;
  current_claims = { uid: 'op_1', email: 'op@ab-inbev.com', role: 'operator', email_verified: true };
  const operator_res = await fetch(`${base_url}/guarded-sync/excel-cell`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: 'Bearer jwt_op' },
    body: JSON.stringify({ proceso: 'fermentaciones', data: { ea: 4.4 } })
  });
  assert.strictEqual(operator_res.status, 403);

  current_claims = { uid: 'sup_1', email: 'sup@ab-inbev.com', role: 'supervisor', email_verified: true };
  const bad_process_res = await fetch(`${base_url}/guarded-sync/excel-cell`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: 'Bearer jwt_sup' },
    body: JSON.stringify({ proceso: 'users', data: { role: 'admin' } })
  });
  assert.strictEqual(bad_process_res.status, 400);
  assert.strictEqual((await bad_process_res.json()).code, 'INVALID_PROCESS');

  const bad_id_res = await fetch(`${base_url}/guarded-sync/excel-cell`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: 'Bearer jwt_sup' },
    body: JSON.stringify({ proceso: 'fermentaciones', data: { id: '../users/admin', ea: 4.4 } })
  });
  assert.strictEqual(bad_id_res.status, 400);
  assert.strictEqual((await bad_id_res.json()).code, 'INVALID_DOCUMENT_ID');
});

test('Data routes: protege Mass Assignment, acota limit, filtra NaN y delega errores de lectura', async () => {
  const prev_req_auth = process.env.REQUIRE_AUTH;
  process.env.REQUIRE_AUTH = 'false';
  try {
    const post_res = await fetch(`${base_url}/guarded-data/fermentaciones`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ id: 'FAKE_ID', proceso: 'users', categoria: 'HACKEADA', marca: 'Corona Extra', ea: 4.2 })
    });
    assert.strictEqual(post_res.status, 201);
    const created = (await post_res.json()).data;
    assert.notStrictEqual(created.id, 'FAKE_ID');
    assert.strictEqual(created.proceso, 'fermentaciones');
    assert.strictEqual(created.categoria, 'CORONA EXTRA');

    const bad_limit = await fetch(`${base_url}/guarded-data/fermentaciones?limit=5000`);
    assert.strictEqual(bad_limit.status, 400);
    assert.strictEqual((await bad_limit.json()).code, 'INVALID_QUERY_LIMIT');

    if (firestore_admin_db) {
      throw_on_get_doc = true;
      const err_doc = await fetch(`${base_url}/guarded-data/fermentaciones/DOC_001`);
      assert.strictEqual(err_doc.status, 500);
      throw_on_get_doc = false;
    }

    const nan_cap = await fetch(`${base_url}/guarded-data/stats/capability`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ values: ['abc', null, Number.NaN], parameter_name: 'ea', brand_name: 'CORONA' })
    });
    assert.strictEqual(nan_cap.status, 400);
    assert.strictEqual((await nan_cap.json()).code, 'INVALID_NUMERIC_VALUES');

    const mixed_cap = await fetch(`${base_url}/guarded-data/stats/capability`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ values: [4.2, 'bad', null, 4.6], parameter_name: 'ea', brand_name: 'CORONA' })
    });
    assert.strictEqual(mixed_cap.status, 200);
    assert.strictEqual((await mixed_cap.json()).sample_size, 2);
  } finally {
    throw_on_get_doc = false;
    process.env.REQUIRE_AUTH = prev_req_auth;
  }
});

test('Environment config: AUTH_PIN_SECRET falla rápido en producción si tiene <32 caracteres', () => {
  const prev_env = process.env.NODE_ENV;
  const prev_secret = process.env.AUTH_PIN_SECRET;
  try {
    process.env.NODE_ENV = 'production';
    process.env.AUTH_PIN_SECRET = 'short_secret';
    assert.throws(() => resolve_required_pin_pepper(), /32 caracteres/);
    process.env.AUTH_PIN_SECRET = '0123456789abcdef0123456789abcdef';
    assert.strictEqual(resolve_required_pin_pepper().length, 32);
  } finally {
    process.env.NODE_ENV = prev_env;
    if (prev_secret === undefined) delete process.env.AUTH_PIN_SECRET;
    else process.env.AUTH_PIN_SECRET = prev_secret;
  }
});
