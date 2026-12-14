#!/usr/bin/env node
/**
 * Syncs @mistwalker/3d TypeScript source (~1.8 MB) and 3D Express routes into
 * Mistwalker 3.0/packages/mistwalker-3d/ for Render v3.2 builds (while heavy binary
 * 3D assets stream directly from Cloudflare R2 via VITE_3D_ASSET_BASE_URL).
 *
 * Usage: node scripts/sync-3d-for-render.mjs
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const root2d = path.resolve(__dirname, '..');
const root3d = path.resolve(root2d, '../Mistwalker 3D');
const destPkg = path.join(root2d, 'packages', 'mistwalker-3d');

if (!fs.existsSync(path.join(root3d, 'src', 'index.ts'))) {
  console.error(`Sibling Mistwalker 3D repo not found at ${root3d}`);
  process.exit(1);
}

function copyDirClean(src, dst) {
  fs.rmSync(dst, { recursive: true, force: true });
  fs.mkdirSync(dst, { recursive: true });
  let count = 0;
  let bytes = 0;

  const walk = (s, d) => {
    for (const entry of fs.readdirSync(s, { withFileTypes: true })) {
      if (entry.name === '__tests__' || entry.name === 'jb2aSpellBridge3D.ts') continue;
      const sp = path.join(s, entry.name);
      const dp = path.join(d, entry.name);
      if (entry.isDirectory()) {
        fs.mkdirSync(dp, { recursive: true });
        walk(sp, dp);
      } else {
        fs.copyFileSync(sp, dp);
        count++;
        bytes += fs.statSync(sp).size;
      }
    }
  };

  walk(src, dst);
  return { count, bytes };
}

const srcStats = copyDirClean(path.join(root3d, 'src'), path.join(destPkg, 'src'));
fs.mkdirSync(path.join(destPkg, 'server'), { recursive: true });
for (const srvFile of ['3dRoutes.ts', 'wallForgeRoutes.ts']) {
  const sp = path.join(root3d, 'server', srvFile);
  if (fs.existsSync(sp)) {
    fs.copyFileSync(sp, path.join(destPkg, 'server', srvFile));
  }
}

console.log(
  `Synced @mistwalker/3d source into packages/mistwalker-3d/ (${srcStats.count} files, ${(srcStats.bytes / 1048576).toFixed(2)} MB).`
);
