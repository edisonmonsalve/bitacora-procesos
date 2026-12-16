# 05 — Arquitectura

**Proyecto:** Bitácora Procesos — Analítica y Trazabilidad
**Estilo:** Aplicación web estática, offline-first, de una sola página (SPA) sin backend.
**Versión:** 1.0.0

---

## 1. Contexto

```mermaid
flowchart LR
    A[Bitacora Procesos.xlsx] -->|Pipeline Python| B[registros.js / meta.js]
    B --> C[Aplicación web offline]
    C --> D[Panel / Explorador / Procesos]
    C --> E[Priorización]
    C --> F[Trazabilidad localStorage]
    F --> G[Exportación JSON/CSV]
    G --> H[Respaldo / otro equipo]
```

**Actores:** analista de datos, ingeniero de Sistemas, dueño de proceso, líder de área, gerencia.

**Restricciones del entorno:**
- El pipeline se ejecuta en un equipo de análisis con Python 3.11+ (`pandas`, `openpyxl`) y Node.js para pruebas; la aplicación final no los requiere.
- Se requiere abrir la aplicación con doble clic (`file://`), sin servidor.
- Los navegadores bloquean `fetch()` y módulos ES sobre `file://`; por eso se usan scripts clásicos y datos embebidos como JavaScript.
- El volumen es moderado para un navegador moderno; el dataset se procesa localmente en el cliente.

---

## 2. Contenedores

| Contenedor | Tecnología | Responsabilidad |
|---|---|---|
| **Pipeline de datos** | Python 3.11+ (pandas, openpyxl) | Leer `.xlsx`, limpiar, normalizar, generar `registros.js` y `meta.js/json`. |
| **Aplicación web** | HTML5 + CSS3 + JavaScript (ES2020, scripts clásicos) | Análisis, visualización, priorización y trazabilidad. |
| **Tipografía** | Archivo (títulos) e Inter (texto), WOFF2 locales | Identidad visual consistente sin CDN ni conexión. |
| **Persistencia local** | `localStorage` | Iniciativas, ajustes de pesos, modo privacidad y usuario. |
| **Respaldo** | JSON / CSV | Importación/exportación JSON; exportación CSV para Excel. |
| **Pruebas** | `tests.html` + `verify_data.py` + `smoke_test.js` | Pruebas en navegador, verificación de integridad y smoke test de analítica. |
| **Documentación** | Markdown | Gobierno, metodología, operación y evolución. |

---

## 3. Componentes de la aplicación

```mermaid
flowchart TD
    IDX[index.html] --> APP[app.js]
    APP --> ROUTER[Router hash]
    APP --> STATE[Estado global]
    APP --> VIEWS[views-*.js]
    VIEWS --> UI[components.js]
    VIEWS --> CHARTS[charts.js]
    VIEWS --> ANALYTICS[analytics.js]
    ANALYTICS --> DATA[registros.js]
    ANALYTICS --> CONFIG[config.js]
    VIEWS --> STORAGE[storage.js]
    STORAGE --> LS[(localStorage)]
    UI --> UTILS[utils.js]
    CHARTS --> UTILS
```

| Archivo | Responsabilidad | Depende de |
|---|---|---|
| `config.js` | Constantes, categorías, reglas, supuestos, esfuerzos, textos. | — |
| `utils.js` | Formato de números/fechas, escape HTML, CSV, descarga, debounce, IDs. | — |
| `analytics.js` | Enriquecimiento, clasificación, agregaciones, procesos, priorización, calidad. | `config`, `utils` |
| `storage.js` | Carga/guarda iniciativas, ajustes, historial, import/export, migraciones. | `utils` |
| `charts.js` | Barras, dona, línea y dispersión con SVG/CSS. | `utils` |
| `components.js` | KPI cards, badges, tablas, modales, toasts, drawer, empty states. | `utils` |
| `views-core.js` | Helpers compartidos, fichas, formularios y datos semilla. | `components`, `storage` |
| `views-dashboard.js`, `views-explorer.js`, `views-processes.js`, `views-prioritization.js`, `views-traceability.js`, `views-people.js`, `views-quality.js`, `views-docs.js` | Render de cada módulo. | `views-core`, `analytics`, `storage`, `charts` |
| `app.js` | Arranque, router, navegación, estado global, eventos. | todos |

---

## 4. Flujo de datos

### 4.1 Pipeline

```mermaid
flowchart LR
    X[XLSX] --> P[pandas.read_excel]
    P --> C[Limpiar textos / fechas / horas]
    C --> N[Normalizar áreas/tipos/acciones]
    N --> D[Canonizar personas por cédula]
    D --> O[Generar registros.js]
    D --> M[Generar meta.js/json]
    O --> V[Verificar integridad]
    M --> V
```

