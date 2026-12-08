// =====================================================================================
// Cliente MQTT 3.1.1 liviano por WebSocket (reemplaza a la librería mqtt.js: ~8 KB en vez de ~320 KB).
// Implementa solo lo que usa la conexión del marcador (src/comun/conexion.ts), con la misma forma:
//   mqtt.connect(url, { clientId, keepalive, reconnectPeriod, connectTimeout, clean, username, password })
//   eventos 'connect' · 'reconnect' · 'offline' · 'close' · 'error' · 'message'(tema, contenido, paquete)
//   subscribe(temas, { qos }) · publish(tema, texto, { qos, retain }, listo) · end(forzar, listo) · reconnect()
// Lo publicado sin conexión queda en cola y sale al reconectar; lo de QoS 1 se reenvía hasta que el servidor lo confirma.
// Las pruebas lo reemplazan por un servidor simulado (pruebas/test2.py: ruta **/mqtt.min.js).
// =====================================================================================

interface OpcionesMqtt { clientId: string; keepalive?: number; reconnectPeriod?: number; connectTimeout?: number; clean?: boolean; username?: string; password?: string }
interface PaqueteMqtt { topic: string; retain: boolean; qos: number }
type Listo = (err?: Error) => void;
interface Envio { tema: string; datos: Uint8Array; qos: 0 | 1; retain: boolean; listo?: Listo; id?: number }

