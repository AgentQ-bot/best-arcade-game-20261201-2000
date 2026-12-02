// world.js — ORBWARDEN game state and simulation: waves, combat, scoring.
import { ARENA, PLAYER, ENEMY_KINDS, ORB, COMBO, WAVE } from './config.js';
import { makeRng, range, pickWeighted } from './random.js';

export function createWorld(seed) {
  const rng = makeRng(seed);
  const world = {
    rng,
    phase: 'start', // start | banner | play | over
    time: 0,
    score: 0,
    best: loadBest(),
    lives: PLAYER.lives,
    wave: 0,
    combo: 0,
    comboTimer: 0,
    multiplier: 1,
    player: freshPlayer(),
    enemies: [],
    bullets: [],
    orbs: [],
    particles: [],
    floaters: [],
    spawnLeft: 0,
    spawnTimer: 0,
    bannerTimer: 0,
    shake: 0,
    kills: 0,
    orbsCollected: 0,
    nearMisses: 0,
    events: [],
  };
  return world;
}

function freshPlayer() {
  return {
    x: ARENA.x + ARENA.w / 2, y: ARENA.y + ARENA.h / 2,
    vx: 0, vy: 0, angle: -Math.PI / 2,
    fireTimer: 0, invuln: 0, dashTimer: 0, dashCooldown: 0,
    dashDx: 0, dashDy: 0, alive: true,
  };
}

function loadBest() {
  try { return Number(localStorage.getItem('orbwarden-best')) || 0; } catch { return 0; }
}

function saveBest(value) {
  try { localStorage.setItem('orbwarden-best', String(value)); } catch { /* hosted pages may block storage */ }
}

export function startRun(world) {
  world.score = 0;
  world.lives = PLAYER.lives;
  world.wave = 0;
  world.combo = 0;
  world.multiplier = 1;
  world.kills = 0;
  world.orbsCollected = 0;
  world.nearMisses = 0;
  world.player = freshPlayer();
  world.enemies.length = 0;
  world.bullets.length = 0;
  world.orbs.length = 0;
  world.particles.length = 0;
  world.floaters.length = 0;
  nextWave(world);
}

function nextWave(world) {
  world.wave += 1;
  world.spawnLeft = WAVE.baseBudget + (world.wave - 1) * WAVE.budgetGrowth;
  world.spawnTimer = 0.4;
  world.phase = 'banner';
  world.bannerTimer = WAVE.bannerTime;
  world.events.push({ type: 'wave', wave: world.wave });
}

function waveMix(wave) {
  const weaver = wave >= 2 ? 0.22 + wave * 0.02 : 0;
  const bulwark = wave >= 3 ? 0.06 + wave * 0.012 : 0;
  return [['shard', 1], ['weaver', weaver], ['bulwark', bulwark]];
}

function spawnEnemy(world) {
  const kind = pickWeighted(world.rng, waveMix(world.wave));
  const spec = ENEMY_KINDS[kind];
  const edge = Math.floor(world.rng() * 4);
  let x, y;
  if (edge === 0) { x = range(world.rng, ARENA.x, ARENA.x + ARENA.w); y = ARENA.y + 8; }
  else if (edge === 1) { x = range(world.rng, ARENA.x, ARENA.x + ARENA.w); y = ARENA.y + ARENA.h - 8; }
  else if (edge === 2) { x = ARENA.x + 8; y = range(world.rng, ARENA.y, ARENA.y + ARENA.h); }
  else { x = ARENA.x + ARENA.w - 8; y = range(world.rng, ARENA.y, ARENA.y + ARENA.h); }
  world.enemies.push({
    kind, x, y, vx: 0, vy: 0, hp: spec.hp, maxHp: spec.hp,
    radius: spec.radius, speed: spec.speed * (1 + world.wave * 0.03),
    phase: range(world.rng, 0, Math.PI * 2), flash: 0, nearMissed: false, age: 0,
  });
}

function addScore(world, base, x, y, label) {
  const gained = base * world.multiplier;
  world.score += gained;
  world.floaters.push({ x, y, text: label || `+${gained}`, life: 0.9, maxLife: 0.9 });
}

function bumpCombo(world) {
  world.combo += 1;
  world.comboTimer = COMBO.window;
  world.multiplier = Math.min(COMBO.maxMult, 1 + Math.floor(world.combo / 4));
}

function burst(world, x, y, color, count, speed) {
  for (let i = 0; i < count; i++) {
    const a = world.rng() * Math.PI * 2;
    const s = range(world.rng, speed * 0.3, speed);
    world.particles.push({
      x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s,
      life: range(world.rng, 0.25, 0.6), maxLife: 0.6, color, size: range(world.rng, 2, 4.5),
    });
  }
}

