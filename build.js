// Builds the React frontend into dist/ so Express can serve it.
import { build } from 'esbuild';
import { cpSync, mkdirSync, rmSync } from 'node:fs';

rmSync('dist', { recursive: true, force: true });
mkdirSync('dist/assets', { recursive: true });

await build({
  entryPoints: ['client/src/main.jsx'],
  bundle: true,
  minify: true,
  format: 'esm',
  jsx: 'automatic',
  outfile: 'dist/assets/app.js',
  define: { 'process.env.NODE_ENV': '"production"' },
  logLevel: 'info',
});

cpSync('client/index.html', 'dist/index.html');
cpSync('client/styles.css', 'dist/assets/styles.css');
