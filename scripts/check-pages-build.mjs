import { access, readFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const BASE_URL = '/finance-planner/';
const ASSET_REFERENCE_PATTERN = /(?:src|href)=["']([^"']+)["']/g;
const rootDirectory = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const distDirectory = path.join(rootDirectory, 'dist');
const indexFile = path.join(distDirectory, 'index.html');
const fallbackFile = path.join(distDirectory, '404.html');

const indexHtml = await readFile(indexFile, 'utf8');
const fallbackHtml = await readFile(fallbackFile, 'utf8');
if (fallbackHtml !== indexHtml) {
  throw new Error('dist/404.html must match dist/index.html for GitHub Pages deep-link fallback.');
}
if (!indexHtml.includes('id="root"')) {
  throw new Error('Built entry page is missing the application root element.');
}

const assetReferences = [...indexHtml.matchAll(ASSET_REFERENCE_PATTERN)].map((match) => match[1]);
const assets = assetReferences
  .map((reference) => new URL(reference, 'https://finance-planner.invalid'))
  .filter((assetUrl) => /\.(?:m?js|css)$/i.test(assetUrl.pathname));
if (!assets.some((assetUrl) => /\.m?js$/i.test(assetUrl.pathname))) {
  throw new Error('Built entry page is missing a JavaScript bundle reference.');
}
if (!assets.some((assetUrl) => /\.css$/i.test(assetUrl.pathname))) {
  throw new Error('Built entry page is missing a stylesheet reference.');
}

for (const assetUrl of assets) {
  if (!assetUrl.pathname.startsWith(BASE_URL)) {
    throw new Error(`Built asset does not use the configured base path ${BASE_URL}: ${assetUrl.pathname}`);
  }

  const relativeAssetPath = decodeURIComponent(assetUrl.pathname.slice(BASE_URL.length));
  const assetFile = path.resolve(distDirectory, relativeAssetPath);
  if (!assetFile.startsWith(`${distDirectory}${path.sep}`)) {
    throw new Error(`Built asset path escapes the dist directory: ${assetUrl.pathname}`);
  }
  await access(assetFile);
}

console.log(
  `Pages build smoke passed: ${assets.length} base-prefixed assets exist and /finance-planner/planner has a dist/404.html SPA fallback.`,
);
