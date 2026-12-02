// arcade-shots.js — screenshot poses for the maker's own screenshots.
// ?shot=start shows the title screen, ?shot=play a mid-wave firefight with
// the HUD (score top, lives top-left, wave top-right), ?shot=end the game-over
// screen with its final score. A pose plays the game forward with a fixed
// seed and then freezes it, so the frame is stable and readable.
import { ARCADE_CONFIG } from './arcade-config.js';
import { startArcadeRun, endArcadeRun, updateArcadeWorld } from './arcade-game.js';
import { spawnArcadeEnemy } from './arcade-enemies.js';
import { fireArcadeBullets } from './arcade-bullets.js';
import { spawnArcadeExplosion, spawnArcadeFloater } from './arcade-particles.js';

export function applyArcadeShotPose(world) {
  const params = new URLSearchParams(window.location.search);
  const shot = params.get('shot');
  if (!shot) return false;
  if (shot === 'start') {
    world.state = 'title';
    world.time = 3.2;
    return true;
  }
  if (shot === 'play') {
    poseArcadePlayShot(world);
    return true;
  }
  if (shot === 'end') {
    poseArcadeEndShot(world);
    return true;
  }
  return false;
}

function poseArcadePlayShot(world) {
  // Start a run, then script a few seconds of play: fly in a wide arc,
  // firing, while a wave-3 field fills the arena.
  startArcadeRun(world);
  world.scoreState.wave = 3;
  world.scoreState.score = 2450;
  world.scoreState.combo = 3;
  world.scoreState.comboTimer = 2.4;
  world.scoreState.waveTarget = ARCADE_CONFIG.waveEnemyCount(3);
  world.scoreState.waveKills = 5;
  world.scoreState.spawnedThisWave = 12;
  const input = world.input;
  input.firing = true;
  const steps = 60 * 4;
  for (let i = 0; i < steps; i++) {
    const t = i / 60;
    // Steer the skiff in a slow circle so the pose has motion in it.
    input.mouseX = 480 + Math.cos(t * 1.4) * 260;
    input.mouseY = 270 + Math.sin(t * 1.4) * 160;
    input.left = Math.cos(t * 1.4) < -0.4;
    input.right = Math.cos(t * 1.4) > 0.4;
    input.up = Math.sin(t * 1.4) < -0.4;
    input.down = Math.sin(t * 1.4) > 0.4;
    updateArcadeWorld(world, 1 / 60);
    if (world.state !== 'playing') break;
  }
  // Top the scene up so the frame is busy: extra rocks, a drone, a mine,
  // orbs drifting, one explosion mid-bloom and a powerup on the field.
  const extra = [
    spawnArcadeEnemy(world, 'rock'),
    spawnArcadeEnemy(world, 'drone'),
    spawnArcadeEnemy(world, 'mine'),
    spawnArcadeEnemy(world, 'rock'),
  ];
  extra[0].x = 700; extra[0].y = 150;
  extra[1].x = 220; extra[1].y = 130;
  extra[2].x = 760; extra[2].y = 380;
  extra[3].x = 180; extra[3].y = 400;
  for (const enemy of extra) world.enemies.push(enemy);
  fireArcadeBullets(world, [world.player.angle]);
  world.orbs.push({ x: 560, y: 200, vx: 0, vy: 0, radius: 7, life: 12 });
  world.orbs.push({ x: 420, y: 350, vx: 0, vy: 0, radius: 7, life: 12 });
  world.powerups.push({ kind: 'shield', x: 620, y: 300, vx: 0, vy: 0, radius: 13, life: 9, bob: 0 });
  spawnArcadeExplosion(world, 640, 220, '#ff9f43', 12, 180);
  spawnArcadeFloater(world, 560, 180, '+150', '#ffffff');
  world.waveBanner = 0;
  world.scoreState.lives = 3;
  world.player.invulnerable = 0;
  world.frozen = true;
}

function poseArcadeEndShot(world) {
  startArcadeRun(world);
  world.scoreState.score = 12480;
  world.scoreState.wave = 7;
  world.scoreState.waveKills = 18;
  world.scoreState.waveTarget = ARCADE_CONFIG.waveEnemyCount(7);
  world.stats.kills = 94;
  world.stats.shotsFired = 410;
  world.stats.shotsHit = 266;
  world.stats.nearMisses = 11;
  world.scoreState.bestCombo = 6;
  world.scoreState.lives = 0;
  world.player.alive = false;
  endArcadeRun(world);
  world.waveBanner = 0;
  world.time = 2.0;
  world.frozen = true;
}
