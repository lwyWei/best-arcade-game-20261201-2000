// arcade-particles.js — explosion sparks, the parallax starfield, and the
// floating score popups. Purely cosmetic: nothing here changes the score.
import { ARCADE_CONFIG } from './arcade-config.js';
import { randomAngle, randomRange } from './arcade-random.js';

export function createArcadeStarfield(rng) {
  const stars = [];
  for (let i = 0; i < ARCADE_CONFIG.backgroundStars; i++) {
    stars.push({
      x: rng() * ARCADE_CONFIG.width,
      y: rng() * ARCADE_CONFIG.height,
      size: randomRange(rng, 0.6, 2.2),
      depth: randomRange(rng, 0.25, 1),
      twinkle: rng() * Math.PI * 2,
    });
  }
  return stars;
}

export function spawnArcadeExplosion(world, x, y, color, count, speed) {
  for (let i = 0; i < count; i++) {
    const angle = randomAngle(world.rng);
    const sp = randomRange(world.rng, speed * 0.3, speed);
    world.particles.push({
      x,
      y,
      vx: Math.cos(angle) * sp,
      vy: Math.sin(angle) * sp,
      life: randomRange(world.rng, 0.35, 0.8),
      maxLife: 0.8,
      size: randomRange(world.rng, 2, 5),
      color,
    });
  }
}

export function spawnArcadeThrust(world, x, y, angle) {
  world.particles.push({
    x,
    y,
    vx: Math.cos(angle + Math.PI) * 120 + randomRange(world.rng, -30, 30),
    vy: Math.sin(angle + Math.PI) * 120 + randomRange(world.rng, -30, 30),
    life: 0.25,
    maxLife: 0.25,
    size: randomRange(world.rng, 2, 4),
    color: '#ffa502',
  });
}

export function spawnArcadeFloater(world, x, y, text, color) {
  world.floaters.push({ x, y, text, color: color || '#ffffff', life: 1.0 });
}

export function updateArcadeParticles(world, dt) {
  for (const particle of world.particles) {
    particle.x += particle.vx * dt;
    particle.y += particle.vy * dt;
    particle.vx *= 0.96;
    particle.vy *= 0.96;
    particle.life -= dt;
  }
  world.particles = world.particles.filter((p) => p.life > 0);
  for (const floater of world.floaters) {
    floater.y -= 34 * dt;
    floater.life -= dt;
  }
  world.floaters = world.floaters.filter((f) => f.life > 0);
}
