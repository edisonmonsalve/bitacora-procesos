# ADR-002 — Datos embebidos como JavaScript

**Estado:** Aceptada
**Fecha:** 2026-12-10
**Contexto:** La app debe abrirse desde `file://` y no puede depender de un servidor.

## Decisión

El pipeline genera `app/data/registros.js` y `app/data/meta.js` como asignaciones a variables globales:

```js
window.BITACORA_REGISTROS = [ ... ];
window.BITACORA_META = { ... };
```

La app los consume al arrancar.

## Motivos

- `fetch('data/registros.json')` falla en `file://`.
- Los scripts clásicos funcionan con doble clic.
- El dataset es de tamaño moderado (~23.900 registros) y cabe en memoria.

## Consecuencias

- **Positivas:** sin CORS, sin servidor, carga simple.
- **Negativas:** el archivo JS es más grande que un JSON comprimido; el navegador lo descarga completo.
- **Mitigación:** se limitan campos y detalles; se documenta el tamaño; a futuro, con backend, se migra a API.
- **Repositorio:** `app/data/registros.js`, `meta.js` y `meta.json` son salidas generadas y están en `.gitignore`; se regeneran localmente con el Excel fuente confidencial (ver README).

## Alternativas consideradas

1. **JSON + servidor local:** requiere infraestructura.
2. **Base64 embebido:** complica el mantenimiento y no aporta.
3. **IndexedDB prellenada:** requiere un paso de importación y más código.

## Referencias

- `scripts/build_data.py`
- `app/data/registros.js`
