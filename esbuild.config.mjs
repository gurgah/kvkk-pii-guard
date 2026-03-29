import esbuild from 'esbuild';
import { copyFileSync } from 'fs';

const isProd = process.argv.includes('--prod');
const isWatch = process.argv.includes('--watch');

const common = {
  bundle: true,
  sourcemap: !isProd,
  target: 'chrome120',
  minify: isProd,
};

// popup.html -> dist/popup/
copyFileSync('src/popup/popup.html', 'dist/popup/popup.html');
copyFileSync('src/popup/popup.css', 'dist/popup/popup.css');

const configs = [
  // Content script (IIFE)
  {
    ...common,
    entryPoints: ['src/content/main.ts'],
    outfile: 'dist/content/main.js',
    format: 'iife',
  },
  // Popup
  {
    ...common,
    entryPoints: ['src/popup/popup.ts'],
    outfile: 'dist/popup/popup.js',
    format: 'iife',
  },
  // Service worker (ESM)
  {
    ...common,
    entryPoints: ['src/background/service-worker.ts'],
    outfile: 'dist/background/service-worker.js',
    format: 'esm',
  },
];

if (isWatch) {
  for (const config of configs) {
    const ctx = await esbuild.context(config);
    await ctx.watch();
  }
  console.log('Watching for changes...');
} else {
  await Promise.all(configs.map((c) => esbuild.build(c)));
  console.log('Build complete.');
}
