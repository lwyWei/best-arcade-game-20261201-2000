// arcade-enemies.js — the four enemy kinds and how they move: drifting rocks,
// explosive mines, chasing drones, and splitters that break into rocks.
// Spawning picks a kind unlocked by the current wave and drops it at an edge.
import { ARCADE_CONFIG } from './arcade-config.js';
import { randomAngle, randomPick, randomRange, angleTo } from './arcade-random.js';

export function spawnArcadeEnemy(world, kind) {
  const cfg = ARCADE_CONFIG;
  const def = cfg.enemyKinds[kind];
  const rng = world.rng;
  // Spawn just outside a random edge, drifting inward.
  const side = Math.floor(rng() * 4);
  let x;
  let y;
  if (side === 0) { x = randomRange(rng, 0, cfg.width); y = -def.radius - 4; }
  else if (side === 1) { x = cfg.width + def.radius + 4; y = randomRange(rng, 0, cfg.height); }
  else if (side === 2) { x = randomRange(rng, 0, cfg.width); y = cfg.height + def.radius + 4; }
  else { x = -def.radius - 4; y = randomRange(rng, 0, cfg.height); }
  const speed = def.speed * cfg.waveEnemySpeed(world.scoreState.wave);
  const inward = angleTo(x, y, cfg.width / 2, cfg.height / 2) + randomRange(rng, -0.5, 0.5);
  return {
    kind,
    x,
    y,
    vx: Math.cos(inward) * speed,
    vy: Math.sin(inward) * speed,
    radius: def.radius,
    health: def.health,
    maxHealth: def.health,
    score: def.score,
    color: def.color,
    rotation: randomAngle(rng),
    spin: randomRange(rng, -1.5, 1.5),
    hitFlash: 0,
    nearMissPaid: false,
    seed: rng(),
  };
}

export function pickArcadeEnemyKind(world) {
  const unlocked = ARCADE_CONFIG.waveUnlocks[Math.min(world.scoreState.wave, 4)];
  return randomPick(world.rng, unlocked);
}

export function updateArcadeEnemy(world, enemy, dt) {
  const def = ARCADE_CONFIG.enemyKinds[enemy.kind];
  enemy.rotation += enemy.spin * dt;
  enemy.hitFlash = Math.max(0, enemy.hitFlash - dt);
  if (def.chaser) {
    // Drones steer toward the player, capped at their top speed.
    const player = world.player;
    const want = angleTo(enemy.x, enemy.y, player.x, player.y);
    const top = def.speed * ARCADE_CONFIG.waveEnemySpeed(world.scoreState.wave);
    enemy.vx += Math.cos(want) * top * 1.6 * dt;
    enemy.vy += Math.sin(want) * top * 1.6 * dt;
    const speed = Math.hypot(enemy.vx, enemy.vy);
    if (speed > top * 1.4) {
      enemy.vx = (enemy.vx / speed) * top * 1.4;
      enemy.vy = (enemy.vy / speed) * top * 1.4;
    }
  }
  enemy.x += enemy.vx * dt;
  enemy.y += enemy.vy * dt;
  // Drifters bounce softly off the arena walls; chasers clamp inside.
  const margin = enemy.radius + 2;
  if (def.drift) {
    if (enemy.x < margin) { enemy.x = margin; enemy.vx = Math.abs(enemy.vx); }
    if (enemy.x > ARCADE_CONFIG.width - margin) { enemy.x = ARCADE_CONFIG.width - margin; enemy.vx = -Math.abs(enemy.vx); }
    if (enemy.y < margin) { enemy.y = margin; enemy.vy = Math.abs(enemy.vy); }
    if (enemy.y > ARCADE_CONFIG.height - margin) { enemy.y = ARCADE_CONFIG.height - margin; enemy.vy = -Math.abs(enemy.vy); }
  } else {
    enemy.x = Math.max(margin, Math.min(ARCADE_CONFIG.width - margin, enemy.x));
    enemy.y = Math.max(margin, Math.min(ARCADE_CONFIG.height - margin, enemy.y));
  }
}

export function splitArcadeEnemy(world, enemy) {
  // A splitter breaks into two fresh rocks at its position.
  const children = [];
  for (let i = 0; i < 2; i++) {
    const child = spawnArcadeEnemy(world, 'rock');
    child.x = enemy.x + (i === 0 ? -14 : 14);
    child.y = enemy.y;
    child.vx = (i === 0 ? -1 : 1) * 60;
    child.vy = randomRange(world.rng, -40, 40);
    children.push(child);
  }
  return children;
}
