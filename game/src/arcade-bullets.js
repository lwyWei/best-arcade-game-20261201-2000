// arcade-bullets.js — player blaster bolts: spawn, move, expire off-screen.
// Enemy bullets do not exist in this game: mines and drones are the threat,
// and the danger stays readable.
import { ARCADE_CONFIG } from './arcade-config.js';

export function fireArcadeBullets(world, angles) {
  const cfg = ARCADE_CONFIG;
  const player = world.player;
  for (const angle of angles) {
    world.bullets.push({
      x: player.x + Math.cos(angle) * (player.radius + 6),
      y: player.y + Math.sin(angle) * (player.radius + 6),
      vx: Math.cos(angle) * cfg.playerBulletSpeed + player.vx * 0.35,
      vy: Math.sin(angle) * cfg.playerBulletSpeed + player.vy * 0.35,
      radius: cfg.playerBulletRadius,
      life: 0.9,
    });
  }
  world.stats.shotsFired += angles.length;
}

export function updateArcadeBullets(world, dt) {
  const cfg = ARCADE_CONFIG;
  for (const bullet of world.bullets) {
    bullet.x += bullet.vx * dt;
    bullet.y += bullet.vy * dt;
    bullet.life -= dt;
  }
  world.bullets = world.bullets.filter(
    (b) => b.life > 0 && b.x > -20 && b.x < cfg.width + 20 && b.y > -20 && b.y < cfg.height + 20,
  );
}
