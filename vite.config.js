import { defineConfig, loadEnv } from 'vite';
import react from '@vitejs/plugin-react';

/* Same set-up as the current site: VITE_API_URL names the API, and the dev
   proxy points at the same place so the two can never drift apart. */
export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '');

  let proxyTarget = 'http://localhost:5002';
  try {
    const raw = env.VITE_API_URL || proxyTarget;
    if (/^https?:\/\//i.test(raw)) proxyTarget = new URL(raw).origin;
  } catch {
    /* unparseable — keep the default rather than failing the build */
  }

  return {
    plugins: [react()],
    server: {
      port: 5174, // one above the current site's 5173, so both can run side by side
      strictPort: false,
      proxy: {
        '/api': { target: proxyTarget, changeOrigin: true },
      },
    },
    build: {
      chunkSizeWarningLimit: 900,
    },
  };
});
