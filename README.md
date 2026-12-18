# Proyecto QUAS — Sistema de Control Estadístico y Aseguramiento de Calidad Cervecera

Plataforma web analítica de alta precisión para el Control Estadístico de Procesos (SPC), cálculo de capacidad ($C_p, C_{pk}, P_p, P_{pk}, C_{pm}$) y aseguramiento fisicoquímico en la industria cervecera. Calibrada para las operaciones de **Compañía Cervecera de Zacatecas — Planta Calera, Zacatecas** (Grupo Modelo — AB InBev).

- **Sitio en Producción (Firebase Hosting):** https://proyecto-quas.web.app
- **API Backend (Render Cloud · Node.js 22):** `https://quas-lab-backend.onrender.com/api/v1`

> **Contexto Académico y Presupuestal:** Desarrollado como proyecto de **Residencias Profesionales (Ingeniería en Sistemas Computacionales — Instituto Tecnológico de Zacatecas / TecNM)** con **$0 MXN de costo directo** para la planta, empleando exclusivamente tecnologías Open Source y capas gratuitas de Firebase, Render y Node.js.

---

## 🧭 Ruta de Lectura Rápida (Empieza Aquí / Onboarding)

Si es tu primera vez abriendo este repositorio, sigue este orden para dominar el sistema en menos de 10 minutos:

| Orden | Documento | Para qué sirve |
| :---: | :--- | :--- |
| **1** | [`README.md`](./README.md) *(este archivo)* | Contexto industrial (4 etapas incl. Mostos), reglas de negocio, instalación (`pnpm install`), pruebas y despliegue. |
| **2** | [`ARQUITECTURA_ARCHITECTURE.md`](./ARQUITECTURA_ARCHITECTURE.md) | Mapa bilingüe completo de carpetas (`backend/src/` y `frontend/src/`) y separación limpia por capas. |
| **3** | [`GUIA_DESARROLLADOR_ERRORES.md`](./GUIA_DESARROLLADOR_ERRORES.md) | Flujos extremo a extremo y catálogo exacto (archivo + línea) de cada error `HTTP 400/401/403/404/429/500/503` y Firebase Auth. |
| **4** | [`backend/.env.example`](./backend/.env.example) y [`frontend/.env.example`](./frontend/.env.example) | Plantillas comentadas de variables de entorno (copiar a `.env` antes de ejecutar localmente). |

---

## 👨‍💻 Propiedad Intelectual y Firma Digital

- **Creador y Desarrollador:** Ing. José Eduardo Ureño Flores
- **Sistema:** QUAS Lab — Control Estadístico y Calidad de Procesos Cerveceros
- **Sello Digital Blindado:** Distintivo persistente (`🔒 QUAS Lab · Desarrollado por Ing. José Eduardo Ureño Flores · © 2026`) protegido criptográficamente con **Hash SHA-256 irreversible** (sin claves en texto plano) y guardián **`MutationObserver`** en el DOM (`dom_author_seal.js`).
- **Verificación Automatizada:** Pruebas unitarias en `frontend/tests/digital_signature.test.js` y `frontend/tests/process_parity_and_seal.test.js`.

---

## 🏭 Contexto Industrial Cervecero (4 Etapas Completas — 100% en la Nube)

QUAS Lab consolida y audita las **cuatro etapas críticas** del laboratorio fisicoquímico en **Google Cloud Firestore** (almacenamiento columnar comprimido **GZIP v2**, cero archivos JSON/Excel locales en el repositorio, **52,511 registros** activos sincronizados desde OneDrive Web):

