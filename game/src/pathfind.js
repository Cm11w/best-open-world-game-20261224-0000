// Route finding: A* over the tile grid, priced by travel mode, so a click
// prefers roads and raised sunken roads, and a boat stays on the water.

import { passable, travelCost } from './world.js';

const DIRS = [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]];

/** Nearest tile a traveller in this mode can stand on, spiralling outward. */
export function nearestPassable(world, x, y, mode = 'foot', maxRadius = 6) {
  const sx = Math.floor(x);
  const sy = Math.floor(y);
  if (passable(world, sx, sy, mode)) return { x: sx, y: sy };
  for (let r = 1; r <= maxRadius; r++) {
    for (let dy = -r; dy <= r; dy++) {
      for (let dx = -r; dx <= r; dx++) {
        if (Math.max(Math.abs(dx), Math.abs(dy)) !== r) continue;
        if (passable(world, sx + dx, sy + dy, mode)) return { x: sx + dx, y: sy + dy };
      }
    }
  }
  return null;
}

/** A* route as a list of tile centres, or null when no route exists (a lake
 *  with no raised road and no boat is the usual reason). */
export function findRoute(world, from, to, mode = 'foot') {
  const start = nearestPassable(world, from.x, from.y, mode);
  const goal = nearestPassable(world, to.x, to.y, mode);
  if (!start || !goal) return null;
  const W = world.width;
  const key = (x, y) => y * W + x;
  const open = [{ x: start.x, y: start.y, f: 0 }];
  const cameFrom = new Map();
  const costSoFar = new Map([[key(start.x, start.y), 0]]);
  const heuristic = (x, y) => Math.hypot(goal.x - x, goal.y - y) * 0.55;
  let guard = 0;
  while (open.length && guard++ < 60000) {
    let best = 0;
    for (let i = 1; i < open.length; i++) if (open[i].f < open[best].f) best = i;
    const current = open.splice(best, 1)[0];
    if (current.x === goal.x && current.y === goal.y) {
      const route = [];
      let node = current;
      while (node) {
        route.push({ x: node.x + 0.5, y: node.y + 0.5 });
        node = cameFrom.get(key(node.x, node.y));
      }
      return route.reverse();
    }
    const baseCost = costSoFar.get(key(current.x, current.y));
    for (const [dx, dy] of DIRS) {
      const nx = current.x + dx;
      const ny = current.y + dy;
      if (!passable(world, nx, ny, mode)) continue;
      if (dx && dy && (!passable(world, current.x + dx, current.y, mode)
        || !passable(world, current.x, current.y + dy, mode))) continue;
      const step = Math.hypot(dx, dy) * travelCost(world, nx, ny, mode);
      const nextCost = baseCost + step;
      const k = key(nx, ny);
      if (costSoFar.has(k) && costSoFar.get(k) <= nextCost) continue;
      costSoFar.set(k, nextCost);
      cameFrom.set(k, current);
      open.push({ x: nx, y: ny, f: nextCost + heuristic(nx, ny) });
    }
  }
  return null;
}

export function routeLength(route) {
  if (!route) return 0;
  let total = 0;
  for (let i = 1; i < route.length; i++) {
    total += Math.hypot(route[i].x - route[i - 1].x, route[i].y - route[i - 1].y);
  }
  return total;
}
