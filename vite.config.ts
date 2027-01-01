import fs from 'node:fs';
import path from 'node:path';
import { defineConfig, Plugin } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

const DATA_FILE = path.resolve(__dirname, 'data/trainings.json');

function readTrainings() {
  try {
    const raw = fs.readFileSync(DATA_FILE, 'utf-8');
    return JSON.parse(raw);
  } catch {
    return [];
  }
}

function writeTrainings(data: unknown) {
  fs.mkdirSync(path.dirname(DATA_FILE), { recursive: true });
  fs.writeFileSync(DATA_FILE, JSON.stringify(data, null, 2), 'utf-8');
}

function trainingsApiPlugin(): Plugin {
  const middleware = (
    req: import('node:http').IncomingMessage,
    res: import('node:http').ServerResponse,
    next: () => void
  ) => {
    if (!req.url || !req.url.startsWith('/api/trainings')) {
      return next();
    }

    const urlPath = req.url.split('?')[0];

    if (req.method === 'GET' && urlPath === '/api/trainings') {
      res.setHeader('Content-Type', 'application/json; charset=utf-8');
      res.end(JSON.stringify(readTrainings()));
      return;
    }

    if (req.method === 'POST' && urlPath === '/api/trainings') {
      let body = '';
      req.on('data', (chunk) => {
        body += chunk;
      });
      req.on('end', () => {
        try {
          const payload = JSON.parse(body);
          const list = readTrainings();
          const created = {
            ...payload,
            id: payload.id || `km-${Date.now()}`,
          };
          const updated = [created, ...list];
          writeTrainings(updated);
          res.statusCode = 201;
          res.setHeader('Content-Type', 'application/json; charset=utf-8');
          res.end(JSON.stringify(created));
        } catch {
          res.statusCode = 400;
          res.setHeader('Content-Type', 'application/json; charset=utf-8');
          res.end(JSON.stringify({ error: 'Geçersiz veri formatı' }));
        }
      });
      return;
    }

    if (req.method === 'DELETE' && urlPath.startsWith('/api/trainings/')) {
      const id = decodeURIComponent(urlPath.replace('/api/trainings/', ''));
      const list = readTrainings();
      const updated = list.filter((item: { id: string }) => item.id !== id);
      writeTrainings(updated);
      res.setHeader('Content-Type', 'application/json; charset=utf-8');
      res.end(JSON.stringify({ ok: true, id }));
      return;
    }

    next();
  };

  return {
    name: 'genctek-trainings-api',
    configureServer(server) {
      server.middlewares.use(middleware);
    },
    configurePreviewServer(server) {
      server.middlewares.use(middleware);
    },
  };
}

export default defineConfig({
  plugins: [react(), tailwindcss(), trainingsApiPlugin()],
});
