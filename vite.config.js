import { defineConfig } from 'vite';
import vue from '@vitejs/plugin-vue';
import tailwindcss from '@tailwindcss/vite';

// Saved entries are tied to the address, so the port is fixed. strictPort makes
// Vite fail instead of moving to another port, where the entries would seem gone.
const server = { host: 'localhost', port: 8000, strictPort: true };

export default defineConfig({
  base: './',
  plugins: [vue(), tailwindcss()],
  server,
  preview: server,
});
