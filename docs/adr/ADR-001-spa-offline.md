# ADR-001 — Aplicación estática offline con scripts clásicos

**Estado:** Aceptada
**Fecha:** 2026-12-10
**Contexto:** El equipo de análisis no tiene Python ni Node.js instalados. La aplicación debe abrirse con doble clic y funcionar sin servidor.

## Decisión

Construir una SPA estática en HTML5, CSS3 y JavaScript ES2020 **sin módulos ES** y **sin build step**. Todos los scripts se cargan con `<script src="...">` clásicos y comparten un namespace global (`window.App`).

## Motivos

- `file://` bloquea `fetch()` y los módulos ES por CORS.
- No se requiere instalar nada.
- El equipo puede auditar y modificar el código directamente.
- Cero dependencias externas: no hay CDN ni paquetes.

## Consecuencias

- **Positivas:** portabilidad total, arranque simple, sin servidor, fácil de respaldar.
- **Negativas:** no hay tree-shaking ni bundling; el orden de carga debe mantenerse; el namespace global debe cuidarse.
- **Mitigación:** archivos separados por responsabilidad, IIFEs, documentación del orden de carga y pruebas en navegador.

## Alternativas consideradas

1. **Módulos ES + servidor local:** requiere Python/Node o un servidor local; más fricción.
2. **Electron/Tauri:** requiere instalación y build; sobredimensionado para el MVP.
3. **Excel con macros:** frágil, difícil de versionar y de auditar.

## Referencias

- `app/index.html`
- `docs/05-arquitectura.md`
