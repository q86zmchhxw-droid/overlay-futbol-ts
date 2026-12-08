// Servidor MQTT local por WebSocket (aedes), para probar y medir con un servidor real en vez del simulado.
// Uso: node herramientas/broker-local.cjs [puerto=8883]   → ws://localhost:<puerto>/mqtt
// Para imitar al EMQX Serverless (servidor privado):
//   USUARIOS="panel:clave1,obs:clave2"  → pide usuario y clave (sin ellos rechaza con código 5, mal la clave: 4)
//   MAX_MENSAJE=1048576                  → corta la conexión de quien publique un mensaje más grande (1 MB en EMQX)
// Necesita aedes, ws y websocket-stream (npm i aedes@0.51.3 websocket-stream@5.5.2 ws@8.23.1 en una carpeta aparte
// y NODE_PATH=<carpeta>/node_modules).
const aedes = require('aedes')();
const http = require('http');
const ws = require('websocket-stream');
const port = +process.argv[2] || 8883;
const usuarios = new Map((process.env.USUARIOS || '').split(',').filter(Boolean).map(x => x.split(':')));
const max = +process.env.MAX_MENSAJE || 0;
if (usuarios.size) aedes.authenticate = (client, u, p, listo) => {
  const ok = !!u && usuarios.get(u) === (p ? p.toString() : '');
  if (ok) return listo(null, true);
  const e = new Error('no autorizado'); e.returnCode = u ? 4 : 5; listo(e, false);
};
if (max) aedes.authorizePublish = (client, packet, listo) => listo(packet.payload && packet.payload.length > max ? new Error('mensaje demasiado grande') : null);
const server = http.createServer();
ws.createServer({ server, perMessageDeflate: false }, aedes.handle);
server.listen(port, () => console.log('broker ws en', port, usuarios.size ? '(con usuarios)' : '', max ? '(máx. ' + max + ' B)' : ''));
