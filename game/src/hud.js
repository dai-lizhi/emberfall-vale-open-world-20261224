// hud.js — everything drawn over the vale: hearts, stamina, coins, the
// quest tracker with its golden route distance, the minimap, the full
// parchment map (M), dialogue, banners, the title and the festival ending.

import { WORLD, LANDMARKS, ROADS, TITLE, SUBTITLE } from './world.js';
import { VIEW } from './render.js';

function rr(ctx, x, y, w, h, r) { ctx.beginPath(); ctx.roundRect(x, y, w, h, r); }
function panel(ctx, x, y, w, h, alpha = 0.82) {
  ctx.fillStyle = `rgba(34,24,14,${alpha})`;
  rr(ctx, x, y, w, h, 14); ctx.fill();
  ctx.strokeStyle = 'rgba(232,179,61,0.85)'; ctx.lineWidth = 2.5;
  rr(ctx, x, y, w, h, 14); ctx.stroke();
}
function text(ctx, s, x, y, size = 16, color = '#fff8e7', align = 'left', weight = 700) {
  ctx.font = `${weight} ${size}px Georgia, serif`;
  ctx.textAlign = align; ctx.fillStyle = color;
  ctx.fillText(s, x, y);
}

export function drawHud(ctx, state, t) {
  // Top-left: hearts, stamina, purse.
  panel(ctx, 16, 14, 286, 104);
  for (let i = 0; i < state.maxHearts; i++) {
    text(ctx, i < state.hearts ? '♥' : '♡', 34 + i * 34, 50, 30,
      i < state.hearts ? '#ff5d73' : 'rgba(255,255,255,0.35)');
  }
  ctx.fillStyle = 'rgba(255,255,255,0.18)'; rr(ctx, 32, 62, 190, 13, 6); ctx.fill();
  ctx.fillStyle = state.stamina > 0.25 ? '#7bd88a' : '#f2c14e';
  rr(ctx, 32, 62, 190 * state.stamina, 13, 6); ctx.fill();
  text(ctx, `◉ ${state.coins}`, 32, 104, 19, '#ffd54f');
  text(ctx, `◆ ${state.shardCount}/3 shards`, 112, 104, 17, '#ffb74d');
  text(ctx, `Lv ${state.level}`, 282, 104, 17, '#a5d6a7', 'right');

  // Compass strip across the top.
  panel(ctx, VIEW.w / 2 - 190, 12, 380, 38, 0.62);
  const dirs = ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW'];
  const heading = ((state.player.angle + Math.PI / 2) / (Math.PI * 2)) * 8;
  for (let i = -4; i <= 4; i++) {
    const idx = ((Math.round(heading) + i) % 8 + 8) % 8;
    const off = (i - (heading - Math.round(heading))) * 52;
    text(ctx, dirs[idx], VIEW.w / 2 + off, 38, idx % 2 ? 14 : 19,
      i === 0 ? '#ffc400' : 'rgba(255,248,231,0.75)', 'center');
  }
  text(ctx, '▼', VIEW.w / 2, 58, 13, '#ffc400', 'center');

  // Quest tracker, top centre under the compass.
  const q = state.quest;
  if (q) {
    panel(ctx, VIEW.w / 2 - 300, 62, 600, 84);
    text(ctx, `★ QUEST ${state.questIndex + 1}/6 — ${q.title}`, VIEW.w / 2, 90, 20, '#ffc400', 'center');
    text(ctx, q.text, VIEW.w / 2, 116, 15.5, '#fff8e7', 'center', 400);
    if (state.questTarget) {
      const d = Math.round(Math.hypot(
        state.questTarget.x - state.player.x, state.questTarget.y - state.player.y) / 10);
      text(ctx, `➤ ${state.questTarget.label} · ${d} m — follow the golden route`,
        VIEW.w / 2, 139, 15, '#ffe082', 'center');
    }
  }

  drawMinimap(ctx, state, t);

  // Bottom control bar.
  panel(ctx, VIEW.w / 2 - 430, VIEW.h - 46, 860, 34, 0.66);
  text(ctx, state.driving
    ? 'WASD drive · Shift boost · Space honk · E get out · M map · mouse steer'
    : 'WASD walk · Shift sprint · E talk / drive buggy · Space/click swing lantern · M map · wheel zoom',
    VIEW.w / 2, VIEW.h - 23, 15.5, '#fff8e7', 'center', 400);

  // Speedometer while driving.
  if (state.driving) {
    panel(ctx, 16, VIEW.h - 128, 168, 72);
    text(ctx, 'BRASS BUGGY', 32, VIEW.h - 106, 13, '#ffe082');
    text(ctx, `${Math.round(Math.abs(state.buggy.speed) / 6)}`, 34, VIEW.h - 66, 40, '#ffc400');
    text(ctx, 'km/h', 104, VIEW.h - 66, 16, '#fff8e7');
  }

  // Interact prompt.
  if (state.prompt) {
    const w = 330;
    panel(ctx, VIEW.w / 2 - w / 2, VIEW.h - 118, w, 42);
    text(ctx, state.prompt, VIEW.w / 2, VIEW.h - 90, 18, '#ffe082', 'center');
  }

  // Dialogue box.
  if (state.dialogue) {
    panel(ctx, 190, VIEW.h - 196, VIEW.w - 380, 96, 0.92);
    text(ctx, state.dialogue.name, 222, VIEW.h - 164, 19, '#ffc400');
    text(ctx, state.dialogue.line, 222, VIEW.h - 134, 18, '#fff8e7', 'left', 400);
    text(ctx, 'E ▸', VIEW.w - 240, VIEW.h - 112, 15, 'rgba(255,248,231,0.7)');
  }

  // Banner announcements (quest complete, new area…).
  if (state.banner && state.banner.until > t) {
    const a = Math.min(1, (state.banner.until - t) / 0.6);
    ctx.globalAlpha = a;
    panel(ctx, VIEW.w / 2 - 340, 168, 680, 74, 0.88);
    text(ctx, state.banner.title, VIEW.w / 2, 200, 26, '#ffc400', 'center');
    if (state.banner.sub) text(ctx, state.banner.sub, VIEW.w / 2, 228, 16, '#fff8e7', 'center', 400);
    ctx.globalAlpha = 1;
  }

  // Area name toast when entering a landmark's ground.
  if (state.areaToast && state.areaToast.until > t) {
    text(ctx, `— ${state.areaToast.name} —`, VIEW.w / 2, 286, 24, 'rgba(255,248,231,0.92)', 'center');
  }
}

