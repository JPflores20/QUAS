# Guía del Desarrollador: Señalamiento, Flujos y Catálogo de Errores (Developer Handoff & Error Reference)

> **Propiedad Intelectual:** Ing. José Eduardo Ureño Flores  
> **Sistema:** QUAS Lab — Control Estadístico y Calidad de Procesos Cerveceros (Grupo Modelo — AB InBev)  
> **Idioma:** Español (principal) + Inglés técnico (`snake_case`)  
> **Documentación hermana:** [`README.md`](./README.md) · [`ARQUITECTURA_ARCHITECTURE.md`](./ARQUITECTURA_ARCHITECTURE.md)  
> **Objetivo:** Garantizar que cualquier programador que continúe el mantenimiento de QUAS Lab sepa **exactamente** cómo fluye cada solicitud, **en qué archivo y línea** se dispara cada error HTTP o de Firebase, **por qué ocurrió** y **cómo solucionarlo** sin romper las reglas de negocio.

---

## 1. Mapa de Flujos Extremo a Extremo (End-to-End Execution Flows)

### 1.1 Flujo A — Autenticación Corporativa y Verificación por PIN de 6 Dígitos (Auth Flow)

```text
Usuario escribe correo y contraseña
  │
  ├─► [1. Frontend UI]
  │     • Login + Panel PIN inline: frontend/src/autenticacion_auth/login_page.js + login_pin_panel.js
  │     • Recuperación 3 pasos PIN:  frontend/src/autenticacion_auth/login_page_reset_modal.js
  │     • Registro + OTP post-alta:  frontend/src/autenticacion_auth/register_page.js + register_pin_view.js
  │     • Componente OTP 6 dígitos:  frontend/src/autenticacion_auth/otp_pin_input.js
  │
  ├─► [2. Validación Local Instantánea]
  │     • frontend/src/autenticacion_auth/validators.js
  │     • Regla: dominio @ab-inbev.com o @gmodelo.com.mx + contraseña >= 8 caracteres,
  │       1 mayúscula, 1 número y 1 carácter especial.
  │
  ├─► [3. Firebase Auth + Cloud Functions v2 (PIN sin enlaces)]
  │     • frontend/src/autenticacion_auth/auth_service.js + auth_pin_client.js
  │     • functions/src/index.js: requestEmailVerificationPin, verifyEmailPin,
  │       requestPasswordResetPin, verifyPasswordResetPin, confirmPasswordResetWithPin
  │     • Almacén seguro HMAC-SHA256 con sal en colección auth_pins (solo servidor).
  │
  ├─► [4. Espejo de Validación Backend (API REST)]
  │     • POST /api/v1/auth/validate-credentials
  │       -> backend/src/rutas_routes/auth_security_routes.js
  │       -> auth_rate_limiter (HTTP 429 tras 15 intentos/15 min)
  │       -> validate_corporate_auth_payload (HTTP 400 INVALID_AUTH_PAYLOAD)
  │     • GET /api/v1/auth/session-info
  │       -> require_firebase_auth (HTTP 401 / 403 / 503)
  │
  └─► [5. Reglas de Seguridad en Nube]
        • firestore.rules: auth_pins bloqueado totalmente (allow read, write: if false;);
          colecciones operativas exigen correo @ab-inbev.com / @gmodelo.com.mx y email_verified == true.
```

### 1.2 Flujo B — Pipeline HTTP de Ciberseguridad del Backend (`backend/src/app.js`)

Toda petición entrante al servidor Express recorre **estrictamente en este orden** los 8 pasos definidos en [`backend/src/app.js`](./backend/src/app.js):

