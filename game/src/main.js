// main.js — Emberfall Vale game loop and rules.
// You are the Lantern Courier. Elder Bram sends you across the open vale:
// gather three ember shards, have Mira forge the lantern at Windmill Hill,
// drive the brass buggy down the coast road, wake the lighthouse beacon,
// ring the Sky Bell, and come home for the Festival of First Light.
// On foot or by vehicle, by keyboard or mouse — the route is always drawn.

import {
  WORLD, LANDMARKS, QUESTS, SHARDS, NPCS, PICKUPS,
  BUGGY_START, PLAYER_START, landmark,
} from './world.js';
import { drawWorld, VIEW } from './render.js';
import { drawHud, drawFullMap, drawTitle, drawWin } from './hud.js';
import { initInput, moveVector, sprinting, tapped, clearTaps, mouse } from './input.js';
import { ensureAudio, sfx, setEngine } from './audio.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
canvas.width = VIEW.w;
canvas.height = VIEW.h;
initInput(canvas);

const params = new URLSearchParams(location.search);
const shot = params.get('shot');

function freshState() {
  return {
    mode: shot ? 'play' : 'title', // title | play | map | win
    cam: { x: 0, y: 0 }, zoom: 1,
    player: {
      x: PLAYER_START.x, y: PLAYER_START.y, angle: -Math.PI / 2,
      faceX: 0, moving: false, phase: 0, vx: 0, vy: 0,
    },
    buggy: { ...BUGGY_START, speed: 0, wheel: 0 },
    driving: false,
    hearts: 5, maxHearts: 5, stamina: 1, coins: 0, level: 1, xp: 0,
    shardCount: 0, hasLantern: false, beaconLit: false, bellRung: false,
    questIndex: 0, quest: QUESTS[0], questTarget: QUESTS[0].target, questNpc: 'Elder Bram',
    shards: SHARDS.map((s) => ({ ...s, taken: false })),
    pickups: PICKUPS.map((p) => ({ ...p, taken: false })),
    npcs: NPCS.map((n, i) => ({
      ...n, homeX: n.x, homeY: n.y, phase: i * 1.7, moving: false, faceX: 0, wanderT: i,
    })),
    sprites: [], animals: [], particles: [],
    prompt: null, dialogue: null, banner: null, areaToast: null, area: null,
    swing: 0, hurtCd: 0, elapsed: 0, spritesScattered: 0,
    visited: new Set(['town']),
  };
}
let state = freshState();

// Ember sprites haunt the wild places; deer, rabbits and ducks just live here.
function seedCreatures() {
  const haunts = [[560, 470], [1280, 2020], [2980, 540], [2520, 1330], [1780, 700], [3180, 1180]];
  state.sprites = haunts.flatMap(([x, y], i) => [0, 1].map((k) => ({
    x: x + (k ? 190 : -190), y: y + (k ? 120 : -90),
    homeX: x, homeY: y, phase: i * 2 + k * 3, hp: 2, vx: 0, vy: 0,
  })));
  state.animals = [
    { kind: 'deer', x: 1300, y: 760, phase: 0 }, { kind: 'deer', x: 2050, y: 1150, phase: 2 },
    { kind: 'deer', x: 700, y: 1750, phase: 4 }, { kind: 'rabbit', x: 1150, y: 1050, phase: 1 },
    { kind: 'rabbit', x: 1650, y: 1650, phase: 3 }, { kind: 'duck', x: 2380, y: 1420, phase: 0 },
    { kind: 'duck', x: 2620, y: 1240, phase: 2 },
  ].map((a) => ({ ...a, homeX: a.x, homeY: a.y, moving: false, faceX: 1, wanderT: a.phase }));
}
seedCreatures();

function banner(title, sub, t, secs = 3.6) {
  state.banner = { title, sub, until: t + secs };
}
function burst(x, y, color, n = 22, speed = 190) {
  for (let i = 0; i < n; i++) {
    const a = Math.random() * Math.PI * 2, v = speed * (0.3 + Math.random() * 0.9);
    state.particles.push({
      x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 60,
      r: 2.5 + Math.random() * 4, color, life: 0.9, maxLife: 0.9,
    });
  }
}
function gainXp(n) {
  state.xp += n;
  if (state.xp >= state.level * 60) {
    state.xp = 0; state.level++;
    state.hearts = Math.min(state.maxHearts, state.hearts + 1);
    sfx.quest();
  }
}

