// main.ts — hands ORBWARDEN in: copies game/ and screenshots/ into the
// output directory and writes dossier.json with the kit's buildDossier.
// Node 22 standard library only; no network; deterministic output bytes.
import { chmodSync, copyFileSync, existsSync, mkdirSync, readdirSync, statSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier } from './vendor/makefun-game.ts';

const repoRoot = dirname(fileURLToPath(import.meta.url));
const outDir = resolve(process.env.MAKEFUN_OUTPUT_DIR || '/output');

// The bounty's dossier caps (RULES.txt, "The gate" / "The dossier").
const CAPS = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 48 * 1024 * 1024,
  game_path_max_bytes: 1000,
};

function listFilesSorted(dir: string, base: string = dir): string[] {
  const found: string[] = [];
  for (const name of readdirSync(dir).sort()) {
    const full = join(dir, name);
    if (statSync(full).isDirectory()) found.push(...listFilesSorted(full, base));
    else found.push(full.slice(base.length + 1));
  }
  return found;
}

function copyTree(fromDir: string, toDir: string): void {
  mkdirSync(toDir, { recursive: true });
  for (const rel of listFilesSorted(fromDir)) {
    const dest = join(toDir, rel);
    mkdirSync(dirname(dest), { recursive: true });
    copyFileSync(join(fromDir, rel), dest);
  }
}

// The grader reads /output as another user, so hand-in files must be
// world-readable. Best effort on the children only — never the output root,
// whose permissions belong to the platform.
function makeReadable(dir: string): void {
  for (const name of readdirSync(dir)) {
    const full = join(dir, name);
    try {
      if (statSync(full).isDirectory()) {
        chmodSync(full, 0o755);
        makeReadable(full);
      } else {
        chmodSync(full, 0o644);
      }
    } catch { /* best effort: a failed chmod must not fail the hand-in */ }
  }
}

function main(): void {
  const gameSrc = join(repoRoot, 'game');
  const shotsSrc = join(repoRoot, 'screenshots');
  if (!existsSync(join(gameSrc, 'index.html'))) {
    throw new Error('game/index.html is missing; cannot hand in ORBWARDEN');
  }
  mkdirSync(outDir, { recursive: true });
  copyTree(gameSrc, join(outDir, 'game'));
  copyTree(shotsSrc, join(outDir, 'screenshots'));
  const dossier = buildDossier(outDir, CAPS);
  writeFileSync(join(outDir, 'dossier.json'), dossier);
  makeReadable(outDir);
  console.log(`ORBWARDEN handed in: dossier.json ${dossier.length} bytes`);
}

main();
