/**
 * Copy curated catalog JSON into dist/ so published installs (no src/) can load it.
 * `tsc` also copies this file when src/catalog/curated.ts imports it; this script
 * is the explicit prepublish guarantee.
 */
'use strict';

const fs = require('node:fs');
const path = require('node:path');

const root = path.resolve(__dirname, '..');
const src = path.join(root, 'src', 'catalog', 'curated.json');
const destDir = path.join(root, 'dist', 'catalog');
const dest = path.join(destDir, 'curated.json');

if (!fs.existsSync(src)) {
  if (fs.existsSync(dest)) process.exit(0);
  console.error('[ysk-omni] src/catalog/curated.json is missing');
  process.exit(1);
}

fs.mkdirSync(destDir, { recursive: true });
fs.copyFileSync(src, dest);