function setQuest(index, t) {
  state.questIndex = index;
  state.quest = QUESTS[index] || null;
  state.questTarget = state.quest ? state.quest.target : null;
  state.questNpc = [null, null, 'Mira the Smith', null, null, 'Elder Bram'][index] || null;
  if (index === 0) state.questNpc = 'Elder Bram';
  if (index === 1) refreshShardTarget();
  if (state.quest) banner(`★ Quest ${index + 1}: ${state.quest.title}`, state.quest.text, t);
}
function refreshShardTarget() {
  const left = state.shards.filter((s) => !s.taken);
  state.questTarget = left.length
    ? { x: left[0].x, y: left[0].y, label: `Ember Shard — ${left[0].place}` } : null;
}
function completeQuest(t) {
  sfx.quest();
  gainXp(50);
  burst(state.player.x, state.player.y - 40, '#ffc400', 34, 240);
  setQuest(state.questIndex + 1, t);
}

// Talking and the quest hand-ins all flow through E near the right person
// or place; the prompt line always says what E will do.
function interact(t) {
  const p = state.player;
  const near = (x, y, r) => Math.hypot(p.x - x, p.y - y) < r;
  if (state.driving) {
    state.driving = false;
    p.x = state.buggy.x + Math.cos(state.buggy.angle + Math.PI / 2) * 62;
    p.y = state.buggy.y + Math.sin(state.buggy.angle + Math.PI / 2) * 62;
    sfx.door(); setEngine(false);
    return;
  }
  if (near(state.buggy.x, state.buggy.y, 105)) {
    state.driving = true;
    sfx.door(); setEngine(true, 0);
    banner('🚗 The Brass Buggy', 'WASD to drive · Shift boost · Space honk · E get out', t, 2.6);
    return;
  }
  const q = state.quest && state.quest.id;
  if (q === 'elder' && near(818, 1222, 120)) {
    say('Elder Bram', 'Courier! Three ember shards — Pinewatch, the Ruins, Lake Miren. Then Mira forges your lantern.');
    completeQuest(t); return;
  }
  if (q === 'forge' && near(1830, 740, 130)) {
    state.hasLantern = true; sfx.shard();
    say('Mira the Smith', 'There — a lantern that remembers the sun. Buggy is by the plaza. Light that beacon!');
    completeQuest(t); return;
  }
  if (q === 'beacon' && near(3280, 1980, 170)) {
    state.beaconLit = true; sfx.beacon();
    burst(3280, 1780, '#ffe082', 60, 320);
    banner('🔆 The Beacon Wakes!', 'Ten winters of dark, ended. Now the Sky Bell, north-west up the coast road.', t, 4.4);
    completeQuest(t); return;
  }
  if (q === 'bell' && near(3180, 1180, 180)) {
    state.bellRung = true; sfx.bell();
    burst(3180, 1060, '#e8b33d', 50, 280);
    banner('🔔 The Sky Bell Rings!', 'The whole vale heard that. Home to Elder Bram for the festival.', t, 4.4);
    completeQuest(t); return;
  }
  if (q === 'home' && near(818, 1222, 120)) {
    say('Elder Bram', 'First light, courier. The festival is yours.');
    state.mode = 'win'; sfx.fanfare();
    for (let i = 0; i < 5; i++) {
      setTimeout(() => burst(700 + i * 110, 980 - (i % 2) * 90,
        ['#ffc400', '#ef476f', '#57ab5a', '#3e7cb1', '#c77dff'][i], 42, 300), i * 260);
    }
    return;
  }
  const npc = state.npcs.find((n) => near(n.x, n.y, 95));
  if (npc) {
    npc.lineIdx = ((npc.lineIdx || 0) + 1) % npc.lines.length;
    say(npc.name, npc.lines[npc.lineIdx]);
  }
}
function say(name, line) {
  state.dialogue = { name, line };
  sfx.talk();
}

