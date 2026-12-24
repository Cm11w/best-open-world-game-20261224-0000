// The player: position, facing, walk cycle, stamina and route following.
// Movement itself is resolved by main.js against the world and vehicles.

import { SPEEDS, clamp } from './config.js';

export function createPlayer(x = 69.5, y = 98.5) {
  return {
    x, y,
    vx: 0, vy: 0,
    facing: -Math.PI / 2,
    walkPhase: 0,
    moving: false,
    running: false,
    stamina: 1,
    mode: 'foot',
    vehicleId: null,
    route: null,
    routeIndex: 0,
    discovered: new Set(),
    coins: 24,
    stamps: 0,
    embers: 3,
  };
}

export function footSpeed(player, wantsRun) {
  player.running = Boolean(wantsRun && player.stamina > 0.02);
  return player.running ? SPEEDS.run : SPEEDS.foot;
}

export function updateStamina(player, dt) {
  if (player.running && player.moving) player.stamina = clamp(player.stamina - dt * 0.22, 0, 1);
  else player.stamina = clamp(player.stamina + dt * 0.16, 0, 1);
}

/** Advance along the clicked route; returns the desired velocity or null. */
export function routeVelocity(player, speed) {
  if (!player.route || player.routeIndex >= player.route.length) return null;
  let target = player.route[player.routeIndex];
  let dx = target.x - player.x;
  let dy = target.y - player.y;
  while (Math.hypot(dx, dy) < 0.42 && player.routeIndex < player.route.length - 1) {
    player.routeIndex++;
    target = player.route[player.routeIndex];
    dx = target.x - player.x;
    dy = target.y - player.y;
  }
  const length = Math.hypot(dx, dy);
  if (length < 0.12) {
    player.route = null;
    return null;
  }
  return { vx: (dx / length) * speed, vy: (dy / length) * speed };
}

export function setRoute(player, route) {
  player.route = route;
  player.routeIndex = route && route.length > 1 ? 1 : 0;
}
