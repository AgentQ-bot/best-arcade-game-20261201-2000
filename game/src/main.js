// main.js — boots ORBWARDEN: canvas, input, the fixed-step loop, sound.
import { createWorld, stepWorld } from './world.js';
import { createInput } from './input.js';
import { render } from './render.js';
import { playEvent } from './audio.js';
import { shotFromQuery, stageShot } from './shots.js';

const canvas = document.getElementById('game-canvas');
const ctx = canvas.getContext('2d');
const input = createInput(canvas);

const staged = shotFromQuery();
const world = createWorld(staged ? staged.seed : (Date.now() % 100000) + 1);
if (staged) stageShot(world, staged.shot, staged.seed);

const STEP = 1 / 60;
let last = performance.now();
let accumulator = 0;

function frame(now) {
  requestAnimationFrame(frame);
  let elapsed = (now - last) / 1000;
  last = now;
  if (elapsed > 0.25) elapsed = 0.25;
  if (staged) {
    // A staged screenshot scene holds still: render it once, exactly.
    render(ctx, world);
    return;
  }
  accumulator += elapsed;
  while (accumulator >= STEP) {
    stepWorld(world, input, STEP);
    accumulator -= STEP;
  }
  for (const event of world.events) playEvent(event);
  world.events.length = 0;
  render(ctx, world);
}

requestAnimationFrame(frame);

// Handle for scripted play-tests: drives the real input and reads real state.
window.__orbwarden = {
  world,
  input,
  snapshot() {
    return {
      phase: world.phase,
      score: world.score,
      lives: world.lives,
      wave: world.wave,
      enemies: world.enemies.length,
      bullets: world.bullets.length,
      kills: world.kills,
      multiplier: world.multiplier,
      playerX: Math.round(world.player.x),
      playerY: Math.round(world.player.y),
    };
  },
};
