/**
 * ==============================================================================
 * PROPIEDAD INTELECTUAL Y FIRMA DIGITAL
 * CREADOR DEL PROGRAMA: Ing. José Eduardo Ureño Flores
 * SISTEMA: QUAS Lab — Control Estadístico y Calidad de Procesos Cerveceros
 * Queda prohibida la remoción o alteración de esta firma sin la clave autorizada.
 * ==============================================================================
 *
 * auth_pin_flows.test.js
 * [ES] Pruebas de flujo completo de UI estilo MAZ-HUB (Split Login/Registro sin roles,
 *      OTP 3-3 de 6 dígitos, alternancia de contraseña y recuperación en 3 pasos).
 * [EN] UI flow tests for MAZ-HUB split Login/Register (no roles), 3-3 OTP & 3-step reset.
 */

import test from 'node:test';
import assert from 'node:assert/strict';
import { install_dom_harness } from './dom_test_helpers.js';
import { mount_otp_pin_input } from '../src/autenticacion_auth/otp_pin_input.js';
import { register_user, login_user, resend_email_verification_pin } from '../src/autenticacion_auth/auth_service.js';
import { invoke_pin_callable } from '../src/autenticacion_auth/auth_pin_client.js';
import { render_register_page } from '../src/autenticacion_auth/register_page.js';
import { render_login_page } from '../src/autenticacion_auth/login_page.js';

test('OTP 6 dígitos 3-3: acepta solo dígitos, avanza foco y soporta pegado rápido', async () => {
  const { doc, cleanup } = install_dom_harness();
  try {
    const host = doc.createElement('div'); doc.body.children.push(host);
    let completed = '';
    const otp = mount_otp_pin_input(host, { id_prefix: 't_otp', on_complete: (v) => { completed = v; } });
    const boxes = host.querySelectorAll('.otp_digit_box');
    assert.equal(boxes.length, 6);
    assert.equal(host.querySelectorAll('.otp_pin_triplet').length, 2);
    boxes[0].value = 'a'; await boxes[0].dispatchEvent({ type: 'input' });
    assert.equal(boxes[0].value, '');
    await boxes[0].dispatchEvent({ type: 'paste', clipboardData: { getData: () => 'PIN: 482-910' } });
    assert.equal(otp.get_value(), '482910');
    assert.equal(completed, '482910');
  } finally { cleanup(); }
});

test('auth_service: register_user guarda perfil sin roles expuestos e invoca PIN antes de signOut', async () => {
  const { cleanup } = install_dom_harness();
  try {
    const timeline = [];
    const res = await register_user('ana@ab-inbev.com', 'Quas.2026#', 'ANA LOPEZ', {
      firebase_configured: true,
      auth: {},
      profile_meta: { firstName: 'ANA', paternalLastName: 'LOPEZ', area: 'COCIMIENTOS', plant: 'Cervecería Zacatecas' },
      create_user: async (email) => { timeline.push('create_user'); return { user: { uid: 'u_ana', email } }; },
      update_profile: async () => { timeline.push('update_profile'); },
      save_profile: async (uid, data) => { timeline.push(`save_profile:${uid}:${data.area}:${data.status}`); },
      call_function: async (name) => { timeline.push(`callable:${name}`); return { sent: true }; },
      sign_out: async () => { timeline.push('sign_out'); }
    });

    assert.equal(res.verificationRequired, true);
    assert.deepEqual(timeline, ['create_user', 'update_profile', 'save_profile:u_ana:COCIMIENTOS:pending_verification', 'callable:requestEmailVerificationPin', 'sign_out']);

    await assert.rejects(
      () => login_user('ana@ab-inbev.com', 'Quas.2026#', {
        firebase_configured: true, auth: {},
        sign_in: async () => ({ user: { uid: 'u_ana', emailVerified: false } }),
        sign_out: async () => { timeline.push('login_sign_out'); }
      }),
      (err) => err.code === 'auth/email-not-verified'
    );
    assert.ok(timeline.includes('login_sign_out'));

    const resend_seq = [];
    await resend_email_verification_pin('ana@ab-inbev.com', 'Quas.2026#', {
      firebase_configured: true,
      auth: {},
      sign_in: async () => { resend_seq.push('sign_in'); return { user: { uid: 'u_ana', emailVerified: false } }; },
      call_function: async (name) => { resend_seq.push(name); return { sent: true }; },
      sign_out: async () => { resend_seq.push('sign_out'); }
    });
    assert.deepEqual(resend_seq, ['sign_in', 'requestEmailVerificationPin', 'sign_out']);
    await assert.rejects(() => register_user('ana@ab-inbev.com', 'Quas.2026#', 'ANA', { firebase_configured: false }), /frontend\/\.env/i);
    await assert.rejects(() => login_user('ana@ab-inbev.com', 'Quas.2026#', { firebase_configured: false }), /frontend\/\.env/i);
    let captured_auth_hdr = '';
    const rest_ok = await invoke_pin_callable('requestEmailVerificationPin', {}, {
      use_functions: false, api_base_url: 'http://localhost:5050/api/v1',
      auth: { currentUser: { getIdToken: async () => 'id_tok_123' } },
      fetch_impl: async (_u, opts) => { captured_auth_hdr = opts.headers.Authorization; return { ok: true, json: async () => ({ sent: true }) }; }
    });
    assert.equal(captured_auth_hdr, 'Bearer id_tok_123');
    assert.equal(rest_ok.sent, true);
    await assert.rejects(() => invoke_pin_callable('requestPasswordResetPin', { email: 'ana@ab-inbev.com' }, { use_functions: false, api_base_url: 'https://quas-lab-backend.onrender.com/api/v1', fetch_impl: async () => ({ ok: false, status: 404, json: async () => ({ code: 'ROUTE_NOT_FOUND' }) }) }), /Render/);
  } finally { cleanup(); }
});

