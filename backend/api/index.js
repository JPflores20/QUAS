/**
 * ==============================================================================
 * PROPIEDAD INTELECTUAL Y FIRMA DIGITAL
 * CREADOR DEL PROGRAMA: Ing. José Eduardo Ureño Flores
 * SISTEMA: QUAS Lab — Control Estadístico y Calidad de Procesos Cerveceros
 * Queda prohibida la remoción o alteración de esta firma sin la clave autorizada.
 * ==============================================================================
 *
 * api/index.js
 * [ES] Punto de entrada Serverless (Vercel) para desplegar el backend Express
 *      directamente desde consola sin depender de GitHub ni del plan Blaze.
 * [EN] Serverless handler export of Express app for direct CLI deployment.
 */

import { init_backend_signature } from '../src/utilidades_utils/digital_signature.js';
import { express_application } from '../src/app.js';

init_backend_signature();

export default express_application;
