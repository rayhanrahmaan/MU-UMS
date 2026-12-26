import { fileURLToPath } from 'node:url';
import { defineConfig, loadEnv } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

const api = process.env.API_PROXY ?? 'http://localhost:5000';

// Reads only the settings that start with PUBLIC_. No secret can reach the client from here.
const { PUBLIC_APP_URL } = loadEnv('', fileURLToPath(new URL('../server', import.meta.url)), 'PUBLIC_');
// Vite refuses unknown host names. This one is the HTTPS tunnel for phones.
const allowedHosts = PUBLIC_APP_URL ? [new URL(PUBLIC_APP_URL).hostname] : [];

export default defineConfig({
  plugins: [react(), tailwindcss()],
  resolve: { alias: { '@': fileURLToPath(new URL('./src', import.meta.url)) } },
  server: {
    port: 5173,
    // Tunnels and links always use this port, so do not move to another one silently.
    strictPort: true,
    allowedHosts,
    proxy: {
      '/api': api,
      '/socket.io': { target: api, ws: true },
    },
  },
});
