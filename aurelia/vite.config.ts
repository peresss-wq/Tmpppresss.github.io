import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
export default defineConfig({base: './', plugins: [react()], server: {allowedHosts: true}, build: {rollupOptions: {output: {chunkFileNames: 'assets/chunk-[name]-[hash].js'}}}});
