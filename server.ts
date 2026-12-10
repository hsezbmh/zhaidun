import express from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import { createServer as createViteServer } from 'vite';
import { fetchLiveConvertibleMarket, LiveMarketPayload } from './src/services/liveMarketService';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const PORT = Number(process.env.PORT) || 3000;

let cachedPayload: LiveMarketPayload | null = null;
let cachedAtMs = 0;
const CACHE_TTL_MS = 45_000; // 45秒内存缓存，兼顾实时性与上游接口礼貌频率

async function startServer() {
  const app = express();

  app.get('/api/cbonds/live', async (req, res) => {
    const force = req.query.force === '1';
    const now = Date.now();
    if (!force && cachedPayload && now - cachedAtMs < CACHE_TTL_MS) {
      res.json(cachedPayload);
      return;
    }

    try {
      const payload = await fetchLiveConvertibleMarket();
      cachedPayload = payload;
      cachedAtMs = Date.now();
      res.json(payload);
    } catch (error) {
      const msg = error instanceof Error ? error.message : '拉取实时行情失败';
      if (cachedPayload) {
        res.json({ ...cachedPayload, staleWarning: msg });
        return;
      }
      res.status(502).json({ error: msg });
    }
  });

  if (process.env.NODE_ENV === 'production') {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  } else {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Server running on http://0.0.0.0:${PORT}`);
  });
}

startServer();
