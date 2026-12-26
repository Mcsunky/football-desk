import react from '@vitejs/plugin-react';
import { resolve } from 'node:path';
import { defineConfig } from 'vite';

const base = '/football-desk/';
const root = import.meta.dirname;

export default defineConfig({
  base,
  appType: 'mpa',
  plugins: [react()],
  build: {
    rollupOptions: {
      input: {
        main: resolve(root, 'index.html'),
        history: resolve(root, 'history.html'),
        basketball: resolve(root, 'basketball.html'),
        lessons: resolve(root, 'lessons.html'),
        method: resolve(root, 'method.html'),
        notfound: resolve(root, '404.html'),
      },
    },
  },
});
