import { defineConfig } from 'vite';
import { resolve } from 'node:path';

const repositoryName = process.env.GITHUB_REPOSITORY?.split('/')[1];

export default defineConfig({
  // GitHub Pages serves project sites from /repository-name/.
  // Locally, Vite uses /.
  base: process.env.GITHUB_ACTIONS && repositoryName
    ? '/' + repositoryName + '/'
    : '/',
  // Keep Cosmic Bloom at the root and build Ancient Rhythm as a second page.
  build: {
    rollupOptions: {
      input: {
        main: resolve(process.cwd(), 'index.html'),
        sanctuary: resolve(process.cwd(), 'sanctuary.html')
      }
    }
  }
});
