/**
 * ==============================================================================
 * PROPIEDAD INTELECTUAL Y FIRMA DIGITAL
 * CREADOR DEL PROGRAMA: Ing. José Eduardo Ureño Flores
 * SISTEMA: QUAS Lab — Control Estadístico y Calidad de Procesos Cerveceros
 * Queda prohibida la remoción o alteración de esta firma sin la clave autorizada.
 * ==============================================================================
 *
 * auth_reset_resend.test.js
 * [ES] Verifica que resend_pin_btn en el modal de recuperación vuelva a habilitarse
 *      cuando falla un reenvío sin cooldown activo.
 * [EN] Ensures reset modal resend_pin_btn recovers cleanly in finally after failure.
 */

import test from 'node:test';
import assert from 'node:assert/strict';
import { install_dom_harness } from './dom_test_helpers.js';
import { render_login_page } from '../src/autenticacion_auth/login_page.js';

test('Modal recuperación: rehabilita resend_pin_btn en finally tras fallo sin cooldown activo', async (context_test) => {
  context_test.mock.timers.enable({ apis: ['setInterval', 'setTimeout'] });
  const { doc, cleanup } = install_dom_harness();
  let fail_next_pin_request = false;
  try {
    const app = doc.createElement('div');
    doc.body.children.push(app);
    render_login_page(app, {
      login_user: async () => {},
      verify_email_pin: async () => ({ verified: true }),
      resend_pin: async () => ({ sent: true }),
      request_password_reset_pin: async () => {
        if (fail_next_pin_request) throw new Error('NETWORK_DOWN');
        return { sent: true, cooldownSeconds: 1 };
      },
      verify_password_reset_pin: async () => ({ verified: true, resetToken: 'a'.repeat(64) }),
      confirm_password_reset_with_pin: async () => ({ reset: true }),
      navigate_to: () => {},
      show_toast: () => {}
    });

    await doc.getElementById('forgot_password_link').click();
    doc.getElementById('reset_email').value = 'ana@gmodelo.com.mx';
    await doc.getElementById('reset_submit_btn').click();

    const resend_btn = doc.getElementById('reset_resend_pin_btn');
    assert.equal(resend_btn.disabled, true);
    context_test.mock.timers.tick(2000);
    assert.equal(resend_btn.disabled, false);

    fail_next_pin_request = true;
    await resend_btn.click();
    assert.equal(resend_btn.disabled, false, 'resend_pin_btn debe rehabilitarse en finally si no hay cooldown');
  } finally {
    context_test.mock.timers.reset();
    cleanup();
  }
});
