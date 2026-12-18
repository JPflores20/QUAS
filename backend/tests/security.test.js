/**
 * En esta parte desarrollé: ==============================================================================
 * PROPIEDAD INTELECTUAL Y FIRMA DIGITAL
 * CREADOR DEL PROGRAMA: Ing. José Eduardo Ureño Flores
 * SISTEMA: QUAS Lab — Control Estadístico y Calidad de Procesos Cerveceros
 * Queda prohibida la remoción o alteración de esta firma sin la clave autorizada.
 * ==============================================================================
 * 
 * security.test.js
 * Suite de pruebas automatizadas de Ciberseguridad Defensiva y Protección Anti-Hackeo
 * 
 * Desarrollado por: Ing. José Eduardo Ureño Flores
 */

import { test, describe, before, after } from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import { express_application } from '../src/app.js';
import { build_consolidated_chunks_payload } from '../src/servicios_services/sincronizacion_onedrive/onedrive_firestore_writer.js';

describe('Auditoría de Ciberseguridad y Pruebas Anti-Hackeo (QUAS Lab)', () => {
  let server;
  let base_url;

  before(async () => {
    await new Promise((resolve) => {
      server = http.createServer(express_application);
      server.listen(0, '127.0.0.1', () => {
        const port = server.address().port;
        base_url = `http://127.0.0.1:${port}`;
        resolve();
      });
    });
  });

  after(() => {
    if (server) server.close();
  });

  test('Cabeceras Defensivas: Helmet oculta X-Powered-By para evitar fingerprinting de tecnología', async () => {
    const res = await fetch(`${base_url}/`);
    assert.strictEqual(res.headers.get('x-powered-by'), null, 'X-Powered-By no debe ser expuesto');
  });

  test('Cabeceras Defensivas: X-Content-Type-Options está configurado en nosniff (Anti-MIME Sniffing)', async () => {
    const res = await fetch(`${base_url}/`);
    assert.strictEqual(res.headers.get('x-content-type-options'), 'nosniff');
  });

  test('Cabeceras Defensivas: X-Frame-Options configurado en DENY (Anti-Clickjacking)', async () => {
    const res = await fetch(`${base_url}/`);
    assert.strictEqual(res.headers.get('x-frame-options'), 'DENY');
  });

  test('Anti-Hackeo: Bloquea intentos de Prototype Pollution en cargas JSON', async () => {
    const res = await fetch(`${base_url}/api/v1/sync/excel-cell`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: '{"__proto__": {"isAdmin": true}, "test": "data"}'
    });

    assert.strictEqual(res.status, 400, 'Debe responder con error 400 Bad Request');
    const data = await res.json();
    assert.strictEqual(data.code, 'SECURITY_VIOLATION_PROTOTYPE_POLLUTION');
  });

  test('Anti-Hackeo: Bloquea intentos de Inyección de Scripts XSS en parámetros de consulta', async () => {
    const malicious_query = encodeURIComponent('<script>alert("hack")</script>');
    const res = await fetch(`${base_url}/api/v1/data/fermentaciones?brand=${malicious_query}`);

    assert.strictEqual(res.status, 400, 'Debe rechazar la petición con inyección de script');
    const data = await res.json();
    assert.strictEqual(data.code, 'SECURITY_VIOLATION_XSS_INJECTION');
  });

  test('Anti-Hackeo: Bloquea intentos de Path Traversal (Directory Traversal)', async () => {
    const res = await fetch(`${base_url}/api/v1/data/fermentaciones?file=../../etc/passwd`);

    assert.strictEqual(res.status, 400, 'Debe rechazar la petición con path traversal');
    const data = await res.json();
    assert.strictEqual(data.code, 'SECURITY_VIOLATION_PATH_TRAVERSAL');
  });

  test('Control de Orígenes CORS: Permite solicitudes autorizadas desde localhost del cliente', async () => {
    const res = await fetch(`${base_url}/api/v1/health`, {
      headers: { 'Origin': 'http://localhost:5173' }
    });

    assert.strictEqual(res.headers.get('access-control-allow-origin'), 'http://localhost:5173');
    assert.strictEqual(res.status, 200);
  });

  test('Autenticación JWT: Bloquea peticiones sin token cuando REQUIRE_AUTH=true', async () => {
    const prev_require = process.env.REQUIRE_AUTH;
    process.env.REQUIRE_AUTH = 'true';
    try {
      const res = await fetch(`${base_url}/api/v1/data/fermentaciones`);
      assert.strictEqual(res.status, 401);
      const body = await res.json();
      assert.strictEqual(body.code, 'AUTH_REQUIRED');
    } finally {
      if (prev_require === undefined) delete process.env.REQUIRE_AUTH;
      else process.env.REQUIRE_AUTH = prev_require;
    }
  });

  test('Autenticación JWT: Rechaza Bearer token inválido con 401 o 503', async () => {
    const res = await fetch(`${base_url}/api/v1/data/fermentaciones`, {
      headers: { Authorization: 'Bearer token_falso_invalido_123' }
    });
    assert.ok([401, 503].includes(res.status), `Esperado 401 o 503, recibido ${res.status}`);
  });

  test('Autenticación Sync API Key: Rechaza clave incorrecta en /api/v1/sync/*', async () => {
    const prev_key = process.env.QUAS_SYNC_API_KEY;
    process.env.QUAS_SYNC_API_KEY = 'clave_secreta_quas_2026';
    try {
      const res = await fetch(`${base_url}/api/v1/sync/excel-cell`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-quas-sync-key': 'clave_incorrecta'
        },
        body: JSON.stringify({ proceso: 'fermentaciones', pestania: 'CORONA', fila: 8 })
      });
      assert.strictEqual(res.status, 401);
      const body = await res.json();
      assert.strictEqual(body.code, 'INVALID_SYNC_API_KEY');
    } finally {
      if (prev_key === undefined) delete process.env.QUAS_SYNC_API_KEY;
      else process.env.QUAS_SYNC_API_KEY = prev_key;
    }
  });

  test('Sync Botón Excel: genera manifiesto y chunks consolidados GZIP correctamente', () => {
    const payload = build_consolidated_chunks_payload('fermentaciones', [{ id: '1' }, { id: '2' }]);
    assert.strictEqual(payload.manifest.doc_id, 'fermentaciones_manifest');
    assert.strictEqual(payload.manifest.data.total_records, 2);
    assert.strictEqual(payload.manifest.data.total_chunks, 1);
    assert.strictEqual(payload.chunks[0].doc_id, 'fermentaciones_chunk_0');
    assert.strictEqual(payload.chunks[0].data.count, 2);
  });
});
