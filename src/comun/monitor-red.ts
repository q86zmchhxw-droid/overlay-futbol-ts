// =====================================================================================
// MonitorRed: cortes de conexión (overlay de OBS) y retardo de los avisos (panel).
// =====================================================================================

interface Corte { at: number; s: number }

class MonitorRed {
  private cortes: Corte[] = [];
  private caidoDesde = 0;
  private conectadoAlgunaVez = false;
  private readonly retardos: number[] = [];
  private readonly vistos = new Set<string>();

  /** Avisa si hay o no conexión (con al menos un servidor). Antes de la primera conexión no hay "cortes". */
  estado(ok: boolean): void {
    if (ok) this.conectadoAlgunaVez = true;
    if (!ok && !this.conectadoAlgunaVez) return;
    if (!ok && !this.caidoDesde) this.caidoDesde = Date.now();
    if (ok && this.caidoDesde) { this.cortes.push({ at: this.caidoDesde, s: Math.max(1, Math.round((Date.now() - this.caidoDesde) / 1000)) }); this.caidoDesde = 0; }
    this.limpiar();
  }
  private limpiar() { const lim = Date.now() - 3600e3; this.cortes = this.cortes.filter(c => c.at >= lim); }
  /** Cortes de la última hora. */
  get cortesHora(): number { this.limpiar(); return this.cortes.length; }
  /** Duración (s) del corte más largo de la última hora. */
  get corteMax(): number { this.limpiar(); return this.cortes.reduce((a, c) => Math.max(a, c.s), 0); }

  /**
   * Registra una confirmación de OBS para un envío de este panel: el retardo de ida es
   * (ida y vuelta − 120 ms que OBS agrupa confirmaciones) ÷ 2. Solo usa el reloj de este equipo.
   */
  confirmacion(clave: string, enviadoEn: number): void {
    const id = clave + enviadoEn; if (this.vistos.has(id)) return; this.vistos.add(id);
    this.retardos.push(Math.max(0, Math.round((Date.now() - enviadoEn - 120) / 2)));
    if (this.retardos.length > 20) this.retardos.splice(0, this.retardos.length - 20);
  }
  get ultimos(): readonly number[] { return this.retardos; }
  get resumen(): { ultimo: number; promedio: number; peor: number; n: number } | null {
    const r = this.retardos; if (!r.length) return null;
    return { ultimo: r[r.length - 1], promedio: Math.round(r.reduce((a, b) => a + b, 0) / r.length), peor: Math.max(...r), n: r.length };
  }
}
