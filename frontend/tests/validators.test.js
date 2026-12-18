/**
 * ==============================================================================
 * PROPIEDAD INTELECTUAL Y FIRMA DIGITAL
 * CREADOR DEL PROGRAMA: Ing. José Eduardo Ureño Flores
 * SISTEMA: QUAS Lab — Control Estadístico y Calidad de Procesos Cerveceros
 * Queda prohibida la remoción o alteración de esta firma sin la clave autorizada.
 * ==============================================================================
 * validators.test.js — En esta parte implementé las pruebas automatizadas para validar validators.
 */

/**
 * validators.test.js
 * Pruebas unitarias para validadores de correo corporativo y contraseñas
 */

import test from 'node:test';
import assert from 'node:assert';
import {
  is_valid_email,
  is_valid_password,
  get_email_error,
  get_password_error
} from '../src/autenticacion_auth/validators.js';

test('Validación de correos corporativos permitidos', () => {
  assert.strictEqual(is_valid_email('operador@ab-inbev.com'), true);
  assert.strictEqual(is_valid_email('joss@gmodelo.com.mx'), true);
  assert.strictEqual(is_valid_email('calidad@GMODELO.COM.MX'), true);
  assert.strictEqual(is_valid_email('calidad@AB-INBEV.COM'), true);
});

test('Rechazo de correos sin el dominio corporativo requerido', () => {
  assert.strictEqual(is_valid_email('usuario@gmail.com'), false);
  assert.strictEqual(is_valid_email('operador@ab-inveb.com'), false);
  assert.strictEqual(is_valid_email('usuario@ab-inbev.com.mx'), false);
  assert.strictEqual(is_valid_email('usuario@otraempresa.mx'), false);
  assert.strictEqual(is_valid_email(''), false);
});

test('Mensajes descriptivos para errores de correo', () => {
  assert.strictEqual(get_email_error(''), 'El correo electrónico es obligatorio');
  assert.strictEqual(
    get_email_error('prueba@gmail.com'),
    'Solo se permiten correos corporativos (@ab-inbev.com o @gmodelo.com.mx)'
  );
  assert.strictEqual(
    get_email_error('operador@ab-inveb.com'),
    'Solo se permiten correos corporativos (@ab-inbev.com o @gmodelo.com.mx)'
  );
  assert.strictEqual(get_email_error('operador@ab-inbev.com'), null);
  assert.strictEqual(get_email_error('operador@gmodelo.com.mx'), null);
});

test('Validación de contraseñas según requisitos de seguridad', () => {
  /* Mínimo 8 caracteres, 1 especial, 1 mayúscula, 1 número */
  assert.strictEqual(is_valid_password('Cerveza1@'), true);
  assert.strictEqual(is_valid_password('Pass123!'), true);

  /* Menor a 8 caracteres (ej. 7 chars) */
  assert.strictEqual(is_valid_password('Ab1!'), false);
  assert.strictEqual(is_valid_password('Pass12!'), false);

  /* Sin número */
  assert.strictEqual(is_valid_password('Cerveza!'), false);

  /* Sin mayúscula */
  assert.strictEqual(is_valid_password('cerveza1!'), false);

  /* Sin carácter especial */
  assert.strictEqual(is_valid_password('Cerveza12'), false);
});
