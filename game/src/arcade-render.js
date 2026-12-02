// arcade-render.js — everything the player sees: the neon arena, the ship and
// enemies, the HUD (score across the top, lives in the top-left corner, wave
// in the top-right), the title screen and the game-over screen with the final
// score. Bold shapes, high contrast, the nearest threat always the brightest.
import { ARCADE_CONFIG } from './arcade-config.js';
import { ARCADE_POWERUP_STYLE } from './arcade-powerups.js';
import { arcadeComboMultiplier } from './arcade-score.js';

function drawArcadeBackground(ctx, world) {
  const cfg = ARCADE_CONFIG;
  const gradient = ctx.createLinearGradient(0, 0, 0, cfg.height);
  gradient.addColorStop(0, '#0b0620');
  gradient.addColorStop(0.55, '#12082e');
  gradient.addColorStop(1, '#05030f');
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, cfg.width, cfg.height);
  for (const star of world.stars) {
    const twinkle = 0.55 + 0.45 * Math.sin(world.time * 2 + star.twinkle);
    ctx.globalAlpha = twinkle * star.depth;
    ctx.fillStyle = '#cfe8ff';
    ctx.fillRect(star.x, star.y, star.size, star.size);
  }
  ctx.globalAlpha = 1;
  // Two soft nebula glows, fading out at the edges so the arena never looks flat.
  const nebula = (x, y, radius, color) => {
    const glow = ctx.createRadialGradient(x, y, 0, x, y, radius);
    glow.addColorStop(0, color);
    glow.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.globalAlpha = 0.22;
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(x, y, radius, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = 1;
  };
  nebula(cfg.width * 0.82, cfg.height * 0.2, 170, '#7b2ff7');
  nebula(cfg.width * 0.12, cfg.height * 0.85, 130, '#00d2ff');
}

