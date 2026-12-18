/**
 * En esta parte desarrollé: ==============================================================================
 * PROPIEDAD INTELECTUAL Y FIRMA DIGITAL
 * CREADOR DEL PROGRAMA: Ing. José Eduardo Ureño Flores
 * SISTEMA: QUAS Lab — Control Estadístico y Calidad de Procesos Cerveceros
 * 
 * constants_gob_specs.js
 * Especificaciones de calidad oficiales para Cerveza Terminada / Gobernado (GOB).
 * Cumple con estándar snake_case y límite estricto de menos de 200 líneas.
 * ==============================================================================
 */

import { GOB_FINISHED_SPECIFICATIONS_MAIN } from './constants_gob_specs_main.js';
import { GOB_FINISHED_SPECIFICATIONS_SPECIALTY } from './constants_gob_specs_specialty.js';

export const GOB_FINISHED_SPECIFICATIONS = {
  ...GOB_FINISHED_SPECIFICATIONS_MAIN,
  ...GOB_FINISHED_SPECIFICATIONS_SPECIALTY
};