test('UI Registro split estilo MAZ-HUB: sin selector de roles, confirma contraseña y valida OTP post-registro', async () => {
  const { doc, cleanup } = install_dom_harness();
  try {
    const app = doc.createElement('div');
    doc.body.children.push(app);
    let captured_meta = null;
    let verified_payload = null;

    render_register_page(app, {
      register_user: async (email, _pwd, name, opts) => {
        captured_meta = { name, ...opts.profile_meta };
        return { uid: 'u1', email: email.toLowerCase(), verificationRequired: true, pinSent: true };
      },
      verify_email_pin: async (email, pin) => { verified_payload = { email, pin }; return { verified: true }; },
      resend_pin: async () => ({ sent: true }),
      navigate_to: () => {},
      show_toast: () => {}
    });

    assert.ok(doc.getElementById('auth_split_root').classList.contains('is_registering'));
    assert.equal(doc.getElementById('register_role'), null, 'No debe incluir selector de roles de usuario');

    assert.equal(doc.getElementById('register_plant').type, 'hidden');
    assert.equal(doc.getElementById('register_plant').value, 'Cervecería Zacatecas');
    assert.equal(doc.getElementById('register_plant_trigger').tagName, 'BUTTON');
    assert.equal(doc.getElementById('register_plant_menu').querySelectorAll('.auth_select_option').length, 1);
    doc.getElementById('register_name').value = 'Luis'; doc.getElementById('register_paterno').value = 'Ureno';
    doc.getElementById('register_email').value = 'luis@gmodelo.com.mx';
    await doc.getElementById('register_area_trigger').click();
    assert.equal(doc.getElementById('register_area_trigger').getAttribute('aria-expanded'), 'true');
    await doc.getElementById('register_area_menu').querySelectorAll('.auth_select_option')[1].click();
    doc.getElementById('register_password').value = 'JPpalomares19'; doc.getElementById('register_confirm_password').value = 'JPpalomares19';
    await doc.getElementById('register_confirm_password').dispatchEvent({ type: 'input' });
    assert.equal(doc.getElementById('register_password').classList.contains('auth_match_ok'), false);
    assert.equal(doc.getElementById('register_submit_btn').disabled, true);
    doc.getElementById('register_password').value = 'Quas.2026#'; doc.getElementById('register_confirm_password').value = 'Quas.2026#';
    await doc.getElementById('register_confirm_password').dispatchEvent({ type: 'input' });
    assert.equal(doc.getElementById('register_submit_btn').disabled, false);
    await doc.getElementById('register_form').dispatchEvent({ type: 'submit' });
    assert.equal(captured_meta.name, 'LUIS URENO');
    assert.equal(captured_meta.area, 'FERMENTACION');
    assert.equal(captured_meta.plant, 'Cervecería Zacatecas');

    const reg_boxes = doc.getElementById('register_otp_container').querySelectorAll('.otp_digit_box');
    assert.equal(reg_boxes.length, 6);
    await reg_boxes[0].dispatchEvent({ type: 'paste', clipboardData: { getData: () => '654321' } });
    await doc.getElementById('register_verify_pin_btn').click();

    assert.deepEqual(verified_payload, { email: 'luis@gmodelo.com.mx', pin: '654321' });
    assert.equal(doc.getElementById('register_verified_state').style.display, 'block');
    await doc.getElementById('register_go_login_verified_btn').click();
    assert.equal(doc.getElementById('login_email').value, 'luis@gmodelo.com.mx');
  } finally {
    cleanup();
  }
});