function killEnemy(world, enemy) {
  const spec = ENEMY_KINDS[enemy.kind];
  world.kills += 1;
  bumpCombo(world);
  addScore(world, spec.score, enemy.x, enemy.y - 14);
  burst(world, enemy.x, enemy.y, spec.color, enemy.kind === 'bulwark' ? 26 : 12, 240);
  world.events.push({ type: 'kill', kind: enemy.kind });
  if (world.rng() < spec.orbChance) {
    world.orbs.push({
      x: enemy.x, y: enemy.y,
      vx: range(world.rng, -40, 40), vy: range(world.rng, -40, 40),
      life: ORB.life, pulse: world.rng() * Math.PI * 2,
    });
  }
}

function hurtPlayer(world) {
  if (world.phase === 'over' || !world.player.alive) return;
  world.lives = Math.max(0, world.lives - 1);
  world.combo = 0;
  world.multiplier = 1;
  world.shake = 14;
  burst(world, world.player.x, world.player.y, '#40e0ff', 30, 320);
  world.events.push({ type: 'hurt', lives: world.lives });
  if (world.lives <= 0) {
    world.player.alive = false;
    world.phase = 'over';
    if (world.score > world.best) { world.best = world.score; saveBest(world.best); }
    world.events.push({ type: 'gameover', score: world.score });
  } else {
    world.player.invuln = PLAYER.invulnTime;
    // Clear breathing room: shatter every enemy close to the warden.
    for (const e of world.enemies) {
      if (Math.hypot(e.x - world.player.x, e.y - world.player.y) < 190) e.hp = 0;
    }
  }
}

export function stepWorld(world, input, dt) {
  world.time += dt;
  world.shake = Math.max(0, world.shake - dt * 40);
  updateFx(world, dt);

  if (world.phase === 'start' || world.phase === 'over') {
    if (input.takeConfirm()) startRun(world);
    return;
  }
  if (world.phase === 'banner') {
    world.bannerTimer -= dt;
    if (world.bannerTimer <= 0) world.phase = 'play';
  }

  const p = world.player;
  p.invuln = Math.max(0, p.invuln - dt);
  p.dashCooldown = Math.max(0, p.dashCooldown - dt);
  p.fireTimer -= dt;

  // Aim at the mouse; movement from keys.
  p.angle = Math.atan2(input.mouse.y - p.y, input.mouse.x - p.x);
  const axis = input.moveAxis();
  if (input.takeDash() && p.dashCooldown <= 0 && p.dashTimer <= 0) {
    const dx = axis.x !== 0 || axis.y !== 0 ? axis.x : Math.cos(p.angle);
    const dy = axis.x !== 0 || axis.y !== 0 ? axis.y : Math.sin(p.angle);
    p.dashDx = dx; p.dashDy = dy;
    p.dashTimer = PLAYER.dashTime;
    p.dashCooldown = PLAYER.dashCooldown;
    world.events.push({ type: 'dash' });
  }
  if (p.dashTimer > 0) {
    p.dashTimer -= dt;
    p.vx = p.dashDx * PLAYER.dashSpeed;
    p.vy = p.dashDy * PLAYER.dashSpeed;
    world.particles.push({ x: p.x, y: p.y, vx: 0, vy: 0, life: 0.25, maxLife: 0.25, color: '#40e0ff', size: 7 });
  } else {
    p.vx = axis.x * PLAYER.speed;
    p.vy = axis.y * PLAYER.speed;
  }
  p.x = clamp(p.x + p.vx * dt, ARENA.x + PLAYER.radius, ARENA.x + ARENA.w - PLAYER.radius);
  p.y = clamp(p.y + p.vy * dt, ARENA.y + PLAYER.radius, ARENA.y + ARENA.h - PLAYER.radius);

  // Fire while the mouse is held (or auto-fire toward aim when dashing).
  if (input.mouse.down && p.fireTimer <= 0) {
    p.fireTimer = 1 / PLAYER.fireRate;
    world.bullets.push({
      x: p.x + Math.cos(p.angle) * 20, y: p.y + Math.sin(p.angle) * 20,
      vx: Math.cos(p.angle) * PLAYER.bulletSpeed, vy: Math.sin(p.angle) * PLAYER.bulletSpeed,
      life: PLAYER.bulletLife,
    });
    world.events.push({ type: 'shoot' });
  }

  // Combo decay.
  if (world.comboTimer > 0) {
    world.comboTimer -= dt;
    if (world.comboTimer <= 0) { world.combo = 0; world.multiplier = 1; }
  }

  // Spawning.
  if (world.phase === 'play' && world.spawnLeft > 0) {
    world.spawnTimer -= dt;
    if (world.spawnTimer <= 0) {
      spawnEnemy(world);
      world.spawnLeft -= 1;
      world.spawnTimer = Math.max(0.25, WAVE.spawnInterval - world.wave * 0.05);
    }
  }
  if (world.phase === 'play' && world.spawnLeft <= 0 && world.enemies.length === 0) {
    addScore(world, 100 + world.wave * 25, p.x, p.y - 40, `WAVE ${world.wave} CLEAR`);
    nextWave(world);
    return;
  }

  stepBullets(world, dt);
  stepEnemies(world, dt);
  stepOrbs(world, dt);
}

