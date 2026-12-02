// shots.js — deterministic staged scenes for the maker's screenshots.
// Opened with ?shot=<name>&seed=<n>, the game renders one frozen, seeded
// moment so screenshots are real renders of this code, taken reproducibly.
import { ARENA, ENEMY_KINDS } from './config.js';
import { makeRng } from './random.js';
import { startRun } from './world.js';

export function shotFromQuery() {
  const params = new URLSearchParams(location.search);
  const shot = params.get('shot');
  if (!shot) return null;
  return { shot, seed: Number(params.get('seed')) || 1 };
}

function placeEnemy(world, kind, x, y, hp) {
  const spec = ENEMY_KINDS[kind];
  world.enemies.push({
    kind, x, y, vx: 0, vy: 0, hp: hp ?? spec.hp, maxHp: spec.hp,
    radius: spec.radius, speed: spec.speed, phase: x * 0.01, flash: 0,
    nearMissed: true, age: 1.2,
  });
}

function scatterParticles(world, rng, x, y, color) {
  for (let i = 0; i < 14; i++) {
    const a = rng() * Math.PI * 2;
    world.particles.push({
      x: x + Math.cos(a) * rng() * 30, y: y + Math.sin(a) * rng() * 30,
      vx: Math.cos(a) * 60, vy: Math.sin(a) * 60,
      life: 0.4, maxLife: 0.6, color, size: 3,
    });
  }
}

export function stageShot(world, name, seed) {
  const rng = makeRng(seed * 7919 + 13);
  const cx = ARENA.x + ARENA.w / 2, cy = ARENA.y + ARENA.h / 2;
  world.time = 3.2;

  if (name === 'start') {
    world.phase = 'start';
    world.score = 0; world.lives = 3; world.wave = 1;
    world.best = 12450;
    return;
  }

  startRun(world);
  world.phase = 'play';
  world.bannerTimer = 0;

  if (name === 'play') {
    world.wave = 2;
    world.score = 3850;
    world.best = 12450;
    world.lives = 3;
    world.combo = 9; world.multiplier = 3; world.comboTimer = 2;
    world.spawnLeft = 5;
    world.player.x = cx - 90; world.player.y = cy + 40;
    world.player.angle = -0.5;
    placeEnemy(world, 'shard', cx + 190, cy - 120);
    placeEnemy(world, 'shard', cx + 260, cy + 30);
    placeEnemy(world, 'weaver', cx - 260, cy - 140);
    placeEnemy(world, 'shard', cx - 40, cy - 220);
    placeEnemy(world, 'weaver', cx + 90, cy + 210);
    world.bullets.push({ x: cx + 40, y: cy - 20, vx: 600, vy: -330, life: 0.5 });
    world.bullets.push({ x: cx + 110, y: cy - 60, vx: 600, vy: -330, life: 0.4 });
    world.orbs.push({ x: cx + 150, y: cy + 90, vx: 0, vy: 0, life: 5, pulse: 1 });
    world.orbs.push({ x: cx - 170, y: cy + 130, vx: 0, vy: 0, life: 5, pulse: 3 });
    world.orbs.push({ x: cx + 20, y: cy - 160, vx: 0, vy: 0, life: 5, pulse: 5 });
    scatterParticles(world, rng, cx + 170, cy - 110, '#ff3d8a');
    world.floaters.push({ x: cx + 170, y: cy - 150, text: '+150', life: 0.8, maxLife: 0.9 });
    return;
  }

  if (name === 'rush') {
    world.wave = 5;
    world.score = 18275;
    world.best = 24310;
    world.lives = 2;
    world.combo = 21; world.multiplier = 6; world.comboTimer = 2;
    world.spawnLeft = 9;
    world.player.x = cx; world.player.y = cy;
    world.player.angle = 0.7;
    world.player.dashCooldown = 0.4;
    const ring = [
      ['shard', 150, -60], ['shard', 210, 60], ['weaver', 120, 150], ['shard', -140, 120],
      ['weaver', -210, -30], ['shard', -90, -180], ['bulwark', 330, -150], ['shard', 40, -240],
      ['weaver', -320, 170], ['shard', 300, 210], ['bulwark', -380, -190],
    ];
    for (const [kind, dx, dy] of ring) placeEnemy(world, kind, cx + dx, cy + dy, kind === 'bulwark' ? 5 : undefined);
    for (let i = 0; i < 4; i++) {
      world.bullets.push({ x: cx + 40 + i * 34, y: cy + 30 + i * 24, vx: 540, vy: 380, life: 0.5 });
    }
    world.orbs.push({ x: cx - 70, y: cy - 60, vx: 0, vy: 0, life: 5, pulse: 2 });
    world.orbs.push({ x: cx + 240, y: cy - 40, vx: 0, vy: 0, life: 5, pulse: 4 });
    world.orbs.push({ x: cx - 180, y: cy + 60, vx: 0, vy: 0, life: 5, pulse: 0 });
    scatterParticles(world, rng, cx + 140, cy - 50, '#ff3d8a');
    scatterParticles(world, rng, cx - 130, cy + 110, '#b6ff3d');
    world.floaters.push({ x: cx + 10, y: cy - 34, text: 'NEAR MISS', life: 0.85, maxLife: 0.9 });
    world.floaters.push({ x: cx + 240, y: cy - 80, text: '+480', life: 0.7, maxLife: 0.9 });
    return;
  }

  if (name === 'over') {
    world.wave = 6;
    world.score = 24310;
    world.best = 24310;
    world.lives = 0;
    world.kills = 148;
    world.orbsCollected = 61;
    world.nearMisses = 17;
    world.player.alive = false;
    world.phase = 'over';
    placeEnemy(world, 'shard', cx - 200, cy - 80);
    placeEnemy(world, 'weaver', cx + 230, cy + 60);
    placeEnemy(world, 'bulwark', cx + 60, cy - 210);
  }
}