1. **Mostos (`#/mostos` · hoja `RESULTADOS`):**
   - Control de sala de cocimientos y llenados de tanques cilindrocónicos (**TCC**).
   - **5 indicadores fisicoquímicos oficiales** (sin `SG`): **pH**, **E.M.O. (°P)**, **Color**, **Fermentabilidad Real (`FR %`)** y **Atenuación Real (`RDF %`)**.
   - **Vista dual en vivo:** alterna entre **Por Llenados (TCC)** y **Por Coctos**, soporta tanques compuestos (ej. `7,22,127`), Box Plot exclusivo por **Líneas L1–L4** y por baterías de TCC, y drill-down interactivo por cocto.
   - **Sincronización automática desde OneDrive Web:** Office Script dedicado (`Script_OneDrive_Mostos_Resultados_QUAS.osts.ts`) → `POST /api/v1/sync/office-script` → Cloud Firestore GZIP v2.
2. **Fermentación (`#/fermentaciones` · `01. Analisis fisicoquimico de cerveza en fermentación 2026.xlsx`):**
   - Extracto Aparente (°P), E.M.O. (°P), Alcohol (% p/p y % v/v), pH, Color (°ASBC/EBC), RDF (%) y filtros operativos `SAP_OK` / `CORE_OK`.
3. **Maduración / Reposos (`#/reposos` · `02. Analisis fisicoquimico de cerveza en maduracion 2026.xlsx`):**
   - Estabilidad en tanques cilindrocónicos (TCC), monitoreos proyectados y liberación de proceso.
4. **Cerveza Terminada / Integrado (`#/integrado` · `BBT / GOB` · `03. Analisis fisicoquimico de cerveza terminada 2026.xlsx`):**
   - Liberación final en Tanques de Cerveza Brillante (`CO₂`, Turbiedad UH, Oxígeno ppb, Aire y lotes SAP).

---

## 📊 Capacidades Analíticas SPC y Experiencia de Usuario

- **Dashboard Ejecutivo SPC (`#/home`):** 5 píldoras de proceso (**Mostos**, **Fermentación**, **Reposos**, **Integrado (BBT)** y **Todos los Procesos**), 10 filtros combinables, **9 KPIs metrológicos** (`Media`, `Desv. Estándar s`, `Cp`, `Cpk`, `Pp`, `Ppk`, `Taguchi Cpm`, `% Conformidad` y `Estado SPC`) y panel reactivo Vue 3 con sugerencias operativas y 5 comparativos bivariables (`VS`).
- **12 Gráficas Estadísticas Interactivas (Chart.js + Zoom + Drag & Drop):** Tendencia & Carta Individual, Histograma + Curva Gaussiana, Dispersión por TCC/Tanques, Cartas de Control `X̄` y `S`, Probabilidad Normal (`Q-Q Plot`), Regresión Lineal, Matriz de Correlación de Pearson (limpia sin `SG` en Mostos), Comparativo por Marca (23 marcas Grupo Modelo calibradas), Variabilidad por Línea (`L1–L4`), Tabla de Estadística ISO & Capacidad y Diagrama de Dispersión.
- **Inspección Profunda (Drill-Down):** Modal a pantalla completa con panel lateral interactivo para explorar cada muestra/cocto, tabla paginada, detección de **Reglas de Nelson** y exportación de gráficas a PNG (`html2canvas`).
- **Integridad y Ergonomía:** Sanitizador físico anti-outliers (`value_sanitizer.js`), tabla maestra editable de límites **PTS** con recálculo instantáneo, encabezados fijos (**sticky**) en todas las tablas y conmutador **Modo Claro / Modo Oscuro**.

---

## ✅ Cumplimiento de Reglas de Negocio e Ingeniería

