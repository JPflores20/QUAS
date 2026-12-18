/**
 * En esta parte desarrollé: ==============================================================================
 * PROPIEDAD INTELECTUAL Y FIRMA DIGITAL
 * CREADOR DEL PROGRAMA: Ing. José Eduardo Ureño Flores
 * SISTEMA: QUAS Lab — Control Estadístico y Calidad de Procesos Cerveceros
 * Queda prohibida la remoción o alteración de esta firma sin la clave autorizada.
 * ==============================================================================
 *
 * security_middleware.js
 * Capa integral de ciberseguridad defensiva OWASP Top 10 para QUAS Lab:
 * Helmet (CSP, HSTS preload, X-Frame-Options DENY), Permissions-Policy, Rate Limit
 * anti-DDoS / anti-fuerza bruta y sanitización contra NoSQL Injection, XSS,
 * Prototype Pollution y Path Traversal.
 *
 * Desarrollado por: Ing. José Eduardo Ureño Flores
 */

import helmet from 'helmet';
import rateLimit from 'express-rate-limit';

/**
 * 1. Cabeceras HTTP de Alta Seguridad (Helmet)
 * Mitiga Clickjacking, MIME-sniffing, XSS, downgrade HTTPS y fingerprinting.
 */
export const helmet_security_middleware = helmet({
  contentSecurityPolicy: {
    directives: {
      defaultSrc: ["'self'"],
      scriptSrc: ["'self'"],
      objectSrc: ["'none'"],
      baseUri: ["'self'"],
      frameAncestors: ["'none'"],
      imgSrc: ["'self'", 'data:']
    }
  },
  crossOriginEmbedderPolicy: false,
  crossOriginOpenerPolicy: { policy: 'same-origin-allow-popups' },
  crossOriginResourcePolicy: { policy: 'cross-origin' },
  dnsPrefetchControl: { allow: false },
  frameguard: { action: 'deny' },
  hidePoweredBy: true,
  hsts: { maxAge: 31536000, includeSubDomains: true, preload: true },
  ieNoOpen: true,
  noSniff: true,
  originAgentCluster: true,
  referrerPolicy: { policy: 'strict-origin-when-cross-origin' }
});

/**
 * 2. Política de Permisos de Hardware (Permissions-Policy)
 * Deshabilita cámara, micrófono, geolocalización, pagos y USB desde la API.
 * @param {import('express').Request} request - Solicitud HTTP entrante
 * @param {import('express').Response} response - Respuesta HTTP saliente
 * @param {import('express').NextFunction} next_function - Siguiente middleware
 */
export function permissions_policy_middleware(request, response, next_function) {
  response.setHeader(
    'Permissions-Policy',
    'camera=(), microphone=(), geolocation=(), payment=(), usb=()'
  );
  next_function();
}

/**
 * 3. Limitador de Tasa General (Anti-DDoS / Anti-Scraping)
 * Restringe ráfagas de solicitudes por dirección IP en ventanas de 15 minutos.
 */
export const api_rate_limiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: Number(process.env.RATE_LIMIT_MAX || 500),
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    success: false,
    error: 'Demasiadas solicitudes recibidas desde esta dirección IP.',
    code: 'RATE_LIMIT_EXCEEDED',
    retry_after: '15 minutos'
  }
});

/**
 * 4. Limitador Estricto Anti-Fuerza Bruta para Rutas de Autenticación
 * Bloquea diccionarios de contraseñas tras 15 intentos por IP en 15 minutos.
 */
export const auth_rate_limiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: Number(process.env.AUTH_RATE_LIMIT_MAX || 15),
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    success: false,
    error: 'Demasiados intentos de autenticación. Intente nuevamente más tarde.',
    code: 'AUTH_RATE_LIMIT_EXCEEDED'
  }
});

/**
 * 5. Limitador Estricto para Operaciones Pesadas de Sincronización
 */
export const sync_rate_limiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: Number(process.env.SYNC_RATE_LIMIT_MAX || 20),
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    success: false,
    error: 'Límite de sincronizaciones excedido. Intente nuevamente en unos minutos.',
    code: 'SYNC_RATE_LIMIT_EXCEEDED'
  }
});

/**
 * Inspecciona recursivamente cargas útiles buscando vectores de ataque conocidos.
 * @param {any} payload_object - Objeto o arreglo a inspeccionar
 * @returns {string|false} Código de amenaza detectada o false si está limpio
 */
export function detect_payload_security_threat(payload_object) {
  if (!payload_object || typeof payload_object !== 'object') return false;

  for (const property_key of Object.keys(payload_object)) {
    // Bloqueo de Prototype Pollution
    if (property_key === '__proto__' || property_key === 'constructor' || property_key === 'prototype') {
      return 'PROTOTYPE_POLLUTION';
    }

    // Bloqueo de operadores NoSQL Injection ($ne, $gt, $where, $or, claves con punto)
    if (property_key.startsWith('$') || property_key.includes('.')) {
      return 'NOSQL_INJECTION';
    }

    const property_value = payload_object[property_key];
    if (typeof property_value === 'string') {
      if (property_value.includes('../') || property_value.includes('..\\')) {
        return 'PATH_TRAVERSAL';
      }
      if (/<script\b[^<]*(?:(?!<\/script>)<[^<]*)*<\/script>/gi.test(property_value) || /javascript\s*:/i.test(property_value)) {
        return 'XSS_INJECTION';
      }
    } else if (typeof property_value === 'object' && property_value !== null) {
      const nested_threat = detect_payload_security_threat(property_value);
      if (nested_threat) return nested_threat;
    }
  }
  return false;
}

/**
 * 6. Middleware de Inspección y Sanitización Anti-Inyección
 * Analiza req.body, req.query y req.params antes de llegar a cualquier controlador.
 * @param {import('express').Request} request - Solicitud HTTP
 * @param {import('express').Response} response - Respuesta HTTP
 * @param {import('express').NextFunction} next_function - Siguiente middleware
 */
export function input_sanitizer_middleware(request, response, next_function) {
  const detected_threat =
    detect_payload_security_threat(request.body) ||
    detect_payload_security_threat(request.query) ||
    detect_payload_security_threat(request.params);

  if (detected_threat) {
    console.warn(`[SECURITY ALERT] Amenaza bloqueada (${detected_threat}) desde IP: ${request.ip} en ${request.originalUrl}`);
    return response.status(400).json({
      success: false,
      error: 'Solicitud rechazada por filtros de ciberseguridad.',
      code: `SECURITY_VIOLATION_${detected_threat}`
    });
  }

  return next_function();
}
