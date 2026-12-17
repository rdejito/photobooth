import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  server: {
    // Intentional (local dev only): listen on the LAN so phones/other
    // devices on the same Wi-Fi can open the booth for device testing.
    host: true,
  },
  build: {
    chunkSizeWarningLimit: 600,
    rollupOptions: {
      output: {
        // Split third-party code from the app. Keeping one vendor chunk avoids
        // circular imports between React and MUI; MUI 9 + React 19 put it at
        // ~525 kB, so the warning limit is raised to match that deliberate size.
        manualChunks(id) {
          if (id.includes('node_modules')) return 'vendor';
          return undefined;
        },
      },
    },
  },
});