| Regla de Negocio / Ingeniería | Estado | Implementación Verificada |
| :--- | :---: | :--- |
| **Estándar `snake_case`** | ✅ | Archivos, funciones, variables y rutas en `snake_case`. |
| **Máximo 200 líneas por archivo** | ✅ | **239 / 239** archivos `.js` y `.vue` (`frontend/` y `backend/`) ≤ 200 líneas. |
| **Variables descriptivas (sin `var`, `x`, `y`)** | ✅ | Nombres semánticos estrictos y `0` declaraciones `var`. |
| **Código completamente comentado** | ✅ | Encabezados de propiedad intelectual, JSDoc 3 y comentarios descriptivos. |
| **Cero datos locales (100% Cloud)** | ✅ | Sin archivos JSON ni Excel de producción en el repo; todo reside en Cloud Firestore GZIP v2. |
| **Instalación con `pnpm install`** | ✅ | Compatible con `pnpm install` y `npm install` en Node.js v20+/v22. |
| **Identidad visual corporativa** | ✅ | Paleta Azul Rey (`#1A237E`/`#2563EB`), Amarillo (`#F59E0B`/`#FACC15`), Blanco y Modo Oscuro. |
| **Pruebas unitarias y de seguridad dedicadas** | ✅ | **136 / 136 pruebas PASS** (`99` Frontend + `37` Backend). |
| **Dominios corporativos `@ab-inbev.com` / `@gmodelo.com.mx`** | ✅ | Validación estricta (`@ab-inbev.com` o `@gmodelo.com.mx`) + contraseña mínimo 8 caracteres (1 mayúscula, 1 número, 1 símbolo) en Frontend, Backend y `firestore.rules`. |
| **Infraestructura Firebase + Render** | ✅ | Cloud Firestore, Firebase Auth, Firebase Hosting (`proyecto-quas.web.app`) y Render Cloud (`render.yaml`). |

---

## 🏛️ Arquitectura de Carpetas y Trazabilidad (Clean Architecture Bilingüe)

Separación estricta por capas y dominios (**Español principal + Inglés técnico en `snake_case`**):

- **Mapa de Arquitectura:** [`ARQUITECTURA_ARCHITECTURE.md`](./ARQUITECTURA_ARCHITECTURE.md)
- **Catálogo de Errores y Diagnóstico Línea por Línea (`HTTP 400/401/403/404/429/500/503` + Firebase Auth):** [`GUIA_DESARROLLADOR_ERRORES.md`](./GUIA_DESARROLLADOR_ERRORES.md)

- **Backend (`backend/src/`):** `configuracion_config/`, `seguridad_security/`, `middlewares_http/`, `rutas_routes/`, `servicios_services/` (`nube_firebase/`, `calidad_quality/`, `sincronizacion_onedrive/` incl. `mostos_sheet_extractor.js`), `utilidades_utils/` y `scripts_herramientas/`.
- **Frontend (`frontend/src/`):** `configuracion_config/`, `autenticacion_auth/`, `servicios_datos_services/` (incl. `data_mostos.js` y caché IndexedDB + chunks GZIP v2), `componentes_components/` (`interfaz_layout/`, `tablas_tables/` incl. `mostos_tcc_panel.js`, `filtros_filters/`, `importador_excel/` incl. `excel_mostos_parser.js`, `indicadores_kpi/`, `panel_vue/`), `paginas_pages/` (`tablero_dashboard/` incl. `home_mostos_controller.js` y `modal_analisis/`, `procesos_processes/` incl. `mostos_page.js`, `captura_datos_entry/`), `utilidades_utils/` (`nucleo_core/`, `seguridad_security/`, `estadistica_spc/`, `especificaciones_pts/` incl. `pts_catalog_mostos.js` y `value_sanitizer.js`, `graficas_charts/`), `estilos_styles/` y `activos_assets/`.

---

## 🛡️ Arquitectura de Ciberseguridad Defensiva (OWASP Top 10)