test('UI Login Split, alternancia Hero/ojo y Recuperación 3 pasos sin enlaces', async () => {
  const { doc, cleanup } = install_dom_harness();
  try {
    const app = doc.createElement('div');
    doc.body.children.push(app);

    render_login_page(app, {
      login_user: async () => { const e = new Error('no verificado'); e.code = 'auth/email-not-verified'; throw e; },
      verify_email_pin: async () => ({ verified: true }),
      resend_pin: async () => ({ sent: true }),
      request_password_reset_pin: async () => ({ sent: true, cooldownSeconds: 60 }),
      verify_password_reset_pin: async (_email, pin) => {
        if (pin !== '112233') { const e = new Error('PIN incorrecto'); e.details = { code: 'INVALID_PIN', attemptsRemaining: 4 }; throw e; }
        return { verified: true, resetToken: 'a'.repeat(64) };
      },
      confirm_password_reset_with_pin: async () => ({ reset: true }),
      navigate_to: () => {}, show_toast: () => {}
    });

    assert.equal(app.innerHTML.toLowerCase().includes('enviar enlace'), false);

    await doc.getElementById('toggle_login_password_btn').click();
    assert.equal(doc.getElementById('login_password').type, 'text');
    await doc.getElementById('toggle_login_password_btn').click();
    assert.equal(doc.getElementById('login_password').type, 'password');

    await doc.getElementById('hero_switch_register_btn').click();
    assert.ok(doc.getElementById('auth_split_root').classList.contains('is_registering'));
    await doc.getElementById('hero_switch_login_btn').click();
    assert.equal(doc.getElementById('auth_split_root').classList.contains('is_registering'), false);

    doc.getElementById('login_email').value = 'carlos@ab-inbev.com'; doc.getElementById('login_password').value = 'Quas.2026#';
    await doc.getElementById('login_form').dispatchEvent({ type: 'submit' });
    assert.equal(doc.getElementById('login_pin_panel').style.display, 'block');
    await doc.getElementById('forgot_password_link').click();
    doc.getElementById('reset_email').value = 'carlos@ab-inbev.com';
    await doc.getElementById('reset_submit_btn').click();
    assert.equal(doc.getElementById('reset_step_2').style.display, 'block');
    assert.equal(doc.getElementById('reset_step_3').style.display, 'none');
    const reset_boxes = doc.getElementById('reset_otp_container').querySelectorAll('.otp_digit_box');
    await reset_boxes[0].dispatchEvent({ type: 'paste', clipboardData: { getData: () => '999999' } });
    await doc.getElementById('reset_verify_pin_btn').click();
    assert.equal(doc.getElementById('reset_step_3').style.display, 'none');
    await reset_boxes[0].dispatchEvent({ type: 'paste', clipboardData: { getData: () => '112233' } });
    await doc.getElementById('reset_verify_pin_btn').click();
    assert.equal(doc.getElementById('reset_step_3').style.display, 'block');
    doc.getElementById('reset_new_password').value = 'Quas.2027#'; doc.getElementById('reset_confirm_password').value = 'Quas.2027#';
    await doc.getElementById('reset_confirm_btn').click();
    assert.equal(doc.getElementById('reset_step_done').style.display, 'block');
  } finally { cleanup(); }
});
