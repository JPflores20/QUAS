/**
 * ==============================================================================
 * PROPIEDAD INTELECTUAL Y FIRMA DIGITAL
 * CREADOR DEL PROGRAMA: Ing. José Eduardo Ureño Flores
 * SISTEMA: QUAS Lab — Control Estadístico y Calidad de Procesos Cerveceros
 * Queda prohibida la remoción o alteración de esta firma sin la clave autorizada.
 * ==============================================================================
 *
 * register_form_template.js
 * [ES] Plantilla del formulario de registro de colaborador estilo MAZ-HUB (sin selector de roles).
 * [EN] Collaborator self-registration HTML template modeled after MAZ-HUB (no user roles).
 */

import { AUTH_ICONS } from './auth_icons.js';
import { render_custom_select_html } from './auth_dropdown.js';

const SUGGESTED_AREAS = ['COCIMIENTOS', 'FERMENTACION', 'REPOSOS', 'INTEGRADO / BBT', 'LABORATORIO CALIDAD'];
const SUGGESTED_PLANTS = ['Cervecería Zacatecas'];

/** Genera el marcado HTML del formulario de registro corporativo sin selector de roles. */
export function obtener_marcado_registro_html() {
  return `
    <div class="auth_register_wrap">
      <div class="auth_brand_header auth_brand_header_compact">
        <div class="auth_logo_badge auth_logo_badge_sm">🔬</div>
        <h1 class="auth_heading auth_heading_sm">Registro de Colaborador</h1>
        <p class="auth_subtext">
          Completa tu información personal, de planta y credenciales para acceder a QUAS Lab.
        </p>
      </div>

      <form id="register_form" class="auth_form_stack" novalidate>
        <div id="register_error_container"></div>

        <div class="auth_form_section">
          <h3 class="auth_section_heading">Información Personal y de Planta</h3>
          <div class="auth_grid_two">
            <div class="auth_field auth_col_span_2">
              <label class="auth_field_label" for="register_name">NOMBRE(S) *</label>
              <input type="text" id="register_name" class="auth_input_control auth_uppercase" placeholder="Ej. ANA MARIA" required />
            </div>

            <div class="auth_field">
              <label class="auth_field_label" for="register_paterno">APELLIDO PATERNO *</label>
              <input type="text" id="register_paterno" class="auth_input_control auth_uppercase" placeholder="LOPEZ" required />
            </div>

            <div class="auth_field">
              <label class="auth_field_label" for="register_materno">APELLIDO MATERNO</label>
              <input type="text" id="register_materno" class="auth_input_control auth_uppercase" placeholder="HERNANDEZ" />
            </div>

            <div class="auth_field">
              <label class="auth_field_label" for="register_email">CORREO CORPORATIVO *</label>
              <div class="auth_input_icon_wrap">
                <span class="auth_input_icon_left">${AUTH_ICONS.mail}</span>
                <input type="email" id="register_email" class="auth_input_control auth_has_left_icon" placeholder="usuario@ab-inbev.com" autocomplete="email" required />
              </div>
              <span id="register_email_error" class="form_error_text"></span>
              <p class="auth_field_hint">Usa <strong>@ab-inbev.com</strong> o <strong>@gmodelo.com.mx</strong>.</p>
            </div>

            <div class="auth_field">
              <label class="auth_field_label" for="register_area_trigger">ÁREA / DEPARTAMENTO *</label>
              ${render_custom_select_html({
                id: 'register_area',
                placeholder: 'Selecciona tu área',
                icon_html: AUTH_ICONS.building,
                options: SUGGESTED_AREAS
              })}
              <span id="register_area_error" class="form_error_text"></span>
            </div>

            <div class="auth_field">
              <label class="auth_field_label" for="register_plant_trigger">PLANTA / SEDE</label>
              ${render_custom_select_html({
                id: 'register_plant',
                placeholder: 'Cervecería Zacatecas',
                icon_html: AUTH_ICONS.map_pin,
                options: SUGGESTED_PLANTS,
                initial_value: 'Cervecería Zacatecas'
              })}
            </div>

            <div class="auth_field">
              <label class="auth_field_label" for="register_phone">TELÉFONO O EXTENSIÓN</label>
              <div class="auth_input_icon_wrap">
                <span class="auth_input_icon_left">${AUTH_ICONS.phone}</span>
                <input type="tel" id="register_phone" class="auth_input_control auth_has_left_icon" placeholder="Ej. Ext. 4512" maxlength="40" />
              </div>
            </div>
          </div>
        </div>

        <div class="auth_form_section">
          <h3 class="auth_section_heading">Seguridad de Cuenta</h3>
          <div class="auth_grid_two">
            <div class="auth_field">
              <label class="auth_field_label" for="register_password">CONTRASEÑA *</label>
              <div class="auth_input_icon_wrap">
                <input type="password" id="register_password" class="auth_input_control auth_has_right_icon" placeholder="••••••••" autocomplete="new-password" required />
                <button type="button" id="toggle_register_password_btn" class="auth_eye_toggle_btn" aria-label="Mostrar u ocultar contraseña">${AUTH_ICONS.eye}</button>
              </div>
              <span id="register_password_error" class="form_error_text"></span>
            </div>

            <div class="auth_field">
              <label class="auth_field_label" for="register_confirm_password">CONFIRMAR *</label>
              <div class="auth_input_icon_wrap">
                <input type="password" id="register_confirm_password" class="auth_input_control auth_has_right_icon" placeholder="••••••••" autocomplete="new-password" required />
                <button type="button" id="toggle_register_confirm_btn" class="auth_eye_toggle_btn" aria-label="Mostrar u ocultar confirmación">${AUTH_ICONS.eye}</button>
              </div>
              <span id="register_confirm_password_error" class="form_error_text"></span>
            </div>
          </div>

          <div id="password_requirements_display" class="password_requirements">
            <span class="password_requirement" id="req_length">○ Mínimo 8 caracteres</span>
            <span class="password_requirement" id="req_upper">○ Al menos 1 mayúscula (A-Z)</span>
            <span class="password_requirement" id="req_number">○ Al menos 1 número (0-9)</span>
            <span class="password_requirement" id="req_special">○ Al menos 1 carácter especial (!@#$...)</span>
          </div>
        </div>

        <button type="submit" id="register_submit_btn" class="auth_primary_btn">Crear Mi Cuenta</button>

        <div class="auth_mobile_switch">
          <button type="button" id="go_to_login" class="auth_link_btn">Ya tengo cuenta, iniciar sesión</button>
        </div>
      </form>
    </div>
  `;
}
