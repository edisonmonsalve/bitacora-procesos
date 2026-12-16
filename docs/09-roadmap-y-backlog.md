# 09 — Roadmap y backlog

**Proyecto:** Bitácora Procesos — Analítica y Trazabilidad
**Horizonte:** 12 meses
**Versión actual:** 1.0.0 (MVP offline)

---

## 1. Visión de evolución

```
Fase 0  Descubrimiento y documentación        [completada]
Fase 1  MVP offline: análisis + trazabilidad  [completada]
Fase 2  Piloto con 2 áreas y medición         [siguiente · 8–12 semanas]
Fase 3  Multiusuario + backend + auth         [4–6 meses]
Fase 4  Integraciones y automatización        [6–9 meses]
Fase 5  Analítica avanzada                    [9–12 meses]
```

---

## 2. Fase 0 — Descubrimiento y documentación

**Objetivo:** entender el dato y definir cómo se decide.

Entregables:
- Perfilado del dataset local.
- Diccionario de datos.
- Metodología de clasificación y priorización.
- Arquitectura y modelo de trazabilidad.
- Plan de pruebas y manual.

Criterio de salida: documentación revisada por Sistemas y Datos.

---

## 3. Fase 1 — MVP offline

**Estado:** completada (app, datos, pruebas y documentación entregados).

**Objetivo:** que el análisis se convierta en decisiones trazables sin depender de infraestructura.

Alcance:
- Pipeline Python reproducible (`build_data.py` + `verify_data.py`).
- App offline con panel, explorador, procesos, priorización, personas y calidad.
- Trazabilidad con CRUD, estados, historial y respaldo JSON.
- Vínculo bidireccional proceso ↔ iniciativa y tipografía local Archivo/Inter.
- Pruebas y manual.

Criterio de salida:
- 8 oportunidades cargadas y revisadas.
- 3 dueños de proceso validan sus fichas.
- Respaldo JSON generado.
- UAT básica aprobada.

---

## 4. Fase 2 — Piloto

**Objetivo:** validar que las estimaciones y el flujo de trabajo sirven en la realidad.

Duración: 8–12 semanas.

Actividades:
1. Elegir 2 áreas (una administrativa y una operativa).
2. Seleccionar 3–5 procesos por área.
3. Entrevistar dueños y ejecutores.
4. Medir tiempo real de una muestra (antes).
5. Implementar 1–2 quick wins.
6. Medir después (4 semanas).
7. Ajustar reglas, % de ahorro y esfuerzos.
8. Documentar lecciones aprendidas.

KPIs:
- Horas reales liberadas vs. estimadas.
- % de iniciativas con dueño y KPI.
- Tiempo de levantamiento por proceso.
- Satisfacción del dueño (1–5).

Criterio de salida:
- Al menos 1 quick win medido.
- Desviación de ahorro ≤ 30%.
- Manual actualizado con aprendizajes.

---

## 5. Fase 3 — Multiusuario

**Objetivo:** pasar de un archivo local a una plataforma corporativa.

Arquitectura propuesta:
- Backend: Node.js (NestJS/Express) o .NET 8.
- Base de datos: PostgreSQL o SQL Server.
- Autenticación: Azure AD / LDAP / OAuth2.
- Roles: analista, dueño, sponsor, admin, auditor.
- API REST/JSON.
- Auditoría central inmutable.
- Despliegue en intranet o nube corporativa.

Cambios en la app:
- `storage.js` → `api.js`.
- Sincronización y bloqueo optimista.
- Adjuntos (opcional).
- Notificaciones por correo/Teams.
- Búsqueda global.

Criterio de salida:
- 10+ usuarios activos.
- Historial centralizado.
- Respaldos automáticos.
- SSO funcionando.

---

## 6. Fase 4 — Integraciones

**Objetivo:** reducir la captura manual y conectar el dato con los sistemas.

Ideas:
- Ingesta automática de la bitácora (API/DB del formulario).
- Conexión con sistemas internos (ERP, gestor documental, correo) vía API/SFTP.
- Power Automate para notificaciones y aprobaciones.
- Power Query/Power BI para reportes ejecutivos.
- Webhooks para cambios de estado.
- Integración con Jira/Azure DevOps para el plan de desarrollo.

Criterio de salida:
- Al menos una fuente integrada automáticamente.
- Actualización diaria/semanal sin intervención manual.

---

## 7. Fase 5 — Analítica avanzada

**Objetivo:** pasar de la descriptiva a la predicción y optimización.

Ideas:
- Process mining con event logs.
- NLP para agrupar descripciones y detectar procesos.
- Modelos de esfuerzo/impacto con datos históricos.
- Simulación de capacidad y ahorro.
- Detección de anomalías en tiempos.
- Dashboards ejecutivos con metas.

