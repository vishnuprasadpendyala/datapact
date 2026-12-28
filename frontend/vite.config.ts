import { defineConfig } from 'vite';
import { fileURLToPath } from 'node:url';

// A workspace root may contain private backend data. Do not expose it through /@fs.
const frontendRoot = fileURLToPath(new URL('.', import.meta.url));
const workspaceModules = fileURLToPath(new URL('../node_modules/', import.meta.url));
export default defineConfig({
  publicDir: false,
  // Separate the existing large wallet library from the application bundle.
  build: {
    rollupOptions: {
      output: {
        manualChunks(id) {
          if (id.includes('/node_modules/ethers/')) return 'wallet';
        },
      },
    },
  },
  server: {
    host: '127.0.0.1',
    port: 5173,
    strictPort: true,
    fs: {
      strict: true,
      allow: [frontendRoot, workspaceModules],
      deny: [
        '.env',
        '.env.*',
        '*.{crt,pem,key}',
        '**/.git/**',
        '**/backend/**',
        '**/blockchain/**',
        '**/storage/**',
        '**/*.csv',
        '**/*.sqlite*',
        '**/*.db',
      ],
    },
    proxy: { '/api': 'http://127.0.0.1:3001' },
  },
});
