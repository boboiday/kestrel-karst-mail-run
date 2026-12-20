// Kestrel over Karst entry builder: copies the game and its screenshots to the
// output folder and writes the dossier the judges read. Node 22, no packages.
import { cpSync, mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier } from './vendor/makefun-game.ts';

const here = dirname(fileURLToPath(import.meta.url));
const outDir = process.env.MAKEFUN_OUTPUT_DIR || '/output';

try {
  mkdirSync(outDir, { recursive: true });
  for (const folder of ['game', 'screenshots']) {
    rmSync(join(outDir, folder), { recursive: true, force: true });
    cpSync(join(here, folder), join(outDir, folder), { recursive: true });
  }
  const dossier = buildDossier(here, {
    text_max_bytes: 163840,
    screenshots: { max: 4, max_bytes: 262144 },
    game_max_files: 993,
    game_max_bytes: 50331648,
    game_path_max_bytes: 1000,
  });
  writeFileSync(join(outDir, 'dossier.json'), dossier);
  console.log(`Kestrel over Karst written to ${outDir} (dossier ${dossier.length} bytes)`);
} catch (error) {
  console.error(`Kestrel over Karst build failed: ${error instanceof Error ? error.message : String(error)}`);
  process.exit(1);
}
