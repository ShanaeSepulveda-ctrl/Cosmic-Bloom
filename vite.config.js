import { defineConfig } from 'vite';

const repositoryName = process.env.GITHUB_REPOSITORY?.split('/')[1];

export default defineConfig({
  // GitHub Pages serves project sites from /repository-name/.
  // Locally, Vite uses /.
  base: process.env.GITHUB_ACTIONS && repositoryName
    ? `/${repositoryName}/`
    : '/'
});
