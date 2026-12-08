// Servidor MQTT local por WebSocket (aedes), para probar y medir con un servidor real en vez del simulado.
// Uso: node herramientas/broker-local.cjs [puerto=8883]   → ws://localhost:<puerto>/mqtt
// Necesita aedes, ws y websocket-stream (npm i aedes@0.51 websocket-stream ws en una carpeta aparte y NODE_PATH=<carpeta>/node_modules).
const aedes = require('aedes')();
const http = require('http');
const ws = require('websocket-stream');
const port = +process.argv[2] || 8883;
const server = http.createServer();
ws.createServer({ server, perMessageDeflate: false }, aedes.handle);
server.listen(port, () => console.log('broker ws en', port));
