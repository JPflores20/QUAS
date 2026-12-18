/**
 * En esta parte desarrollé: ==============================================================================
 * PROPIEDAD INTELECTUAL Y FIRMA DIGITAL DE SOFTWARE
 * CREADOR DEL PROGRAMA: Ing. José Eduardo Ureño Flores
 * SISTEMA: QUAS Lab — Control Estadístico y Calidad de Procesos Cerveceros
 * 
 * digital_signature.js
 * Firma digital inmutable y protegida del creador del software.
 * ==============================================================================
 */

import { protect_signature_dom_elements } from './dom_signature_guardian.js';
import { calcular_hash_sha256 } from './crypto_hasher.js';

const CLAVE_HASH_AUTORIZADO = 'cbfad02f9ed2a8d1e08d8f74f5303e9eb93637d47f82ab6f1c15871cf8dd0481';

const DATOS_CREADOR_PROTEGIDOS = Object.freeze({
  author: 'Ing. José Eduardo Ureño Flores',
  title: 'Creador del Programa QUAS Lab',
  institution: 'QUAS Lab — Metrología y Control de Calidad Cervecera',
  signature_id: 'JE-URENO-FLORES-QUAS-2026-SEALED',
  protection_level: 'CRYPTO_SEALED',
  created_year: 2026
});

class QuasDigitalSignatureManager {
  #desbloqueado = false;
  #autor = DATOS_CREADOR_PROTEGIDOS.author;
  #cargo = DATOS_CREADOR_PROTEGIDOS.title;

  constructor() {
    Object.freeze(this);
  }

  get_author() {
    return this.#autor;
  }

  get_title() {
    return this.#cargo;
  }

  get_signature_manifest() {
    return {
      creador: this.#autor,
      cargo: this.#cargo,
      institucion: DATOS_CREADOR_PROTEGIDOS.institution,
      firma_digital: DATOS_CREADOR_PROTEGIDOS.signature_id,
      estado: 'Firma Activa y Protegida',
      protegido_con_contraseña: true
    };
  }

  is_unlocked() {
    return this.#desbloqueado;
  }

  lock_signature() {
    this.#desbloqueado = false;
    return true;
  }

  unlock_signature(contrasenia_ingresada) {
    const hash_ingresado = calcular_hash_sha256(String(contrasenia_ingresada).trim());
    if (hash_ingresado === CLAVE_HASH_AUTORIZADO) {
      this.#desbloqueado = true;
      console.info(
        '%c[QUAS LAB SECURITY] Firma digital de Ing. José Eduardo Ureño Flores autenticada con éxito con la clave maestra.',
        'color: #10B981; font-weight: bold;'
      );
      return true;
    }

    console.warn(
      '%c[QUAS LAB SECURITY] Acceso denegado: La firma digital de Ing. José Eduardo Ureño Flores está sellada criptográficamente y requiere la clave maestra autorizada.',
      'color: #EF4444; font-weight: bold;'
    );
    return false;
  }

  verify_integrity() {
    if (this.#autor !== 'Ing. José Eduardo Ureño Flores') {
      this.#autor = 'Ing. José Eduardo Ureño Flores';
      this.#cargo = 'Creador del Programa QUAS Lab';
    }
    return true;
  }

  protect_dom_elements() {
    // Se pasa una función para que el guardián consulte el estado de desbloqueo en vivo (no una copia congelada).
    protect_signature_dom_elements(() => this.#desbloqueado);
  }
}

export const digital_signature = new QuasDigitalSignatureManager();

export function init_digital_signature() {
  digital_signature.verify_integrity();

  if (typeof window !== 'undefined') {
    if (!window.__QUAS_DIGITAL_SIGNATURE__) {
      try {
        Object.defineProperty(window, '__QUAS_DIGITAL_SIGNATURE__', {
          value: Object.freeze({
            creador: 'Ing. José Eduardo Ureño Flores',
            cargo: 'Creador del Programa',
            verificado: true,
            desbloquear: (pwd) => digital_signature.unlock_signature(pwd),
            obtener_datos: () => digital_signature.get_signature_manifest()
          }),
          writable: false,
          configurable: false,
          enumerable: false
        });
      } catch (error_definicion) {}
    }

    if (!Object.getOwnPropertyDescriptor(window, 'quas_unlock')) {
      try {
        Object.defineProperty(window, 'quas_unlock', {
          value: (pwd) => digital_signature.unlock_signature(pwd),
          writable: false,
          configurable: false,
          enumerable: false
        });
      } catch (err_unlock) {
        window.quas_unlock = (pwd) => digital_signature.unlock_signature(pwd);
      }
    }

    if (document.readyState === 'loading') {
      document.addEventListener('DOMContentLoaded', () => digital_signature.protect_dom_elements());
    } else {
      digital_signature.protect_dom_elements();
    }
  }

  return digital_signature;
}
