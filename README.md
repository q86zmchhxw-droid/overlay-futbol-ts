# Overlay de fútbol · PVA SPORT (versión TypeScript)

Marcador en vivo para OBS + panel de control, sincronizados por MQTT (3 servidores a la vez).
Estado del refactoring y estructura del código: [PLAN.md](PLAN.md).

## Uso
- **Panel:** `control.html` (en cualquier navegador, celular o tablet).
- **Overlay para OBS:** fuente de navegador 1920×1080 con el link que muestra el panel (`overlay.html?sala=CODIGO`).
- Esta versión guarda sus datos aparte de la versión original (prefijo `pva2_`) y usa su propia sala.
  Para traer tus equipos, planteles, tandas y logos: **Sistema → Respaldo → Importar datos de la versión actual** (copia; no modifica la original).

## Novedades respecto de la versión original
- 🔒 **Partido en curso:** al iniciar el cronómetro, Pre-partido (equipos, formaciones, holograma, textos, logos, colores) queda bloqueado para evitar cambios por error. El candado de la cabecera lo quita (con confirmación).
- 📚 **Biblioteca:** datos con `{llaves}` usables en cualquier texto (al escribir `{` aparece la lista), logos con "usar como Local / Visita / Torneo", imágenes (botón 📚 en el editor de la tanda) y videos propios (se suben a este repositorio y OBS los descarga solo; bloque "Video de la Biblioteca").
- 🛡️ **Logos separados:** la Biblioteca tiene dos grupos que se guardan y viajan por separado. **Logos de equipos**: solo equipos (nunca sirven como logo del torneo). **Logos de asociaciones y torneos**: el torneo hereda de aquí, y una asociación también puede ser logo de un equipo (Local / Visita), como ANFA Quillota y AFLP, salvo las marcadas **Solo campeonato** (ARFA lo es siempre). Cada equipo hereda su logo automáticamente si el nombre coincide, o lo eliges en Pre-partido → Equipos. Cambiar la imagen en la biblioteca la actualiza en todas partes.
- ☀️ **Modo día:** pensado para pleno sol: fondo blanco, bordes gruesos y estados con color fuerte (verde = encendido/al aire, rojo = apagar/peligro, amarillo = previo/atención, gris punteado = apagado).
- 🎛 **Diseños del panel** (Sistema → Diseño del panel, se guarda en cada equipo): **Clásico** (pestañas), **Consola** (una pantalla tipo switcher de TV: teclas PREVIO/TOMAR, marcador y reloj gigantes, tanda y música a mano) y **Táctil** (celular: botones grandes, barra inferior, la tanda se lanza deslizando; opción "usar Táctil en pantallas angostas"). Todos hacen exactamente lo mismo que el Clásico y desde cualquiera se vuelve a los otros (Consola: "Cambiar diseño"; Táctil: Más → Sistema).
- 📱 **Celular liviano:** en celulares y tablets el panel no descarga ni decodifica la música (solo si activas "Escuchar aquí") y las vistas previas parten ocultas: así el teléfono no se queda sin memoria al encender la tanda.
- 📥 **Importar** los datos de la versión actual.
- 🌙/☀️ **Modo noche y día** del panel.
- 📶 **Redes 3G/4G:** avisos livianos (solo lo que cambió), música y videos listos de antemano, copias en el disco de OBS y medidor en Sistema → Conexión con OBS.

## Desarrollo
- Código en `src/` (TypeScript) → se compila a `js/`. Interfaz del panel en Svelte: `src/ui/` → `js/ui.js`; gráficos del overlay en Svelte: `src/ui-overlay/` → `js/overlay-ui.js`. Código común → un solo `js/comun.js`; cliente MQTT propio `src/mqtt/` → `js/mqtt.min.js`. Estilos en `estilos/` (se minifican a `css/`).
- Medir peso y velocidad: `python3 herramientas/medir.py` (necesita un servidor MQTT local: `node herramientas/broker-local.cjs`).
- Primera vez: `npm install` y `npm install --prefix herramientas/revisar-svelte` (revisión de tipos de Svelte).
- `npm run compilar` · `npm run publicar` (arma `publicar/`) · `npm run revisar` · pruebas: `bash pruebas/correr.sh [prueba…]`
- Publicación automática con GitHub Actions al subir a `main` (Settings → Pages → Source: **GitHub Actions**).
