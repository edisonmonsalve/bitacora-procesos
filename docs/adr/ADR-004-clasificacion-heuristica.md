# ADR-004 — Clasificación heurística configurable con validación humana

**Estado:** Aceptada
**Fecha:** 2026-12-10
**Contexto:** El campo `Detalle` es texto libre. No existe un catálogo de procesos ni un ID de proceso en la bitácora.

## Decisión

Clasificar cada registro con una lista ordenada de reglas de palabras clave (regex sobre texto normalizado), con categoría, potencial y % de ahorro base. Si ninguna regla coincide, aplicar un fallback por acción/tipo. La clasificación es **heurística** y el analista puede cambiarla en la iniciativa; el cambio queda en el historial.

## Motivos

- Es transparente y auditable: se puede explicar por qué un registro quedó en una categoría.
- No requiere modelos ni dependencias.
- Permite ajustar reglas sin reentrenar nada.
- El enfoque es consistente con la forma en que se ha analizado la bitácora manualmente.

## Consecuencias

- **Positivas:** simple, rápida, explicable, fácil de mantener.
- **Negativas:** puede confundir actividades mixtas; depende de la calidad del texto; no aprende sola.
- **Mitigación:** revisión muestral, reglas documentadas, override manual, roadmap de NLP/process mining.

## Reglas

- Se aplican en orden; gana la primera coincidencia.
- El texto se normaliza (sin tildes, minúsculas, sin `_x000D_`).
- Los porcentajes de ahorro son supuestos, no mediciones.
- La categoría de una iniciativa se puede editar; el historial registra el cambio.

## Alternativas consideradas

1. **Modelo de ML supervisado:** requiere etiquetas y MLOps; no hay datos etiquetados.
2. **Clasificación manual de todos los registros:** inviable.
3. **Solo acción/tipo:** pierde riqueza del detalle.

## Referencias

- `app/assets/js/config.js` (reglas)
- `app/assets/js/analytics.js` (clasificación)
- `docs/04-metodologia-analitica.md`
