# Ingeniería de Petróleos · UNAL Medellín

Web estudiantil hecha con Astro.

Para publicarla en GitHub Pages: en el repositorio, Settings → Pages → Source → **GitHub Actions**. Cada cambio en `main` la compila y publica.

```bash
npm install
npm run dev      # para editar
npm run build    # genera dist/
npm test         # pruebas (necesita Chrome o Edge y el build hecho)
```

## Dónde se edita cada cosa (base para un panel)

| Qué | Archivo |
| --- | --- |
| Contactos, representación, grupo, enlaces y datos del programa | `src/data/sitio.js` |
| Fotos y sus créditos | `src/data/fotos.js` + `public/img/fotos/` |
| Malla | `src/data/malla/*.json` |
| Convenios y auxilios | `src/data/convenios/*.json` |
| Información y trámites | `src/data/info.json` |
| Rutas intercampus | `src/data/intercampus.json` |
| Textos de la portada, frentes, perfil, razones y galería | todavía dentro de `src/components/` |

El pozo 3D de la portada está en `src/scripts/pozo.js` y `src/scripts/pozo/` (three.js) y `src/styles/portada.css`. Con «reducir movimiento» no se anima, y sin WebGL se ve la imagen `public/img/pozo.webp`, que se regenera con `node tools/poster.mjs` (después de `npm run build`).

## Marca

`node tools/logos.mjs` genera los SVG y `npm run marca` los íconos y la tarjeta social. Los colores están en `src/styles/tokens.css`.

## Pendiente antes de publicar

- Pedir permiso de las fotos a la Facultad de Minas.
- Revisar las optativas y trabajos de grado que no aparecen en el PDF 2026: 3008563, 3008904, 3010663, 3009153, 3008997, 3010349, 3007486, 3010687 y 3007485.
- Confirmar el dominio: el proyecto asume `petroleos-unal.vercel.app` (`astro.config.mjs`).
