import { defineConfig, loadEnv } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

/**
 * En desarrollo (npm run dev) sirve /api/admin con el mismo código que usa Vercel,
 * así el panel y la publicación se pueden probar localmente.
 */
function devApi() {
  return {
    name: 'car-society-dev-api',
    apply: 'serve',
    configureServer(server) {
      server.middlewares.use('/api/admin', async (req, res) => {
        try {
          const mod = await server.ssrLoadModule('/api/admin.js');
          const chunks = [];
          for await (const c of req) chunks.push(c);
          const body = chunks.length ? Buffer.concat(chunks) : undefined;
          const request = new Request(`http://localhost${req.originalUrl}`, {
            method: req.method,
            headers: req.headers,
            body: req.method === 'GET' || req.method === 'HEAD' ? undefined : body,
          });
          const handler = mod[req.method];
          const response = handler ? await handler(request) : new Response('Method not allowed', { status: 405 });
          res.statusCode = response.status;
          response.headers.forEach((v, k) => res.setHeader(k, v));
          res.end(Buffer.from(await response.arrayBuffer()));
        } catch (err) {
          res.statusCode = 500;
          res.end(String(err));
        }
      });
    },
  };
}

export default defineConfig(({ mode }) => {
  // Variables sin prefijo VITE_ (ADMIN_PIN, GITHUB_TOKEN…) solo para la API local.
  const env = loadEnv(mode, process.cwd(), '');
  for (const key of ['ADMIN_PIN', 'GITHUB_TOKEN', 'GITHUB_REPO', 'GITHUB_BRANCH', 'GITHUB_API_URL']) {
    if (env[key] && !process.env[key]) process.env[key] = env[key];
  }
  return { plugins: [react(), tailwindcss(), devApi()] };
});
