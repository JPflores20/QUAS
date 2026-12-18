/**
 * En esta parte desarrollé: ==============================================================================
 * PROPIEDAD INTELECTUAL Y FIRMA DIGITAL
 * CREADOR DEL PROGRAMA: Ing. José Eduardo Ureño Flores
 * SISTEMA: QUAS Lab — Control Estadístico y Calidad de Procesos Cerveceros
 * Queda prohibida la remoción o alteración de esta firma sin la clave autorizada.
 * ==============================================================================
 *
 * request_validators.js
 * Validadores estrictos de parámetros de ruta, IDs de Firestore y esquemas de entrada.
 * Implementa las reglas de negocio: correo @ab-inbev.com / @gmodelo.com.mx y contraseña >=8 caracteres
 * con al menos 1 mayúscula, 1 número y 1 carácter especial.
 *
 * Desarrollado por: Ing. José Eduardo Ureño Flores
 */

const VALID_PROCESS_MODULES = new Set(['mostos', 'fermentaciones', 'reposos', 'integrado']);
const FIRESTORE_DOC_ID_REGEX = /^[A-Za-z0-9_-]{3,80}$/;
const ACCEPTED_CORPORATE_DOMAINS = ['@ab-inbev.com', '@gmodelo.com.mx'];
const BASIC_EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/**
 * Verifica que un correo corporativo cumpla un dominio oficial autorizado (@ab-inbev.com o @gmodelo.com.mx).
 * @param {any} email_value - Correo recibido
 * @returns {boolean} True si es un string con dominio corporativo válido
 */
export function is_valid_corporate_email(email_value) {
  if (typeof email_value !== 'string') return false;
  const normalized_email = email_value.trim().toLowerCase();
  if (!BASIC_EMAIL_REGEX.test(normalized_email)) return false;
  return ACCEPTED_CORPORATE_DOMAINS.some(domain_suffix => normalized_email.endsWith(domain_suffix));
}

/**
 * Verifica la política de contraseña de alta entropía (>=8 chars, mayúscula, número y especial).
 * @param {any} password_value - Contraseña recibida
 * @returns {boolean} True si cumple todas las reglas de complejidad
 */
export function is_valid_corporate_password(password_value) {
  if (typeof password_value !== 'string' || password_value.length < 8) return false;
  const has_uppercase = /[A-Z]/.test(password_value);
  const has_digit = /[0-9]/.test(password_value);
  const has_special_char = /[!@#$%^&*(),.?":{}|<>]/.test(password_value);
  return has_uppercase && has_digit && has_special_char;
}

/**
 * Middleware: valida el parámetro :module_name antes de consultar Firestore.
 * @param {import('express').Request} request - Solicitud HTTP
 * @param {import('express').Response} response - Respuesta HTTP
 * @param {import('express').NextFunction} next_function - Siguiente middleware
 */
export function validate_process_module_param(request, response, next_function) {
  const module_name = String(request.params?.module_name || '').trim().toLowerCase();
  if (!VALID_PROCESS_MODULES.has(module_name)) {
    return response.status(400).json({
      success: false,
      code: 'INVALID_MODULE_PARAM',
      message: `Módulo inválido '${module_name}'. Valores permitidos: mostos, fermentaciones, reposos, integrado.`
    });
  }
  return next_function();
}

/**
 * Middleware: valida que un ID de documento de Firestore tenga formato alfanumérico seguro.
 * @param {string} [param_name='document_id'] - Nombre del parámetro en req.params
 * @returns {Function} Middleware Express
 */
export function validate_document_id_param(param_name = 'document_id') {
  return (request, response, next_function) => {
    const raw_identifier = request.params?.[param_name];
    if (typeof raw_identifier !== 'string' || !FIRESTORE_DOC_ID_REGEX.test(raw_identifier)) {
      return response.status(400).json({
        success: false,
        code: 'INVALID_DOCUMENT_ID',
        message: `Identificador de documento inválido (${param_name}).`
      });
    }
    return next_function();
  };
}

/**
 * Middleware: valida credenciales de registro/inicio de sesión corporativo.
 * [ES] SEÑAL HTTP 400 (INVALID_AUTH_PAYLOAD): Se emite cuando el usuario ingresa un
 *      correo ajeno a @ab-inbev.com, credenciales vacías, o contraseña <= 6 caracteres /
 *      sin mayúscula, número o carácter especial. Espejo de frontend/autenticacion_auth/validators.js.
 * [EN] HTTP 400 guard for corporate credentials consumed by auth_security_routes.js.
 * @param {import('express').Request} request - Solicitud HTTP
 * @param {import('express').Response} response - Respuesta HTTP
 * @param {import('express').NextFunction} next_function - Siguiente middleware
 */
export function validate_corporate_auth_payload(request, response, next_function) {
  const { email, password } = request.body || {};
  const validation_errors = [];

  if (!is_valid_corporate_email(email)) {
    validation_errors.push('Solo se permiten correos corporativos (@ab-inbev.com o @gmodelo.com.mx)');
  }
  if (!is_valid_corporate_password(password)) {
    validation_errors.push('La contraseña debe tener al menos 8 caracteres e incluir 1 mayúscula, 1 número y 1 carácter especial');
  }

  if (validation_errors.length > 0) {
    return response.status(400).json({
      success: false,
      code: 'INVALID_AUTH_PAYLOAD',
      errors: validation_errors,
      hint: 'Verifica terminación @ab-inbev.com / @gmodelo.com.mx y política de contraseña en GUIA_DESARROLLADOR_ERRORES.md'
    });
  }
  return next_function();
}

/**
 * Middleware: valida el esquema de carga de una muestra fisicoquímica antes de guardar.
 * @param {import('express').Request} request - Solicitud HTTP
 * @param {import('express').Response} response - Respuesta HTTP
 * @param {import('express').NextFunction} next_function - Siguiente middleware
 */
export function validate_sample_record_payload(request, response, next_function) {
  const payload = request.body || {};
  const brand_value = payload.brand_name ?? payload.marca;

  if (typeof brand_value !== 'string' || brand_value.trim().length < 2 || brand_value.trim().length > 60) {
    return response.status(400).json({
      success: false,
      code: 'INVALID_SAMPLE_PAYLOAD',
      message: 'El campo marca debe ser texto válido entre 2 y 60 caracteres.'
    });
  }

  const numeric_fields = ['ea', 'extracto_aparente', 'ph', 'color', 'emo', 'av', 'ap', 'rdf', 'sg', 'fr'];
  for (const field_name of numeric_fields) {
    if (payload[field_name] !== undefined && payload[field_name] !== null && payload[field_name] !== '') {
      const parsed_number = Number(payload[field_name]);
      if (!Number.isFinite(parsed_number) || parsed_number < -50 || parsed_number > 1000) {
        return response.status(400).json({
          success: false,
          code: 'INVALID_SAMPLE_NUMERIC_VALUE',
          message: `Valor numérico fuera de rango en campo '${field_name}'.`
        });
      }
    }
  }
  return next_function();
}
