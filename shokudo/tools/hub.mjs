// 試験用の、手元の中継サーバー
import http from 'node:http';
import { WebSocketServer, createWebSocketStream } from 'ws';
import { Aedes } from 'aedes';
export async function broker(port = 0) { // 手元の中継サーバー
  const a = await Aedes.createBroker(), h = http.createServer(), w = new WebSocketServer({ server: h }); w.on('connection', (c, q) => a.handle(createWebSocketStream(c), q));
  await new Promise(r => h.listen(port, '127.0.0.1', r)); return { url: `ws://127.0.0.1:${h.address().port}`, a, stop: () => new Promise(r => { a.close(() => { for (const c of w.clients) c.terminate(); h.close(r); h.closeAllConnections(); }); }) };
}