function updatePrompt() {
  const p = state.player;
  const near = (x, y, r) => Math.hypot(p.x - x, p.y - y) < r;
  state.prompt = null;
  if (state.driving) { state.prompt = 'E — get out of the buggy'; return; }
  if (near(state.buggy.x, state.buggy.y, 105)) { state.prompt = 'E — drive the Brass Buggy 🚗'; return; }
  const q = state.quest && state.quest.id;
  if (q === 'elder' && near(818, 1222, 120)) state.prompt = 'E — talk to Elder Bram';
  else if (q === 'forge' && near(1830, 740, 130)) state.prompt = 'E — give Mira the 3 shards 🔨';
  else if (q === 'beacon' && near(3280, 1980, 170)) state.prompt = 'E — light the beacon 🔆';
  else if (q === 'bell' && near(3180, 1180, 180)) state.prompt = 'E — ring the Sky Bell 🔔';
  else if (q === 'home' && near(818, 1222, 120)) state.prompt = 'E — begin the festival 🏮';
  else {
    const npc = state.npcs.find((n) => near(n.x, n.y, 95));
    if (npc) state.prompt = `E — talk to ${npc.name}`;
  }
}

function update(dt, t) {
  state.elapsed += dt;
  const p = state.player;
  const mv = moveVector();

  if (mouse.wheel) {
    state.zoom = Math.max(0.72, Math.min(1.35, state.zoom - mouse.wheel * 0.09));
  }
  if (tapped('m') || (state.mode === 'map' && tapped('escape'))) {
    state.mode = state.mode === 'map' ? 'play' : 'map';
    sfx.pop();
  }
  if (state.mode === 'map') return;

  if (tapped('e')) { ensureAudio(); interact(t); }
  if (state.dialogue && (tapped(' ') || mouse.clicked)) state.dialogue = null;

  if (state.driving) {
    const b = state.buggy;
    const boost = sprinting() ? 1.55 : 1;
    if (mv.y < 0) b.speed += 620 * dt;
    if (mv.y > 0) b.speed -= 520 * dt;
    // Mouse steering: hold and the buggy turns toward the pointer.
    if (mouse.down) {
      const wx = state.cam.x + mouse.x / state.zoom, wy = state.cam.y + mouse.y / state.zoom;
      const want = Math.atan2(wy - b.y, wx - b.x);
      let diff = want - b.angle;
      while (diff > Math.PI) diff -= Math.PI * 2;
      while (diff < -Math.PI) diff += Math.PI * 2;
      b.angle += Math.max(-2.4 * dt, Math.min(2.4 * dt, diff));
      b.speed += 420 * dt;
    }
    b.angle += mv.x * 2.5 * dt * Math.sign(b.speed || 1) * Math.min(1, Math.abs(b.speed) / 220);
    b.speed *= Math.pow(0.32, dt);
    b.speed = Math.max(-260, Math.min(560 * boost, b.speed));
    b.x += Math.cos(b.angle) * b.speed * dt;
    b.y += Math.sin(b.angle) * b.speed * dt;
    b.wheel += b.speed * dt * 0.06;
    b.x = Math.max(60, Math.min(WORLD.w - 60, b.x));
    b.y = Math.max(60, Math.min(WORLD.h - 60, b.y));
    p.x = b.x; p.y = b.y; p.angle = b.angle;
    p.moving = Math.abs(b.speed) > 30;
    if (Math.abs(b.speed) > 240 && Math.random() < 0.55) {
      state.particles.push({
        x: b.x - Math.cos(b.angle) * 52, y: b.y - Math.sin(b.angle) * 52 + 14,
        vx: -Math.cos(b.angle) * 60, vy: -30 - Math.random() * 40,
        r: 5 + Math.random() * 7, color: 'rgba(220,190,140,0.8)', life: 0.7, maxLife: 0.7,
      });
    }
    if (tapped(' ')) sfx.honk();
    setEngine(true, Math.abs(b.speed) / 560);
  } else {
    setEngine(false);
    let vx = mv.x, vy = mv.y;
    // Mouse walk: hold to walk toward the pointer.
    if (mouse.down && !state.dialogue) {
      const wx = state.cam.x + mouse.x / state.zoom, wy = state.cam.y + mouse.y / state.zoom;
      const dx = wx - p.x, dy = wy - p.y, d = Math.hypot(dx, dy);
      if (d > 26) { vx = dx / d; vy = dy / d; }
    }
    const wantSprint = sprinting() && (vx || vy) && state.stamina > 0.02;
    const speed = wantSprint ? 395 : 248;
    state.stamina = Math.max(0, Math.min(1,
      state.stamina + (wantSprint ? -0.34 * dt : 0.24 * dt)));
    p.moving = !!(vx || vy);
    if (p.moving) {
      p.x += vx * speed * dt;
      p.y += vy * speed * dt;
      p.angle = Math.atan2(vy, vx);
      p.faceX = vx;
      if (wantSprint && Math.random() < 0.3) {
        state.particles.push({
          x: p.x, y: p.y + 20, vx: -vx * 40, vy: -16,
          r: 4, color: 'rgba(220,200,160,0.7)', life: 0.45, maxLife: 0.45,
        });
      }
    }
    p.x = Math.max(46, Math.min(WORLD.w - 46, p.x));
    p.y = Math.max(46, Math.min(WORLD.h - 46, p.y));
    // Lantern swing.
    state.swing = Math.max(0, state.swing - dt);
    if ((tapped(' ') || mouse.clicked) && state.swing <= 0 && !state.dialogue) {
      state.swing = 0.28; sfx.swing();
      for (const s of state.sprites) {
        if (Math.hypot(s.x - p.x, s.y - p.y) < 118) {
          s.hp--; s.vx = (s.x - p.x) * 4.4; s.vy = (s.y - p.y) * 4.4;
          burst(s.x, s.y, '#ff9e2c', 14, 170);
          if (s.hp <= 0) {
            state.spritesScattered++; state.coins += 5; gainXp(18); sfx.pop();
            burst(s.x, s.y, '#ffc400', 30, 230);
            s.x = s.homeX + 420; s.y = s.homeY + 320; s.hp = 2; // it reforms far away
          }
        }
      }
    }
  }

  // Shards, coins, hearts.
  for (const sh of state.shards) {
    if (!sh.taken && Math.hypot(sh.x - p.x, sh.y - p.y) < 74) {
      sh.taken = true; state.shardCount++; sfx.shard(); gainXp(30);
      burst(sh.x, sh.y, '#ff9e2c', 36, 240);
      banner(`◆ Ember Shard ${state.shardCount}/3`, sh.place, t, 2.8);
      if (state.quest && state.quest.id === 'shards') {
        if (state.shardCount >= 3) completeQuest(t); else refreshShardTarget();
      }
    }
  }
  for (const pk of state.pickups) {
    if (pk.taken || Math.hypot(pk.x - p.x, pk.y - p.y) > 56) continue;
    pk.taken = true;
    if (pk.kind === 'coin') { state.coins++; sfx.coin(); gainXp(2); }
    else { state.hearts = Math.min(state.maxHearts, state.hearts + 1); sfx.heart(); }
    burst(pk.x, pk.y, pk.kind === 'coin' ? '#ffd54f' : '#ff5d73', 10, 130);
  }

  // NPCs amble around home; animals wander; sprites drift and sting.
  for (const n of state.npcs) {
    n.wanderT -= dt;
    if (n.wanderT < 0) {
      n.wanderT = 2.4 + Math.random() * 3;
      n.tx = n.homeX + (Math.random() - 0.5) * 150;
      n.ty = n.homeY + (Math.random() - 0.5) * 110;
    }
    const dx = (n.tx ?? n.x) - n.x, dy = (n.ty ?? n.y) - n.y, d = Math.hypot(dx, dy);
    n.moving = d > 8;
    if (n.moving) { n.x += (dx / d) * 52 * dt; n.y += (dy / d) * 52 * dt; n.faceX = dx / d; }
  }
  for (const a of state.animals) {
    a.wanderT -= dt;
    if (a.wanderT < 0) {
      a.wanderT = 3 + Math.random() * 4;
      a.tx = a.homeX + (Math.random() - 0.5) * 420;
      a.ty = a.homeY + (Math.random() - 0.5) * 300;
    }
    const dx = (a.tx ?? a.x) - a.x, dy = (a.ty ?? a.y) - a.y, d = Math.hypot(dx, dy);
    a.moving = d > 10;
    if (a.moving) { a.x += (dx / d) * 66 * dt; a.y += (dy / d) * 66 * dt; a.faceX = dx / d; }
  }
  state.hurtCd = Math.max(0, state.hurtCd - dt);
  for (const s of state.sprites) {
    const dx = p.x - s.x, dy = p.y - s.y, d = Math.hypot(dx, dy);
    if (!state.driving && d < 330 && d > 52) { s.vx += (dx / d) * 150 * dt; s.vy += (dy / d) * 150 * dt; }
    s.vx *= Math.pow(0.12, dt); s.vy *= Math.pow(0.12, dt);
    s.x += s.vx * dt + Math.sin(t * 1.4 + s.phase) * 16 * dt;
    s.y += s.vy * dt + Math.cos(t * 1.1 + s.phase) * 13 * dt;
    if (!state.driving && d < 54 && state.hurtCd <= 0) {
      state.hurtCd = 1.1; state.hearts--; sfx.hurt();
      burst(p.x, p.y - 20, '#ff5d73', 16, 180);
      if (state.hearts <= 0) {
        state.hearts = state.maxHearts;
        p.x = PLAYER_START.x; p.y = PLAYER_START.y;
        banner('🏮 The lantern pulls you home', 'You wake in Emberfall Town, hearts restored.', t, 3.4);
      }
    }
  }

  // Landmark discovery toasts.
  for (const lm of LANDMARKS) {
    if (Math.hypot(lm.x - p.x, lm.y - p.y) < 300 && state.area !== lm.id) {
      state.area = lm.id;
      state.areaToast = { name: lm.name, until: t + 2.6 };
      if (!state.visited.has(lm.id)) {
        state.visited.add(lm.id); gainXp(14);
        banner(`✦ Discovered: ${lm.name}`, lm.blurb, t, 3);
      }
    }
  }

  for (const pt of state.particles) {
    pt.x += pt.vx * dt; pt.y += pt.vy * dt; pt.vy += 130 * dt; pt.life -= dt;
  }
  state.particles = state.particles.filter((pt) => pt.life > 0);
  updatePrompt();
}

