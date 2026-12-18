/**
 * ==============================================================================
 * PROPIEDAD INTELECTUAL Y FIRMA DIGITAL
 * CREADOR DEL PROGRAMA: Ing. José Eduardo Ureño Flores
 * SISTEMA: QUAS Lab — Control Estadístico y Calidad de Procesos Cerveceros
 *
 * login_page_template.js
 * [ES] Plantilla dividida (Split Screen) estilo MAZ-HUB para Login, Registro deslizable,
 *      panel inline de PIN de verificación y modal secuencial de recuperación en 3 pasos.
 * [EN] Split-screen sliding auth layout modeled after MAZ-HUB with PIN flows.
 */

import { AUTH_ICONS } from './auth_icons.js';
import { obtener_hero_panel_html } from './auth_hero_panel.js';
import { obtener_marcado_registro_html } from './register_form_template.js';

/** Genera el marcado HTML de la pantalla completa dividida Login/Registro y recuperación PIN. */
export function obtener_marcado_login_html({ start_registering = false } = {}) {
  return `
    <div class="auth_split_root ${start_registering ? 'is_registering' : ''}" id="auth_split_root">
      <div class="auth_panels_track">
        <!-- Mitad izquierda: Iniciar Sesión -->
        <section class="auth_panel auth_panel_login" aria-label="Iniciar sesión">
          <div class="auth_login_wrap">
            <div class="auth_brand_header">
              <div class="auth_logo_badge">🔬</div>
              <h1 class="auth_heading">QUAS Lab</h1>
              <p class="auth_subtext">Control Estadístico de Calidad Cervecera</p>
            </div>

            <form id="login_form" class="auth_form_stack" novalidate>
              <div id="login_error_container"></div>
              <div id="login_success_container"></div>

              <div class="auth_field">
                <label class="auth_field_label" for="login_email">CORREO ELECTRÓNICO</label>
                <div class="auth_input_icon_wrap">
                  <span class="auth_input_icon_left">${AUTH_ICONS.mail}</span>
                  <input type="email" id="login_email" class="auth_input_control auth_has_left_icon" placeholder="usuario@ab-inbev.com" autocomplete="email" required />
                </div>
                <span id="login_email_error" class="form_error_text"></span>
              </div>

              <div class="auth_field">
                <label class="auth_field_label" for="login_password">CONTRASEÑA</label>
                <div class="auth_input_icon_wrap">
                  <span class="auth_input_icon_left">${AUTH_ICONS.lock}</span>
                  <input type="password" id="login_password" class="auth_input_control auth_has_left_icon auth_has_right_icon" placeholder="••••••••" autocomplete="current-password" required />
                  <button type="button" id="toggle_login_password_btn" class="auth_eye_toggle_btn" aria-label="Mostrar u ocultar contraseña">${AUTH_ICONS.eye}</button>
                </div>
                <span id="login_password_error" class="form_error_text"></span>
              </div>

              <div id="login_pin_panel" class="login_pin_panel" style="display: none;">
                <div class="login_pin_panel_header">
                  <span class="login_pin_title">${AUTH_ICONS.key} <span>VERIFICAR CORREO CON PIN</span></span>
                  <button type="button" id="login_close_pin_panel_btn" class="login_pin_close_btn" aria-label="Cerrar panel de PIN">${AUTH_ICONS.x_mark}</button>
                </div>
                <p class="login_pin_helper">Ingresa el código de 6 dígitos enviado a <strong id="login_pin_target_email">tu correo corporativo</strong>.</p>
                <div id="login_pin_feedback"></div>
                <div id="login_otp_container"></div>
                <button type="button" id="login_verify_pin_btn" class="auth_primary_btn auth_btn_sm">Confirmar PIN y activar acceso</button>
              </div>

              <button type="submit" id="login_submit_btn" class="auth_primary_btn">
                <span>Ingresar a mi cuenta</span>
                ${AUTH_ICONS.arrow_right}
              </button>

              <div class="auth_links_stack">
                <button type="button" class="auth_link_primary" id="forgot_password_link">¿Olvidaste tu contraseña?</button>
                <button type="button" class="auth_link_muted" id="login_quick_resend_btn">¿No recibiste el PIN de verificación? Reenviar PIN</button>
                <button type="button" class="auth_link_muted" id="login_open_pin_panel_btn">¿Ya tienes un PIN? Verificar aquí</button>
                <div class="auth_mobile_switch">
                  <span>¿No tienes una cuenta?</span>
                  <button type="button" id="mobile_switch_register_btn" class="auth_link_primary">Regístrate aquí</button>
                </div>
              </div>
            </form>

            <div class="auth_creator_footer" id="login_creator_badge">
              © 2026 Grupo Modelo · Desarrollado por <strong id="login_creator_signature">Ing. José Eduardo Ureño Flores</strong>
            </div>
          </div>
        </section>

        <!-- Mitad derecha: Registro de Colaborador -->
        <section class="auth_panel auth_panel_register" aria-label="Registro de colaborador">
          ${obtener_marcado_registro_html()}
        </section>
      </div>

      ${obtener_hero_panel_html()}

      <!-- Modal secuencial de recuperación en 3 pasos mediante PIN de 6 dígitos -->
      <div id="reset_password_modal" class="reset_modal" style="display: none;">
        <div class="reset_modal_content">
          <div class="reset_modal_header">
            <span class="reset_step_badge" id="reset_step_badge">Paso 1 de 3</span>
            <h3 class="reset_modal_title">Recuperar Contraseña</h3>
            <p class="reset_modal_subtitle" id="reset_modal_subtitle">Ingresa tu correo corporativo y te enviaremos un PIN de 6 dígitos (sin necesidad de abrir enlaces).</p>
          </div>
          <div id="reset_message_container"></div>

          <div id="reset_step_1">
            <div class="auth_field">
              <label class="auth_field_label" for="reset_email">CORREO CORPORATIVO</label>
              <div class="auth_input_icon_wrap">
                <span class="auth_input_icon_left">${AUTH_ICONS.mail}</span>
                <input type="email" id="reset_email" class="auth_input_control auth_has_left_icon" placeholder="usuario@ab-inbev.com" autocomplete="email" />
              </div>
              <span id="reset_email_error" class="form_error_text"></span>
            </div>
            <button type="button" id="reset_submit_btn" class="auth_primary_btn reset_btn">${AUTH_ICONS.send} <span>Enviar PIN de recuperación</span></button>
          </div>

          <div id="reset_step_2" style="display: none;">
            <div class="reset_target_email_bar">
              <span>Correo: <strong id="reset_target_email_label"></strong></span>
              <button type="button" id="reset_change_email_btn" class="reset_text_btn">Cambiar correo</button>
            </div>
            <div id="reset_otp_container"></div>
            <button type="button" id="reset_verify_pin_btn" class="auth_primary_btn reset_btn">Validar PIN</button>
            <button type="button" id="reset_resend_pin_btn" class="auth_outline_btn" style="margin-bottom: 8px;">Reenviar PIN</button>
          </div>

          <div id="reset_step_3" style="display: none;">
            <div class="auth_field">
              <label class="auth_field_label" for="reset_new_password">NUEVA CONTRASEÑA *</label>
              <div class="auth_input_icon_wrap">
                <input type="password" id="reset_new_password" class="auth_input_control auth_has_right_icon" placeholder="••••••••" autocomplete="new-password" />
                <button type="button" id="toggle_reset_new_pwd_btn" class="auth_eye_toggle_btn" aria-label="Mostrar u ocultar nueva contraseña">${AUTH_ICONS.eye}</button>
              </div>
              <span id="reset_new_password_error" class="form_error_text"></span>
              <div class="password_requirements">
                <span class="password_requirement" id="reset_req_length">○ Mínimo 8 caracteres</span>
                <span class="password_requirement" id="reset_req_upper">○ Al menos 1 mayúscula (A-Z)</span>
                <span class="password_requirement" id="reset_req_number">○ Al menos 1 número (0-9)</span>
                <span class="password_requirement" id="reset_req_special">○ Al menos 1 carácter especial (!@#$...)</span>
              </div>
            </div>
            <div class="auth_field">
              <label class="auth_field_label" for="reset_confirm_password">CONFIRMAR CONTRASEÑA *</label>
              <div class="auth_input_icon_wrap">
                <input type="password" id="reset_confirm_password" class="auth_input_control auth_has_right_icon" placeholder="••••••••" autocomplete="new-password" />
                <button type="button" id="toggle_reset_confirm_pwd_btn" class="auth_eye_toggle_btn" aria-label="Mostrar u ocultar confirmación">${AUTH_ICONS.eye}</button>
              </div>
              <span id="reset_confirm_password_error" class="form_error_text"></span>
            </div>
            <button type="button" id="reset_confirm_btn" class="auth_primary_btn reset_btn">Guardar nueva contraseña</button>
          </div>

          <div id="reset_step_done" style="display: none;">
            <button type="button" id="reset_done_login_btn" class="auth_primary_btn reset_btn">Ir a Iniciar Sesión</button>
          </div>

          <button type="button" id="reset_cancel_btn" class="auth_outline_btn">${AUTH_ICONS.arrow_left} <span>Volver al Inicio de Sesión</span></button>
        </div>
      </div>
    </div>
  `;
}