Criterio de salida:
- Un modelo validado con datos reales.
- Uso mensual por parte de gerencia.

---

## 8. Backlog priorizado

| # | Historia / mejora | Valor | Esfuerzo | Fase | Prioridad |
|---:|---|---|---|---|---|
| 1 | Pipeline de datos reproducible | Alto | Medio | 1 | Must |
| 2 | Panel y explorador | Alto | Medio | 1 | Must |
| 3 | Procesos y priorización | Alto | Medio | 1 | Must |
| 4 | Trazabilidad + historial | Alto | Alto | 1 | Must |
| 5 | Export/import JSON | Alto | Bajo | 1 | Must |
| 6 | Modo privacidad | Medio | Bajo | 1 | Should |
| 7 | Pruebas unitarias | Medio | Bajo | 1 | Should |
| 8 | Búsqueda global | Medio | Bajo | 2 | Could |
| 9 | Notificaciones de vencimiento | Alto | Medio | 2 | Should |
| 10 | Plantillas de levantamiento | Medio | Bajo | 2 | Should |
| 11 | Adjuntos de evidencia | Medio | Medio | 3 | Could |
| 12 | Roles y permisos | Alto | Alto | 3 | Must (fase 3) |
| 13 | API + base de datos | Alto | Alto | 3 | Must (fase 3) |
| 14 | SSO | Alto | Medio | 3 | Should |
| 15 | Ingesta automática | Alto | Alto | 4 | Should |
| 16 | Integración Jira/Azure DevOps | Medio | Medio | 4 | Could |
| 17 | Power BI ejecutivo | Medio | Medio | 4 | Could |
| 18 | NLP de descripciones | Medio | Alto | 5 | Could |
| 19 | Simulación de capacidad | Medio | Alto | 5 | Could |
| 20 | App móvil | Bajo | Alto | 5 | Won’t |

---

## 9. Roles y responsabilidades

| Rol | Responsabilidad |
|---|---|
| **Product owner** | Prioriza el portafolio y aprueba alcance. |
| **Analista de datos** | Pipeline, calidad, métricas y reglas. |
| **Ingeniero de software** | Arquitectura, desarrollo, pruebas técnicas. |
| **Dueño de proceso** | Valida el proceso, KPI y ahorro. |
| **Líder de área** | Asigna personas y facilita el levantamiento. |
| **Sponsor** | Aprueba inversión y elimina bloqueos. |
| **Auditoría/Control** | Revisa historial y gobierno del dato. |

---

## 10. KPIs del proyecto

| KPI | Meta 3 meses | Meta 12 meses |
|---|---|---|
| Iniciativas registradas | ≥ 10 | ≥ 40 |
| Iniciativas con dueño y KPI | ≥ 70% | ≥ 90% |
| Horas/mes priorizadas | ≥ 300 | ≥ 1.000 |
| Quick wins implementados | ≥ 1 | ≥ 8 |
| Ahorro real medido | ≥ 1 caso | ≥ 10 casos |
| Desviación ahorro real vs. estimado | — | ≤ 30% |
| Usuarios activos | 3 | 15+ |
| Satisfacción de dueños | ≥ 4/5 | ≥ 4,5/5 |

---

## 11. Riesgos del roadmap

| Riesgo | Mitigación |
|---|---|
| Baja adopción de dueños | Involucrarlos desde el diseño; fichas simples; reuniones cortas. |
| Datos de mala calidad | Reglas de captura, validación y muestreo. |
| Prometer ahorros no medidos | Etiquetar como “estimado”; medir antes/después. |
| Complejidad del backend | Empezar con MVP y autenticación corporativa. |
| Dependencia de TI | Priorizar quick wins con herramientas disponibles. |
| Cambio de prioridades | Portafolio mensual y criterios transparentes. |
| Privacidad | Sin cédula, modo privacidad, acceso controlado. |

---

## 12. Deuda técnica conocida (MVP)

- `localStorage` no es multiusuario.
- No hay autenticación ni roles.
- El pipeline depende de la estructura del `.xlsx`.
- La clasificación es heurística.
- No hay adjuntos ni notificaciones.
- Los gráficos son propios (sin librería), lo que limita tipos avanzados.
- Las pruebas son en navegador, no automatizadas en CI.

Estas deudas están priorizadas en las fases 2–3.

---

## 13. Próximos pasos inmediatos

1. Revisar la documentación con Sistemas y Datos.
2. Abrir la app y validar los KPIs contra la metadata generada (`meta.json`).
3. Cargar las 8 oportunidades sugeridas.
4. Asignar dueño y analista a cada una.
5. Agendar entrevistas con las 5 áreas de mayor ahorro.
6. Medir un quick win y registrar el resultado.
7. Exportar el primer respaldo JSON.
