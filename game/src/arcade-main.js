// arcade-main.js — boot: size the canvas to the arena, build the world, run the
// frame loop, and apply a screenshot pose when ?shot= is present. The loop
// clamps the frame step so a slow frame never teleports the game.
import { ARCADE_CONFIG } from './arcade-config.js';
import { createArcadeWorld, updateArcadeWorld, handleArcadeKeys, renderArcadeWorld } from './arcade-game.js';
import { applyArcadeShotPose } from './arcade-shots.js';

const canvas = document.getElementById('game');
canvas.width = ARCADE_CONFIG.width;
canvas.height = ARCADE_CONFIG.height;

const urlParams = new URLSearchParams(window.location.search);
const seedParam = Number(urlParams.get('seed'));
const world = createArcadeWorld(canvas, Number.isFinite(seedParam) ? seedParam : 20261201);

window.addEventListener('keydown', (event) => {
  handleArcadeKeys(world, event);
  if (event.code === 'Space') world.audio.unlock();
});
canvas.addEventListener('mousedown', () => world.audio.unlock());

const posed = applyArcadeShotPose(world);

let lastTime = performance.now();
let firstFrameDone = false;
function arcadeFrame(now) {
  const dt = Math.min(0.05, Math.max(0, (now - lastTime) / 1000));
  lastTime = now;
  updateArcadeWorld(world, dt);
  renderArcadeWorld(world);
  if (!firstFrameDone) {
    firstFrameDone = true;
    // Signal screenshot helpers that the first frame has rendered.
    window.__shotReady = true;
  }
  requestAnimationFrame(arcadeFrame);
}

// Expose the world for playtesting from the console.
window.arcadeWorld = world;
window.arcadePosed = posed;

requestAnimationFrame(arcadeFrame);
