// Villagers and animals: residents stroll around their district centre and
// landmarks, sheep graze the meadow, gulls circle the harbour. They make
// the atlas feel lived in and give errands a face.

import { DISTRICTS, districtCenter } from './districts.js';
import { makeRng } from './random.js';

const NAMES = ['Mara', 'Fen', 'Alba', 'Tomas', 'Wren', 'Ilsa', 'Bram', 'Petal', 'Orin',
  'Ludo', 'Sable', 'Quill', 'Pippa', 'Haldor', 'Rue', 'Cas', 'Mina', 'Sorrel'];
const COATS = ['#c94f4f', '#4f7dc9', '#53a05a', '#c9a44f', '#8a5fc0', '#4fb3a9', '#d97b4f', '#5a6bc9'];

export function createNpcs(seed = 99) {
  const rng = makeRng(seed);
  const npcs = [];
  DISTRICTS.forEach((district, di) => {
    const centre = districtCenter(district);
    for (let i = 0; i < 2; i++) {
      npcs.push({
        name: NAMES[(di * 2 + i) % NAMES.length],
        district: district.id,
        homeX: centre.x + (rng() - 0.5) * 10,
        homeY: centre.y + (rng() - 0.5) * 10,
        x: centre.x + (rng() - 0.5) * 8,
        y: centre.y + (rng() - 0.5) * 8,
        targetX: centre.x,
        targetY: centre.y,
        coat: COATS[(di * 2 + i) % COATS.length],
        phase: rng() * 9,
        wait: rng() * 3,
        facing: rng() * Math.PI * 2,
        moving: false,
      });
    }
  });
  return npcs;
}

export function updateNpcs(npcs, dt, time) {
  for (const npc of npcs) {
    if (npc.wait > 0) {
      npc.wait -= dt;
      npc.moving = false;
      continue;
    }
    const dx = npc.targetX - npc.x;
    const dy = npc.targetY - npc.y;
    const length = Math.hypot(dx, dy);
    if (length < 0.4) {
      npc.wait = 1.5 + ((Math.sin(time * 0.7 + npc.phase) + 1) * 1.6);
      npc.targetX = npc.homeX + Math.sin(time * 0.23 + npc.phase * 3) * 5.5;
      npc.targetY = npc.homeY + Math.cos(time * 0.19 + npc.phase * 2) * 5.5;
      npc.moving = false;
    } else {
      npc.moving = true;
      npc.facing = Math.atan2(dy, dx);
      npc.x += (dx / length) * dt * 1.35;
      npc.y += (dy / length) * dt * 1.35;
      npc.phase += dt * 7;
    }
  }
}

export function createAnimals() {
  const animals = [];
  for (let i = 0; i < 7; i++) {
    animals.push({ kind: 'sheep', x: 62 + i * 2.3, y: 66 + (i % 3) * 2.1, phase: i * 1.9, facing: i });
  }
  for (let i = 0; i < 5; i++) {
    animals.push({ kind: 'deer', x: 64 + i * 3.1, y: 18 + (i % 2) * 3, phase: i * 2.4, facing: -i });
  }
  for (let i = 0; i < 6; i++) {
    animals.push({ kind: 'gull', x: 66 + i * 2.6, y: 128 + (i % 3), phase: i * 1.3, facing: 0 });
  }
  return animals;
}

export function updateAnimals(animals, dt, time) {
  for (const animal of animals) {
    animal.phase += dt * (animal.kind === 'gull' ? 5 : 1.6);
    if (animal.kind === 'gull') {
      animal.x += Math.cos(time * 0.5 + animal.phase) * dt * 2.2;
      animal.y += Math.sin(time * 0.4 + animal.phase) * dt * 1.4;
    } else {
      animal.x += Math.sin(time * 0.22 + animal.phase) * dt * 0.35;
      animal.y += Math.cos(time * 0.18 + animal.phase) * dt * 0.3;
    }
  }
}