1. **Cabeceras HTTP Endurecidas (`Helmet` + `Permissions-Policy`):** `Content-Security-Policy` restrictiva, `Strict-Transport-Security` con `preload`, `X-Frame-Options: DENY`, `X-Content-Type-Options: nosniff`, `Referrer-Policy` y bloqueo de cámara/micrófono/geolocalización/pagos/USB; `X-Powered-By` deshabilitado.
2. **Sanitización Anti-Inyección:** Bloqueo automático (`HTTP 400`) contra **NoSQL Injection** (`$ne`, `$gt`, `$where`, claves con punto), **Prototype Pollution** (`__proto__`, `constructor`, `prototype`), **XSS** (`<script>`, `javascript:`) y **Path Traversal** (`../`).
3. **Protección Anti-Fuerza Bruta y Anti-DDoS (`express-rate-limit`):** Límite global de API, límite de sincronización (`20/15 min`) y límite estricto de autenticación (`15/15 min` → `HTTP 429`).
4. **Autenticación JWT Firebase + RBAC + Validadores de Esquema e IDs:** Verificación de Firebase ID Tokens (`auth_middleware.js`), control de acceso por roles (`role_guard_middleware.js`), validación de IDs de Firestore y módulos (`mostos`, `fermentaciones`, `reposos`, `integrado` en `request_validators.js`), clave de sincronización `x-quas-sync-key` y política CORS multi-origen con rechazo `HTTP 403`.
5. **Reglas de Seguridad en Nube (`firestore.rules`):** Restringen lectura y escritura exclusivamente a cuentas autenticadas con correo **`@ab-inbev.com`** o **`@gmodelo.com.mx`**.

---

## 🛠️ Stack Tecnológico y Dependencias Principales

- **Frontend:** Node.js, Vite 8 (`manualChunks`), Vue 3.5, Chart.js 4.5 (Box-Plot + Zoom), SheetJS (`xlsx`), `html2canvas`, Firebase Web SDK v12.
- **Backend:** Node.js 22 ESM, Express.js, Helmet, `cors`, `express-rate-limit`, Firebase Admin SDK (`firestore` + `auth` + `security-rules`).
- **Infraestructura Cloud:** Google Cloud Firestore (chunks binarios GZIP v2), Firebase Authentication, Firebase Hosting (`proyecto-quas.web.app`), Render Cloud (`render.yaml` / `backend/Dockerfile`) y OneDrive Web Office Scripts (`.osts.ts`).

---

## 📦 Instalación y Ejecución (`pnpm install`)

### Requisitos Previos
- **Node.js** v20.0.0+ (recomendado v22 LTS)
- **pnpm** v9+ (`corepack enable` o `npm install -g pnpm`)

### 1. Instalación de Dependencias
```bash
# Backend
cd "Proyecto QUAS/backend" && pnpm install

# Frontend
cd "../frontend" && pnpm install
```
*(También compatible con `npm install` si el equipo no cuenta con `pnpm` instalado.)*

### 2. Configuración de Variables de Entorno (`.env`)
```bash
# Copiar plantillas seguras antes de iniciar por primera vez
cp "Proyecto QUAS/backend/.env.example" "Proyecto QUAS/backend/.env"
cp "Proyecto QUAS/frontend/.env.example" "Proyecto QUAS/frontend/.env"
```
*(Completa tus llaves de Firebase Web SDK en `frontend/.env` y coloca `service_account_key.json` en `backend/` si habilitarás `REQUIRE_AUTH=true` o sincronización en nube.)*

### 3. Ejecución en Modo Desarrollo
```bash
# Terminal 1 — Servidor API REST (puerto 5050)
cd "backend" && pnpm run dev

# Terminal 2 — Cliente Web SPA (puerto 5173)
cd "frontend" && pnpm run dev

# Opcional — Emuladores Firebase (Auth, Firestore y Cloud Functions PIN)
cd "functions" && npm install && npm run serve
```

### 4. Pruebas Unitarias, Seguridad, Reglas y Cloud Functions
```bash
# Pruebas unitarias, sincronización OneDrive/Mostos y ciberseguridad Backend
cd "backend" && pnpm test

# Pruebas analíticas SPC, Mostos, paridad PTS, sello digital y flujos PIN Frontend
cd "frontend" && pnpm test

# Pruebas de Cloud Functions PIN (crypto, rate-limit, correo sin enlaces y handlers)
cd "functions" && npm run lint && npm test

# Verificación de reglas de Firestore en emulador local (auth_pins, users, datasets)
cd "functions" && npm run test:rules

# Suite ejecutable de simulación de ataques (con el backend encendido en :5050)
cd "backend" && pnpm run security:audit
```

