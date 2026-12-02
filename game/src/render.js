// render.js — draws ORBWARDEN: arena, sprites, HUD, and every screen.
import { VIEW_W, VIEW_H, ARENA, PLAYER, ENEMY_KINDS, ORB, COLORS } from './config.js';

export function render(ctx, world) {
  ctx.save();
  if (world.shake > 0) {
    const s = world.shake;
    ctx.translate((Math.random() - 0.5) * s, (Math.random() - 0.5) * s);
  }
  drawBackground(ctx, world);
  drawOrbs(ctx, world);
  drawEnemies(ctx, world);
  drawBullets(ctx, world);
  if (world.player.alive && world.phase !== 'start') drawPlayer(ctx, world);
  drawParticles(ctx, world);
  drawFloaters(ctx, world);
  ctx.restore();

  drawHud(ctx, world);
  if (world.phase === 'start') drawStartScreen(ctx, world);
  if (world.phase === 'banner') drawWaveBanner(ctx, world);
  if (world.phase === 'over') drawGameOver(ctx, world);
}

function drawBackground(ctx, world) {
  ctx.fillStyle = COLORS.bg;
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  ctx.strokeStyle = COLORS.grid;
  ctx.lineWidth = 1;
  ctx.beginPath();
  for (let x = ARENA.x; x <= ARENA.x + ARENA.w; x += 60) { ctx.moveTo(x, ARENA.y); ctx.lineTo(x, ARENA.y + ARENA.h); }
  for (let y = ARENA.y; y <= ARENA.y + ARENA.h; y += 60) { ctx.moveTo(ARENA.x, y); ctx.lineTo(ARENA.x + ARENA.w, y); }
  ctx.stroke();
  ctx.strokeStyle = COLORS.arenaEdge;
  ctx.lineWidth = 3;
  ctx.strokeRect(ARENA.x, ARENA.y, ARENA.w, ARENA.h);
  // The Prism Core the warden guards, pulsing at the arena centre.
  const cx = ARENA.x + ARENA.w / 2, cy = ARENA.y + ARENA.h / 2;
  const pulse = 26 + Math.sin(world.time * 2.4) * 4;
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(world.time * 0.5);
  ctx.strokeStyle = 'rgba(255,210,61,0.5)';
  ctx.lineWidth = 3;
  ctx.strokeRect(-pulse / 2, -pulse / 2, pulse, pulse);
  ctx.restore();
}

function drawPlayer(ctx, world) {
  const p = world.player;
  const blink = p.invuln > 0 && Math.floor(world.time * 12) % 2 === 0;
  ctx.save();
  ctx.translate(p.x, p.y);
  ctx.rotate(p.angle);
  ctx.globalAlpha = blink ? 0.35 : 1;
  ctx.shadowColor = COLORS.player;
  ctx.shadowBlur = 18;
  ctx.fillStyle = COLORS.player;
  ctx.beginPath();
  ctx.moveTo(22, 0); ctx.lineTo(-14, 13); ctx.lineTo(-7, 0); ctx.lineTo(-14, -13);
  ctx.closePath();
  ctx.fill();
  ctx.shadowBlur = 0;
  ctx.fillStyle = COLORS.playerCore;
  ctx.beginPath(); ctx.arc(2, 0, 5, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
  // Dash cooldown arc under the warden.
  if (p.dashCooldown > 0) {
    ctx.strokeStyle = 'rgba(64,224,255,0.6)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(p.x, p.y, 24, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * (1 - p.dashCooldown / PLAYER.dashCooldown));
    ctx.stroke();
  }
}

function drawEnemies(ctx, world) {
  for (const e of world.enemies) {
    const spec = ENEMY_KINDS[e.kind];
    ctx.save();
    ctx.translate(e.x, e.y);
    ctx.fillStyle = e.flash > 0 ? '#ffffff' : spec.color;
    ctx.shadowColor = spec.color;
    ctx.shadowBlur = 14;
    const p = world.player;
    const facing = Math.atan2(p.y - e.y, p.x - e.x);
    if (e.kind === 'shard') {
      ctx.rotate(facing);
      ctx.beginPath();
      ctx.moveTo(18, 0); ctx.lineTo(-12, 11); ctx.lineTo(-6, 0); ctx.lineTo(-12, -11);
      ctx.closePath(); ctx.fill();
    } else if (e.kind === 'weaver') {
      ctx.rotate(world.time * 3 + e.phase);
      ctx.beginPath();
      ctx.moveTo(0, -15); ctx.lineTo(11, 0); ctx.lineTo(0, 15); ctx.lineTo(-11, 0);
      ctx.closePath(); ctx.fill();
    } else {
      ctx.rotate(e.age * 0.7);
      ctx.beginPath();
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * Math.PI * 2;
        const px = Math.cos(a) * 30, py = Math.sin(a) * 30;
        if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
      }
      ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#2a1200';
      ctx.beginPath(); ctx.arc(0, 0, 12, 0, Math.PI * 2); ctx.fill();
    }
    ctx.restore();
    if (e.maxHp > 1 && e.hp < e.maxHp) {
      ctx.fillStyle = 'rgba(0,0,0,0.55)';
      ctx.fillRect(e.x - 20, e.y - e.radius - 12, 40, 5);
      ctx.fillStyle = spec.color;
      ctx.fillRect(e.x - 20, e.y - e.radius - 12, 40 * (e.hp / e.maxHp), 5);
    }
  }
}

