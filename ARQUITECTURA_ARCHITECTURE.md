# Arquitectura de Software / Software Architecture — Proyecto QUAS Lab

> **Convención Bilingüe / Bilingual Convention:** Español principal (contexto industrial cervecero y legibilidad del equipo de laboratorio) acompañado del término técnico en inglés estándar de ingeniería de software, 100% en `snake_case` y límite estricto ≤ 200 líneas por archivo `.js`.
> **Autor / Author:** Ing. José Eduardo Ureño Flores

---

## 1. Arquitectura Backend (`backend/src/`) — Capas Limpias / Clean Layers

```text
backend/src/
├── server.js                              # Punto de arranque HTTP / HTTP server bootstrap
├── app.js                                 # Ensamble de Express y middlewares / Express app assembly
├── configuracion_config/                  # Variables de entorno / Environment configuration
│   └── environment_config.js
├── seguridad_security/                    # Ciberseguridad OWASP, JWT, RBAC y Validadores / Security & Auth
│   ├── index.js                           # Barrel export unificado de middlewares / Security barrel export
│   ├── auth_middleware.js                 # Verificación Firebase JWT y x-quas-sync-key
│   ├── cors_middleware.js                 # Lista blanca CORS multi-origen (403)
│   ├── request_validators.js              # Validación @ab-inbev.com, contraseñas e IDs Firestore
│   ├── role_guard_middleware.js           # Control de acceso por roles (RBAC)
│   └── security_middleware.js             # Helmet CSP/HSTS/DENY, Permissions-Policy, Rate-Limit, Anti-NoSQL/XSS
├── middlewares_http/                      # Registro de tráfico y errores / Logging & Error handling
│   ├── error_handler.js
│   └── logger_middleware.js
├── rutas_routes/                          # Controladores de rutas REST API v1 / REST route handlers
│   ├── auth_security_routes.js            # /api/v1/auth/* (validación corporativa + sesión)
│   ├── data_routes.js                     # /api/v1/data/* (lectura y escritura Firestore)
│   ├── health_routes.js                   # /api/v1/health (telemetría y salud)
│   └── sync_routes.js                     # /api/v1/sync/* (Botón Excel: Office Script / VBA)
├── servicios_services/                    # Lógica de negocio e integraciones / Business services
│   ├── nube_firebase/                     # Firebase Admin SDK (Firestore + Auth)
│   ├── calidad_quality/                   # Fórmulas SPC y capacidad de proceso en servidor
│   └── sincronizacion_onedrive/           # Pipeline Botón Excel (Office Script / VBA) → Firestore (chunks GZIP)
├── utilidades_utils/                      # Criptografía SHA-256 y firma digital / Crypto & signature
└── scripts_herramientas/                  # Herramientas CLI de carga, consolidación y pentesting
```

---

## 2. Arquitectura Frontend (`frontend/src/`) — Módulos por Dominio / Feature Modules

```text
frontend/src/
├── main.js                                # Arranque SPA / SPA entrypoint
├── configuracion_config/                  # Firebase SDK (Auth, Firestore, Functions) y API base
├── autenticacion_auth/                    # Login, Registro OTP, Panel PIN inline y Recuperación 3 pasos
├── servicios_datos_services/              # Caché IndexedDB, Chunks Cloud Firestore GZIP v2 (incl. data_mostos.js) y Alias
├── activos_assets/                        # Recursos gráficos y datasets base / Static assets
├── estilos_styles/                        # Hojas CSS modulares (Azul Rey, Amarillo, Blanco + Modo Oscuro)
├── componentes_components/                # Componentes UI reutilizables por dominio
│   ├── interfaz_layout/                   # Navbar, Sidebar, Category Sidebar, Toast y Spinner
│   ├── tablas_tables/                     # Tabla dinámica, celdas semaforizadas, paginación y tabla PTS
│   ├── filtros_filters/                   # Barra de filtros avanzados, SAP/CORE y badges
│   ├── importador_excel/                  # Parser, comparador, mapeador de columnas y uploader Excel
│   ├── indicadores_kpi/                   # Cinta KPI, tarjetas descriptivas/capacidad y modal Nelson
│   └── panel_vue/                         # Micro-componentes reactivos Vue 3 (diagnóstico interactivo)
├── paginas_pages/                         # Vistas de aplicación agrupadas por funcionalidad
│   ├── tablero_dashboard/                 # Dashboard Ejecutivo SPC (/home)
│   │   ├── modal_analisis/                # Ventana modal Fullscreen y sus 5 tablas metrológicas
│   │   └── plantillas_templates/          # Plantillas HTML estructurales del tablero
│   ├── procesos_processes/                # Mostos, Fermentaciones, Reposos e Integrado (BBT)
│   └── captura_datos_entry/               # Captura manual en caliente (#/captura)
└── utilidades_utils/                      # Motores matemáticos, gráficos y seguridad
    ├── nucleo_core/                       # Enrutador SPA, App Shell y formateadores
    ├── seguridad_security/                # Firma digital SHA-256 y guardián DOM
    ├── estadistica_spc/                   # Media, desviación, Cp/Cpk/Pp/Ppk/Cpm, Gauss y Reglas Nelson
    ├── especificaciones_pts/              # Catálogos PTS (4 etapas incl. Mostos), sanitizador anti-outliers y semaforización WCAG
    └── graficas_charts/                   # Motor Chart.js: Tendencia, X̄-S, Histograma, Box-Plot y Navegador
```

---

## 3. Cloud Functions v2 (`functions/src/`) — Autenticación PIN sin Enlaces

```text
functions/src/
├── index.js                               # Opciones globales (minInstances: 0) + 5 Callables + Trigger
├── configuracion_config/                  # Constantes PIN (15 min), Reset Token (10 min) y límites
├── servicios_services/
│   ├── nube_firebase/                     # Firebase Admin Auth & Firestore lazy singleton
│   ├── correo_mail/                       # Plantillas sin enlaces + SMTP dinámico (nodemailer) / Resend
│   └── autenticacion_pin/                 # Transacciones PIN/token, handlers Callable y sync de claims
└── utilidades_utils/                      # crypto.randomInt, HMAC-SHA256 con sal y timingSafeEqual
```

---

## 4. Reglas de Ingeniería Aplicadas / Applied Engineering Standards

1. **Principio de Responsabilidad Única (SRP):** Cada carpeta y cada archivo atiende una única responsabilidad clara.
2. **Límite Estricto ≤ 200 líneas:** El 100% de los archivos `.js` y `.vue` (`239/239`) en `src/` y `tests/` cumple ≤ 200 líneas.
3. **Estándar `snake_case` + Bilingüe:** Carpetas bilingües (`español_english`), identificadores descriptivos sin `var`, `x` ni `y`, y comentarios JSDoc 3.
4. **Cero acoplamiento circular:** Los servicios no dependen de las vistas; las pruebas (`136/136`) validan directamente cada capa.

---

## 🧭 Navegación de Documentación
- 📘 **Inicio e Instalación:** [`README.md`](./README.md)
- 🚨 **Catálogo de Errores y Trazabilidad Línea por Línea:** [`GUIA_DESARROLLADOR_ERRORES.md`](./GUIA_DESARROLLADOR_ERRORES.md)
