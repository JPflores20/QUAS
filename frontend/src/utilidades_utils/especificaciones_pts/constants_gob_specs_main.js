/**
 * En esta parte desarrollé: ==============================================================================
 * PROPIEDAD INTELECTUAL Y FIRMA DIGITAL
 * CREADOR DEL PROGRAMA: Ing. José Eduardo Ureño Flores
 * SISTEMA: QUAS Lab — Control Estadístico y Calidad de Procesos Cerveceros
 * 
 * constants_gob_specs_main.js
 * Especificaciones de calidad oficiales para marcas principales en etapa GOB.
 * Cumple con estándar snake_case y límite estricto de menos de 200 líneas.
 * ==============================================================================
 */

export const GOB_FINISHED_SPECIFICATIONS_MAIN = {
  'CORONA': {
    label: 'Corona Nacional',
    extracto_aparente: { min: 2.45, target: 2.70, max: 2.95 },
    ph: { min: 4.00, target: 4.20, max: 4.40 },
    color: { min: 2.64, target: 3.05, max: 3.45 },
    alcohol_volumen: { min: 4.38, target: 4.58, max: 4.78 },
    alcohol_peso: { min: 3.32, target: 3.58, max: 3.84 },
    emo: { min: 11.05, target: 11.30, max: 11.55 }
  },
  'CORONA E': {
    label: 'Corona Europa',
    extracto_aparente: { min: 2.45, target: 2.70, max: 2.95 },
    ph: { min: 4.00, target: 4.20, max: 4.40 },
    color: { min: 2.64, target: 3.05, max: 3.45 },
    alcohol_volumen: { min: 4.38, target: 4.58, max: 4.78 },
    alcohol_peso: { min: 3.32, target: 3.58, max: 3.84 },
    emo: { min: 11.05, target: 11.30, max: 11.55 }
  },
  'MODELO': {
    label: 'Modelo',
    extracto_aparente: { min: 2.35, target: 2.60, max: 2.85 },
    ph: { min: 4.00, target: 4.20, max: 4.40 },
    color: { min: 4.60, target: 5.00, max: 5.40 },
    alcohol_volumen: { min: 4.20, target: 4.40, max: 4.60 },
    alcohol_peso: { min: 3.30, target: 3.45, max: 3.60 },
    emo: { min: 10.60, target: 10.90, max: 11.20 }
  },
  'CORONA LIGHT': {
    label: 'Corona Light',
    extracto_aparente: { min: 1.25, target: 1.50, max: 1.75 },
    ph: { min: 4.00, target: 4.20, max: 4.40 },
    color: { min: 2.60, target: 3.00, max: 3.40 },
    alcohol_volumen: { min: 3.20, target: 3.40, max: 3.60 },
    alcohol_peso: { min: 2.50, target: 2.70, max: 2.90 },
    emo: { min: 7.70, target: 8.00, max: 8.30 }
  },
  'PACIFICO': {
    label: 'Pacífico',
    extracto_aparente: { min: 1.96, target: 2.28, max: 2.60 },
    ph: { min: 4.00, target: 4.20, max: 4.40 },
    color: { min: 2.90, target: 3.30, max: 3.70 },
    alcohol_volumen: { min: 4.20, target: 4.40, max: 4.60 },
    alcohol_peso: { min: 3.30, target: 3.45, max: 3.60 },
    emo: { min: 10.30, target: 10.85, max: 11.40 }
  },
  'VICTORIA': {
    label: 'Victoria',
    extracto_aparente: { min: 2.08, target: 2.33, max: 2.58 },
    ph: { min: 4.00, target: 4.20, max: 4.40 },
    color: { min: 8.00, target: 9.00, max: 10.00 },
    alcohol_volumen: { min: 3.84, target: 4.04, max: 4.24 },
    alcohol_peso: { min: 3.01, target: 3.16, max: 3.31 },
    emo: { min: 9.70, target: 10.00, max: 10.30 }
  },
  'BUD LIGHT': {
    label: 'Bud Light',
    extracto_aparente: { min: 0.45, target: 0.70, max: 0.95 },
    ph: { min: 4.00, target: 4.20, max: 4.40 },
    color: { min: 2.10, target: 2.50, max: 2.90 },
    alcohol_volumen: { min: 3.90, target: 4.11, max: 4.33 },
    alcohol_peso: { min: 3.02, target: 3.22, max: 3.42 },
    emo: { min: 8.35, target: 8.55, max: 8.75 }
  },
  'MICHELOB ULTRA': {
    label: 'Michelob Ultra',
    extracto_aparente: { min: -0.72, target: -0.47, max: -0.22 },
    ph: { min: 4.00, target: 4.20, max: 4.40 },
    color: { min: 1.60, target: 2.00, max: 2.40 },
    alcohol_volumen: { min: 3.90, target: 4.10, max: 4.30 },
    alcohol_peso: { min: 3.00, target: 3.20, max: 3.40 },
    emo: { min: 7.20, target: 7.40, max: 7.60 }
  },
  'BARRILITO': {
    label: 'Barrilito',
    extracto_aparente: { min: 1.19, target: 1.44, max: 1.69 },
    ph: { min: 4.00, target: 4.20, max: 4.40 },
    color: { min: 2.60, target: 3.00, max: 3.40 },
    alcohol_volumen: { min: 3.10, target: 3.30, max: 3.50 },
    alcohol_peso: { min: 2.44, target: 2.59, max: 2.74 },
    emo: { min: 7.50, target: 7.80, max: 8.10 }
  },
  'NEGRA MODELO': {
    label: 'Negra Modelo',
    extracto_aparente: { min: 2.75, target: 3.00, max: 3.25 },
    ph: { min: 4.00, target: 4.20, max: 4.40 },
    color: { min: 16.72, target: 18.86, max: 21.00 },
    alcohol_volumen: { min: 5.18, target: 5.38, max: 5.58 },
    alcohol_peso: { min: 4.06, target: 4.21, max: 4.36 },
    emo: { min: 12.70, target: 13.00, max: 13.30 }
  },
  'ESTRELLA': {
    label: 'Estrella Jalisco',
    extracto_aparente: { min: 2.06, target: 2.31, max: 2.56 },
    ph: { min: 4.00, target: 4.20, max: 4.40 },
    color: { min: 3.66, target: 4.06, max: 4.46 },
    alcohol_volumen: { min: 4.24, target: 4.44, max: 4.64 },
    alcohol_peso: { min: 3.33, target: 3.48, max: 3.63 },
    emo: { min: 10.40, target: 10.70, max: 11.00 }
  },
  'BUDWEISER': {
    label: 'Budweiser',
    extracto_aparente: { min: 1.44, target: 1.69, max: 1.94 },
    ph: { min: 4.00, target: 4.20, max: 4.40 },
    color: { min: 2.30, target: 2.70, max: 3.10 },
    alcohol_volumen: { min: 4.75, target: 4.95, max: 5.15 },
    alcohol_peso: { min: 3.70, target: 3.90, max: 4.10 },
    emo: { min: 10.75, target: 11.00, max: 11.25 }
  }
};
