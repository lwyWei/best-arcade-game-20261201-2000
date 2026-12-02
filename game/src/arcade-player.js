// arcade-player.js — the salvage skiff: thrust movement with drag, mouse aim,
// hold-to-fire blaster, shield, rapid-fire and spread-shot timers, and the
// brief invulnerability after a hit. The player never leaves the arena.
import { ARCADE_CONFIG } from './arcade-config.js';
import { clamp, angleTo } from './arcade-random.js';

export function createArcadePlayer() {
  return {
    x: ARCADE_CONFIG.width / 2,
    y: ARCADE_CONFIG.height / 2,
    vx: 0,
    vy: 0,
    angle: -Math.PI / 2,
    radius: ARCADE_CONFIG.playerRadius,
    fireCooldown: 0,
    invulnerable: 0,
    shieldSeconds: 0,
    rapidSeconds: 0,
    spreadSeconds: 0,
    alive: true,
    thrusting: false,
  };
}

export function resetArcadePlayer(player) {
  player.x = ARCADE_CONFIG.width / 2;
  player.y = ARCADE_CONFIG.height / 2;
  player.vx = 0;
  player.vy = 0;
  player.angle = -Math.PI / 2;
  player.fireCooldown = 0;
  player.invulnerable = ARCADE_CONFIG.playerInvulnerableSeconds;
  player.shieldSeconds = 0;
  player.rapidSeconds = 0;
  player.spreadSeconds = 0;
  player.alive = true;
}

export function updateArcadePlayer(player, input, dt) {
  if (!player.alive) return;
  const cfg = ARCADE_CONFIG;
  let ax = 0;
  let ay = 0;
  if (input.left) ax -= 1;
  if (input.right) ax += 1;
  if (input.up) ay -= 1;
  if (input.down) ay += 1;
  player.thrusting = ax !== 0 || ay !== 0;
  if (player.thrusting) {
    const len = Math.hypot(ax, ay);
    player.vx += (ax / len) * cfg.playerThrust * dt;
    player.vy += (ay / len) * cfg.playerThrust * dt;
  }
  player.vx *= Math.pow(cfg.playerDrag, dt * 60);
  player.vy *= Math.pow(cfg.playerDrag, dt * 60);
  const speed = Math.hypot(player.vx, player.vy);
  if (speed > cfg.playerMaxSpeed) {
    player.vx = (player.vx / speed) * cfg.playerMaxSpeed;
    player.vy = (player.vy / speed) * cfg.playerMaxSpeed;
  }
  player.x = clamp(player.x + player.vx * dt, player.radius, cfg.width - player.radius);
  player.y = clamp(player.y + player.vy * dt, player.radius, cfg.height - player.radius);
  player.angle = angleTo(player.x, player.y, input.mouseX, input.mouseY);
  player.fireCooldown = Math.max(0, player.fireCooldown - dt);
  player.invulnerable = Math.max(0, player.invulnerable - dt);
  player.shieldSeconds = Math.max(0, player.shieldSeconds - dt);
  player.rapidSeconds = Math.max(0, player.rapidSeconds - dt);
  player.spreadSeconds = Math.max(0, player.spreadSeconds - dt);
}

export function arcadePlayerFireInterval(player) {
  const cfg = ARCADE_CONFIG;
  const base = cfg.playerFireCooldown;
  return player.rapidSeconds > 0 ? base * cfg.rapidFireMultiplier : base;
}

export function arcadePlayerCanFire(player, input) {
  return player.alive && input.firing && player.fireCooldown <= 0;
}

export function arcadePlayerShotAngles(player) {
  if (player.spreadSeconds > 0) {
    return [player.angle - 0.22, player.angle, player.angle + 0.22];
  }
  return [player.angle];
}
