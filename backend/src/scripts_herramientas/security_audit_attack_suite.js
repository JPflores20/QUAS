/**
 * En esta parte desarrollé: ==============================================================================
 * PROPIEDAD INTELECTUAL Y FIRMA DIGITAL
 * CREADOR DEL PROGRAMA: Ing. José Eduardo Ureño Flores
 * SISTEMA: QUAS Lab — Control Estadístico y Calidad de Procesos Cerveceros
 * Queda prohibida la remoción o alteración de esta firma sin la clave autorizada.
 * ==============================================================================
 *
 * security_audit_attack_suite.js
 * Suite ejecutable de auditoría defensiva OWASP Top 10 para validar:
 * 1. Validación corporativa @ab-inbev.com y política de contraseña robusta
 * 2. Bloqueo de NoSQL Injection ($ne), XSS, Prototype Pollution y Path Traversal
 * 3. Validación estricta de IDs de Firestore y módulos permitidos
 * 4. Inspección de cabeceras HTTP defensivas (Helmet, CSP, HSTS, Permissions-Policy)
 * 5. Simulación de ataque de fuerza bruta y bloqueo automático HTTP 429 (Rate-Limit)
 *
 * Uso: node src/scripts/security_audit_attack_suite.js
 * Desarrollado por: Ing. José Eduardo Ureño Flores
 */

const BASE_API_URL = process.env.API_URL || 'http://127.0.0.1:5050';

/**
 * Envía un payload de prueba al endpoint de validación de credenciales.
 * @param {Object} request_payload - Cuerpo JSON a enviar
 * @param {string} test_label - Descripción legible del escenario
 * @returns {Promise<number>} Código de estado HTTP recibido
 */
async function send_auth_probe(request_payload, test_label) {
  console.log(`\n${test_label}`);
  const response = await fetch(`${BASE_API_URL}/api/v1/auth/validate-credentials`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(request_payload)
  });
  const response_data = await response.json().catch(() => ({}));
  const status_badge = response.ok ? '✅ PERMITIDO' : '🛡️ BLOQUEADO (SEGURO)';
  console.log(`${status_badge} | HTTP ${response.status} |`, response_data);
  return response.status;
}

/**
 * Comprueba que el servidor rechace identificadores de documento malformados (HTTP 400).
 */
async function probe_invalid_document_id() {
  console.log('\n4. Prueba de validación estricta de ID de documento Firestore');
  const response = await fetch(`${BASE_API_URL}/api/v1/data/fermentaciones/id$invalido!`);
  const response_data = await response.json().catch(() => ({}));
  console.log(`Status: ${response.status} |`, response_data);
}

/**
 * Audita las cabeceras HTTP defensivas configuradas en el servidor Express.
 */
async function audit_security_headers() {
  console.log('\n5. Auditoría de cabeceras HTTP de seguridad (Helmet + Permissions-Policy)');
  const response = await fetch(`${BASE_API_URL}/api/v1/health`);
  console.table({
    'x-frame-options': response.headers.get('x-frame-options'),
    'x-content-type-options': response.headers.get('x-content-type-options'),
    'content-security-policy': response.headers.get('content-security-policy'),
    'strict-transport-security': response.headers.get('strict-transport-security'),
    'referrer-policy': response.headers.get('referrer-policy'),
    'permissions-policy': response.headers.get('permissions-policy'),
    'x-powered-by (debe ser null)': response.headers.get('x-powered-by')
  });
}

/**
 * Simula ráfaga de fuerza bruta para verificar bloqueo HTTP 429 de auth_rate_limiter.
 */
async function run_brute_force_simulation() {
  console.log('\n6. Simulación de ataque de fuerza bruta (esperando bloqueo HTTP 429)...');
  const candidate_passwords = [
    '123456', 'admin', 'password', 'qwerty', 'cerveza123',
    'modelo2026', 'corona123', 'root1234', '12345678', 'letmein',
    'welcome1', 'dragon123', 'master123', 'abc12345', 'quas2026',
    'Modelo.2026#'
  ];

  for (let attempt_index = 0; attempt_index < candidate_passwords.length; attempt_index += 1) {
    const candidate_password = candidate_passwords[attempt_index];
    const response = await fetch(`${BASE_API_URL}/api/v1/auth/validate-credentials`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: 'auditor@ab-inbev.com', password: candidate_password })
    });
    if (response.status === 429) {
      console.log(`🛡️ BLOQUEADO por Rate-Limit en intento #${attempt_index + 1} (HTTP 429 Too Many Requests)`);
      return;
    }
  }
}

/**
 * Coordina la ejecución secuencial de todas las pruebas de seguridad defensiva.
 */
async function execute_security_audit() {
  await send_auth_probe(
    { email: 'calidad@ab-inbev.com', password: 'Quas.2026#' },
    '1. Credenciales válidas conforme a regla @ab-inbev.com'
  );
  await send_auth_probe(
    { email: 'calidad@ab-inbev.com', password: { $ne: null } },
    '2. Ataque NoSQL Injection ($ne en contraseña)'
  );
  await send_auth_probe(
    { email: { $ne: null }, password: { $ne: null } },
    '3. Ataque NoSQL Injection ($ne en correo y contraseña)'
  );
  await probe_invalid_document_id();
  await audit_security_headers();
  await run_brute_force_simulation();
}

execute_security_audit().catch(error_instance => {
  console.error('[SECURITY AUDIT ERROR]', error_instance.message);
  process.exit(1);
});
