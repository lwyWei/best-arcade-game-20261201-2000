// arcade-score.js — score, combo multiplier, waves, difficulty ramp and lives.
// One rule, learned in ten seconds: shoot things, grab the orbs, don't die.
// The combo pays for risk: kills and orbs inside the window multiply the score,
// and a near miss (an enemy that brushes past you) pays a bonus.
import { ARCADE_CONFIG } from './arcade-config.js';

export function createArcadeScore() {
  return {
    score: 0,
    combo: 0,
    comboTimer: 0,
    lives: ARCADE_CONFIG.startLives,
    wave: 1,
    waveKills: 0,
    waveTarget: ARCADE_CONFIG.waveEnemyCount(1),
    spawnedThisWave: 0,
    spawnTimer: 0,
    bestCombo: 0,
  };
}

export function arcadeComboMultiplier(score) {
  return 1 + Math.min(score.combo, ARCADE_CONFIG.comboMax);
}

export function addArcadeScore(world, basePoints, x, y) {
  const multiplier = arcadeComboMultiplier(world.scoreState);
  const points = basePoints * multiplier;
  world.scoreState.score += points;
  return points;
}

export function bumpArcadeCombo(world) {
  const s = world.scoreState;
  s.combo += 1;
  s.comboTimer = ARCADE_CONFIG.comboWindowSeconds;
  if (s.combo > s.bestCombo) s.bestCombo = s.combo;
}

export function tickArcadeCombo(world, dt) {
  const s = world.scoreState;
  if (s.comboTimer > 0) {
    s.comboTimer -= dt;
    if (s.comboTimer <= 0) s.combo = 0;
  }
}

export function awardArcadeNearMiss(world, enemy) {
  if (enemy.nearMissPaid) return;
  enemy.nearMissPaid = true;
  const points = addArcadeScore(world, ARCADE_CONFIG.nearMissScore, enemy.x, enemy.y);
  world.stats.nearMisses += 1;
  return points;
}

export function startArcadeWave(world, wave) {
  const s = world.scoreState;
  s.wave = wave;
  s.waveKills = 0;
  s.spawnedThisWave = 0;
  s.waveTarget = ARCADE_CONFIG.waveEnemyCount(wave);
  s.spawnTimer = 0.6;
  world.audio.waveHorn();
}

export function arcadeWaveComplete(world) {
  const s = world.scoreState;
  return s.spawnedThisWave >= s.waveTarget && world.enemies.length === 0;
}

export function arcadeWaveBonus(world) {
  // Clearing a wave pays a bonus that grows with the wave number.
  return 100 * world.scoreState.wave;
}

export function loseArcadeLife(world) {
  const s = world.scoreState;
  if (world.player.shieldSeconds > 0) {
    world.player.shieldSeconds = 0;
    return 'shield';
  }
  s.lives -= 1;
  s.combo = 0;
  s.comboTimer = 0;
  return s.lives > 0 ? 'hit' : 'dead';
}
