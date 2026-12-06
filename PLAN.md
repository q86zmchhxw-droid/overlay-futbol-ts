# Refactoring a TypeScript — plan por etapas

Versión nueva del marcador PVA SPORT. La versión original (`overlay-futbol`) sigue siendo la de las transmisiones
hasta que se decida el cambio. Cada etapa termina con todas las pruebas en verde.

## Reglas
- Misma apariencia y mismas funciones (refactoring: cambia el orden interno, no lo que se ve).
- Datos del navegador con prefijo propio `pva2_` y cachés `pva2-*`: nunca se tocan los datos de la versión original.
- Mensajes MQTT con el mismo formato (compatible); para probar se usa una sala distinta.
- Las pruebas de `pruebas/` deben pasar en cada etapa (`bash pruebas/correr.sh`).

## Etapas
1. **Base** — proyecto copiado tal cual, TypeScript (`src/`), compilación (`herramientas/compilar.mjs`), publicación automática (GitHub Actions) y pruebas. El código heredado lleva `@ts-nocheck` y se tipa en las etapas siguientes.
2. **Modelo de datos** — tipos: `ConfigPartido` (fija durante el partido), `EstadoVivo` (cambia todo el tiempo), `Biblioteca` (recursos del usuario) y constantes.
3. **Núcleo** — clases: `Store` (único que cambia los datos; valida → guarda → envía a OBS → avisa a las vistas), `Conexion`, `MonitorRed`, `MotorMusica`, `CacheMedios`, `PlanTanda`, `Reloj`, `Paletas`.
4. **Overlay** — una vista por gráfico (Marcador, Gol, Resultado, Formación, Holograma, Penales, Tanda, Campeón…) y CSS en temas.
5. **Panel** — una clase por sección + bloqueo **"Partido en curso"** (Pre-partido con candado mientras corre el reloj).
6. **Importar y cierre** — botón "Importar datos de la versión actual" (copia, no borra) y guía para pasar OBS al link nuevo.
7. **Biblioteca de recursos** — datos con `{llaves}` usables en cualquier texto, logos, imágenes y videos (subida a GitHub desde el panel).
