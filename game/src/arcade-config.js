// arcade-config.js — every tuning number for VOID SALVAGE in one place:
// arena size, player feel, enemy kinds, wave difficulty, powerups, scoring.
// Change a number here and the whole game retunes; no other file holds a magic number.
export const ARCADE_CONFIG = {
  // Arena (logical pixels; the canvas scales to the window).
  width: 960,
  height: 540,
  // Player skiff.
  playerRadius: 14,
  playerThrust: 900,
  playerDrag: 0.92,
  playerMaxSpeed: 340,
  playerFireCooldown: 0.16,
  playerBulletSpeed: 620,
  playerBulletRadius: 4,
  playerInvulnerableSeconds: 2.0,
  startLives: 3,
  // Enemy kinds: radius, speed, health, score, colour, behaviour.
  enemyKinds: {
    rock: { radius: 22, speed: 55, health: 2, score: 50, color: '#ff9f43', drift: true },
    mine: { radius: 14, speed: 40, health: 1, score: 80, color: '#ff4757', drift: true, explosive: true },
    drone: { radius: 16, speed: 95, health: 2, score: 120, color: '#e841ff', chaser: true },
    splitter: { radius: 30, speed: 38, health: 4, score: 150, color: '#2ed573', splitsInto: 'rock' },
  },
  // Waves: each wave spawns this many enemies, faster and sooner than the last.
  waveEnemyCount: (wave) => 6 + wave * 4,
  waveSpawnInterval: (wave) => Math.max(0.45, 1.6 - wave * 0.12),
  waveEnemySpeed: (wave) => 1 + (wave - 1) * 0.09,
  waveUnlocks: { 1: ['rock'], 2: ['rock', 'mine'], 3: ['rock', 'mine', 'drone'], 4: ['rock', 'mine', 'drone', 'splitter'] },
  // Salvage orbs dropped by destroyed enemies.
  orbRadius: 7,
  orbScore: 25,
  orbMagnetRadius: 110,
  // Powerups: drop chance per destroyed enemy, lifetime on the field.
  powerupDropChance: 0.12,
  powerupLifetime: 9,
  powerupKinds: ['shield', 'rapid', 'spread', 'life'],
  rapidFireMultiplier: 0.45,
  rapidFireSeconds: 8,
  spreadSeconds: 10,
  shieldSeconds: 8,
  // Scoring: combo multiplies orb and kill score; a near miss pays for risk.
  comboWindowSeconds: 3.5,
  comboMax: 8,
  nearMissRadius: 46,
  nearMissScore: 15,
  // Presentation.
  backgroundStars: 110,
  shakeDecay: 0.88,
};
