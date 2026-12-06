# Overlay de fútbol · PVA SPORT (versión TypeScript)

Marcador en vivo para OBS + panel de control, sincronizados por MQTT (3 servidores).
Ver [PLAN.md](PLAN.md) para el estado del refactoring.

- Panel: `control.html` · Overlay para OBS (fuente de navegador 1920×1080): `overlay.html?sala=CODIGO`
- Código: `src/` (TypeScript) → se compila a `js/`
- Compilar: `npm run compilar` · Armar publicación: `npm run publicar` · Pruebas: `bash pruebas/correr.sh`
- Publicación: automática con GitHub Actions al subir a `main` (Settings → Pages → Source: GitHub Actions).
