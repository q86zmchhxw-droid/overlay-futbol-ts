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
src/panel/     un archivo por sección (seccion-marcador, seccion-tanda, seccion-biblioteca…)
estilos/       CSS separado de la lógica (panel.css, overlay.css, tanda.css)
```
Panel y overlay: sus archivos se unen en orden (`orden.json`) en un solo bloque al compilar, igual que la versión original.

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

### Pendiente (tipado fino)
Las vistas del overlay y las secciones heredadas del panel ya están separadas pero conservan `@ts-nocheck`.
Se quitan de a una, cada una con su prueba, sin cambiar comportamiento.