### 5. Configuración Post-Implementación y Despliegue (Firebase Spark + Backend Express/Render Gratuito)
Debido a que la red corporativa bloquea `/__/auth/action` y Firebase Cloud Functions requiere plan Blaze, el envío y validación de **PINs numéricos de 6 dígitos (cero enlaces en correo)** opera directamente en tu backend Express (`backend/` en local `:5050` o Render `plan: free`), manteniendo Firebase en el plan **Spark gratuito** para Auth, Firestore, Reglas y Hosting:

1. **Configurar credenciales en `backend/` (y Render Env Vars):**
```bash
# Coloca `service_account_key.json` en `backend/` (o `FIREBASE_SERVICE_ACCOUNT_JSON` en Render)
# y completa SMTP_HOST, SMTP_PORT, SMTP_SECURE, SMTP_USER, SMTP_PASS, MAIL_FROM (o RESEND_API_KEY) en backend/.env
# (En local con `npm run dev`, backend también lee `functions/.env` automáticamente como respaldo).
```
2. **Desplegar directamente desde tu PC (sin subir a GitHub) con Vercel Hobby gratuito + Firebase Spark:**
```bash
# 1) Sube backend/ a Vercel (pide `vercel login` solo la primera vez), carga variables y actualiza frontend/.env:
npm run deploy:backend

# 2) Todo en un comando (backend en Vercel + compilación Vite + firestore:rules y hosting):
npm run deploy:direct
```
3. **O compilar únicamente frontend y desplegar Reglas + Hosting (plan Spark gratuito):**
```bash
npm run build
firebase deploy --only firestore:rules,hosting --project proyecto-quas
```
*(Opcional: si usas Render conectado a Git, revisa `render.yaml`; o si actualizas `proyecto-quas` al plan Blaze, activa `VITE_PIN_PROVIDER=functions` y ejecuta `firebase functions:artifacts:setpolicy` + `firebase deploy --only functions`).*

---

## 🗺️ Mapa de Vistas Activas y Módulos Listos para Fase 2

| Ruta SPA | Estado | Descripción |
| :--- | :---: | :--- |
| `#/login` | ✅ Activa | Pantalla dividida estilo MAZ-HUB (`@ab-inbev.com` / `@gmodelo.com.mx`), registro deslizable, panel inline de PIN de verificación y recuperación secuencial en 3 pasos por PIN. |
| `#/home` | ✅ Activa | Dashboard Ejecutivo SPC (5 píldoras incl. **Mostos**, 9 KPIs, 12 gráficas Chart.js, Llenados TCC ↔ Coctos, Reglas Nelson y Tabla PTS editable). |
| `#/mostos` | ✅ Activa | Tabla analítica semaforizada de **Mostos** (pH, E.M.O., Color, FR, RDF — sin SG), encabezados fijos *sticky*, filtros de marca/TCC/línea y sincronización OneDrive Web. |
| `#/fermentaciones`, `#/reposos`, `#/integrado` | ✅ Activas | Tablas analíticas semaforizadas con encabezados fijos *sticky*, orden cronológico descendente y filtros `SAP_OK` / `CORE_OK`. |
| `#/captura` | ⏳ Implementada (Oculta) | Captura manual en caliente con cálculo estequiométrico en vivo; lista para activarse en Fase 2 sin alterar el flujo actual de Excel/OneDrive. |
| `#/register` | ✅ Activa | Vista dividida iniciada en modo Registro de Colaborador (`@ab-inbev.com` / `@gmodelo.com.mx`) con validación post-registro mediante OTP 3-3 de 6 dígitos (sin roles). |
