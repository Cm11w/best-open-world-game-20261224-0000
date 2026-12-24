// Priority label layer for the world view. Sprites queue their name pills
// here instead of drawing them inline; the layer then keeps only the labels
// a player can actually read: a label is culled when it would sit under the
// task card, minimap, banner, prompt or bottom bar, under the lifted fold
// flap, clipped by the screen edge, or on top of a higher-priority label.
// Each label may offer alternate anchor points (below, above, beside its
// sprite) and the layer uses the first spot that survives, so important
// names move aside instead of disappearing or being covered.
import { INK, roundedRect } from './render-paper.js';

function pointInPolygon(x, y, poly) {
  let inside = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const xi = poly[i].x, yi = poly[i].y, xj = poly[j].x, yj = poly[j].y;
    if ((yi > y) !== (yj > y) && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) inside = !inside;
  }
  return inside;
}
function rectHitsPolygon(r, poly) {
  const pts = [
    { x: r.x, y: r.y }, { x: r.x + r.w, y: r.y },
    { x: r.x, y: r.y + r.h }, { x: r.x + r.w, y: r.y + r.h },
    { x: r.x + r.w / 2, y: r.y + r.h / 2 },
    { x: r.x + r.w / 2, y: r.y }, { x: r.x + r.w / 2, y: r.y + r.h },
    { x: r.x, y: r.y + r.h / 2 }, { x: r.x + r.w, y: r.y + r.h / 2 },
  ];
  return pts.some((p) => pointInPolygon(p.x, p.y, poly));
}
const overlaps = (a, b, pad = 0) =>
  a.x - pad < b.x + b.w && b.x - pad < a.x + a.w &&
  a.y - pad < b.y + b.h && b.y - pad < a.y + a.h;

// cam: {x, y, zoom}; occluders: screen-space rects (HUD); flapPolygon:
// screen-space points of the lifted flap, or null. World labels are drawn
// while the canvas is under the camera transform, so anchors are world
// coordinates and sizes are world units; culling is done in screen space.
export function createLabelLayer(cam, occluders, flapPolygon) {
  const queued = [];
  const toScreen = (x, y) => ({
    x: (x - cam.x) * cam.zoom + 640,
    y: (y - cam.y) * cam.zoom + 407,
  });
  return {
    // label: {text, anchors: [{x, y}...] centre points in world coords,
    // size, fill, color, priority, exemptFlap}
    add(label) { queued.push(label); },
    draw(ctx) {
      const kept = [];
      const ordered = queued
        .map((label, i) => ({ label, i }))
        .sort((a, b) => (b.label.priority - a.label.priority) || (a.i - b.i));
      for (const { label } of ordered) {
        ctx.font = '800 ' + label.size + 'px Georgia, serif';
        const w = ctx.measureText(label.text).width + 22;
        const h = label.size + 11;
        for (const anchor of label.anchors) {
          const c = toScreen(anchor.x, anchor.y);
          const rect = {
            x: c.x - (w * cam.zoom) / 2, y: c.y - (h * cam.zoom) / 2,
            w: w * cam.zoom, h: h * cam.zoom,
          };
          // Fully on screen, clear of HUD, clear of the flap, and clear of
          // every label already kept at a higher priority.
          if (rect.x < 5 || rect.y < 5 || rect.x + rect.w > 1275 || rect.y + rect.h > 795) continue;
          if (occluders.some((o) => overlaps(rect, o, 3))) continue;
          if (flapPolygon && !label.exemptFlap && rectHitsPolygon(rect, flapPolygon)) continue;
          if (kept.some((k) => overlaps(rect, k.rect, 5))) continue;
          kept.push({ label, anchor, rect, w, h });
          break;
        }
      }
      // Draw lowest priority first so the important pills sit on top.
      for (const { label, anchor, w, h } of kept.slice().reverse()) {
        ctx.font = '800 ' + label.size + 'px Georgia, serif';
        ctx.fillStyle = label.fill;
        roundedRect(ctx, anchor.x - w / 2, anchor.y - h / 2, w, h, 8);
        ctx.fill();
        ctx.strokeStyle = INK; ctx.lineWidth = 2; ctx.stroke();
        ctx.fillStyle = label.color;
        ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        ctx.fillText(label.text, anchor.x, anchor.y + 1);
      }
    },
  };
}
