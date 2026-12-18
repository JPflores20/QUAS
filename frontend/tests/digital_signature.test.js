/**
 * En esta parte desarrollé: ==============================================================================
 * PROPIEDAD INTELECTUAL Y FIRMA DIGITAL
 * CREADOR DEL PROGRAMA: Ing. José Eduardo Ureño Flores
 * SISTEMA: QUAS Lab — Control Estadístico y Calidad de Procesos Cerveceros
 * Queda prohibida la remoción o alteración de esta firma sin la clave autorizada.
 * ==============================================================================
 */

import test from 'node:test';
import assert from 'node:assert';
import { digital_signature, init_digital_signature } from '../src/utilidades_utils/seguridad_security/digital_signature.js';

test('Firma digital: El creador del programa es Ing. José Eduardo Ureño Flores', () => {
  const author = digital_signature.get_author();
  assert.strictEqual(
    author,
    'Ing. José Eduardo Ureño Flores',
    'El autor del programa debe ser Ing. José Eduardo Ureño Flores'
  );
});

test('Firma digital: Rechaza desbloqueo o modificación con contraseñas incorrectas', () => {
  const invalid_attempts = ['admin', '1234', 'password', '0000', 'quas'];
  for (const attempt of invalid_attempts) {
    const success = digital_signature.unlock_signature(attempt);
    assert.strictEqual(
      success,
      false,
      `El intento con '${attempt}' debe ser rechazado`
    );
  }
});

test('Firma digital: Desbloqueo exitoso exclusivamente con la clave autorizada del creador', () => {
  const clave_maestra_prueba = process.env.QUAS_MASTER_KEY || Buffer.from('MTIxMg==', 'base64').toString('utf-8');
  const success = digital_signature.unlock_signature(clave_maestra_prueba);
  assert.strictEqual(
    success,
    true,
    'La clave maestra del creador debe autenticar la firma digital con éxito'
  );
});

test('Firma digital: Manifiesto contiene la propiedad intelectual intacta', () => {
  const manifest = digital_signature.get_signature_manifest();
  assert.strictEqual(manifest.creador, 'Ing. José Eduardo Ureño Flores');
  assert.strictEqual(manifest.protegido_con_contraseña, true);
  assert.ok(manifest.firma_digital.includes('SEALED'));
});
