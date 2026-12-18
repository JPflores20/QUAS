/**
 * En esta parte desarrollé: ==============================================================================
 * PROPIEDAD INTELECTUAL Y FIRMA DIGITAL
 * CREADOR DEL PROGRAMA: Ing. José Eduardo Ureño Flores
 * SISTEMA: QUAS Lab — Control Estadístico y Calidad de Procesos Cerveceros
 * Queda prohibida la remoción o alteración de esta firma sin la clave autorizada.
 * ==============================================================================
 *
 * security_hardening.test.js
 * Suite de verificación de las defensas OWASP Top 10 en QUAS Lab:
 * Permissions-Policy, CSP, HSTS preload, CORS 403, Anti-NoSQL Injection,
 * Validación estricta de IDs/esquemas, RBAC y bloqueo anti-fuerza bruta (429).
 *
 * Desarrollado por: Ing. José Eduardo Ureño Flores
 */

import { test, describe, before, after } from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import { express_application } from '../src/app.js';
import { require_authorized_roles } from '../src/seguridad_security/role_guard_middleware.js';

describe('Endurecimiento Avanzado de Ciberseguridad (QUAS Lab · OWASP)', () => {
  let server_instance;
  let base_url;

  before(async () => {
    await new Promise((resolve) => {
      server_instance = http.createServer(express_application);
      server_instance.listen(0, '127.0.0.1', () => {
        base_url = `http://127.0.0.1:${server_instance.address().port}`;
        resolve();
      });
    });
  });

  after(() => {
    if (server_instance) server_instance.close();
  });

  test('Cabeceras Endurecidas: Permissions-Policy, CSP y HSTS preload activos', async () => {
    const response = await fetch(`${base_url}/api/v1/health`);
    assert.strictEqual(response.status, 200);
    assert.ok(response.headers.get('permissions-policy')?.includes('camera=()'));
    assert.ok(response.headers.get('content-security-policy')?.includes("frame-ancestors 'none'"));
    assert.ok(response.headers.get('strict-transport-security')?.includes('preload'));
  });

  test('CORS Defensivo: Rechaza origen externo no autorizado con HTTP 403', async () => {
    const response = await fetch(`${base_url}/api/v1/health`, {
      headers: { Origin: 'https://sitio-atacante-externo.evil' }
    });
    assert.strictEqual(response.status, 403);
    const body = await response.json();
    assert.strictEqual(body.code, 'CORS_ORIGIN_DENIED');
  });

  test('Anti-NoSQL Injection: Bloquea operadores $ne en credenciales con HTTP 400', async () => {
    const response = await fetch(`${base_url}/api/v1/auth/validate-credentials`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: 'calidad@ab-inbev.com', password: { $ne: null } })
    });
    assert.strictEqual(response.status, 400);
    const body = await response.json();
    assert.strictEqual(body.code, 'SECURITY_VIOLATION_NOSQL_INJECTION');
  });

  test('Reglas de Negocio Auth: Acepta @ab-inbev.com y @gmodelo.com.mx con >=8 chars y rechaza dominios/claves débiles', async () => {
    const valid_response = await fetch(`${base_url}/api/v1/auth/validate-credentials`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: 'eduardo@ab-inbev.com', password: 'Quas.2026#' })
    });
    assert.strictEqual(valid_response.status, 200);
    assert.strictEqual((await valid_response.json()).corporate_domain_verified, true);

    const gmodelo_response = await fetch(`${base_url}/api/v1/auth/validate-credentials`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: 'eduardo@gmodelo.com.mx', password: 'Quas.2026#' })
    });
    assert.strictEqual(gmodelo_response.status, 200);
    assert.strictEqual((await gmodelo_response.json()).corporate_domain_verified, true);

    const short_pwd_response = await fetch(`${base_url}/api/v1/auth/validate-credentials`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: 'eduardo@gmodelo.com.mx', password: 'Pass12!' })
    });
    assert.strictEqual(short_pwd_response.status, 400);

    const invalid_response = await fetch(`${base_url}/api/v1/auth/validate-credentials`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: 'externo@gmail.com', password: '123' })
    });
    assert.strictEqual(invalid_response.status, 400);
    const invalid_body = await invalid_response.json();
    assert.strictEqual(invalid_body.code, 'INVALID_AUTH_PAYLOAD');
  });

  test('Validación de Parámetros: Bloquea ID de documento malformado y módulo inválido con HTTP 400', async () => {
    const bad_id_response = await fetch(`${base_url}/api/v1/data/fermentaciones/id-invalido!@`);
    assert.strictEqual(bad_id_response.status, 400);
    const bad_id_body = await bad_id_response.json();
    assert.strictEqual(bad_id_body.code, 'INVALID_DOCUMENT_ID');

    const bad_module_response = await fetch(`${base_url}/api/v1/data/modulo_falso`);
    assert.strictEqual(bad_module_response.status, 400);
    const bad_module_body = await bad_module_response.json();
    assert.strictEqual(bad_module_body.code, 'INVALID_MODULE_PARAM');
  });

  test('RBAC: Rechaza rol operator con HTTP 403 y permite rol supervisor', async () => {
    const guard = require_authorized_roles('admin', 'supervisor');
    let captured_status = 200;
    let captured_body = null;
    let next_called = false;

    const mock_response = {
      status(code) { captured_status = code; return this; },
      json(payload) { captured_body = payload; return this; }
    };

    await guard({ authenticated_user: { uid: 'op_1', role: 'operator' } }, mock_response, () => { next_called = true; });
    assert.strictEqual(captured_status, 403);
    assert.strictEqual(captured_body.code, 'INSUFFICIENT_ROLE_PERMISSIONS');
    assert.strictEqual(next_called, false);

    await guard({ authenticated_user: { uid: 'sup_1', role: 'supervisor' } }, mock_response, () => { next_called = true; });
    assert.strictEqual(next_called, true);
  });

  test('Anti-Fuerza Bruta: Bloquea con HTTP 429 tras exceder 15 intentos en autenticación', async () => {
    let rate_limit_triggered = false;
    for (let attempt = 0; attempt < 18; attempt += 1) {
      const response = await fetch(`${base_url}/api/v1/auth/validate-credentials`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: 'fuerza@ab-inbev.com', password: `MalClave${attempt}` })
      });
      if (response.status === 429) {
        const body = await response.json();
        assert.strictEqual(body.code, 'AUTH_RATE_LIMIT_EXCEEDED');
        rate_limit_triggered = true;
        break;
      }
    }
    assert.strictEqual(rate_limit_triggered, true, 'Debe activarse el bloqueo HTTP 429 anti-fuerza bruta');
  });
});
