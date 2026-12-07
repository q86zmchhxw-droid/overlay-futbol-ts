# Refactoring a TypeScript — plan por etapas

Versión nueva del marcador PVA SPORT. La versión original (`overlay-futbol`) sigue siendo la de las transmisiones
hasta que se decida el cambio. Cada etapa termina con todas las pruebas en verde (`bash pruebas/correr.sh`).

## Reglas
- Misma apariencia y mismas funciones (refactoring: cambia el orden interno, no lo que se ve).
- Datos del navegador con prefijo propio `pva2_` y cachés `pva2-*`: nunca se tocan los datos de la versión original (`ofb_`).
- Mensajes MQTT con el mismo formato (compatible); para probar se usa una sala distinta.

## Estructura
```
src/comun/     lógica compartida (sin nada visual) — TypeScript estricto salvo tanda.ts (dibujo de bloques)
  tipos.ts          modelo de datos: Estado = ConfigPartido + EstadoVivo, Logos, Planteles, Tanda, Biblioteca
  constantes.ts     servidores, estado por omisión, posiciones, esquemas…
  modelo.ts         salas, reloj, planteles, once titular, holograma, grupos de datos
  almacen.ts        Almacen: guardado en el navegador (prefijo pva2_)
  conexion.ts       Conexion: 3 servidores MQTT, duplicados, confirmaciones
  monitor-red.ts    MonitorRed: retardo de avisos y cortes
  store.ts          Store: único dueño de los datos, bloqueo "Partido en curso"
  plan-tanda.ts     PlanTanda: tipos de bloque, perfiles, secuencia, tiempos y reparto
  cache-medios.ts   CacheMedios: videos en memoria y su reproducción
  musica.ts         MotorMusica
  paletas.ts        Paletas
  biblioteca.ts     BibliotecaRecursos: datos con {llaves}, logos, imágenes, videos
  tanda.ts          vista de la tanda (dibujo de cada bloque)
src/overlay/   un archivo por gráfico (vista-marcador, vista-tanda, vista-holograma, vista-campeon…) + main
src/panel/     lógica de cada sección (seccion-marcador, seccion-tanda, seccion-biblioteca…)
src/ui/        interfaz del panel en Svelte 5 (→ js/ui.js): dibuja la página antes que el código de src/panel/
  App.svelte          cabecera + pestañas + vistas previas
  datos.ts            pestañas y sus secciones, en orden
  estado.svelte.ts    estado de la interfaz (pestaña, secciones plegadas, vistas previas, modo noche/día)
  componentes/        Cabecera, BotonTema, Pestanas, Seccion (plegable), VistasPrevias, AvisoBloqueo
  secciones/          una por sección (Equipos, Marcador, Tanda, Musica…): por ahora solo el marcado
estilos/       CSS separado de la lógica (panel.css, overlay.css, tanda.css)
```
Panel y overlay: sus archivos se unen en orden (`orden.json`) en un solo bloque al compilar, igual que la versión original.
El panel carga primero `js/ui.js` (Svelte, compilado con Vite) y después el código de siempre, que encuentra
los elementos por su id. Se comunican por `window.PVA_UI` (estado de la interfaz, ver `src/panel/puente-ui.d.ts`).

## Etapas
| | Etapa | Estado |
|---|---|---|
| 1 | Base: TypeScript, compilación, publicación automática (GitHub Actions), pruebas | ✅ |
| 2 | Modelo de datos tipado: ConfigPartido / EstadoVivo / Biblioteca | ✅ |
| 3 | Núcleo en clases: Store, Conexion, MonitorRed, MotorMusica, CacheMedios, PlanTanda, Paletas, Almacen | ✅ |
| 4 | Overlay: un archivo por gráfico + CSS aparte | ✅ (vistas aún con `@ts-nocheck`, se tipan de a una) |
| 5 | Panel: un archivo por sección + bloqueo **"Partido en curso"** | ✅ (secciones heredadas aún con `@ts-nocheck`) |
| 6 | Importar datos de la versión actual (Sistema → Respaldo) | ✅ |
| 7 | Biblioteca: datos con `{llaves}`, logos, imágenes (📚 en el editor de la tanda), videos (subida a GitHub) | ✅ |

### Tipado fino ✅
Ya no queda ningún archivo con `@ts-nocheck`.
- `src/comun/` (núcleo, vista de la tanda, Biblioteca): TypeScript **estricto** completo.
- `src/panel/` y `src/overlay/`: revisión de nulos y de tipos activa; los parámetros de funciones antiguas aún pueden
  quedar sin tipo explícito (`noImplicitAny: false` en esos dos proyectos). Siguiente paso posible: activarlo y tipar esos parámetros.

### Redes 3G/4G
- **Avisos livianos:** cada cambio viaja solo con lo que cambió (`/delta`, ~200 bytes) y el estado completo se guarda
  en el servidor 1 s después (para quien se conecte tarde). Con dos paneles, los cambios se encadenan y el estado completo
  diferido nunca pisa un cambio más nuevo. `?sindelta` desactiva los avisos livianos (pruebas).
- **Audio y video juntos:** si la tanda lanza la música y OBS aún la prepara, la tanda espera a que suene (máx. 1,5 s).
- Ya estaban: videos y música listos de antemano, copias en disco (service worker) y medidor en Sistema.

### Interfaz
- **Modo noche / día** del panel (botón 🌙/☀️ en la cabecera, se recuerda en el navegador). El overlay de OBS no cambia.

### Svelte (por etapas)
| | Etapa | Estado |
|---|---|---|
| S1 | Herramientas: Svelte 5 + Vite → `js/ui.js`; revisión de tipos con svelte-check (`herramientas/revisar-svelte/`, usa TypeScript 6) en cada compilación y en GitHub Actions | ✅ |
| S2 | Toda la página del panel en componentes; pestañas, secciones plegables, "Expandir/Contraer todo", vistas previas (ocultar y cambiar tamaño) y modo noche/día ya son Svelte (se quitó ese código de `src/panel/`) | ✅ |
| S3 | Pasar la lógica de cada sección a su componente, de a una, empezando por las simples (Rendimiento, Sala, Respaldo, Conexión) y terminando con Tanda y Música; el Store avisa a Svelte de cada cambio | pendiente |
| S4 | Overlay de OBS en Svelte (solo si mantiene su liviandad; hoy no hace falta) | por decidir |

Corrección: en modo día, el nombre de la pestaña activa salía en blanco sobre blanco.

### Otros
- Video **ARFA Azul** retirado (tenía el texto de muestra "YOUR LOGO"); las tandas que lo usaban pasan solas a la versión Verde.
