/**
 * En esta parte desarrollé: ==============================================================================
 * PROPIEDAD INTELECTUAL Y FIRMA DIGITAL
 * CREADOR DEL PROGRAMA: Ing. José Eduardo Ureño Flores
 * SISTEMA: QUAS Lab — Control Estadístico y Calidad de Procesos Cerveceros
 * 
 * constants_gob_specs_specialty.js
 * Especificaciones de calidad oficiales para marcas de especialidad y bases en etapa GOB.
 * Cumple con estándar snake_case y límite estricto de menos de 200 líneas.
 * ==============================================================================
 */

export const GOB_FINISHED_SPECIFICATIONS_SPECIALTY = {
  'CHOCOLATE NEGRA': {
    label: 'Chocolate Negra',
    extracto_aparente: { min: 3.41, target: 3.80, max: 4.19 },
    ph: { min: 3.95, target: 4.15, max: 4.35 },
    color: { min: 22.00, target: 24.00, max: 26.00 },
    alcohol_volumen: { min: 6.54, target: 6.74, max: 6.94 },
    alcohol_peso: { min: 5.23, target: 5.39, max: 5.55 },
    emo: { min: 16.05, target: 16.30, max: 16.55 },
    rdf: { min: 60.40, target: 62.40, max: 64.40 }
  },
  'COR GOLDEN LIGHT': {
    label: 'Corona Golden Light',
    extracto_aparente: { min: 1.50, target: 2.00, max: 2.50 },
    ph: { min: 3.80, target: 4.05, max: 4.30 },
    color: { min: 2.80, target: 3.30, max: 3.80 },
    alcohol_volumen: { min: 4.00, target: 4.20, max: 4.40 },
    alcohol_peso: { min: 3.15, target: 3.35, max: 3.55 },
    emo: { min: 9.80, target: 10.20, max: 10.60 },
    rdf: { min: 68.00, target: 72.00, max: 76.00 }
  },
  'PAC_LIG': {
    label: 'Pacífico Light',
    extracto_aparente: { min: 2.20, target: 2.50, max: 2.80 },
    ph: { min: 3.80, target: 4.05, max: 4.30 },
    color: { min: 3.20, target: 3.70, max: 4.20 },
    alcohol_volumen: { min: 3.90, target: 4.10, max: 4.30 },
    alcohol_peso: { min: 3.10, target: 3.25, max: 3.40 },
    emo: { min: 9.50, target: 10.00, max: 10.50 },
    rdf: { min: 66.00, target: 70.00, max: 74.00 }
  },
  'PAC_SUAVE': {
    label: 'Pacífico Suave',
    extracto_aparente: { min: 2.40, target: 2.70, max: 3.00 },
    ph: { min: 3.85, target: 4.10, max: 4.35 },
    color: { min: 3.80, target: 4.30, max: 4.80 },
    alcohol_volumen: { min: 4.20, target: 4.40, max: 4.60 },
    alcohol_peso: { min: 3.30, target: 3.50, max: 3.70 },
    emo: { min: 10.20, target: 10.70, max: 11.20 },
    rdf: { min: 63.00, target: 66.00, max: 69.00 }
  },
  'MPM': {
    label: 'Modelo Pura Malta (MPM)',
    extracto_aparente: { min: 3.60, target: 4.00, max: 4.40 },
    ph: { min: 4.00, target: 4.20, max: 4.40 },
    color: { min: 8.00, target: 9.00, max: 10.00 },
    alcohol_volumen: { min: 4.80, target: 5.00, max: 5.20 },
    alcohol_peso: { min: 3.80, target: 4.00, max: 4.20 },
    emo: { min: 11.50, target: 12.00, max: 12.50 },
    rdf: { min: 62.00, target: 65.00, max: 68.00 }
  },
  'LIMON': {
    label: 'Limón & Sal',
    extracto_aparente: { min: 4.20, target: 4.45, max: 4.70 },
    ph: { min: 3.90, target: 4.10, max: 4.30 },
    color: { min: 14.65, target: 16.20, max: 17.75 },
    alcohol_volumen: { min: 7.07, target: 7.27, max: 7.47 },
    alcohol_peso: { min: 5.65, target: 5.81, max: 5.97 },
    emo: { min: 17.75, target: 18.00, max: 18.25 },
    rdf: { min: 60.10, target: 62.10, max: 64.10 }
  },
  'FLY': {
    label: 'Flying Fish (FLY)',
    extracto_aparente: { min: 2.50, target: 2.90, max: 3.30 },
    ph: { min: 3.90, target: 4.15, max: 4.40 },
    color: { min: 4.00, target: 4.60, max: 5.20 },
    alcohol_volumen: { min: 4.50, target: 4.70, max: 4.90 },
    alcohol_peso: { min: 3.55, target: 3.75, max: 3.95 },
    emo: { min: 10.50, target: 11.00, max: 11.50 },
    rdf: { min: 63.00, target: 66.00, max: 69.00 }
  },
  'TAJIN': {
    label: 'Vicky Chamoy (Tajín)',
    extracto_aparente: { min: 3.00, target: 3.50, max: 4.00 },
    ph: { min: 3.60, target: 3.85, max: 4.10 },
    color: { min: 6.00, target: 8.00, max: 10.00 },
    alcohol_volumen: { min: 2.40, target: 2.60, max: 2.80 },
    alcohol_peso: { min: 1.90, target: 2.05, max: 2.20 },
    emo: { min: 9.00, target: 9.50, max: 10.00 },
    rdf: { min: 55.00, target: 58.00, max: 62.00 }
  },
  'BASE MANGO': {
    label: 'Base Mango',
    extracto_aparente: { min: 2.80, target: 3.20, max: 3.60 },
    ph: { min: 3.60, target: 3.85, max: 4.10 },
    color: { min: 5.00, target: 6.50, max: 8.00 },
    alcohol_volumen: { min: 2.40, target: 2.60, max: 2.80 },
    alcohol_peso: { min: 1.90, target: 2.05, max: 2.20 },
    emo: { min: 8.50, target: 9.00, max: 9.50 },
    rdf: { min: 55.00, target: 58.00, max: 62.00 }
  },
  'BASE PIÑA': {
    label: 'Base Piña',
    extracto_aparente: { min: 2.80, target: 3.20, max: 3.60 },
    ph: { min: 3.60, target: 3.85, max: 4.10 },
    color: { min: 4.50, target: 5.50, max: 6.50 },
    alcohol_volumen: { min: 2.40, target: 2.60, max: 2.80 },
    alcohol_peso: { min: 1.90, target: 2.05, max: 2.20 },
    emo: { min: 8.50, target: 9.00, max: 9.50 },
    rdf: { min: 55.00, target: 58.00, max: 62.00 }
  }
};
