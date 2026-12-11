import { copyFile, mkdir, rm } from 'node:fs/promises';

await rm('dist', { recursive: true, force: true });
await mkdir('dist');
const assets = ['index.html', 'styles.css', 'app.mjs', 'sample.mjs', 'favicon.png'];
await Promise.all(assets.map((asset) => copyFile('public/' + asset, 'dist/' + asset)));
await copyFile('.build/ledger.mjs', 'dist/ledger.mjs');
console.log('Static site ready in dist/.');
