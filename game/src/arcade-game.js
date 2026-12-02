// arcade-game.js — the game itself: state machine (title → playing → game over),
// the update step (move, spawn, collide, score), wave flow, and the rules that
// decide every death. One file owns the loop; the other files own one job each.
import { ARCADE_CONFIG } from './arcade-config.js';
import { makeRng, clamp, distanceSquared } from './arcade-random.js';
import { createArcadeAudio } from './arcade-audio.js';
import { createArcadeInput } from './arcade-input.js';
import { createArcadePlayer, resetArcadePlayer, updateArcadePlayer, arcadePlayerCanFire, arcadePlayerFireInterval, arcadePlayerShotAngles } from './arcade-player.js';
import { spawnArcadeEnemy, pickArcadeEnemyKind, updateArcadeEnemy, splitArcadeEnemy } from './arcade-enemies.js';
import { fireArcadeBullets, updateArcadeBullets } from './arcade-bullets.js';
import { maybeDropArcadePowerup, updateArcadePowerups, applyArcadePowerup } from './arcade-powerups.js';
import { createArcadeStarfield, spawnArcadeExplosion, spawnArcadeThrust, spawnArcadeFloater, updateArcadeParticles } from './arcade-particles.js';
import { createArcadeScore, addArcadeScore, bumpArcadeCombo, tickArcadeCombo, awardArcadeNearMiss, startArcadeWave, arcadeWaveComplete, arcadeWaveBonus, loseArcadeLife } from './arcade-score.js';
import { renderArcadeGame } from './arcade-render.js';

export function createArcadeWorld(canvas, seed) {
  const rng = makeRng(seed || 20261201);
  const world = {
    canvas,
    ctx: canvas.getContext('2d'),
    rng,
    time: 0,
    state: 'title',
    paused: false,
    input: createArcadeInput(canvas),
    audio: createArcadeAudio(),
    player: createArcadePlayer(),
    scoreState: createArcadeScore(),
    enemies: [],
    bullets: [],
    orbs: [],
    powerups: [],
    particles: [],
    floaters: [],
    stars: createArcadeStarfield(rng),
    shake: 0,
    waveBanner: 0,
    bestScore: 0,
    stats: { kills: 0, shotsFired: 0, shotsHit: 0, nearMisses: 0, accuracy: 0 },
    frozen: false,
  };
  return world;
}

export function startArcadeRun(world) {
  world.enemies = [];
  world.bullets = [];
  world.orbs = [];
  world.powerups = [];
  world.particles = [];
  world.floaters = [];
  world.scoreState = createArcadeScore();
  world.stats = { kills: 0, shotsFired: 0, shotsHit: 0, nearMisses: 0, accuracy: 0 };
  resetArcadePlayer(world.player);
  world.state = 'playing';
  world.paused = false;
  world.shake = 0;
  world.waveBanner = 1.6;
  startArcadeWave(world, 1);
}

export function endArcadeRun(world) {
  world.state = 'gameover';
  world.stats.accuracy = world.stats.shotsFired > 0 ? world.stats.shotsHit / world.stats.shotsFired : 0;
  if (world.scoreState.score > world.bestScore) world.bestScore = world.scoreState.score;
  world.audio.gameOver();
}

function spawnArcadeOrb(world, x, y) {
  world.orbs.push({
    x,
    y,
    vx: (world.rng() - 0.5) * 60,
    vy: (world.rng() - 0.5) * 60,
    radius: ARCADE_CONFIG.orbRadius,
    life: 12,
  });
}

function destroyArcadeEnemy(world, enemy, index) {
  const s = world.scoreState;
  const def = ARCADE_CONFIG.enemyKinds[enemy.kind];
  const points = addArcadeScore(world, enemy.score, enemy.x, enemy.y);
  spawnArcadeFloater(world, enemy.x, enemy.y - 10, `+${points}`, '#ffffff');
  spawnArcadeExplosion(world, enemy.x, enemy.y, enemy.color, enemy.kind === 'splitter' ? 26 : 16, 220);
  world.audio.explosion(enemy.kind === 'splitter' || def.explosive);
  world.shake = Math.min(14, world.shake + (def.explosive ? 10 : 5));
  world.stats.kills += 1;
  s.waveKills += 1;
  bumpArcadeCombo(world);
  if (enemy.kind === 'splitter') {
    for (const child of splitArcadeEnemy(world, enemy)) world.enemies.push(child);
  }
  if (def.explosive) {
    // A mine's blast hurts nearby enemies too — chain reactions pay off.
    for (const other of [...world.enemies]) {
      if (other === enemy) continue;
      if (distanceSquared(enemy.x, enemy.y, other.x, other.y) < 110 * 110) {
        other.health -= 1;
        other.hitFlash = 0.12;
      }
    }
  }
  spawnArcadeOrb(world, enemy.x, enemy.y);
  if (world.rng() < 0.5) spawnArcadeOrb(world, enemy.x + 16, enemy.y - 8);
  maybeDropArcadePowerup(world, enemy.x, enemy.y);
  world.enemies.splice(index, 1);
}