function drawBullets(ctx, world) {
  ctx.fillStyle = COLORS.bullet;
  ctx.shadowColor = COLORS.bullet;
  ctx.shadowBlur = 8;
  for (const b of world.bullets) {
    ctx.beginPath(); ctx.arc(b.x, b.y, 4, 0, Math.PI * 2); ctx.fill();
  }
  ctx.shadowBlur = 0;
}

function drawOrbs(ctx, world) {
  for (const o of world.orbs) {
    const r = ORB.radius + Math.sin(o.pulse) * 2;
    ctx.save();
    ctx.globalAlpha = o.life < 1.5 ? (Math.floor(world.time * 10) % 2 ? 0.3 : 1) : 1;
    ctx.fillStyle = COLORS.orb;
    ctx.shadowColor = COLORS.orb;
    ctx.shadowBlur = 16;
    ctx.beginPath(); ctx.arc(o.x, o.y, r, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#fff6d8';
    ctx.beginPath(); ctx.arc(o.x - 2, o.y - 2, r * 0.4, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
  }
}

function drawParticles(ctx, world) {
  for (const pt of world.particles) {
    ctx.globalAlpha = Math.max(0, pt.life / pt.maxLife);
    ctx.fillStyle = pt.color;
    ctx.beginPath(); ctx.arc(pt.x, pt.y, pt.size, 0, Math.PI * 2); ctx.fill();
  }
  ctx.globalAlpha = 1;
}

function drawFloaters(ctx, world) {
  ctx.font = 'bold 17px system-ui, sans-serif';
  ctx.textAlign = 'center';
  for (const f of world.floaters) {
    ctx.globalAlpha = Math.max(0, f.life / f.maxLife);
    ctx.fillStyle = '#ffe98a';
    ctx.fillText(f.text, f.x, f.y);
  }
  ctx.globalAlpha = 1;
}

function drawHud(ctx, world) {
  ctx.textBaseline = 'top';
  // Score, top centre.
  ctx.textAlign = 'center';
  ctx.fillStyle = COLORS.dim;
  ctx.font = 'bold 15px system-ui, sans-serif';
  ctx.fillText('S C O R E', VIEW_W / 2, 10);
  ctx.fillStyle = COLORS.text;
  ctx.font = 'bold 42px system-ui, sans-serif';
  ctx.fillText(String(world.score).padStart(6, '0'), VIEW_W / 2, 28);
  if (world.multiplier > 1) {
    ctx.fillStyle = '#ffd23d';
    ctx.font = 'bold 19px system-ui, sans-serif';
    ctx.fillText(`×${world.multiplier} COMBO`, VIEW_W / 2, 72);
  }
  // Lives, top-left corner.
  ctx.textAlign = 'left';
  ctx.fillStyle = COLORS.dim;
  ctx.font = 'bold 15px system-ui, sans-serif';
  ctx.fillText('LIVES', 44, 10);
  for (let i = 0; i < PLAYER.lives; i++) {
    const x = 56 + i * 34, y = 46;
    ctx.fillStyle = i < world.lives ? COLORS.player : 'rgba(143,163,217,0.25)';
    ctx.beginPath();
    ctx.moveTo(x + 12, y); ctx.lineTo(x - 9, y + 9); ctx.lineTo(x - 4, y); ctx.lineTo(x - 9, y - 9);
    ctx.closePath(); ctx.fill();
  }
  // Wave, top-right corner.
  ctx.textAlign = 'right';
  ctx.fillStyle = COLORS.dim;
  ctx.font = 'bold 15px system-ui, sans-serif';
  ctx.fillText('WAVE', VIEW_W - 44, 10);
  ctx.fillStyle = COLORS.text;
  ctx.font = 'bold 42px system-ui, sans-serif';
  ctx.fillText(String(Math.max(1, world.wave)), VIEW_W - 44, 28);
  // Enemies remaining, under the wave.
  ctx.fillStyle = COLORS.dim;
  ctx.font = '15px system-ui, sans-serif';
  const left = world.spawnLeft + world.enemies.length;
  if (world.phase === 'play' || world.phase === 'banner') ctx.fillText(`${left} HOSTILES LEFT`, VIEW_W - 44, 74);
  ctx.textAlign = 'left';
  ctx.fillStyle = COLORS.dim;
  ctx.font = '15px system-ui, sans-serif';
  ctx.fillText(`BEST ${world.best}`, 44, 74);
}

function panel(ctx, w, h) {
  const x = (VIEW_W - w) / 2, y = (VIEW_H - h) / 2;
  ctx.fillStyle = 'rgba(6,8,26,0.88)';
  ctx.fillRect(x, y, w, h);
  ctx.strokeStyle = COLORS.arenaEdge;
  ctx.lineWidth = 2;
  ctx.strokeRect(x, y, w, h);
  return { x, y };
}

function drawStartScreen(ctx, world) {
  panel(ctx, 640, 470);
  ctx.textAlign = 'center';
  ctx.fillStyle = COLORS.player;
  ctx.font = 'bold 64px system-ui, sans-serif';
  ctx.fillText('ORBWARDEN', VIEW_W / 2, 225);
  ctx.fillStyle = '#ffd23d';
  ctx.font = 'bold 20px system-ui, sans-serif';
  ctx.fillText('GUARD THE PRISM CORE', VIEW_W / 2, 300);
  ctx.fillStyle = COLORS.text;
  ctx.font = '19px system-ui, sans-serif';
  ctx.fillText('Shatter the shards. Gather their orbs. Do not fall.', VIEW_W / 2, 335);
  ctx.fillStyle = COLORS.dim;
  ctx.font = '17px system-ui, sans-serif';
  ctx.fillText('WASD / Arrows — move        Mouse — aim, hold to fire', VIEW_W / 2, 385);
  ctx.fillText('SPACE / Right-click — dash through danger', VIEW_W / 2, 415);
  ctx.fillText('Near misses and orb chains raise your ×8 combo', VIEW_W / 2, 445);
  ctx.fillStyle = '#ffd23d';
  ctx.font = 'bold 24px system-ui, sans-serif';
  ctx.fillText('CLICK OR PRESS ENTER TO BEGIN', VIEW_W / 2, 505);
  if (world.best > 0) {
    ctx.fillStyle = COLORS.dim;
    ctx.font = '16px system-ui, sans-serif';
    ctx.fillText(`BEST SCORE ${world.best}`, VIEW_W / 2, 545);
  }
}

function drawWaveBanner(ctx, world) {
  ctx.textAlign = 'center';
  ctx.fillStyle = 'rgba(238,242,255,0.95)';
  ctx.font = 'bold 58px system-ui, sans-serif';
  ctx.fillText(`WAVE ${world.wave}`, VIEW_W / 2, 330);
  ctx.fillStyle = COLORS.dim;
  ctx.font = '19px system-ui, sans-serif';
  const hint = world.wave === 1 ? 'Shards inbound — hold the core'
    : world.wave === 2 ? 'Weavers twist as they close in'
    : world.wave === 3 ? 'Bulwarks take eight hits to shatter'
    : 'They come faster every wave';
  ctx.fillText(hint, VIEW_W / 2, 380);
}

function drawGameOver(ctx, world) {
  panel(ctx, 560, 420);
  ctx.textAlign = 'center';
  ctx.fillStyle = COLORS.danger;
  ctx.font = 'bold 58px system-ui, sans-serif';
  ctx.fillText('GAME OVER', VIEW_W / 2, 245);
  ctx.fillStyle = COLORS.dim;
  ctx.font = 'bold 16px system-ui, sans-serif';
  ctx.fillText('FINAL SCORE', VIEW_W / 2, 320);
  ctx.fillStyle = COLORS.text;
  ctx.font = 'bold 54px system-ui, sans-serif';
  ctx.fillText(String(world.score), VIEW_W / 2, 345);
  ctx.font = '18px system-ui, sans-serif';
  ctx.fillStyle = COLORS.dim;
  ctx.fillText(`Wave ${world.wave}   ·   ${world.kills} shattered   ·   ${world.orbsCollected} orbs   ·   ${world.nearMisses} near misses`, VIEW_W / 2, 425);
  ctx.fillText(world.score >= world.best && world.score > 0 ? 'NEW BEST SCORE' : `BEST ${world.best}`, VIEW_W / 2, 458);
  ctx.fillStyle = '#ffd23d';
  ctx.font = 'bold 22px system-ui, sans-serif';
  ctx.fillText('CLICK OR PRESS ENTER TO RETRY', VIEW_W / 2, 515);
}