function frame(now) {
  const t = now / 1000;
  const dt = Math.min(0.05, frame.last ? t - frame.last : 0.016);
  frame.last = t;

  if (state.mode === 'title') {
    // Slow pan across the town behind the title.
    state.cam.x = 900 - VIEW.w / 2 + Math.sin(t * 0.11) * 190;
    state.cam.y = 1150 - VIEW.h / 2 + Math.cos(t * 0.09) * 90;
    if (tapped('enter') || mouse.clicked) {
      ensureAudio(); state.mode = 'play';
      banner('★ Quest 1: A Word with Elder Bram', QUESTS[0].text, t, 4);
    }
  } else if (state.mode === 'win') {
    for (const pt of state.particles) {
      pt.x += pt.vx * dt; pt.y += pt.vy * dt; pt.vy += 130 * dt; pt.life -= dt;
    }
    state.particles = state.particles.filter((pt) => pt.life > 0);
    if (Math.random() < 0.06) {
      burst(300 + Math.random() * 3000, 700 + Math.random() * 600,
        ['#ffc400', '#ef476f', '#57ab5a', '#c77dff'][Math.floor(Math.random() * 4)], 30, 280);
    }
    if (tapped('r')) { state = freshState(); seedCreatures(); state.mode = 'play'; }
    if (tapped('enter')) state.mode = 'play';
  } else if (!shot) {
    update(dt, t);
  }

  if (state.mode !== 'title' && !shot) {
    const focus = state.driving ? state.buggy : state.player;
    const tx = focus.x - VIEW.w / (2 * state.zoom);
    const ty = focus.y - VIEW.h / (2 * state.zoom);
    state.cam.x += (tx - state.cam.x) * Math.min(1, dt * 5.5);
    state.cam.y += (ty - state.cam.y) * Math.min(1, dt * 5.5);
    state.cam.x = Math.max(-140, Math.min(WORLD.w - VIEW.w / state.zoom + 140, state.cam.x));
    state.cam.y = Math.max(-140, Math.min(WORLD.h - VIEW.h / state.zoom + 140, state.cam.y));
  }

  ctx.save();
  ctx.scale(state.zoom, state.zoom);
  drawWorld(ctx, state, t);
  ctx.restore();
  if (state.mode === 'title') drawTitle(ctx, state, t);
  else {
    drawHud(ctx, state, t);
    if (state.mode === 'map') drawFullMap(ctx, state, t);
    if (state.mode === 'win') drawWin(ctx, state, t);
  }
  document.getElementById('status').textContent =
    `${state.quest ? state.quest.title : 'Festival'} · hearts ${state.hearts} · coins ${state.coins}`;
  clearTaps();
  requestAnimationFrame(frame);
}

