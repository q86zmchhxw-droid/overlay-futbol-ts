// =====================================================================================
// Almacen: datos guardados en este navegador (localStorage) con prefijo propio "pva2_".
// La versión original usa "ofb_": como ambas viven en la misma dirección (github.io), el
// prefijo evita que una pise los datos de la otra. Nunca se borra nada con otro prefijo.
// =====================================================================================

class Almacen {
  static readonly PREFIJO = 'pva2_';
  /** Prefijo de la versión original (solo lectura: para importar sus datos, nunca se escribe ni borra). */
  static readonly PREFIJO_ORIGINAL = 'ofb_';

  static leer<T = unknown>(clave: string, porOmision: T | null = null): T | null {
    try { const v = localStorage.getItem(Almacen.PREFIJO + clave); return v == null ? porOmision : JSON.parse(v) as T; } catch (e) { return porOmision; }
  }
  static leerTexto(clave: string): string | null {
    try { return localStorage.getItem(Almacen.PREFIJO + clave); } catch (e) { return null; }
  }
  /** Guarda (JSON). Devuelve false si el navegador no tiene espacio o lo bloquea. */
  static guardar(clave: string, valor: unknown): boolean {
    try { localStorage.setItem(Almacen.PREFIJO + clave, typeof valor === 'string' ? valor : JSON.stringify(valor)); return true; } catch (e) { return false; }
  }
  static borrar(clave: string): void {
    try { localStorage.removeItem(Almacen.PREFIJO + clave); } catch (e) { /* sin acceso */ }
  }
  /** Claves guardadas por la versión original (para "Importar datos de la versión actual"). */
  static clavesOriginales(): string[] {
    const out: string[] = [];
    try { for (let i = 0; i < localStorage.length; i++) { const k = localStorage.key(i); if (k && k.startsWith(Almacen.PREFIJO_ORIGINAL)) out.push(k); } } catch (e) { /* sin acceso */ }
    return out;
  }
  static leerOriginal<T = unknown>(claveCompleta: string): T | null {
    if (!claveCompleta.startsWith(Almacen.PREFIJO_ORIGINAL)) return null;
    try { const v = localStorage.getItem(claveCompleta); return v == null ? null : JSON.parse(v) as T; } catch (e) { return null; }
  }
}
