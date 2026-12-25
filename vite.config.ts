import path from 'node:path';
import { pathToFileURL } from 'node:url';
import react from '@vitejs/plugin-react';
import { defineConfig, loadEnv, type Plugin } from 'vite';

function localAuthApiPlugin(mode: string): Plugin {
  return {
    name: 'local-auth-api-middleware',
    configureServer(server) {
      // Muat seluruh env (termasuk MAIL_* non-VITE) untuk handler API saat `npm run dev`
      const env = loadEnv(mode, process.cwd(), '');
      for (const [k, v] of Object.entries(env)) {
        if (process.env[k] === undefined) {
          process.env[k] = v;
        }
      }

      server.middlewares.use(async (req, res, next) => {
        const pathname = (req.url || '').split('?')[0];
        const routeFileMap: Record<string, string> = {
          '/api/auth/forgot-password': 'api/auth/forgot-password.js',
          '/api/auth/reset-password': 'api/auth/reset-password.js',
        };

        const relFile = routeFileMap[pathname];
        if (!relFile) {
          next();
          return;
        }

        try {
          const fileUrl = pathToFileURL(path.resolve(process.cwd(), relFile)).href;
          const mod = (await import(/* @vite-ignore */ fileUrl)) as {
            default: (r: typeof req, s: typeof res) => Promise<void>;
          };
          await mod.default(req, res);
        } catch (err) {
          res.statusCode = 500;
          res.setHeader('Content-Type', 'application/json; charset=utf-8');
          res.end(
            JSON.stringify({
              ok: false,
              error: err instanceof Error ? err.message : 'Local API error',
            })
          );
        }
      });
    },
  };
}

// https://vite.dev/config/
export default defineConfig(({ mode }) => ({
  plugins: [react(), localAuthApiPlugin(mode)],
}));
