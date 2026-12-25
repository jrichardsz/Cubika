import { build } from 'esbuild';

await build({
  entryPoints: ['src/server/index.ts'],
  bundle: true,
  platform: 'node',
  target: 'node20',
  format: 'esm',
  packages: 'external',
  outfile: 'dist/server.mjs',
  sourcemap: true,
});

console.log('Built Node.js server -> dist/server.mjs');
