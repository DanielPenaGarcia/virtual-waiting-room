import react from '@vitejs/plugin-react';
import { defineProjectConfig } from '../../tools/vitest/project-config.mts';

export default defineProjectConfig({
  dirname: import.meta.dirname,
  name: 'dashboard',
  environment: 'jsdom',
  setupFiles: ['./src/test-setup.ts'],
  plugins: [react()],
});
