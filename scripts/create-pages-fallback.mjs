import { copyFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const rootDirectory = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const distDirectory = path.join(rootDirectory, 'dist');
const indexFile = path.join(distDirectory, 'index.html');
const fallbackFile = path.join(distDirectory, '404.html');

await copyFile(indexFile, fallbackFile);
console.log('Created dist/404.html for the GitHub Pages SPA fallback.');
