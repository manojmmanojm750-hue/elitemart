import { defineConfig, loadEnv } from 'vite';
import react from '@vitejs/plugin-react';
import { handleVisitorApiRequest } from './server/resendHandler.js';

function visitorApiMiddlewarePlugin() {
  return {
    name: 'elite-mart-visitor-api',
    configureServer(server) {
      const env = loadEnv(server.config.mode, process.cwd(), '');

      server.middlewares.use('/api/visitors', (req, res, next) => {
        if (req.method !== 'POST') {
          next();
          return;
        }

        let raw = '';
        req.on('data', (chunk) => {
          raw += chunk;
        });
        req.on('end', async () => {
          try {
            const body = raw ? JSON.parse(raw) : {};
            const result = await handleVisitorApiRequest(
              body,
              {
                ...process.env,
                ...env,
              },
              { headers: req.headers }
            );
            res.statusCode = result.status;
            res.setHeader('Content-Type', 'application/json');
            res.end(JSON.stringify(result.payload));
          } catch (err) {
            res.statusCode = 400;
            res.setHeader('Content-Type', 'application/json');
            res.end(
              JSON.stringify({
                ok: false,
                error: err?.message || 'Invalid JSON payload',
              })
            );
          }
        });
      });
    },
  };
}

export default defineConfig({
  plugins: [react(), visitorApiMiddlewarePlugin()],
});