function mapXY(x, y, box) {
  return [box.x + (x / WORLD.w) * box.w, box.y + (y / WORLD.h) * box.h];
}

function drawMinimap(ctx, state, t) {
  const box = { x: VIEW.w - 276, y: 14, w: 260, h: 178 };
  panel(ctx, box.x - 8, box.y - 8, box.w + 16, box.h + 40);
  text(ctx, 'EMBERFALL VALE', box.x + box.w / 2, box.y + box.h + 24, 14, '#ffe082', 'center');
  paintMap(ctx, state, box, false, t);
}

function paintMap(ctx, state, box, big, t) {
  ctx.save();
  rr(ctx, box.x, box.y, box.w, box.h, 10); ctx.clip();
  ctx.fillStyle = '#8fbf6a'; ctx.fillRect(box.x, box.y, box.w, box.h);
  ctx.fillStyle = '#eef4f8'; ctx.fillRect(box.x, box.y, box.w, box.h * 0.16);
  ctx.fillStyle = '#ecd29a';
  ctx.beginPath();
  ctx.ellipse(...mapXY(1280, 2050, box), box.w * 0.2, box.h * 0.2, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#2e7fa8';
  ctx.fillRect(box.x + box.w * 0.94, box.y + box.h * 0.34, box.w * 0.06, box.h * 0.66);
  ctx.beginPath();
  ctx.ellipse(...mapXY(2520, 1330, box), box.w * 0.092, box.h * 0.094, 0.15, 0, Math.PI * 2); ctx.fill();
  // Roads.
  ctx.strokeStyle = '#dcbd85'; ctx.lineWidth = big ? 7 : 4; ctx.lineCap = 'round';
  for (const road of ROADS) {
    ctx.beginPath();
    road.forEach(([x, y], i) => {
      const [mx, my] = mapXY(x, y, box);
      i ? ctx.lineTo(mx, my) : ctx.moveTo(mx, my);
    });
    ctx.stroke();
  }
  // Golden route to the quest target.
  if (state.questTarget) {
    const [px, py] = mapXY(state.player.x, state.player.y, box);
    const [qx, qy] = mapXY(state.questTarget.x, state.questTarget.y, box);
    ctx.strokeStyle = '#ffc400'; ctx.lineWidth = big ? 5 : 3.5;
    ctx.setLineDash([2, big ? 13 : 8]); ctx.lineDashOffset = -t * 24;
    ctx.beginPath(); ctx.moveTo(px, py); ctx.lineTo(qx, qy); ctx.stroke();
    ctx.setLineDash([]);
    text(ctx, '★', qx, qy + (big ? 13 : 9), big ? 38 : 26, '#ffc400', 'center');
  }
  // Landmarks.
  for (const lm of LANDMARKS) {
    const [mx, my] = mapXY(lm.x, lm.y, box);
    ctx.fillStyle = '#5a3a1e';
    ctx.beginPath(); ctx.arc(mx, my, big ? 7 : 4.5, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#fff8e7';
    ctx.beginPath(); ctx.arc(mx, my, big ? 3.5 : 2.2, 0, Math.PI * 2); ctx.fill();
    if (big) {
      ctx.font = '700 17px Georgia, serif'; ctx.textAlign = 'center';
      ctx.lineWidth = 4; ctx.strokeStyle = 'rgba(52,36,16,0.8)';
      ctx.strokeText(lm.name, mx, my - 14);
      ctx.fillStyle = '#fff8e7'; ctx.fillText(lm.name, mx, my - 14);
    }
  }
  // Buggy and player arrow.
  const [bx, by] = mapXY(state.buggy.x, state.buggy.y, box);
  text(ctx, '▣', bx, by + 6, big ? 22 : 15, '#177e89', 'center');
  const [px, py] = mapXY(state.player.x, state.player.y, box);
  ctx.save(); ctx.translate(px, py); ctx.rotate(state.player.angle + Math.PI / 2);
  ctx.fillStyle = '#e63946'; ctx.strokeStyle = '#fff'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(0, big ? -15 : -10); ctx.lineTo(big ? 10 : 7, big ? 11 : 8);
  ctx.lineTo(big ? -10 : -7, big ? 11 : 8); ctx.closePath(); ctx.fill(); ctx.stroke();
  ctx.restore();
  ctx.restore();
  ctx.strokeStyle = 'rgba(90,58,30,0.9)'; ctx.lineWidth = 2;
  rr(ctx, box.x, box.y, box.w, box.h, 10); ctx.stroke();
}

// Full parchment map — the "map" the brief asks to see, labels and all.
export function drawFullMap(ctx, state, t) {
  ctx.fillStyle = 'rgba(24,16,8,0.72)';
  ctx.fillRect(0, 0, VIEW.w, VIEW.h);
  const box = { x: 130, y: 78, w: VIEW.w - 260, h: VIEW.h - 220 };
  ctx.fillStyle = '#f2e3c6';
  rr(ctx, box.x - 26, box.y - 52, box.w + 52, box.h + 104, 20); ctx.fill();
  ctx.strokeStyle = '#8a5a33'; ctx.lineWidth = 4;
  rr(ctx, box.x - 26, box.y - 52, box.w + 52, box.h + 104, 20); ctx.stroke();
  text(ctx, 'Map of Emberfall Vale', VIEW.w / 2, box.y - 16, 30, '#5a3a1e', 'center');
  paintMap(ctx, state, box, true, t);
  text(ctx, '★ quest target   ➤ you   ▣ brass buggy   — golden dots: your route   ·   M / Esc to close',
    VIEW.w / 2, box.y + box.h + 40, 17, '#5a3a1e', 'center', 400);
  if (state.quest) {
    text(ctx, `Current task: ${state.quest.title} — ${state.quest.text}`,
      VIEW.w / 2, box.y + box.h + 66, 16, '#7a4a2b', 'center', 400);
  }
}

export function drawTitle(ctx, state, t) {
  const grad = ctx.createLinearGradient(0, 0, 0, VIEW.h);
  grad.addColorStop(0, 'rgba(24,16,40,0.18)');
  grad.addColorStop(0.55, 'rgba(24,16,40,0.05)');
  grad.addColorStop(1, 'rgba(24,16,40,0.62)');
  ctx.fillStyle = grad; ctx.fillRect(0, 0, VIEW.w, VIEW.h);
  text(ctx, '✦  AN OPEN-WORLD COURIER TALE  ✦', VIEW.w / 2, 118, 19, '#ffe082', 'center');
  ctx.font = '900 104px Georgia, serif'; ctx.textAlign = 'center';
  ctx.lineWidth = 12; ctx.strokeStyle = 'rgba(58,32,8,0.9)';
  ctx.strokeText(TITLE, VIEW.w / 2, 224);
  const gold = ctx.createLinearGradient(0, 140, 0, 230);
  gold.addColorStop(0, '#fff3b0'); gold.addColorStop(0.55, '#ffc400'); gold.addColorStop(1, '#e07b2e');
  ctx.fillStyle = gold; ctx.fillText(TITLE, VIEW.w / 2, 224);
  text(ctx, SUBTITLE, VIEW.w / 2, 268, 27, '#fff8e7', 'center', 400);
  panel(ctx, VIEW.w / 2 - 430, 308, 860, 132, 0.78);
  text(ctx, 'Cross a whole vale on foot or by brass buggy: ten landmarks, dirt roads,',
    VIEW.w / 2, 348, 19, '#fff8e7', 'center', 400);
  text(ctx, 'three ember shards, one forged lantern — and a lighthouse to wake.',
    VIEW.w / 2, 378, 19, '#fff8e7', 'center', 400);
  text(ctx, 'WASD walk · E talk & drive · M map · Space swing lantern · mouse walks too',
    VIEW.w / 2, 416, 17, '#ffe082', 'center');
  const pulse = 1 + Math.sin(t * 3.4) * 0.05;
  ctx.save(); ctx.translate(VIEW.w / 2, 512); ctx.scale(pulse, pulse);
  panel(ctx, -210, -36, 420, 72, 0.94);
  text(ctx, '▶  Press ENTER or click to play', 0, 9, 25, '#ffc400', 'center');
  ctx.restore();
  text(ctx, 'A complete original game · runs offline from static files · keyboard + mouse',
    VIEW.w / 2, VIEW.h - 34, 15, 'rgba(255,248,231,0.85)', 'center', 400);
}

export function drawWin(ctx, state, t) {
  ctx.fillStyle = 'rgba(20,14,34,0.55)';
  ctx.fillRect(0, 0, VIEW.w, VIEW.h);
  panel(ctx, VIEW.w / 2 - 400, 130, 800, 400, 0.92);
  text(ctx, '🏮  FESTIVAL OF FIRST LIGHT  🏮', VIEW.w / 2, 196, 34, '#ffc400', 'center');
  text(ctx, 'The beacon burns, the Sky Bell has rung, and Emberfall Vale is lit again.',
    VIEW.w / 2, 240, 19, '#fff8e7', 'center', 400);
  text(ctx, 'You crossed the whole open world — on foot and by brass buggy.',
    VIEW.w / 2, 272, 19, '#fff8e7', 'center', 400);
  const mins = Math.floor(state.elapsed / 60), secs = Math.floor(state.elapsed % 60);
  const rows = [
    ['Time', `${mins}m ${String(secs).padStart(2, '0')}s`],
    ['Coins gathered', `${state.coins}`],
    ['Ember sprites scattered', `${state.spritesScattered}`],
    ['Landmarks visited', `${state.visited.size} / ${LANDMARKS.length}`],
    ['Courier level', `${state.level}`],
  ];
  rows.forEach(([k, v], i) => {
    text(ctx, k, VIEW.w / 2 - 220, 330 + i * 38, 19, '#ffe082');
    text(ctx, v, VIEW.w / 2 + 220, 330 + i * 38, 19, '#fff8e7', 'right');
  });
  text(ctx, 'Press R to play again · keep exploring with ENTER', VIEW.w / 2, 500, 18, '#a5d6a7', 'center');
}
