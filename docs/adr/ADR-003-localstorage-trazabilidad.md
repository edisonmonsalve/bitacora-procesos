# ADR-003 — LocalStorage + exportación JSON para trazabilidad

**Estado:** Aceptada (MVP)
**Fecha:** 2026-12-10
**Contexto:** No hay backend ni autenticación. La trazabilidad debe persistir entre sesiones y poder respaldarse.

## Decisión

Guardar las iniciativas, ajustes e historial en `localStorage` bajo la clave `bitacora_traceability_v1`. Ofrecer exportación/importación JSON y exportación CSV como mecanismos de respaldo y portabilidad.

## Motivos

- Es la opción más simple y confiable sin servidor.
- El volumen de iniciativas es bajo (decenas/cientos), no el de registros.
- Permite trabajar sin internet y sin instalar nada.
- La exportación JSON cubre el respaldo y el traslado entre equipos.

## Consecuencias

- **Positivas:** persistencia inmediata, cero infraestructura, fácil de borrar/reiniciar.
- **Negativas:** no es multiusuario; se pierde si se limpia el navegador; no hay auditoría central.
- **Mitigación:** aviso de respaldo, exportación periódica, validación al importar y roadmap fase 3 (backend).

## Reglas

- No se guardan todos los registros en `localStorage`; solo las iniciativas y ajustes.
- Cada cambio se guarda de inmediato.
- La importación reemplaza el estado solo tras confirmación.
- Si `localStorage` falla, la app opera en memoria y avisa.

## Alternativas consideradas

1. **IndexedDB:** más capacidad, pero más complejidad y no resuelve multiusuario.
2. **Archivo JSON en disco:** requiere permisos y API de archivos; fricción.
3. **Backend inmediato:** mayor costo y tiempo; se pospone a fase 3.

## Referencias

- `app/assets/js/storage.js`
- `docs/06-modelo-de-trazabilidad.md`
- `docs/09-roadmap-y-backlog.md`