/** Lo que ve quien lo usa (misma forma que mqtt.js). */
interface ClienteMqtt {
  connected: boolean; reconnecting: boolean;
  on(ev: string, f: (...a: any[]) => void): ClienteMqtt;   // eslint-disable-line @typescript-eslint/no-explicit-any
  subscribe(temas: string | string[], o: { qos: 0 | 1 }): void;
  publish(tema: string, msj: string, o: { qos: 0 | 1; retain?: boolean }, listo?: Listo): void;
  end(forzar?: boolean, listo?: () => void): void;
  reconnect(): void;
}
// eslint-disable-next-line @typescript-eslint/no-unused-vars
var mqtt: { connect(url: string, o: OpcionesMqtt): ClienteMqtt } = (() => {
  const CODIF = new TextEncoder(), DECOD = new TextDecoder();
  const MAX_PAQUETE = 9 * 1024 * 1024;   // la conexión descarta mensajes de más de 8 MB: uno mayor ni se junta (OWASP A10)

  /** Largo restante (1 a 4 bytes, 7 bits cada uno). */
  function largo(n: number): number[] {
    const b: number[] = [];
    do { let x = n % 128; n = Math.floor(n / 128); if (n > 0) x |= 128; b.push(x); } while (n > 0);
    return b;
  }
  /** Texto con su largo adelante (2 bytes). */
  function texto(s: string): Uint8Array {
    const t = CODIF.encode(s), r = new Uint8Array(t.length + 2);
    r[0] = t.length >> 8; r[1] = t.length & 255; r.set(t, 2); return r;
  }
  /** Arma un paquete: cabecera fija + partes. */
  function paquete(tipo: number, partes: (Uint8Array | number[])[]): Uint8Array {
    let n = 0; for (const p of partes) n += p.length;
    const cab = [tipo, ...largo(n)], r = new Uint8Array(cab.length + n);
    r.set(cab, 0); let i = cab.length;
    for (const p of partes) { r.set(p, i); i += p.length; }
    return r;
  }
  const id2 = (id: number) => [id >> 8, id & 255];

  class Cliente {
    connected = false;
    reconnecting = false;
    private ws: WebSocket | null = null;
    private h: Record<string, ((...a: any[]) => void)[]> = {};   // eslint-disable-line @typescript-eslint/no-explicit-any
    private cola: Envio[] = [];                       // por enviar (sin conexión)
    private enVuelo = new Map<number, Envio>();       // QoS 1 enviados, esperando confirmación (PUBACK)
    private sigId = 1;
    private terminado = false;
    private tReconectar = 0; private tEspera = 0; private tPing = 0;
    private ultimoEnvio = 0; private ultimaRespuesta = 0;
    // lo recibido se junta aquí hasta completar paquetes (pueden venir partidos o varios juntos)
    private buf = new Uint8Array(1024); private nBuf = 0;
    private o: Required<OpcionesMqtt>;

    constructor(private url: string, o: OpcionesMqtt) {
      this.o = { keepalive: 60, reconnectPeriod: 1000, connectTimeout: 30000, clean: true, username: '', password: '', ...o };
      this.abrir();
    }
    on(ev: string, f: (...a: any[]) => void): ClienteMqtt { (this.h[ev] = this.h[ev] || []).push(f); return this; }   // eslint-disable-line @typescript-eslint/no-explicit-any
    private emitir(ev: string, ...a: unknown[]) { for (const f of this.h[ev] || []) { try { f(...a); } catch (e) { console.error(e); } } }

    private abrir() {
      clearTimeout(this.tReconectar);
      this.nBuf = 0;
      let ws: WebSocket;
      try { ws = new WebSocket(this.url, ['mqtt']); }
      catch (e) { this.emitir('error', e); this.programar(); return; }
      ws.binaryType = 'arraybuffer';
      this.ws = ws;
      this.tEspera = setTimeout(() => { if (this.ws === ws && !this.connected) this.cortar(); }, this.o.connectTimeout) as unknown as number;
      ws.onopen = () => {
        const ka = this.o.keepalive, u = this.o.username, p = this.o.password;
        const banderas = (this.o.clean ? 2 : 0) | (u ? 0x80 : 0) | (u && p ? 0x40 : 0);   // usuario y clave (servidor privado)
        const partes: (Uint8Array | number[])[] = [texto('MQTT'), [4, banderas, ka >> 8, ka & 255], texto(this.o.clientId)];
        if (u) partes.push(texto(u)); if (u && p) partes.push(texto(p));
        this.escribir(paquete(0x10, partes));
      };
      ws.onmessage = e => { if (this.ws === ws) this.recibir(new Uint8Array(e.data as ArrayBuffer)); };
      ws.onerror = () => { if (this.ws === ws) this.emitir('error', new Error('Error de WebSocket')); };
      ws.onclose = () => { if (this.ws === ws) this.cerrado(); };
    }
    /** Se cortó la conexión (o se cerró a propósito). */
    private cerrado() {
      clearTimeout(this.tEspera); clearInterval(this.tPing);
      const estaba = this.connected;
      this.ws = null; this.connected = false;
      if (estaba) this.emitir('offline');
      this.emitir('close');
      this.programar();
    }
    private programar() {
      if (this.terminado) { this.reconnecting = false; return; }
      this.reconnecting = true;
      clearTimeout(this.tReconectar);
      this.tReconectar = setTimeout(() => { if (this.terminado || this.ws) return; this.emitir('reconnect'); this.abrir(); }, this.o.reconnectPeriod) as unknown as number;
    }
    /** Cierra el WebSocket actual (después se reconecta solo, salvo con end). */
    private cortar() {
      const ws = this.ws; if (!ws) return;
      try { ws.close(); } catch (e) { /* ya cerrado */ }
      if (this.ws === ws) this.cerrado();   // no esperar el evento: algunos navegadores tardan en avisarlo
    }
    private escribir(p: Uint8Array): boolean {
      const ws = this.ws; if (!ws || ws.readyState !== 1) return false;
      try { ws.send(p as Uint8Array<ArrayBuffer>); this.ultimoEnvio = Date.now(); return true; } catch (e) { return false; }
    }

    // ---- lo que llega del servidor ----
    private recibir(d: Uint8Array) {
      if (this.nBuf + d.length > this.buf.length) {
        let cap = this.buf.length; while (cap < this.nBuf + d.length) cap *= 2;
        const nb = new Uint8Array(cap); nb.set(this.buf.subarray(0, this.nBuf)); this.buf = nb;
      }
      this.buf.set(d, this.nBuf); this.nBuf += d.length;
      let i = 0;
      while (this.nBuf - i >= 2) {
        let n = 0, m = 1, j = i + 1, b = 0;
        do { if (j >= this.nBuf) { n = -1; break; } b = this.buf[j++]; n += (b & 127) * m; m *= 128; } while (b & 128 && m <= 128 ** 4);
        if (n > MAX_PAQUETE) { this.emitir('error', new Error('Paquete demasiado grande')); this.cortar(); return; }   // servidor hostil: no se junta en memoria
        if (n < 0 || j + n > this.nBuf) break;   // paquete incompleto: se espera el resto
        this.paqueteRecibido(this.buf[i], this.buf.subarray(j, j + n));
        if (!this.ws) return;   // el paquete cerró la conexión
        i = j + n;
      }
      if (i > 0) { this.buf.copyWithin(0, i, this.nBuf); this.nBuf -= i; }
      if (this.nBuf === 0 && this.buf.length > 65536) this.buf = new Uint8Array(1024);   // suelta la memoria de un mensaje grande
    }
    private paqueteRecibido(cab: number, c: Uint8Array) {
      this.ultimaRespuesta = Date.now();
      switch (cab >> 4) {
        case 2: {   // CONNACK
          clearTimeout(this.tEspera);
          if (c[1] !== 0) {
            // 4 = usuario o clave incorrectos, 5 = sin permiso: reintentar no sirve (y el servidor podría bloquear por insistir)
            if (c[1] === 4 || c[1] === 5) { this.terminado = true; clearTimeout(this.tReconectar); }
            this.emitir('error', Object.assign(new Error(c[1] === 4 || c[1] === 5 ? 'Usuario o clave incorrectos' : 'Conexión rechazada (' + c[1] + ')'), { codigo: c[1] }));
            this.cortar(); return;
          }
          this.connected = true; this.reconnecting = false;
          this.vigilar();
          this.emitir('connect', { returnCode: 0, sessionPresent: !!(c[0] & 1) });
          // lo pendiente sale ahora: primero lo QoS 1 sin confirmar (reenvío), después la cola
          for (const e of this.enVuelo.values()) this.enviar(e, true);
          const q = this.cola; this.cola = [];
          for (const e of q) this.publicarYa(e);
          return;
        }
        case 3: {   // PUBLISH
          const qos = (cab >> 1) & 3, lt = (c[0] << 8) | c[1];
          const tema = DECOD.decode(c.subarray(2, 2 + lt));
          let k = 2 + lt, id = 0;
          if (qos > 0) { id = (c[k] << 8) | c[k + 1]; k += 2; }
          const datos = c.slice(k);   // copia: el búfer se reutiliza
          if (qos === 1) this.escribir(paquete(0x40, [id2(id)]));
          else if (qos === 2) this.escribir(paquete(0x50, [id2(id)]));   // (no se usa: se suscribe con QoS 1)
          let txt: string | null = null;
          const contenido = { length: datos.length, toString: () => (txt === null ? (txt = DECOD.decode(datos)) : txt) };
          this.emitir('message', tema, contenido, { topic: tema, retain: !!(cab & 1), qos } as PaqueteMqtt);
          return;
        }
        case 4: {   // PUBACK
          const id = (c[0] << 8) | c[1], e = this.enVuelo.get(id);
          if (e) { this.enVuelo.delete(id); e.listo && e.listo(); }
          return;
        }
        case 6: this.escribir(paquete(0x70, [[c[0], c[1]]])); return;   // PUBREL → PUBCOMP (QoS 2, no se usa)
        default: return;   // SUBACK, PINGRESP, etc.: basta con haber respondido
      }
    }
    /** Latido: si no hay tráfico se envía PINGREQ; sin respuesta en 1,5 × keepalive, se corta y se reconecta. */
    private vigilar() {
      clearInterval(this.tPing);
      const ka = this.o.keepalive * 1000; if (!ka) return;
      this.ultimaRespuesta = Date.now();
      this.tPing = setInterval(() => {
        if (!this.connected) return;
        const ahora = Date.now();
        if (ahora - this.ultimaRespuesta > ka * 1.5) { this.cortar(); return; }
        if (ahora - this.ultimoEnvio >= ka / 2 || ahora - this.ultimaRespuesta >= ka / 2) this.escribir(new Uint8Array([0xC0, 0]));
      }, Math.max(500, ka / 4)) as unknown as number;
    }

    // ---- lo que se envía ----
    subscribe(temas: string | string[], o: { qos: 0 | 1 }) {
      if (!this.connected) return;
      const lista = Array.isArray(temas) ? temas : [temas], partes: (Uint8Array | number[])[] = [id2(this.nuevoId())];
      for (const t of lista) { partes.push(texto(t)); partes.push([o && o.qos ? 1 : 0]); }
      this.escribir(paquete(0x82, partes));
    }
    publish(tema: string, msj: string, o: { qos: 0 | 1; retain?: boolean }, listo?: Listo) {
      const e: Envio = { tema, datos: CODIF.encode(msj), qos: o && o.qos ? 1 : 0, retain: !!(o && o.retain), listo };
      if (this.connected) this.publicarYa(e); else this.cola.push(e);
    }
    private publicarYa(e: Envio) {
      if (e.qos === 1) { e.id = this.nuevoId(); this.enVuelo.set(e.id, e); }
      if (!this.enviar(e, false)) { if (e.qos === 0) this.cola.push(e); return; }   // QoS 1: queda en vuelo y se reenvía al reconectar
      if (e.qos === 0 && e.listo) e.listo();
    }
    private enviar(e: Envio, repetido: boolean): boolean {
      const partes: (Uint8Array | number[])[] = [texto(e.tema)];
      if (e.qos === 1) partes.push(id2(e.id!));
      partes.push(e.datos);
      return this.escribir(paquete(0x30 | (repetido ? 8 : 0) | (e.qos << 1) | (e.retain ? 1 : 0), partes));
    }
    private nuevoId(): number {
      for (let k = 0; k < 65535; k++) {
        const id = this.sigId; this.sigId = id >= 65535 ? 1 : id + 1;
        if (!this.enVuelo.has(id)) return id;
      }
      return this.sigId;
    }
    /** Cierra la conexión y deja de reconectar (hasta llamar a reconnect). */
    end(forzar?: boolean, listo?: () => void) {
      this.terminado = true; clearTimeout(this.tReconectar);
      if (this.ws && !forzar && this.connected) this.escribir(new Uint8Array([0xE0, 0]));
      if (this.ws) this.cortar(); else this.reconnecting = false;
      listo && setTimeout(listo, 0);
    }
    /** Vuelve a conectar (también después de end). */
    reconnect() {
      this.terminado = false;
      if (this.ws) return;
      this.reconnecting = true; this.emitir('reconnect'); this.abrir();
    }
  }
  return { connect: (url: string, o: OpcionesMqtt): ClienteMqtt => new Cliente(url, o) };
})();
