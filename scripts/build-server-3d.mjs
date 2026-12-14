/**
 * Optionally compiles the bundled 3D Express routes (packages/mistwalker-3d/server/3dRoutes.ts)
 * into dist-server/3dRoutes.cjs when present (used on Render when VITE_ENABLE_3D=true).
 * Skips cleanly if packages/mistwalker-3d is not present (e.g. pure 2D builds).
 */
import fs from 'fs';
import path from 'path';
import { execSync } from 'child_process';

const root = process.cwd();
const entryCandidates = [
  path.resolve(root, 'packages', 'mistwalker-3d', 'server', '3dRoutes.ts'),
  path.resolve(root, '..', 'Mistwalker 3D', 'server', '3dRoutes.ts'),
];

const entry = entryCandidates.find((p) => fs.existsSync(p));
if (!entry) {
  console.log('[build-server-3d] No 3dRoutes.ts found — skipping optional 3D server routes bundle.');
  process.exit(0);
}

console.log(`[build-server-3d] Bundling ${entry} -> dist-server/3dRoutes.cjs`);
execSync(
  `npx esbuild "${entry}" --bundle --platform=node --format=cjs --packages=external --sourcemap --outfile=dist-server/3dRoutes.cjs`,
  { stdio: 'inherit', cwd: root }
);
