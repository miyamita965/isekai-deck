// 試験用の、手元の中継サーバー。keep=false は「最後の内容」を残さないサーバーのまね
import http from 'node:http';
import { WebSocketServer, createWebSocketStream } from 'ws';
import { Aedes } from 'aedes';
export async function broker(port = 0, keep = true) { // 手元の中継サーバー
  const a = await Aedes.createBroker({ authorizePublish: (c, p, done) => { if (!keep) p.retain = false; done(null); } }), h = http.createServer(), w = new WebSocketServer({ server: h }); w.on('connection', (c, q) => a.handle(createWebSocketStream(c), q));
  await new Promise(r => h.listen(port, '127.0.0.1', r)); return { url: `ws://127.0.0.1:${h.address().port}`, a, stop: () => new Promise(r => { a.close(() => { for (const c of w.clients) c.terminate(); h.close(r); h.closeAllConnections(); }); }) };
}
