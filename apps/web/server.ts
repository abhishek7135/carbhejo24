// @ts-nocheck
import http from 'node:http';
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import express from 'express';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const resolve = (...parts: string[]) => path.resolve(__dirname, ...parts);
const isProd = process.env.NODE_ENV === 'production';
const port = Number(process.env.WEB_PORT || 5173);

const createServer = async () => {
  const app = express();
  const server = http.createServer(app);

  let vite: any;
  let template = '';
  let render: (url: string) => { html: string };

  if (!isProd) {
    const { createServer: createViteServer } = await import('vite');
    vite = await createViteServer({
      root: __dirname,
      server: {
        middlewareMode: true,
        hmr: {
          server,
          port,
          clientPort: port,
        },
      },
      appType: 'custom',
    });
    app.use(vite.middlewares);
  } else {
    template = await fs.readFile(resolve('dist/client/index.html'), 'utf-8');
    app.use('/assets', express.static(resolve('dist/client/assets')));
    app.use(express.static(resolve('dist/client')));
    render = (await import('./dist/server/entry-server.js')).render;
  }

  app.use(async (req, res, next) => {
    try {
      const url = req.originalUrl;
      let htmlTemplate = template;
      let renderFn = render;

      if (!isProd) {
        htmlTemplate = await fs.readFile(resolve('index.html'), 'utf-8');
        htmlTemplate = await vite.transformIndexHtml(url, htmlTemplate);
        renderFn = (await vite.ssrLoadModule('/src/entry-server.tsx')).render;
      }

      const rendered = renderFn(url);
      const html = htmlTemplate.replace('<!--app-html-->', rendered.html);
      res.status(200).set({ 'Content-Type': 'text/html' }).end(html);
    } catch (error) {
      vite?.ssrFixStacktrace(error as Error);
      next(error);
    }
  });

  return server;
};

createServer().then((server) => {
  server.listen(port, () => {
    console.log(`CarBhejo web listening on http://localhost:${port}`);
  });
});