| Paso | Capa / Middleware | Archivo y Líneas | Error que puede emitir |
| :---: | :--- | :--- | :--- |
| **1** | Cabeceras defensivas (`Helmet` + `Permissions-Policy`) | `backend/src/seguridad_security/security_middleware.js` (L25-L62) | Inyecta CSP, HSTS, `X-Frame-Options: DENY` y oculta `X-Powered-By`. |
| **2** | Política CORS multi-origen | `backend/src/seguridad_security/cors_middleware.js` (L45-L62) | `HTTP 403` (`CORS_ORIGIN_DENIED`) |
| **3** | Limitador global Anti-DDoS | `backend/src/seguridad_security/security_middleware.js` (L68-L79) | `HTTP 429` (`RATE_LIMIT_EXCEEDED`) |
| **4** | Parser JSON con límite de 2 MB | `backend/src/app.js` (L56-L57) | `HTTP 413` / `HTTP 400` (payload malformado o excesivo) |
| **5** | Sanitizador Anti-Inyección (NoSQL, XSS, Prototype Pollution, Path Traversal) | `backend/src/seguridad_security/security_middleware.js` (L117-L170) | `HTTP 400` (`SECURITY_VIOLATION_*`) |
| **6** | Enrutadores protegidos (`/health`, `/auth`, `/data`, `/sync`) | `backend/src/rutas_routes/*.js` + `auth_middleware.js` + `role_guard_middleware.js` | `HTTP 400`, `401`, `403`, `404`, `429`, `500`, `503` |
| **7** | Catch-all para rutas inexistentes | `backend/src/app.js` (L98-L105) | `HTTP 404` (`ROUTE_NOT_FOUND`) |
| **8** | Manejador centralizado de errores | `backend/src/middlewares_http/error_handler.js` (L26-L44) | Normaliza `HTTP 403` CORS o `HTTP 500` (`INTERNAL_ERROR`) sin filtrar stack traces en producción |

### 1.3 Flujo C — Ingesta Botón Excel → Chunks Firestore → Motor SPC Frontend

```text
Libros Excel 2026 (Mostos / Fermentación / Maduración / Terminada)
  ├─► Vía Botón Excel (Office Script / VBA -> Backend):
  │     sync_routes.js -> workbook_upload_service.js -> onedrive_firestore_writer.js
  │     Publica _consolidated_datasets/{proceso}_manifest & _chunk_N (GZIP) + _metadata/schemas
  │
  ├─► Vía Modal de Importación Manual (Frontend):
  │     excel_import_modal.js -> detect_process_name() -> excel_import_parser.js
  │     -> excel_import_uploader.js -> data_consolidator.js (chunks en Firestore) + IndexedDB
  │
  └─► Lectura y Renderizado SPA (Frontend):
        frontend/src/main.js -> data_initializer.js
        Prioridad: (1) Firestore _consolidated_datasets + _manual_entries
                   (2) IndexedDB local (storage_service.js)
                   (3) Respaldo estático garantizado /data/*.json (frontend/public/data/)
        -> home_data_computer.js (KPIs, SAP_OK/CORE_OK, Cp/Cpk/Pp/Ppk/Cpm, X̄-S)
```

---

## 2. Catálogo Maestro de Errores HTTP del Backend (Exact Signaling)

> **Cómo usar esta tabla:** Si el navegador, Postman o el log `[QUAS-ERROR]` muestra un código HTTP y un campo `code`, busca el código aquí para saltar directo al archivo y línea exacta donde se generó.

### 🔴 Errores `HTTP 400` — Solicitud Inválida o Bloqueada por Validación / Seguridad