**Decisiones del pipeline:**
- No se usa la columna `Duracion(min)` para calcular horas; se usa `Hora final − Hora inicio` porque es la fuente que define la metodología de análisis.
- La cédula se usa solo para canonizar personas y **no se escribe** en `registros.js`.
- Los textos se limitan a 4.000 caracteres para controlar el tamaño; se conserva el detalle completo en el `.xlsx` fuente.
- Las áreas desconocidas no se descartan: se conservan limpias y se registran en `areasNoMapeadas` para revisión.

### 4.2 Arranque de la app

1. `index.html` carga `data/registros.js` y `data/meta.js`.
2. `app.js` muestra un overlay de carga.
3. `analytics.init()` enriquece todos los registros:
   - clasifica,
   - calcula claves de tarea,
   - agrega por área, tipo, acción, subproceso, mes, persona y proceso,
   - calcula calidad.
4. `storage.load()` recupera iniciativas y ajustes.
5. El router renderiza la vista según el hash (`#/dashboard` por defecto).
6. Se oculta el overlay.

---

## 5. Estado y navegación

- **Ruta:** hash (`#/dashboard`, `#/explorador`, `#/procesos`, `#/priorizacion`, `#/trazabilidad`, `#/personas`, `#/calidad`, `#/documentacion`).
- **Estado global:** filtros de cada vista, página, orden, pesos de priorización, modo privacidad, usuario.
- **Persistencia:** solo se guardan ajustes e iniciativas; los filtros son efímeros.
- **Render:** cada vista devuelve HTML y luego se enlazan eventos. Se usa delegación de eventos para tablas largas.
- **Modales:** `<dialog>` nativo con cierre por `Esc` y botón.
- **Drawer:** panel lateral para detalle de iniciativa/proceso.

---

## 6. Persistencia

### 6.1 LocalStorage

Clave: `bitacora_traceability_v1`

```json
{
  "version": 1,
  "guardadoEn": "2026-12-10T10:00:00",
  "settings": {
    "usuario": "Analista",
    "modoPrivacidad": false,
    "pesos": { "impacto": 65, "esfuerzo": 35 }
  },
  "iniciativas": []
}
```

- Se guarda después de cada cambio.
- Si el esquema cambia, `storage.migrate()` aplica migraciones.
- Si `localStorage` no está disponible (modo privado extremo), se muestra un aviso y se trabaja en memoria; se recomienda exportar.

### 6.2 Exportación/importación

- **JSON:** incluye versión, fecha, ajustes e iniciativas. Se valida antes de importar.
- **CSV:** una fila por iniciativa; se neutralizan fórmulas.
- **Importación:** reemplaza el estado actual tras confirmación; se recomienda exportar antes.
- **Tamaño:** las iniciativas son pocas (decenas/cientos), no el total de registros; `localStorage` es suficiente.

---

## 7. Análisis en el navegador

- **Complejidad:** O(n) para enriquecer y agregar; O(n log n) para ordenar tareas repetitivas.
- **Memoria:** un objeto por registro; aceptable en equipos de oficina.
- **Optimización:**
  - una sola pasada de enriquecimiento;
  - agregaciones con `Map`;
  - memoización de procesos y prioridades;
  - paginación de tablas;
  - `debounce` en búsqueda;
  - render de gráficos con SVG/CSS, sin librerías.
- **Medición:** la app muestra el tiempo de carga en consola (`performance.now()`), solo para diagnóstico.

### 7.1 Tipografía y estilos

- **Archivo** para títulos, marca y cifras destacadas; **Inter** para texto, controles y tablas.
- Los archivos WOFF2 viven en `app/assets/fonts/` (subsets latin y latin-ext) y se declaran con `@font-face` en `app.css`.
- No se usan Google Fonts ni CDN: la aplicación conserva el doble clic y el funcionamiento sin red.
- Las licencias OFL de ambas familias se incluyen junto a las fuentes.
- Variables CSS: `--font-display` y `--font-body`, con respaldo a Segoe UI / system-ui si una fuente no carga.

---

## 8. Seguridad

