// Priority label layer: labels are queued with a priority, then placed so
// none overlap each other, none leave the frame, and none cover HUD zones
// (quest card top-left, minimap top-right, title strip at the bottom).
const HUD_ZONES = [
  { x: 0, y: 0, w: 328, h: 158 },        // quest card
  { x: 1280 - 242, y: 0, w: 242, h: 158 }, // minimap
  { x: 360, y: 0, w: 560, h: 54 },         // travel pills, top centre
  { x: 0, y: 800 - 68, w: 1280, h: 68 },   // title strip
];

export class Labels {
  constructor(ctx, zones = HUD_ZONES) {
    this.ctx = ctx;
    this.zones = zones;
    this.queue = [];
  }

  add(x, y, text, priority = 1, size = 17, accent = false, tone = '') {
    this.queue.push({ x, y, text, priority, size, accent, tone });
  }

  draw() {
    const { ctx } = this;
    const placed = [];
    const items = [...this.queue].sort((a, b) => b.priority - a.priority);
    for (const item of items) {
      ctx.font = `700 ${item.size}px Georgia, 'Times New Roman', serif`;
      const w = ctx.measureText(item.text).width + 26;
      const h = item.size + 16;
      let x = Math.max(10, Math.min(1280 - w - 10, item.x - w / 2));
      let y = Math.max(10, Math.min(800 - 78 - h, item.y - h / 2));
      // Nudge downward/upward until clear of HUD zones and earlier labels.
      for (let tries = 0; tries < 24; tries += 1) {
        const box = { x, y, w, h };
        const hit = [...this.zones, ...placed].some((z) => (
          box.x < z.x + z.w && box.x + box.w > z.x && box.y < z.y + z.h && box.y + box.h > z.y
        ));
        if (!hit) break;
        y += h + 6;
        if (y > 800 - 78 - h) { y = 10; x += 14; }
      }
      placed.push({ x, y, w, h });
      ctx.save();
      const red = item.tone === 'red';
      ctx.fillStyle = red ? 'rgba(96,18,24,0.92)' : 'rgba(16,20,38,0.82)';
      ctx.strokeStyle = red ? '#ff7a7a' : item.accent ? '#f2b544' : 'rgba(240,220,180,0.55)';
      ctx.lineWidth = item.accent || red ? 2.2 : 1.2;
      ctx.beginPath();
      ctx.roundRect(x, y, w, h, h / 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = red ? '#ffd9d9' : item.accent ? '#ffd98a' : '#f4ead2';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(item.text, x + w / 2, y + h / 2 + 1);
      ctx.restore();
    }
    this.queue = [];
  }
}