| Código Interno (`code`) | Archivo Exacto | Función y Líneas | Causa Exacta (¿Por qué salió el 400?) | Solución / Acción Correctiva |
| :--- | :--- | :--- | :--- | :--- |
| **`INVALID_AUTH_PAYLOAD`** | `backend/src/seguridad_security/request_validators.js` | `validate_corporate_auth_payload` (**L94–L114**) | En `POST /api/v1/auth/validate-credentials`, el usuario envió **credenciales inválidas**: correo vacío o sin terminación `@ab-inbev.com` (L98–L100), o contraseña con `<= 6` caracteres, o sin mayúscula, número o carácter especial (L101–L103). | Usar un correo corporativo `@ab-inbev.com` y contraseña de al menos 7 caracteres con 1 mayúscula, 1 dígito y 1 símbolo (`!@#$%^&*...`). Verificar espejo en `frontend/src/autenticacion_auth/validators.js`. |
| **`SECURITY_VIOLATION_NOSQL_INJECTION`** | `backend/src/seguridad_security/security_middleware.js` | `detect_payload_security_threat` (**L127–L129**) y `input_sanitizer_middleware` (**L160–L167**) | Alguna clave en `req.body`, `req.query` o `req.params` empieza con `$` (ej. `$ne`, `$gt`, `$where`) o contiene punto `.`. | Eliminar operadores NoSQL o puntos en los nombres de clave JSON. |
| **`SECURITY_VIOLATION_PROTOTYPE_POLLUTION`** | `backend/src/seguridad_security/security_middleware.js` | `detect_payload_security_threat` (**L122–L124**) y `input_sanitizer_middleware` (**L160–L167**) | El payload contiene claves reservadas `__proto__`, `constructor` o `prototype`. | Enviar objetos planos limpios sin claves de prototipo. |
| **`SECURITY_VIOLATION_XSS_INJECTION`** | `backend/src/seguridad_security/security_middleware.js` | `detect_payload_security_threat` (**L136–L138**) y `input_sanitizer_middleware` (**L160–L167**) | Algún texto de entrada contiene etiquetas `<script>...</script>` o el esquema `javascript:`. | Sanitizar texto antes de enviarlo; no incrustar scripts en campos de captura. |
| **`SECURITY_VIOLATION_PATH_TRAVERSAL`** | `backend/src/seguridad_security/security_middleware.js` | `detect_payload_security_threat` (**L133–L135**) y `input_sanitizer_middleware` (**L160–L167**) | Algún string contiene secuencias de salto de directorio `../` o `..\`. | Enviar nombres simples o rutas limpias sin `../`. |
| **`INVALID_MODULE_PARAM`** | `backend/src/seguridad_security/request_validators.js` | `validate_process_module_param` (**L53–L63**) | El parámetro `:module_name` en `/api/v1/data/:module_name` no es `fermentaciones`, `reposos` ni `integrado`. | Corregir el segmento de URL a uno de los 3 módulos oficiales. |
| **`INVALID_DOCUMENT_ID`** | `backend/src/seguridad_security/request_validators.js` | `validate_document_id_param` (**L70–L82**) | El `:document_id` no cumple `/^[A-Za-z0-9_-]{3,80}$/` (caracteres ilegales o longitud fuera de 3–80). | Pasar un ID alfanumérico válido de documento Firestore. |
| **`INVALID_SAMPLE_PAYLOAD`** | `backend/src/seguridad_security/request_validators.js` | `validate_sample_record_payload` (**L122–L132**) | Al hacer `POST /api/v1/data/:module_name`, falta `marca` / `brand_name` o no es texto entre 2 y 60 caracteres. | Incluir `marca` (ej. `"CORONA"`) en el cuerpo JSON. |
| **`INVALID_SAMPLE_NUMERIC_VALUE`** | `backend/src/seguridad_security/request_validators.js` | `validate_sample_record_payload` (**L134–L146**) | Algún parámetro fisicoquímico (`ea`, `ph`, `color`, `emo`, `av`, `ap`, `rdf`) es `NaN`, infinito o fuera del rango `[-50, 1000]`. | Enviar valores numéricos finitos reales dentro del rango fisicoquímico. |
| *(sin code)* — **Valores faltantes** | `backend/src/rutas_routes/data_routes.js` (**L119**, **L162**), `sync_routes.js` (**L49**, **L134**) | Controladores de ruta | `POST /data/stats/capability` sin arreglo `values`, `POST /sync/excel-cell` sin objeto `data`, o `POST /sync/office-script` sin arreglo `hojas`. | Incluir la propiedad obligatoria que indica el mensaje JSON devuelto. |

---

### 🔐 Errores `HTTP 401` — No Autenticado (Missing / Invalid Credentials)

| Código Interno (`code`) | Archivo Exacto | Función y Líneas | Causa Exacta | Solución / Acción Correctiva |
| :--- | :--- | :--- | :--- | :--- |
| **`INVALID_SYNC_API_KEY`** | `backend/src/seguridad_security/auth_middleware.js` | `require_firebase_auth` (**L75–L87**) | Se envió la cabecera `x-quas-sync-key`, pero no coincide con `QUAS_SYNC_API_KEY` en `backend/.env` (comparación segura `crypto.timingSafeEqual`). | Sincronizar la clave en el script VBA/Office Script con `QUAS_SYNC_API_KEY` del servidor. |
| **`INVALID_AUTH_TOKEN`** | `backend/src/seguridad_security/auth_middleware.js` | `require_firebase_auth` (**L94–L121**) | La cabecera `Authorization: Bearer <JWT>` contiene un Firebase ID Token expirado (>1 hora), revocado o alterado. | Renovar el token con `user.getIdToken(true)` en el cliente o volver a iniciar sesión. |
| **`AUTH_REQUIRED`** | `backend/src/seguridad_security/auth_middleware.js` (**L125–L131**) y `role_guard_middleware.js` (**L59–L63**) | `require_firebase_auth` y `require_authorized_roles` | Se llamó a una ruta protegida (`/data`, `/sync`, `/auth/session-info`) sin token cuando `NODE_ENV=production` o `REQUIRE_AUTH=true`. | Adjuntar `Authorization: Bearer <token>` (o usar `REQUIRE_AUTH=false` solo en desarrollo local). |

---

### 🚫 Errores `HTTP 403` — Prohibido (Authorized Policy / RBAC / CORS Denied)

| Código Interno (`code`) | Archivo Exacto | Función y Líneas | Causa Exacta | Solución / Acción Correctiva |
| :--- | :--- | :--- | :--- | :--- |
| **`CORS_ORIGIN_DENIED`** | `backend/src/seguridad_security/cors_middleware.js` (**L54–L57**) + `backend/src/middlewares_http/error_handler.js` (**L27–L39**) | `cors_middleware` y `centralized_error_handler` | El dominio en la cabecera `Origin` no está en la lista blanca (`localhost:5173`, `proyecto-quas.web.app` o `ALLOWED_ORIGINS` en `.env`). | Agregar el origen legítimo a `ALLOWED_ORIGINS` en `backend/.env` y reiniciar el backend. |
| **`FORBIDDEN_EMAIL_DOMAIN`** | `backend/src/seguridad_security/auth_middleware.js` | `require_firebase_auth` (**L105–L111**) | El token JWT de Firebase es válido, pero el correo del usuario **no termina en `@ab-inbev.com`**. | Iniciar sesión únicamente con una cuenta corporativa `@ab-inbev.com`. |
| **`INSUFFICIENT_ROLE_PERMISSIONS`** | `backend/src/seguridad_security/role_guard_middleware.js` | `require_authorized_roles` (**L66–L73**) | El usuario tiene sesión válida (ej. rol `operator`), pero intentó ejecutar una acción reservada a `admin` o `supervisor`. | Asignar `role: "supervisor"` o `role: "admin"` en los custom claims del JWT o en Firestore `users/{uid}`. |

---

### 🔍 Errores `HTTP 404` — Recurso o Ruta No Encontrada

| Código Interno (`code`) | Archivo Exacto | Líneas | Causa Exacta | Solución |
| :--- | :--- | :--- | :--- | :--- |
| **`ROUTE_NOT_FOUND`** | `backend/src/app.js` | **L98–L105** | La ruta solicitada no existe bajo `/api/v1/...`. | Revisar `API_PREFIX` (`/api/v1`) y los endpoints registrados en `backend/src/app.js` (L73–L92). |
| *(sin code)* — **Documento/Módulo no encontrado** | `backend/src/rutas_routes/data_routes.js` | **L41**, **L45**, **L62**, **L112** | El documento `:document_id` no existe en Firestore o `firestore_admin_db` no está inicializado. | Confirmar que `service_account_key.json` existe y que el ID del registro es correcto. |

---

### ⏱️ Errores `HTTP 429` — Límite de Tasa Excedido (Anti-Fuerza Bruta / Anti-DDoS)

| Código Interno (`code`) | Archivo Exacto | Líneas | Límite por Defecto | Solución |
| :--- | :--- | :--- | :--- | :--- |
| **`RATE_LIMIT_EXCEEDED`** | `backend/src/seguridad_security/security_middleware.js` | **L68–L79** | `500` peticiones / 15 min por IP (`RATE_LIMIT_MAX`) | Esperar la ventana indicada en la cabecera `RateLimit-Reset` o ajustar `RATE_LIMIT_MAX` en `.env`. |
| **`AUTH_RATE_LIMIT_EXCEEDED`** | `backend/src/seguridad_security/security_middleware.js` | **L85–L95** | `15` intentos / 15 min por IP (`AUTH_RATE_LIMIT_MAX`) | Protección anti-fuerza bruta en `/api/v1/auth/validate-credentials`. Esperar 15 minutos o reiniciar en pruebas locales. |
| **`SYNC_RATE_LIMIT_EXCEEDED`** | `backend/src/seguridad_security/security_middleware.js` | **L100–L110** | `20` sincronizaciones / 15 min por IP (`SYNC_RATE_LIMIT_MAX`) | Espaciar llamadas a `/api/v1/sync/*`. |

---

### 💥 Errores `HTTP 500` y `HTTP 503` — Servidor y Dependencias Externas

| HTTP / Código | Archivo Exacto | Líneas | Causa Exacta | Solución |
| :--- | :--- | :--- | :--- | :--- |
| **`503` (`AUTH_SERVICE_UNAVAILABLE`)** | `backend/src/seguridad_security/auth_middleware.js` (**L96–L101**) + `firebase_admin_service.js` (**L22–L41**) | L96–L101 | Se recibió un token Bearer, pero falta `backend/service_account_key.json` para que Firebase Admin SDK lo verifique. | Colocar la llave de servicio de Firebase en `backend/service_account_key.json` (nunca subirla a Git). |
| **`500` (`INTERNAL_ERROR`)** | `backend/src/middlewares_http/error_handler.js` (**L26–L44**), `data_routes.js` (**L95**, **L147**), `sync_routes.js` (**L80**, **L111**, **L154**) | Ver columna archivo | Excepción no controlada de Firestore o error procesando un libro Excel enviado desde el botón. | Revisar consola `[QUAS-ERROR]` / `[SYNC WORKBOOK ERROR]` y verificar credenciales Firebase. |

---

## 3. Catálogo de Errores del Frontend (Auth Firebase, Excel, Datos y Firestore)

### 3.1 Validación Local y Autenticación Firebase

| Origen / Código | Archivo Exacto y Líneas | Causa Exacta | Qué ve el Usuario |
| :--- | :--- | :--- | :--- |
| Validación de correo y contraseña | `frontend/src/autenticacion_auth/validators.js` (**L62–L108**) | Correo fuera de `@ab-inbev.com` / `@gmodelo.com.mx` o contraseña `< 8` chars / sin mayúscula / sin dígito / sin símbolo. | Mensaje inline rojo bajo el campo antes de tocar la red. |
| `auth/invalid-credential` / `auth/wrong-password` / `auth/user-not-found` | `frontend/src/autenticacion_auth/login_page.js` | El correo no está registrado en Firebase Auth o la contraseña no coincide. | Toast de error en español: *"Credenciales no autorizadas o inválidas"* / *"Contraseña incorrecta"*. |
| `auth/email-not-verified` | `frontend/src/autenticacion_auth/auth_service.js` y `login_page.js` | La cuenta aún no confirma el PIN numérico de 6 dígitos. | Se cierra la sesión no verificada y se despliega el panel inline de PIN. |
| `COOLDOWN_ACTIVE` / `HOURLY_RATE_LIMIT_EXCEEDED` | `functions/src/servicios_services/autenticacion_pin/pin_service.js` | Reenvío antes de 60 s o superación de 5 envíos/hora. | Contador de enfriamiento o aviso en español (`auth_pin_errors.js`). |
| `INVALID_PIN` / `MAX_ATTEMPTS_EXCEEDED` / `PIN_EXPIRED` | `pin_service.js` y `auth_pin_handlers.js` | PIN errado (5 intentos máx.) o expirado (15 min). | Error inline con intentos restantes sin mostrar cambio de contraseña hasta validar. |
| `auth/too-many-requests` | `login_page.js` (**L132**) y `auth_service.js` (**L181–L183**) | Firebase bloqueó temporalmente la cuenta por múltiples intentos fallidos. | *"Demasiados intentos consecutivos. Intenta más tarde"*. |
| `auth/email-already-in-use` | `frontend/src/autenticacion_auth/register_page.js` (**L140–L147**) | Ya existe una cuenta registrada con ese correo `@ab-inbev.com`. | *"Este correo ya se encuentra registrado en QUAS Lab"*. |
| `auth/weak-password` | `register_page.js` (**L142–L143**) | Contraseña rechazada por políticas de Firebase Auth. | *"La contraseña no cumple las políticas de seguridad"*. |
| `auth/network-request-failed` o error de `api-key` | `auth_service.js` (**L188–L192**) | Sin conexión a internet o variables `VITE_FIREBASE_*` incompletas en `frontend/.env`. | Alerta de red o fallback controlado según configuración del entorno. |

### 3.2 Datos, Excel, Firestore y Reglas de Seguridad

| Síntoma / Error | Archivo Exacto y Líneas | Causa Exacta | Solución |
| :--- | :--- | :--- | :--- |
| **`Error al leer Excel`** | `frontend/src/componentes_components/importador_excel/excel_import_modal.js` (**L74–L81**) | Archivo corrupto, extensión incompatible o libro protegido con contraseña. | Verificar que el libro sea `.xlsx` / `.xls` sin cifrado. |
| **Proceso detectado incorrectamente al subir Excel** | `excel_import_modal.js` (**L88**) → `excel_import_parser.js` (`detect_process_name`) | El nombre del archivo no contiene `ferment`, `madur`, `reposo`, `terminad`, `integrado`, `bbt` ni `gob`. | Mantener la nomenclatura oficial 2026 (`01... fermentación`, `02... maduracion`, `03... terminada`). |
| **`[CONSOLIDATOR] Error guardando dataset consolidado`** | `frontend/src/servicios_datos_services/data_consolidator.js` (**L73–L75**) | El usuario no está autenticado con `@ab-inbev.com` (`firestore.rules` devuelve `permission-denied`) o superó cuota de red. | Iniciar sesión con correo `@ab-inbev.com`; los datos locales permanecen seguros en IndexedDB. |
| **Falta captura manual tras refrescar** | `data_consolidator.js` (**L85–L99**, **L106–L150**) | Revisar que el documento `${proceso}_manual_entries` (dentro de `_consolidated_datasets`) se fusione vía `merge_consolidated_and_manual_records()` (ya sincronizado). | Verificar en Firestore `_consolidated_datasets/{proceso}_manual_entries` y el orden prioritario de fusión. |
| **`permission-denied` en Firestore** | `firestore.rules` | Regla de nube exige `request.auth != null` y correo terminado en `@ab-inbev.com`. | Autenticarse con cuenta corporativa autorizada o desplegar reglas con `firebase deploy --only firestore:rules`. |

---

## 4. Guía Rápida para el Siguiente Programador (Onboarding & Reglas de Oro)

### 4.1 Reglas de Negocio Inquebrantables (Verificar antes de cada Commit)
1. **Estándar `snake_case`:** Todo archivo nuevo, función, variable y propiedad interna debe escribirse en `snake_case`.
2. **Límite estricto ≤ 200 líneas por archivo:** Ningún `.js` ni `.vue` en `frontend/src`, `backend/src`, `frontend/tests` o `backend/tests` puede exceder 200 líneas. Si un módulo crece, extrae un helper con sufijo descriptivo (`*_template.js`, `*_helper.js`, `*_parser.js`).
3. **Cero `var` y cero abreviaturas crípticas:** Usar `const` / `let` y nombres semánticos claros (no `x`, `y`, `tmp`, `obj`).
4. **Comentarios bilingües obligatorios:** Encabezado JSDoc en cada archivo (conservando intacta la **Firma Digital del Ing. José Eduardo Ureño Flores**) con explicación en español + términos técnicos en inglés.
5. **Sincronización doble (Frontend + Backend + Nube):** Si cambias una regla de validación (por ejemplo, dominios de correo), actualízala simultáneamente en:
   - `frontend/src/autenticacion_auth/validators.js`
   - `backend/src/seguridad_security/request_validators.js`
   - `backend/src/seguridad_security/auth_middleware.js`
   - `firestore.rules`

### 4.2 ¿Dónde tocar para las tareas más comunes?

- **Agregar una nueva marca o especificación PTS:** `frontend/src/utilidades_utils/especificaciones_pts/` y `backend/src/servicios_services/calidad_quality/quality_service.js` (+ `TARGET_EMO_POR_MARCA` en `sync_routes.js`).
- **Agregar un nuevo endpoint REST seguro:** Crea el archivo en `backend/src/rutas_routes/`, conéctalo en `backend/src/app.js`, añade validadores en `backend/src/seguridad_security/request_validators.js` y cubre el caso con pruebas en `backend/tests/`.
- **Agregar una nueva gráfica o métrica SPC:** Motor de cálculo en `frontend/src/utilidades_utils/estadistica_spc/`, agregación en `frontend/src/paginas_pages/tablero_dashboard/home_data_computer.js` y render en `frontend/src/utilidades_utils/graficas_charts/`.

### 4.3 Comandos de Verificación Obligatorios antes de Desplegar

```bash
# 1. Pruebas unitarias Frontend (46 pruebas) y compilación Vite de producción
cd "Proyecto QUAS/frontend" && pnpm test && pnpm run build

# 2. Pruebas unitarias y ciberseguridad Backend (26 pruebas)
cd "../backend" && pnpm test

# 3. Auditoría automática de ataques HTTP (con el backend corriendo en :5050)
cd "../backend" && pnpm run security:audit

# 4. Verificar que NINGÚN archivo .js o .vue supere las 200 líneas
cd ".." && find frontend/src backend/src frontend/tests backend/tests \( -name '*.js' -o -name '*.vue' \) -exec wc -l {} + | awk '$1 > 200 && $2 != "total"'
```