// Screenshot presets: real game state, staged at the four story beats so
// screenshots/ shows the map, character, route, landmarks, task and buggy.
function stageShot(name) {
  const p = state.player;
  if (name === 'town') {
    state.mode = 'play';
    p.x = 848; p.y = 1332; p.angle = -Math.PI / 2;
    state.cam.x = 900 - VIEW.w / 2; state.cam.y = 1120 - VIEW.h / 2;
    state.prompt = 'E — talk to Elder Bram';
    state.coins = 12; state.shardCount = 0;
  } else if (name === 'map') {
    state.mode = 'map';
    state.questIndex = 2; state.quest = QUESTS[2];
    state.shardCount = 3; state.shards.forEach((s) => { s.taken = true; });
    state.questTarget = QUESTS[2].target; state.questNpc = 'Mira the Smith';
    p.x = 1500; p.y = 980; p.angle = -0.6;
    state.buggy.x = 1460; state.buggy.y = 1030;
    state.cam.x = p.x - VIEW.w / 2; state.cam.y = p.y - VIEW.h / 2;
    state.coins = 38; state.level = 3;
  } else if (name === 'vehicle') {
    state.mode = 'play'; state.driving = true;
    state.questIndex = 3; state.quest = QUESTS[3];
    state.shardCount = 3; state.hasLantern = true;
    state.shards.forEach((s) => { s.taken = true; });
    state.questTarget = QUESTS[3].target; state.questNpc = null;
    state.buggy.x = 2880; state.buggy.y = 1960;
    state.buggy.angle = 0.1; state.buggy.speed = 430;
    p.x = state.buggy.x; p.y = state.buggy.y; p.angle = 0.1;
    state.cam.x = p.x - VIEW.w / 2 + 170; state.cam.y = p.y - VIEW.h / 2 - 40;
    state.prompt = 'E — get out of the buggy';
    state.coins = 57; state.level = 4;
    for (let i = 0; i < 26; i++) {
      state.particles.push({
        x: p.x - 60 - i * 9, y: p.y + 18 + Math.sin(i) * 12,
        vx: -70, vy: -24, r: 5 + (i % 5), color: 'rgba(220,190,140,0.85)',
        life: 0.8, maxLife: 0.8,
      });
    }
  } else if (name === 'shrine') {
    state.mode = 'play';
    state.questIndex = 4; state.quest = QUESTS[4];
    state.shardCount = 3; state.hasLantern = true; state.beaconLit = true;
    state.shards.forEach((s) => { s.taken = true; });
    state.questTarget = QUESTS[4].target; state.questNpc = null;
    p.x = 3180; p.y = 1345; p.angle = -Math.PI / 2;
    state.buggy.x = 3340; state.buggy.y = 1410; state.buggy.angle = -0.5;
    state.cam.x = 3180 - VIEW.w / 2; state.cam.y = 1195 - VIEW.h / 2;
    state.prompt = 'E — ring the Sky Bell';
    state.coins = 84; state.level = 5;
  }
  state.area = null;
}
if (shot) stageShot(shot);

requestAnimationFrame(frame);
