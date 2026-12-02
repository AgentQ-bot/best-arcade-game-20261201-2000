// config.js — every tuning number for ORBWARDEN in one place.
export const VIEW_W = 1280;
export const VIEW_H = 800;
export const ARENA = { x: 40, y: 96, w: 1200, h: 664 };

export const PLAYER = {
  radius: 16,
  speed: 340,
  lives: 3,
  fireRate: 7,
  bulletSpeed: 720,
  bulletLife: 0.9,
  invulnTime: 2.0,
  dashSpeed: 980,
  dashTime: 0.16,
  dashCooldown: 0.9,
  nearMissRadius: 46,
  nearMissBonus: 25,
};

export const ENEMY_KINDS = {
  shard:   { radius: 15, hp: 1, speed: 128, score: 50,  color: '#ff3d8a', orbChance: 0.55 },
  weaver:  { radius: 14, hp: 2, speed: 104, score: 80,  color: '#b6ff3d', orbChance: 0.7 },
  bulwark: { radius: 30, hp: 8, speed: 52,  score: 200, color: '#ff8a3d', orbChance: 1.0 },
};

export const ORB = { radius: 9, life: 6.0, score: 15, magnetRadius: 110, magnetSpeed: 260 };
export const COMBO = { window: 2.5, maxMult: 8 };
export const WAVE = { baseBudget: 6, budgetGrowth: 4, spawnInterval: 0.85, bannerTime: 2.2 };

export const COLORS = {
  bg: '#0a0d24', arenaEdge: '#2b3a8f', grid: 'rgba(80,110,255,0.10)',
  player: '#40e0ff', playerCore: '#e8fbff', bullet: '#aef4ff',
  orb: '#ffd23d', text: '#eef2ff', dim: '#8fa3d9', danger: '#ff3d5e',
};
