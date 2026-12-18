/**
 * ==============================================================================
 * PROPIEDAD INTELECTUAL Y FIRMA DIGITAL
 * CREADOR DEL PROGRAMA: Ing. José Eduardo Ureño Flores
 * SISTEMA: QUAS Lab — Control Estadístico y Calidad de Procesos Cerveceros
 * Queda prohibida la remoción o alteración de esta firma sin la clave autorizada.
 * ==============================================================================
 *
 * auth_hero_panel.js
 * [ES] Panel lateral animado estilo MAZ-HUB que alterna suavemente entre Login y Registro.
 * [EN] Animated sliding navy hero overlay panel toggling between sign-in and register.
 */

/**
 * Genera el marcado HTML del panel deslizable corporativo (azul marino profundo).
 * @returns {string}
 */
export function obtener_hero_panel_html() {
  return `
    <aside class="auth_hero_panel" id="auth_hero_panel" aria-label="Información de plataforma">
      <div class="auth_hero_glow auth_hero_glow_top"></div>
      <div class="auth_hero_glow auth_hero_glow_bottom"></div>

      <!-- Vista visible cuando el usuario está en Iniciar Sesión -->
      <div class="auth_hero_slide auth_hero_slide_login">
        <div class="auth_hero_body">
          <p class="auth_hero_eyebrow">Programa de Excelencia Analítica</p>
          <h2 class="auth_hero_headline">
            TRANSFORMANDO EL<br />
            CONTROL CON<br />
            CALIDAD ESTADÍSTICA.
          </h2>
          <p class="auth_hero_copy">
            Monitorea Mostos, Fermentaciones, Reposos y Cerveza Terminada (BBT) con índices
            Cp/Cpk/Cpm y especificaciones PTS dentro de Grupo Modelo.
          </p>
          <div class="auth_hero_cta">
            <p class="auth_hero_cta_hint">¿Eres nuevo en la plataforma?</p>
            <button type="button" id="hero_switch_register_btn" class="auth_hero_outline_btn">
              Regístrate aquí
            </button>
          </div>
        </div>
        <div class="auth_hero_footer">
          <span>AB InBev</span>
          <span>•</span>
          <span>Grupo Modelo</span>
        </div>
      </div>

      <!-- Vista visible cuando el usuario está en Registro -->
      <div class="auth_hero_slide auth_hero_slide_register">
        <div class="auth_hero_body">
          <p class="auth_hero_eyebrow">Cultura QUAS Lab</p>
          <h2 class="auth_hero_headline">
            ÚNETE AL EQUIPO<br />
            QUE LIDERA LA<br />
            CALIDAD.
          </h2>
          <p class="auth_hero_copy">
            Regístrate para acceder al sistema SPC de laboratorio. Tu identidad corporativa se
            verifica mediante PIN numérico de 6 dígitos enviado a tu correo.
          </p>
          <div class="auth_hero_cta">
            <p class="auth_hero_cta_hint">¿Ya tienes una cuenta?</p>
            <button type="button" id="hero_switch_login_btn" class="auth_hero_outline_btn">
              Iniciar Sesión
            </button>
          </div>
        </div>
        <div class="auth_hero_footer">
          <span>Cervecería Zacatecas</span>
          <span>•</span>
          <span>Aseguramiento de Calidad</span>
        </div>
      </div>
    </aside>
  `;
}
