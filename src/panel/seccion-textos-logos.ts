// "Restablecer todo" (la sección Textos, los logos y los colores ya están en Svelte: src/ui/secciones/).
// Las secciones del panel se unen en orden en un solo bloque al compilar (ver orden.json).
/** Valores iniciales; los logos subidos y las paletas propias se conservan. */
function resetAllData() {
  const lib = L.lib, pals = S.palettes; S = withDefaults(); if (pals) S.palettes = pals; L = Object.assign({}, DEFAULT_LOGOS); if (lib) L.lib = lib; commit(); commitLogos();
}
