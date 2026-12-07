// Confirmación propia del panel (en lugar de la ventana confirm() del navegador, que se ve distinta,
// en algunos entornos se bloquea y deja el panel congelado mientras está abierta).
export interface PedidoConfirmacion { texto: string; si: string; no: string; peligro: boolean }
export const dialogo = $state<{ p: PedidoConfirmacion | null }>({ p: null });
let resolver: ((v: boolean) => void) | null = null;

/** Muestra la confirmación y devuelve true si se acepta. */
export function confirmar(texto: string, op: { si?: string; no?: string; peligro?: boolean } = {}): Promise<boolean> {
  if (resolver) resolver(false);   // una confirmación nueva reemplaza a la anterior
  dialogo.p = { texto, si: op.si || 'Aceptar', no: op.no || 'Cancelar', peligro: op.peligro !== false };
  return new Promise(r => { resolver = r; });
}
export function responder(v: boolean): void { const r = resolver; resolver = null; dialogo.p = null; r?.(v); }
