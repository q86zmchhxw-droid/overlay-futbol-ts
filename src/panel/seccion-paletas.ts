// Paletas de colores (lógica en comun/paletas.ts).
// Las secciones del panel se unen en orden en un solo bloque al compilar (ver orden.json).
// ---- paletas de colores: ARFA (la original) + 20 más + las que guarde el usuario ----
// (las paletas incluidas y la lógica para aplicarlas están en comun/paletas.ts: clase Paletas)
function applyPalette(p: Paleta) {
  if (Paletas.aplicar(S, TT, p)) tdPublish();   // la tanda también cambia (colores generales y de bloque)
  commit();
}
// (galería de paletas, colores a mano y "Guardar como paleta": src/ui/secciones/Colores.svelte)