function stepBullets(world, dt) {
  for (const b of world.bullets) {
    b.x += b.vx * dt; b.y += b.vy * dt; b.life -= dt;
    for (const e of world.enemies) {
      if (e.hp <= 0) continue;
      if (Math.hypot(e.x - b.x, e.y - b.y) < e.radius + 4) {
        e.hp -= 1; e.flash = 0.08; b.life = 0;
        world.events.push({ type: 'hit' });
        break;
      }
    }
  }
  world.bullets = world.bullets.filter((b) => b.life > 0 &&
    b.x > ARENA.x - 20 && b.x < ARENA.x + ARENA.w + 20 && b.y > ARENA.y - 20 && b.y < ARENA.y + ARENA.h + 20);
}

function stepEnemies(world, dt) {
  const p = world.player;
  for (const e of world.enemies) {
    e.age += dt;
    e.flash = Math.max(0, e.flash - dt);
    const dx = p.x - e.x, dy = p.y - e.y;
    const dist = Math.hypot(dx, dy) || 1;
    let mx = dx / dist, my = dy / dist;
    if (e.kind === 'weaver') {
      const sway = Math.sin(e.age * 4 + e.phase) * 0.75;
      const px = -my, py = mx;
      mx += px * sway; my += py * sway;
      const len = Math.hypot(mx, my) || 1; mx /= len; my /= len;
    }
    e.vx = mx * e.speed; e.vy = my * e.speed;
    e.x += e.vx * dt; e.y += e.vy * dt;

    // Risk pays: slipping past an enemy at close range scores a near-miss.
    if (!e.nearMissed && dist < PLAYER.nearMissRadius && dist > e.radius + PLAYER.radius) {
      e.nearMissed = true;
      world.nearMisses += 1;
      bumpCombo(world);
      addScore(world, PLAYER.nearMissBonus, p.x, p.y - 26, 'NEAR MISS');
      world.events.push({ type: 'nearmiss' });
    }
    if (e.hp > 0 && dist < e.radius + PLAYER.radius && p.invuln <= 0 && p.dashTimer <= 0) {
      e.hp = 0;
      hurtPlayer(world);
    }
  }
  for (const e of world.enemies) if (e.hp <= 0 && e.age > 0) killEnemy(world, e);
  world.enemies = world.enemies.filter((e) => e.hp > 0);
}

function stepOrbs(world, dt) {
  const p = world.player;
  for (const o of world.orbs) {
    o.life -= dt; o.pulse += dt * 5;
    const dx = p.x - o.x, dy = p.y - o.y;
    const dist = Math.hypot(dx, dy) || 1;
    if (dist < ORB.magnetRadius) {
      o.vx = (dx / dist) * ORB.magnetSpeed;
      o.vy = (dy / dist) * ORB.magnetSpeed;
    } else {
      o.vx *= 0.92; o.vy *= 0.92;
    }
    o.x += o.vx * dt; o.y += o.vy * dt;
    if (dist < PLAYER.radius + ORB.radius + 4) {
      o.life = 0;
      world.orbsCollected += 1;
      bumpCombo(world);
      addScore(world, ORB.score, o.x, o.y - 12);
      world.events.push({ type: 'orb' });
    }
  }
  world.orbs = world.orbs.filter((o) => o.life > 0);
}

function updateFx(world, dt) {
  for (const pt of world.particles) { pt.x += pt.vx * dt; pt.y += pt.vy * dt; pt.life -= dt; }
  world.particles = world.particles.filter((pt) => pt.life > 0);
  for (const f of world.floaters) { f.y -= 34 * dt; f.life -= dt; }
  world.floaters = world.floaters.filter((f) => f.life > 0);
}

function clamp(v, lo, hi) { return Math.max(lo, Math.min(hi, v)); }