function hitArcadePlayer(world) {
  const player = world.player;
  if (player.invulnerable > 0 || !player.alive) return;
  const result = loseArcadeLife(world);
  spawnArcadeExplosion(world, player.x, player.y, '#00e5ff', 22, 260);
  world.shake = 14;
  if (result === 'shield') {
    spawnArcadeFloater(world, player.x, player.y - 24, 'SHIELD DOWN!', '#48dbfb');
    player.invulnerable = 1.2;
    world.audio.playerHit();
    return;
  }
  world.audio.playerHit();
  if (result === 'dead') {
    player.alive = false;
    endArcadeRun(world);
    return;
  }
  resetArcadePlayer(player);
  player.invulnerable = ARCADE_CONFIG.playerInvulnerableSeconds;
}

function updateArcadePlaying(world, dt) {
  const s = world.scoreState;
  const player = world.player;
  world.time += dt;
  world.waveBanner = Math.max(0, world.waveBanner - dt);
  world.shake *= ARCADE_CONFIG.shakeDecay;
  tickArcadeCombo(world, dt);

  // Spawning: a steady drip that quickens as the wave goes on.
  if (s.spawnedThisWave < s.waveTarget) {
    s.spawnTimer -= dt;
    if (s.spawnTimer <= 0) {
      world.enemies.push(spawnArcadeEnemy(world, pickArcadeEnemyKind(world)));
      s.spawnedThisWave += 1;
      s.spawnTimer = ARCADE_CONFIG.waveSpawnInterval(s.wave);
    }
  }

  updateArcadePlayer(player, world.input, dt);
  if (player.thrusting) {
    spawnArcadeThrust(world, player.x - Math.cos(player.angle) * 14, player.y - Math.sin(player.angle) * 14, player.angle);
  }
  if (arcadePlayerCanFire(player, world.input)) {
    fireArcadeBullets(world, arcadePlayerShotAngles(player));
    player.fireCooldown = arcadePlayerFireInterval(player);
    world.audio.shoot();
  }

  for (const enemy of world.enemies) updateArcadeEnemy(world, enemy, dt);
  updateArcadeBullets(world, dt);
  updateArcadePowerups(world, dt);
  updateArcadeParticles(world, dt);

  // Orbs drift, then magnetise toward the player when close.
  for (const orb of world.orbs) {
    orb.life -= dt;
    const d2 = distanceSquared(orb.x, orb.y, player.x, player.y);
    if (player.alive && d2 < ARCADE_CONFIG.orbMagnetRadius * ARCADE_CONFIG.orbMagnetRadius) {
      const d = Math.sqrt(d2) || 1;
      orb.vx += ((player.x - orb.x) / d) * 500 * dt;
      orb.vy += ((player.y - orb.y) / d) * 500 * dt;
    }
    orb.x += orb.vx * dt;
    orb.y += orb.vy * dt;
    orb.x = clamp(orb.x, 8, ARCADE_CONFIG.width - 8);
    orb.y = clamp(orb.y, 8, ARCADE_CONFIG.height - 8);
  }
  world.orbs = world.orbs.filter((o) => o.life > 0);

  // Bullets vs enemies.
  for (let bi = world.bullets.length - 1; bi >= 0; bi--) {
    const bullet = world.bullets[bi];
    let spent = false;
    for (let ei = world.enemies.length - 1; ei >= 0; ei--) {
      const enemy = world.enemies[ei];
      const rr = bullet.radius + enemy.radius;
      if (distanceSquared(bullet.x, bullet.y, enemy.x, enemy.y) < rr * rr) {
        enemy.health -= 1;
        enemy.hitFlash = 0.1;
        world.stats.shotsHit += 1;
        spent = true;
        if (enemy.health <= 0) destroyArcadeEnemy(world, enemy, ei);
        break;
      }
    }
    if (spent) world.bullets.splice(bi, 1);
  }

  // Enemies vs player: a clear reason for every death — touch a rock, lose a life.
  if (player.alive && player.invulnerable <= 0) {
    for (let ei = world.enemies.length - 1; ei >= 0; ei--) {
      const enemy = world.enemies[ei];
      const rr = player.radius + enemy.radius - 2;
      if (distanceSquared(player.x, player.y, enemy.x, enemy.y) < rr * rr) {
        if (enemy.kind === 'mine') destroyArcadeEnemy(world, enemy, ei);
        hitArcadePlayer(world);
        break;
      }
      // Near miss: an enemy that brushes past inside the bonus ring pays.
      const near = ARCADE_CONFIG.nearMissRadius + enemy.radius;
      if (!enemy.nearMissPaid && distanceSquared(player.x, player.y, enemy.x, enemy.y) < near * near) {
        const points = awardArcadeNearMiss(world, enemy);
        if (points) {
          spawnArcadeFloater(world, player.x, player.y - 26, `NEAR MISS +${points}`, '#ff9f43');
          world.audio.nearMiss();
        }
      }
    }
  }

  // Orbs vs player.
  if (player.alive) {
    for (let i = world.orbs.length - 1; i >= 0; i--) {
      const orb = world.orbs[i];
      const rr = player.radius + orb.radius;
      if (distanceSquared(player.x, player.y, orb.x, orb.y) < rr * rr) {
        const points = addArcadeScore(world, ARCADE_CONFIG.orbScore, orb.x, orb.y);
        spawnArcadeFloater(world, orb.x, orb.y - 8, `+${points}`, '#feca57');
        bumpArcadeCombo(world);
        world.audio.pickup(s.combo);
        world.orbs.splice(i, 1);
      }
    }
  }

  // Powerups vs player.
  if (player.alive) {
    for (let i = world.powerups.length - 1; i >= 0; i--) {
      const powerup = world.powerups[i];
      const rr = player.radius + powerup.radius;
      if (distanceSquared(player.x, player.y, powerup.x, powerup.y) < rr * rr) {
        applyArcadePowerup(world, powerup.kind);
        spawnArcadeFloater(world, powerup.x, powerup.y - 16, powerup.kind.toUpperCase() + '!', '#ffffff');
        world.powerups.splice(i, 1);
      }
    }
  }

  // Wave cleared: bonus, then the next wave, harder than the last.
  if (arcadeWaveComplete(world)) {
    const bonus = arcadeWaveBonus(world);
    const points = addArcadeScore(world, bonus, player.x, player.y);
    spawnArcadeFloater(world, player.x, player.y - 30, `WAVE BONUS +${points}`, '#1dd1a1');
    world.waveBanner = 1.6;
    startArcadeWave(world, s.wave + 1);
  }
}

export function updateArcadeWorld(world, dt) {
  if (world.frozen) return;
  if (world.state === 'title') {
    world.time += dt;
    updateArcadeParticles(world, dt);
    if (world.input.consumeClick() || world.input.consumeAnyKey()) {
      world.audio.unlock();
      startArcadeRun(world);
    }
    return;
  }
  if (world.state === 'gameover') {
    world.time += dt;
    updateArcadeParticles(world, dt);
    world.shake *= ARCADE_CONFIG.shakeDecay;
    if (world.input.consumeClick()) {
      world.audio.unlock();
      startArcadeRun(world);
    }
    return;
  }
  if (world.paused) return;
  updateArcadePlaying(world, dt);
}

export function handleArcadeKeys(world, event) {
  if (event.code === 'KeyP' && world.state === 'playing') {
    world.paused = !world.paused;
  }
  if (event.code === 'KeyR' && world.state === 'gameover') {
    startArcadeRun(world);
  }
  if (event.code === 'Enter' && world.state === 'title') {
    world.audio.unlock();
    startArcadeRun(world);
  }
  if (event.code === 'KeyM') {
    world.audio.enabled = false;
  }
}

export function renderArcadeWorld(world) {
  renderArcadeGame(world.ctx, world);
}
