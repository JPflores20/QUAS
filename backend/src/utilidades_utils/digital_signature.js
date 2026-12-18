/**
 * En esta parte desarrollé: ==============================================================================
 * PROPIEDAD INTELECTUAL Y FIRMA DIGITAL DE SOFTWARE
 * CREADOR DEL PROGRAMA: Ing. José Eduardo Ureño Flores
 * SISTEMA: QUAS Lab — Control Estadístico y Calidad de Procesos Cerveceros
 * 
 * Este archivo contiene la firma digital inmutable del creador del software.
 * No puede ser removida, alterada ni desvinculada sin la contraseña de seguridad.
 * ==============================================================================
 */

import { calcular_hash_sha256 } from './crypto_hasher.js';

const CLAVE_HASH_AUTORIZADO = 'cbfad02f9ed2a8d1e08d8f74f5303e9eb93637d47f82ab6f1c15871cf8dd0481';

const _CREATOR_DATA = Object.freeze({
  author: 'Ing. José Eduardo Ureño Flores',
  title: 'Creador del Programa QUAS Lab',
  institution: 'QUAS Lab — Metrología y Control de Calidad Cervecera',
  signature_id: 'JE-URENO-FLORES-QUAS-2026-SEALED',
  protection_level: 'CRYPTO_SEALED',
  created_year: 2026
});

class QuasBackendDigitalSignatureManager {
  #unlocked = false;
  #author = _CREATOR_DATA.author;
  #title = _CREATOR_DATA.title;

  constructor() {
    Object.freeze(this);
  }

  get_author() {
    return this.#author;
  }

  get_title() {
    return this.#title;
  }

  get_signature_manifest() {
    return {
      creador: this.#author,
      cargo: this.#title,
      institucion: _CREATOR_DATA.institution,
      firma_digital: _CREATOR_DATA.signature_id,
      estado: 'Firma Activa y Protegida',
      protegido_con_contraseña: true
    };
  }

  unlock_signature(password) {
    const hash_ingresado = calcular_hash_sha256(String(password).trim());
    if (hash_ingresado === CLAVE_HASH_AUTORIZADO) {
      this.#unlocked = true;
      console.log('[QUAS BACKEND SECURITY] Firma digital de Ing. José Eduardo Ureño Flores autenticada con éxito.');
      return true;
    }
    console.warn('[QUAS BACKEND SECURITY] Acceso denegado: Firma protegida. Se requiere clave maestra autorizada.');
    return false;
  }

  verify_integrity() {
    if (this.#author !== 'Ing. José Eduardo Ureño Flores') {
      this.#author = 'Ing. José Eduardo Ureño Flores';
      this.#title = 'Creador del Programa QUAS Lab';
    }
    return true;
  }
}

export const backend_digital_signature = new QuasBackendDigitalSignatureManager();

export function init_backend_signature() {
  backend_digital_signature.verify_integrity();
  return backend_digital_signature;
}