| Riesgo | Mitigación |
|---|---|
| XSS por textos de la bitácora | `escapeHtml()` en todo texto interpolado; preferir `textContent` cuando sea posible. |
| CSV injection | Se prefija `'` a celdas que inician con `=`, `+`, `-`, `@`, tab o CR. |
| Datos personales y del negocio | Sin cédula; dataset generado y mapa real de áreas fuera del repositorio público; modo privacidad; sin envío a red. |
| Pérdida de datos | Exportación JSON; aviso de respaldo; no se borra sin confirmación. |
| Importación maliciosa | Validación de esquema, límites de tamaño y campos permitidos. |
| Dependencias | Cero dependencias externas; no hay CDN ni paquetes. |

---

## 9. Accesibilidad

- HTML semántico (`nav`, `main`, `section`, `table`, `dialog`).
- Etiquetas `<label>` asociadas a inputs.
- Foco visible y orden lógico.
- Contraste mínimo AA.
- `aria-current="page"` en navegación.
- Gráficos con `role="img"` y `aria-label`; los datos también están en tablas.
- Tablas con `scope="col"` y caption.
- Navegación por teclado; `Esc` cierra modales/drawer.
- No se depende solo del color: los badges incluyen texto.

---

## 10. Compatibilidad

| Navegador | Versión mínima | Estado |
|---|---|---|
| Chrome / Edge | 100+ | Soportado. |
| Firefox | 100+ | Soportado. |
| Safari | 15+ | Probable; no validado en Windows. |
| Internet Explorer | — | No soportado. |

---

## 11. Estructura de carpetas

```
bitacora-procesos/
├── .gitignore                   # Excluye datos generados, Excel (salvo la plantilla), mapa real de áreas y respaldos
├── app/
│   ├── index.html
│   ├── data/                    # Generado localmente (ignorado por Git)
│   │   ├── registros.js
│   │   ├── meta.js
│   │   └── meta.json
│   ├── assets/
│   │   ├── css/
│   │   │   ├── app.css
│   │   │   └── views.css
│   │   ├── fonts/
│   │   │   ├── archivo-latin.woff2
│   │   │   ├── archivo-latin-ext.woff2
│   │   │   ├── inter-latin.woff2
│   │   │   ├── inter-latin-ext.woff2
│   │   │   └── OFL-*.txt
│   │   └── js/*.js
│   └── tests/
│       ├── tests.html
│       └── tests.js
├── docs/
│   ├── 01-vision-y-alcance.md
│   ├── ...
│   ├── plantilla-bitacora-ejemplo.xlsx
│   └── adr/*.md
├── scripts/
│   ├── build_data.py
│   ├── verify_data.py
│   ├── smoke_test.js
│   ├── requirements.txt
│   └── area-map.example.json   # Mapa ficticio (area-map.json real es local e ignorado)
└── README.md
```

---

## 12. Decisiones de arquitectura (ADR)

| ADR | Decisión | Motivo |
|---|---|---|
| [ADR-001](adr/ADR-001-spa-offline.md) | SPA estática offline con scripts clásicos. | `file://` bloquea módulos ES y `fetch`. |
| [ADR-002](adr/ADR-002-datos-embebidos.md) | Datos como `window.BITACORA_*`. | Evita CORS y permite doble clic. |
| [ADR-003](adr/ADR-003-localstorage-trazabilidad.md) | `localStorage` + exportación JSON. | Sin backend; respaldo manual. |
| [ADR-004](adr/ADR-004-clasificacion-heuristica.md) | Reglas heurísticas configurables. | Transparencia y validación humana. |

---

## 13. Evolución

### Fase 3 — Multiusuario
- Backend (Node/.NET) + PostgreSQL/SQL Server.
- Autenticación y roles (analista, dueño, sponsor, admin).
- API REST/JSON; la app cambia `storage.js` por `api.js`.
- Auditoría central inmutable.

### Fase 4 — Integraciones
- Ingesta automática desde el formulario de bitácora (API/DB).
- Conexión con sistemas internos (ERP, gestor documental, correo) vía API/SFTP.
- Power Automate/Power Query para reportes.
- Notificaciones de vencimientos y cambios.

### Fase 5 — Analítica avanzada
- Process mining (event logs).
- NLP para agrupar descripciones.
- Simulación de capacidad y ahorro.
- Dashboards ejecutivos y metas.

---

## 14. Riesgos técnicos

| Riesgo | Impacto | Mitigación |
|---|---|---|
| Archivo de origen cambia de estructura | Alto | Validar encabezados y fallar con mensaje claro. |
| Navegador sin `localStorage` | Medio | Modo memoria + aviso + exportar. |
| Dataset demasiado grande | Medio | Paginación, límite de detalle, futuro backend. |
| Corrupción de datos locales | Alto | Exportación periódica; validación al importar. |
| Reglas desactualizadas | Medio | Revisión trimestral y override en iniciativas. |
