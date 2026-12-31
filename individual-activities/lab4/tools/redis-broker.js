#!/usr/bin/env node
/**
 * RedisMessenger - a tiny RESP-compatible Pub/Sub broker for local labs.
 *
 * The application uses the official `redis` client and real Redis Pub/Sub
 * semantics. When Memurai/Redis cannot be installed (for example, an
 * application-control policy blocks downloaded executables), run this
 * development-only broker instead:
 *
 *   npm run broker
 *
 * It implements the small subset needed here: PING, ECHO, SELECT, CLIENT,
 * INFO, HELLO, COMMAND, QUIT, SUBSCRIBE, UNSUBSCRIBE and PUBLISH. It is not a
 * replacement for Redis in production and does not persist data.
 */
'use strict';
const net = require('node:net');

const PORT = Number(process.env.BROKER_PORT || 6379);
const HOST = process.env.BROKER_HOST || '127.0.0.1';
const channels = new Map(); // channel -> Set<socket>
const clients = new Set();

function encodeBulk(value) {
  const text = String(value ?? '');
  return `$${Buffer.byteLength(text)}\r\n${text}\r\n`;
}
function simple(text) { return `+${text}\r\n`; }
function integer(n) { return `:${n}\r\n`; }
function array(items) {
  return `*${items.length}\r\n` + items.map((item) => {
    if (typeof item === 'number') return integer(item);
    return encodeBulk(item);
  }).join('');
}
function error(text) { return `-ERR ${text}\r\n`; }

function send(socket, payload) {
  if (!socket.destroyed) socket.write(payload);
}

function parse(buf) {
  // Parse one complete RESP array or inline command from a Buffer.
  if (!buf.length) return null;
  if (buf[0] === 42) { // '*'
    const first = buf.indexOf('\r\n');
    if (first < 0) return null;
    const count = Number(buf.subarray(1, first).toString());
    let pos = first + 2;
    const args = [];
    for (let i = 0; i < count; i++) {
      if (pos >= buf.length) return null;
      if (buf[pos] !== 36) return null; // '$'
      const endLen = buf.indexOf('\r\n', pos);
      if (endLen < 0) return null;
      const len = Number(buf.subarray(pos + 1, endLen).toString());
      const start = endLen + 2;
      if (buf.length < start + len + 2) return null;
      args.push(buf.subarray(start, start + len).toString('utf8'));
      pos = start + len + 2;
    }
    return { args, bytes: pos };
  }
  const end = buf.indexOf('\r\n');
  if (end < 0) return null;
  const line = buf.subarray(0, end).toString('utf8').trim();
  return { args: line ? line.split(/\s+/) : [], bytes: end + 2 };
}

function subscribe(socket, channel) {
  if (!channels.has(channel)) channels.set(channel, new Set());
  channels.get(channel).add(socket);
  socket.channels.add(channel);
  send(socket, array(['subscribe', channel, socket.channels.size]));
}

function unsubscribe(socket, channel) {
  if (channel) {
    channels.get(channel)?.delete(socket);
    socket.channels.delete(channel);
    send(socket, array(['unsubscribe', channel, socket.channels.size]));
  } else {
    const all = [...socket.channels];
    if (!all.length) {
      send(socket, array(['unsubscribe', null, 0]));
      return;
    }
    for (const name of all) unsubscribe(socket, name);
  }
}

function handleCommand(socket, args) {
  const cmd = String(args[0] || '').toUpperCase();
  switch (cmd) {
    case 'PING': return send(socket, args[1] ? encodeBulk(args[1]) : simple('PONG'));
    case 'ECHO': return send(socket, encodeBulk(args[1] || ''));
    case 'SELECT':
    case 'CLIENT':
    case 'SETNAME':
    case 'SETINFO':
    case 'COMMAND':
    case 'CONFIG':
      return send(socket, simple('OK'));
    case 'QUIT':
      send(socket, simple('OK'));
      return socket.end();
    case 'HELLO':
      // The node-redis client works in RESP2. Report the broker identity in
      // the small key/value array form expected for a RESP2 handshake.
      return send(socket, array(['server', 'redis-messenger', 'version', '8.12.2-local', 'proto', '2']));
    case 'INFO':
      return send(socket, encodeBulk('# Server\r\nredis_version:8.12.2-local\r\n# Clients\r\nconnected_clients:' + clients.size + '\r\n'));
    case 'SUBSCRIBE':
      for (const channel of args.slice(1)) subscribe(socket, channel);
      return;
    case 'UNSUBSCRIBE':
      return unsubscribe(socket, args[1]);
    case 'PUBLISH': {
      const channel = args[1];
      const message = args[2] ?? '';
      let count = 0;
      for (const target of channels.get(channel) || []) {
        send(target, array(['message', channel, message]));
        count++;
      }
      return send(socket, integer(count));
    }
    default:
      return send(socket, error(`unknown command '${cmd}'`));
  }
}

const broker = net.createServer((socket) => {
  clients.add(socket);
  socket.channels = new Set();
  let buffer = Buffer.alloc(0);
  socket.on('data', (chunk) => {
    buffer = Buffer.concat([buffer, chunk]);
    let parsed;
    while ((parsed = parse(buffer))) {
      buffer = buffer.subarray(parsed.bytes);
      handleCommand(socket, parsed.args);
    }
  });
  const cleanup = () => {
    clients.delete(socket);
    for (const channel of socket.channels) channels.get(channel)?.delete(socket);
  };
  socket.on('close', cleanup);
  socket.on('error', cleanup);
});

broker.listen(PORT, HOST, () => {
  console.log(`Redis-compatible Pub/Sub broker listening on redis://${HOST}:${PORT}`);
  console.log('Development fallback. For a production-style setup, run Memurai/Redis instead.');
});
