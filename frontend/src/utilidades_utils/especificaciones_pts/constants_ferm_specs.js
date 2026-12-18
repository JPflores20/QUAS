/**
 * En esta parte desarrollé: ==============================================================================
 * PROPIEDAD INTELECTUAL Y FIRMA DIGITAL
 * CREADOR DEL PROGRAMA: Ing. José Eduardo Ureño Flores
 * SISTEMA: QUAS Lab — Control Estadístico y Calidad de Procesos Cerveceros
 * 
 * constants_ferm_specs.js
 * Especificaciones de calidad oficiales para la etapa de Fermentación (en tanque).
 * Cumple con estándar snake_case y límite estricto de menos de 200 líneas.
 * ==============================================================================
 */

export const FERMENTACIONES_SPECIFICATIONS = {
  'CORONA': {
    label: 'Corona Nacional',
    extracto_aparente: { min: 3.80, target: 4.28, max: 4.76 },
    ph: { min: 3.90, target: 4.10, max: 4.30 },
    color: { min: 4.45, target: 4.85, max: 5.25 },
    alcohol_volumen: { min: 7.10, target: 7.25, max: 7.40 },
    alcohol_peso: { min: 5.60, target: 5.80, max: 6.00 },
    emo: { min: 17.75, target: 18.00, max: 18.25 },
    rdf: { min: 61.00, target: 63.00, max: 65.00 }
  },
  'CORONA E': {
    label: 'Corona Europa',
    extracto_aparente: { min: 3.80, target: 4.28, max: 4.76 },
    ph: { min: 3.90, target: 4.10, max: 4.30 },
    color: { min: 4.45, target: 4.85, max: 5.25 },
    alcohol_volumen: { min: 7.10, target: 7.25, max: 7.40 },
    alcohol_peso: { min: 5.60, target: 5.80, max: 6.00 },
    emo: { min: 17.75, target: 18.00, max: 18.25 },
    rdf: { min: 61.00, target: 63.00, max: 65.00 }
  },
  'MODELO': {
    label: 'Modelo',
    extracto_aparente: { min: 4.19, target: 4.52, max: 4.85 },
    ph: { min: 3.90, target: 4.10, max: 4.30 },
    color: { min: 7.51, target: 8.26, max: 9.01 },
    alcohol_volumen: { min: 7.07, target: 7.26, max: 7.45 },
    alcohol_peso: { min: 5.65, target: 5.81, max: 5.96 },
    emo: { min: 17.75, target: 18.00, max: 18.25 },
    rdf: { min: 59.60, target: 61.60, max: 63.60 }
  },
  'CORONA LIGHT': {
    label: 'Corona Light (CLSH)',
    extracto_aparente: { min: 2.60, target: 2.90, max: 3.20 },
    ph: { min: 3.90, target: 4.10, max: 4.30 },
    color: { min: 5.60, target: 6.05, max: 6.50 },
    alcohol_volumen: { min: 6.60, target: 6.80, max: 7.00 },
    alcohol_peso: { min: 5.28, target: 5.44, max: 5.60 },
    emo: { min: 17.70, target: 18.00, max: 18.30 },
    rdf: { min: 64.00, target: 66.00, max: 68.00 }
  },
  'PACIFICO': {
    label: 'Pacífico',
    extracto_aparente: { min: 3.45, target: 3.90, max: 4.35 },
    ph: { min: 3.90, target: 4.10, max: 4.30 },
    color: { min: 4.80, target: 5.60, max: 6.40 },
    alcohol_volumen: { min: 7.30, target: 7.50, max: 7.70 },
    alcohol_peso: { min: 5.84, target: 6.00, max: 6.16 },
    emo: { min: 17.75, target: 18.00, max: 18.25 },
    rdf: { min: 61.50, target: 63.50, max: 65.50 }
  },
  'VICTORIA': {
    label: 'Victoria',
    extracto_aparente: { min: 4.20, target: 4.45, max: 4.70 },
    ph: { min: 3.90, target: 4.10, max: 4.30 },
    color: { min: 14.65, target: 16.20, max: 17.75 },
    alcohol_volumen: { min: 7.07, target: 7.27, max: 7.47 },
    alcohol_peso: { min: 5.65, target: 5.81, max: 5.97 },
    emo: { min: 17.75, target: 18.00, max: 18.25 },
    rdf: { min: 60.10, target: 62.10, max: 64.10 }
  },
  'BUD LIGHT': {
    label: 'Bud Light',
    extracto_aparente: { min: 0.96, target: 1.46, max: 1.96 },
    ph: { min: 3.80, target: 4.00, max: 4.20 },
    color: { min: 1.91, target: 2.67, max: 3.43 },
    alcohol_volumen: { min: 8.23, target: 8.63, max: 9.03 },
    alcohol_peso: { min: 6.58, target: 6.90, max: 7.22 },
    emo: { min: 17.75, target: 18.00, max: 18.25 },
    rdf: { min: 60.00, target: 65.00, max: 70.00 }
  },
  'MICHELOB ULTRA': {
    label: 'Michelob Ultra',
    extracto_aparente: { min: -0.80, target: -0.30, max: 0.20 },
    ph: { min: 3.80, target: 4.00, max: 4.20 },
    color: { min: 3.60, target: 4.00, max: 4.40 },
    alcohol_volumen: { min: 7.90, target: 8.10, max: 8.30 },
    alcohol_peso: { min: 6.32, target: 6.48, max: 6.64 },
    emo: { min: 15.55, target: 15.80, max: 16.05 },
    rdf: { min: 85.00, target: 87.00, max: 89.00 }
  },
  'BARRILITO': {
    label: 'Barrilito',
    extracto_aparente: { min: 3.00, target: 3.30, max: 3.60 },
    ph: { min: 3.90, target: 4.10, max: 4.30 },
    color: { min: 6.15, target: 6.90, max: 7.65 },
    alcohol_volumen: { min: 7.42, target: 7.62, max: 7.82 },
    alcohol_peso: { min: 5.93, target: 6.09, max: 6.25 },
    emo: { min: 17.75, target: 18.00, max: 18.25 },
    rdf: { min: 64.20, target: 66.20, max: 68.20 }
  },
  'NEGRA MODELO': {
    label: 'Negra Modelo',
    extracto_aparente: { min: 3.41, target: 3.80, max: 4.19 },
    ph: { min: 3.95, target: 4.15, max: 4.35 },
    color: { min: 22.00, target: 24.00, max: 26.00 },
    alcohol_volumen: { min: 6.54, target: 6.74, max: 6.94 },
    alcohol_peso: { min: 5.23, target: 5.39, max: 5.55 },
    emo: { min: 16.05, target: 16.30, max: 16.55 },
    rdf: { min: 60.40, target: 62.40, max: 64.40 }
  },
  'ESTRELLA': {
    label: 'Estrella Jalisco',
    extracto_aparente: { min: 3.95, target: 4.20, max: 4.45 },
    ph: { min: 3.90, target: 4.10, max: 4.30 },
    color: { min: 6.20, target: 6.85, max: 7.50 },
    alcohol_volumen: { min: 7.30, target: 7.50, max: 7.70 },
    alcohol_peso: { min: 5.84, target: 6.00, max: 6.16 },
    emo: { min: 17.75, target: 18.00, max: 18.25 },
    rdf: { min: 61.50, target: 63.50, max: 65.50 }
  },
  'BUDWEISER': {
    label: 'Budweiser',
    extracto_aparente: { min: 2.20, target: 2.50, max: 2.80 },
    ph: { min: 4.00, target: 4.20, max: 4.40 },
    color: { min: 3.30, target: 3.90, max: 4.50 },
    alcohol_volumen: { min: 6.90, target: 7.20, max: 7.50 },
    alcohol_peso: { min: 5.52, target: 5.76, max: 6.00 },
    emo: { min: 15.50, target: 16.00, max: 16.50 },
    rdf: { min: 68.00, target: 70.00, max: 72.00 }
  }
};
