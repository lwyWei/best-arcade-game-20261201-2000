// arcade-powerups.js — the four drops: shield, rapid fire, spread shot, extra
// life. They drift slowly, expire after a while, and apply on pickup.
// Kinds are drawn as coloured hexagons with a letter so they read at a glance.
import { ARCADE_CONFIG } from './arcade-config.js';
import { randomPick, randomRange } from './arcade-random.js';

export const ARCADE_POWERUP_STYLE = {
  shield: { color: '#48dbfb', letter: 'S' },
  rapid: { color: '#feca57', letter: 'R' },
  spread: { color: '#ff6b81', letter: 'W' },
  life: { color: '#1dd1a1', letter: '+1' },
};

export function maybeDropArcadePowerup(world, x, y) {
  if (world.rng() >= ARCADE_CONFIG.powerupDropChance) return;
  const kind = randomPick(world.rng, ARCADE_CONFIG.powerupKinds);
  world.powerups.push({
    kind,
    x,
    y,
    vx: randomRange(world.rng, -18, 18),
    vy: randomRange(world.rng, -18, 18),
    radius: 13,
    life: ARCADE_CONFIG.powerupLifetime,
    bob: world.rng() * Math.PI * 2,
  });
}

export function updateArcadePowerups(world, dt) {
  for (const powerup of world.powerups) {
    powerup.x += powerup.vx * dt;
    powerup.y += powerup.vy * dt;
    powerup.bob += dt * 2;
    powerup.life -= dt;
    if (powerup.x < powerup.radius) { powerup.x = powerup.radius; powerup.vx = Math.abs(powerup.vx); }
    if (powerup.x > ARCADE_CONFIG.width - powerup.radius) { powerup.x = ARCADE_CONFIG.width - powerup.radius; powerup.vx = -Math.abs(powerup.vx); }
    if (powerup.y < powerup.radius) { powerup.y = powerup.radius; powerup.vy = Math.abs(powerup.vy); }
    if (powerup.y > ARCADE_CONFIG.height - powerup.radius) { powerup.y = ARCADE_CONFIG.height - powerup.radius; powerup.vy = -Math.abs(powerup.vy); }
  }
  world.powerups = world.powerups.filter((p) => p.life > 0);
}

export function applyArcadePowerup(world, kind) {
  const player = world.player;
  const cfg = ARCADE_CONFIG;
  if (kind === 'shield') player.shieldSeconds = cfg.shieldSeconds;
  else if (kind === 'rapid') player.rapidSeconds = cfg.rapidFireSeconds;
  else if (kind === 'spread') player.spreadSeconds = cfg.spreadSeconds;
  else if (kind === 'life') world.lives = Math.min(5, world.lives + 1);
  world.audio.powerup();
}