function drawArcadeShip(ctx, player) {
  ctx.save();
  ctx.translate(player.x, player.y);
  ctx.rotate(player.angle);
  if (player.invulnerable > 0 && Math.floor(player.invulnerable * 12) % 2 === 0) {
    ctx.globalAlpha = 0.35;
  }
  // Hull: a sharp dart with a cyan cockpit and an orange engine glow.
  ctx.fillStyle = '#00e5ff';
  ctx.beginPath();
  ctx.moveTo(18, 0);
  ctx.lineTo(-12, -11);
  ctx.lineTo(-7, 0);
  ctx.lineTo(-12, 11);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#e8fbff';
  ctx.beginPath();
  ctx.arc(4, 0, 4.5, 0, Math.PI * 2);
  ctx.fill();
  if (player.thrusting) {
    ctx.fillStyle = '#ffa502';
    ctx.beginPath();
    ctx.moveTo(-12, -5);
    ctx.lineTo(-24 - Math.random() * 8, 0);
    ctx.lineTo(-12, 5);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();
  if (player.shieldSeconds > 0) {
    ctx.save();
    ctx.globalAlpha = 0.55 + 0.25 * Math.sin(worldTimeSeconds(player) * 6);
    ctx.strokeStyle = '#48dbfb';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(player.x, player.y, player.radius + 9, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }
}

function worldTimeSeconds(player) {
  return performance.now() / 1000;
}

function drawArcadeEnemy(ctx, enemy) {
  const def = ARCADE_CONFIG.enemyKinds[enemy.kind];
  ctx.save();
  ctx.translate(enemy.x, enemy.y);
  ctx.rotate(enemy.rotation);
  ctx.fillStyle = enemy.hitFlash > 0 ? '#ffffff' : enemy.color;
  ctx.strokeStyle = enemy.hitFlash > 0 ? '#ffffff' : enemy.color;
  ctx.lineWidth = 2;
  if (enemy.kind === 'rock' || enemy.kind === 'splitter') {
    // Jagged asteroid: a 7-point rock with a dark crater.
    ctx.beginPath();
    const points = 7;
    for (let i = 0; i < points; i++) {
      const a = (i / points) * Math.PI * 2;
      const r = enemy.radius * (0.82 + 0.18 * Math.sin(enemy.seed * 20 + i * 2.4));
      if (i === 0) ctx.moveTo(Math.cos(a) * r, Math.sin(a) * r);
      else ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r);
    }
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = 'rgba(0,0,0,0.35)';
    ctx.beginPath();
    ctx.arc(-enemy.radius * 0.25, -enemy.radius * 0.15, enemy.radius * 0.28, 0, Math.PI * 2);
    ctx.fill();
  } else if (enemy.kind === 'mine') {
    // Spiked mine, pulsing red.
    const pulse = 1 + 0.12 * Math.sin(performance.now() / 130 + enemy.seed * 9);
    ctx.beginPath();
    ctx.arc(0, 0, enemy.radius * 0.8 * pulse, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      ctx.moveTo(Math.cos(a) * enemy.radius * 0.7, Math.sin(a) * enemy.radius * 0.7);
      ctx.lineTo(Math.cos(a) * enemy.radius * 1.35, Math.sin(a) * enemy.radius * 1.35);
    }
    ctx.stroke();
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(0, 0, 3.5, 0, Math.PI * 2);
    ctx.fill();
  } else if (enemy.kind === 'drone') {
    // Hunter drone: a diamond with angry eyes that tracks the player.
    ctx.beginPath();
    ctx.moveTo(enemy.radius, 0);
    ctx.lineTo(0, enemy.radius * 0.7);
    ctx.lineTo(-enemy.radius, 0);
    ctx.lineTo(0, -enemy.radius * 0.7);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(4, -4, 2.5, 0, Math.PI * 2);
    ctx.arc(4, 4, 2.5, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
  // Health pips above tough enemies.
  if (enemy.maxHealth > 2 && enemy.health < enemy.maxHealth) {
    ctx.fillStyle = '#ffffff';
    const w = 26;
    ctx.fillRect(enemy.x - w / 2, enemy.y - enemy.radius - 10, w * (enemy.health / enemy.maxHealth), 3);
  }
  void def;
}

function drawArcadeHud(ctx, world) {
  const cfg = ARCADE_CONFIG;
  const s = world.scoreState;
  ctx.textBaseline = 'top';
  // Score across the top, centred, big and bright.
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 30px "Courier New", monospace';
  ctx.textAlign = 'center';
  ctx.fillText(`SCORE ${String(s.score).padStart(6, '0')}`, cfg.width / 2, 10);
  // Lives counted in the top-left corner as little ships.
  ctx.textAlign = 'left';
  ctx.font = 'bold 15px "Courier New", monospace';
  ctx.fillStyle = '#ff6b81';
  ctx.fillText('LIVES', 16, 14);
  for (let i = 0; i < s.lives; i++) {
    const x = 78 + i * 22;
    const y = 24;
    ctx.fillStyle = '#00e5ff';
    ctx.beginPath();
    ctx.moveTo(x + 8, y);
    ctx.lineTo(x - 5, y - 6);
    ctx.lineTo(x - 2, y);
    ctx.lineTo(x - 5, y + 6);
    ctx.closePath();
    ctx.fill();
  }
  // Wave number in the top-right corner.
  ctx.textAlign = 'right';
  ctx.fillStyle = '#feca57';
  ctx.font = 'bold 20px "Courier New", monospace';
  ctx.fillText(`WAVE ${s.wave}`, cfg.width - 16, 12);
  ctx.fillStyle = '#c8d6ff';
  ctx.font = '14px "Courier New", monospace';
  ctx.fillText(`${s.waveKills}/${s.waveTarget} cleared`, cfg.width - 16, 38);
  // Combo meter under the score while it is hot.
  if (s.combo > 1) {
    const mult = arcadeComboMultiplier(s);
    ctx.textAlign = 'center';
    ctx.fillStyle = '#ff9f43';
    ctx.font = 'bold 18px "Courier New", monospace';
    ctx.fillText(`COMBO x${mult}  ${s.comboTimer.toFixed(1)}s`, cfg.width / 2, 46);
  }
  // Active powerup timers along the bottom-left.
  let line = 0;
  ctx.textAlign = 'left';
  ctx.font = 'bold 14px "Courier New", monospace';
  if (world.player.shieldSeconds > 0) { ctx.fillStyle = '#48dbfb'; ctx.fillText(`SHIELD ${Math.ceil(world.player.shieldSeconds)}s`, 16, cfg.height - 58 + line * 18); line++; }
  if (world.player.rapidSeconds > 0) { ctx.fillStyle = '#feca57'; ctx.fillText(`RAPID ${Math.ceil(world.player.rapidSeconds)}s`, 16, cfg.height - 58 + line * 18); line++; }
  if (world.player.spreadSeconds > 0) { ctx.fillStyle = '#ff6b81'; ctx.fillText(`SPREAD ${Math.ceil(world.player.spreadSeconds)}s`, 16, cfg.height - 58 + line * 18); line++; }
  // Controls help, bottom-right, small and quiet.
  ctx.textAlign = 'right';
  ctx.fillStyle = 'rgba(200,214,255,0.75)';
  ctx.font = '13px "Courier New", monospace';
  ctx.fillText('WASD / ARROWS move · MOUSE aim · HOLD CLICK fire · P pause', cfg.width - 16, cfg.height - 24);
}

function drawArcadeTitle(ctx, world) {
  const cfg = ARCADE_CONFIG;
  ctx.fillStyle = 'rgba(5,3,15,0.62)';
  ctx.fillRect(0, 0, cfg.width, cfg.height);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#00e5ff';
  ctx.font = 'bold 64px "Courier New", monospace';
  ctx.fillText('VOID SALVAGE', cfg.width / 2, 150);
  ctx.fillStyle = '#ff9f43';
  ctx.font = 'bold 22px "Courier New", monospace';
  ctx.fillText('BLAST THE ROCKS · GRAB THE SALVAGE · CHAIN THE COMBO', cfg.width / 2, 205);
  ctx.fillStyle = '#ffffff';
  ctx.font = '18px "Courier New", monospace';
  ctx.fillText('WASD or ARROW KEYS to fly', cfg.width / 2, 280);
  ctx.fillText('MOUSE aims — HOLD CLICK to fire your blaster', cfg.width / 2, 308);
  ctx.fillText('Near misses pay bonus points. Mines explode. Drones hunt you.', cfg.width / 2, 336);
  ctx.fillStyle = '#feca57';
  ctx.font = 'bold 20px "Courier New", monospace';
  const blink = Math.floor(world.time * 2) % 2 === 0;
  if (blink) ctx.fillText('CLICK OR PRESS ENTER TO LAUNCH', cfg.width / 2, 410);
  ctx.fillStyle = '#c8d6ff';
  ctx.font = '15px "Courier New", monospace';
  ctx.fillText('3 lives · waves get faster · powerups: shield, rapid, spread, +1 life', cfg.width / 2, 462);
  if (world.bestScore > 0) {
    ctx.fillStyle = '#ffffff';
    ctx.fillText(`BEST SALVAGE RUN: ${world.bestScore}`, cfg.width / 2, 492);
  }
}

function drawArcadeGameOver(ctx, world) {
  const cfg = ARCADE_CONFIG;
  ctx.fillStyle = 'rgba(10,2,8,0.72)';
  ctx.fillRect(0, 0, cfg.width, cfg.height);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#ff4757';
  ctx.font = 'bold 56px "Courier New", monospace';
  ctx.fillText('GAME OVER', cfg.width / 2, 150);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 34px "Courier New", monospace';
  ctx.fillText(`FINAL SCORE  ${world.scoreState.score}`, cfg.width / 2, 225);
  ctx.fillStyle = '#feca57';
  ctx.font = '20px "Courier New", monospace';
  ctx.fillText(`WAVE ${world.scoreState.wave} REACHED · ${world.stats.kills} DESTROYED · BEST COMBO x${world.scoreState.bestCombo + 1}`, cfg.width / 2, 275);
  ctx.fillStyle = '#c8d6ff';
  ctx.font = '18px "Courier New", monospace';
  ctx.fillText(`Accuracy ${(world.stats.accuracy * 100).toFixed(0)}% · ${world.stats.nearMisses} near-miss bonuses`, cfg.width / 2, 308);
  if (world.scoreState.score >= world.bestScore && world.scoreState.score > 0) {
    ctx.fillStyle = '#1dd1a1';
    ctx.font = 'bold 20px "Courier New", monospace';
    ctx.fillText('NEW BEST RUN!', cfg.width / 2, 345);
  }
  const blink = Math.floor(world.time * 2) % 2 === 0;
  if (blink) {
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 20px "Courier New", monospace';
    ctx.fillText('PRESS R OR CLICK TO FLY AGAIN', cfg.width / 2, 410);
  }
}

function drawArcadePaused(ctx, world) {
  const cfg = ARCADE_CONFIG;
  ctx.fillStyle = 'rgba(5,3,15,0.6)';
  ctx.fillRect(0, 0, cfg.width, cfg.height);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 44px "Courier New", monospace';
  ctx.fillText('PAUSED', cfg.width / 2, cfg.height / 2 - 10);
  ctx.font = '18px "Courier New", monospace';
  ctx.fillText('Press P to resume', cfg.width / 2, cfg.height / 2 + 34);
}

export function renderArcadeGame(ctx, world) {
  const cfg = ARCADE_CONFIG;
  ctx.save();
  if (world.shake > 0.5) {
    ctx.translate((Math.random() - 0.5) * world.shake, (Math.random() - 0.5) * world.shake);
  }
  drawArcadeBackground(ctx, world);
  // Salvage orbs: glowing amber diamonds.
  for (const orb of world.orbs) {
    ctx.save();
    ctx.translate(orb.x, orb.y);
    ctx.rotate(Math.PI / 4);
    ctx.fillStyle = '#feca57';
    ctx.globalAlpha = 0.85;
    ctx.fillRect(-5, -5, 10, 10);
    ctx.restore();
  }
  // Powerups: coloured hexagons with a letter.
  for (const powerup of world.powerups) {
    const style = ARCADE_POWERUP_STYLE[powerup.kind];
    const blink = powerup.life < 3 && Math.floor(powerup.life * 4) % 2 === 0;
    if (blink) continue;
    ctx.save();
    ctx.translate(powerup.x, powerup.y + Math.sin(powerup.bob) * 2);
    ctx.fillStyle = style.color;
    ctx.beginPath();
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2;
      if (i === 0) ctx.moveTo(Math.cos(a) * 13, Math.sin(a) * 13);
      else ctx.lineTo(Math.cos(a) * 13, Math.sin(a) * 13);
    }
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#0b0620';
    ctx.font = 'bold 12px "Courier New", monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(style.letter, 0, 1);
    ctx.restore();
  }
  for (const enemy of world.enemies) drawArcadeEnemy(ctx, enemy);
  // Bullets: hot white cores with cyan glow.
  for (const bullet of world.bullets) {
    ctx.fillStyle = '#7df9ff';
    ctx.beginPath();
    ctx.arc(bullet.x, bullet.y, bullet.radius + 2, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(bullet.x, bullet.y, bullet.radius, 0, Math.PI * 2);
    ctx.fill();
  }
  if (world.player.alive) drawArcadeShip(ctx, world.player);
  // Particles and floating score text.
  for (const particle of world.particles) {
    ctx.globalAlpha = Math.max(0, particle.life / particle.maxLife);
    ctx.fillStyle = particle.color;
    ctx.fillRect(particle.x - particle.size / 2, particle.y - particle.size / 2, particle.size, particle.size);
  }
  ctx.globalAlpha = 1;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = 'bold 15px "Courier New", monospace';
  for (const floater of world.floaters) {
    ctx.globalAlpha = Math.max(0, floater.life);
    ctx.fillStyle = floater.color;
    ctx.fillText(floater.text, floater.x, floater.y);
  }
  ctx.globalAlpha = 1;
  // Wave banner when a new wave starts.
  if (world.waveBanner > 0) {
    ctx.globalAlpha = Math.min(1, world.waveBanner);
    ctx.textAlign = 'center';
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 40px "Courier New", monospace';
    ctx.fillText(`WAVE ${world.scoreState.wave}`, cfg.width / 2, cfg.height / 2 - 30);
    ctx.fillStyle = '#feca57';
    ctx.font = '18px "Courier New", monospace';
    ctx.fillText(`${world.scoreState.waveTarget} hostiles incoming`, cfg.width / 2, cfg.height / 2 + 8);
    ctx.globalAlpha = 1;
  }
  ctx.restore();
  if (world.state === 'playing' || world.state === 'gameover') {
    drawArcadeHud(ctx, world);
  }
  if (world.state === 'title') drawArcadeTitle(ctx, world);
  if (world.state === 'gameover') drawArcadeGameOver(ctx, world);
  if (world.paused) drawArcadePaused(ctx, world);
}
