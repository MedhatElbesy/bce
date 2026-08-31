import { fileURLToPath, URL } from 'node:url';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import { defineConfig, loadEnv } from 'vite';

// Backend path prefixes actually declared by @Controller() decorators
// (docs/frontend/Frontend_API_Contract_Map.md) — proxied in dev so the
// browser sees same-origin requests. The backend has no CORS middleware
// (confirmed: no app.enableCors() in backend/src/main.ts), so without this
// proxy, calling the backend directly from the Vite dev origin would fail
// at the browser. This is a frontend-only dev convenience; no backend file
// is touched, and it does not run in a production build (server.proxy is
// dev-server-only).
const BACKEND_PATH_PREFIXES = [
  '/auth',
  '/users',
  '/dashboard',
  '/companies',
  '/businesses',
  '/projects',
  '/libraries',
  '/subscriptions',
  '/system-admin',
];

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '');
  const proxyTarget = env.VITE_DEV_PROXY_TARGET || 'http://localhost:3000';

  return {
    plugins: [react(), tailwindcss()],
    resolve: {
      alias: {
        '@': fileURLToPath(new URL('./src', import.meta.url)),
      },
    },
    server: {
      proxy: Object.fromEntries(
        BACKEND_PATH_PREFIXES.map((prefix) => [prefix, { target: proxyTarget, changeOrigin: true }]),
      ),
    },
  };
});
