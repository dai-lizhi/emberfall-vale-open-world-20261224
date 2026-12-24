// world.js — Emberfall Vale: one big hand-laid open world.
// A 3600x2400 vale you can cross on foot or in the brass buggy: a clocktower
// town, pine forest, snow ridge, crystal cave, sky shrine, lake, harbour,
// lighthouse point and sunbaked ruins, joined by dirt roads. Everything is
// placed here as data; render.js paints it, main.js runs the quests on it.

export const WORLD = { w: 3600, h: 2400 };
export const TITLE = 'Emberfall Vale';
export const SUBTITLE = 'Lantern Courier of the Open Vale';

// Landmarks: id, name, position, kind (how render.js draws it), blurb.
export const LANDMARKS = [
  { id: 'town', name: 'Emberfall Town', x: 900, y: 1280, kind: 'town',
    blurb: 'Clocktower, market stalls and Elder Bram.' },
  { id: 'pinewatch', name: 'Pinewatch Camp', x: 560, y: 470, kind: 'camp',
    blurb: 'Woodcutters, tents and very tall pines.' },
  { id: 'windmill', name: 'Windmill Hill', x: 1780, y: 700, kind: 'windmill',
    blurb: "Mira the smith forges lanterns here." },
  { id: 'observatory', name: 'Snowpeak Observatory', x: 2180, y: 330, kind: 'observatory',
    blurb: 'A brass dome above the snow line.' },
  { id: 'cave', name: 'Crystal Cave', x: 2980, y: 540, kind: 'cave',
    blurb: 'Violet crystals hum in the dark.' },
  { id: 'shrine', name: 'Sky Shrine', x: 3180, y: 1180, kind: 'shrine',
    blurb: 'Ring the bell and the vale listens.' },
  { id: 'lake', name: 'Lake Miren', x: 2520, y: 1330, kind: 'lake',
    blurb: 'Still water, jumping fish, one old jetty.' },
  { id: 'harbour', name: 'Gull Harbour', x: 2380, y: 2060, kind: 'harbour',
    blurb: 'Fishing boats and crates of oranges.' },
  { id: 'lighthouse', name: 'Lighthouse Point', x: 3280, y: 1980, kind: 'lighthouse',
    blurb: 'Its beacon has slept for ten winters.' },
  { id: 'ruins', name: 'Sunbaked Ruins', x: 1280, y: 2020, kind: 'ruins',
    blurb: 'Broken arches in warm sand.' },
];
export const landmark = (id) => LANDMARKS.find((l) => l.id === id);

// Dirt roads between landmarks, as waypoint polylines. The golden quest
// route is drawn along these, so the way to every task is always visible.
export const ROADS = [
  [[900, 1280], [760, 980], [640, 700], [560, 470]],
  [[900, 1280], [1240, 1120], [1520, 900], [1780, 700]],
  [[1780, 700], [1980, 500], [2180, 330]],
  [[2180, 330], [2580, 420], [2980, 540]],
  [[2980, 540], [3120, 860], [3180, 1180]],
  [[3180, 1180], [3260, 1560], [3280, 1980]],
  [[900, 1280], [1400, 1420], [1960, 1400], [2520, 1330]],
  [[2520, 1330], [2920, 1520], [3180, 1180]],
  [[900, 1280], [1080, 1660], [1280, 2020]],
  [[1280, 2020], [1820, 2080], [2380, 2060]],
  [[2380, 2060], [2860, 2020], [3280, 1980]],
  [[1780, 700], [2140, 980], [2520, 1330]],
  [[900, 1280], [900, 900], [1240, 700], [1780, 700]],
];

// The quest chain: the whole story of the game, town to lighthouse and home.
export const QUESTS = [
  { id: 'elder', title: 'A Word with Elder Bram',
    text: 'Find Elder Bram by the clocktower in Emberfall Town.',
    target: { x: 818, y: 1222, label: 'Elder Bram' } },
  { id: 'shards', title: 'Three Ember Shards',
    text: 'Gather 3 ember shards: Pinewatch, the Ruins, Lake Miren.',
    target: null },
  { id: 'forge', title: 'Forge the Lantern',
    text: 'Carry the shards to Mira at Windmill Hill.',
    target: { x: 1780, y: 700, label: 'Mira the Smith' } },
  { id: 'beacon', title: 'Wake the Lighthouse',
    text: 'Take the brass buggy (E to drive) to Lighthouse Point and light the beacon.',
    target: { x: 3280, y: 1980, label: 'Lighthouse Beacon' } },
  { id: 'bell', title: 'Ring the Sky Bell',
    text: 'Climb to the Sky Shrine and ring the great bell.',
    target: { x: 3180, y: 1180, label: 'Sky Bell' } },
  { id: 'home', title: 'Festival of First Light',
    text: 'Return to Elder Bram — the vale is lit again.',
    target: { x: 818, y: 1222, label: 'Elder Bram' } },
];

// Ember shards for quest 2, one per far corner so you cross the world.
export const SHARDS = [
  { x: 560, y: 380, place: 'Pinewatch Camp' },
  { x: 1280, y: 1920, place: 'Sunbaked Ruins' },
  { x: 2400, y: 1210, place: 'Lake Miren shore' },
];

// People of the vale. Each has a home spot, a colour and something to say.
export const NPCS = [
  { name: 'Elder Bram', role: 'elder', x: 818, y: 1222, coat: '#7a4a2b', hat: '#4a2f1d',
    lines: ['The beacon slept ten winters, courier.',
            'Three ember shards, one lantern, one lit coast. That is the job.'] },
  { name: 'Mira the Smith', role: 'smith', x: 1830, y: 740, coat: '#b5502e', hat: '#333',
    lines: ['Shards in, lantern out. Mind the sparks.',
            'The buggy is yours — roads are faster than boots.'] },
  { name: 'Pip', role: 'kid', x: 820, y: 1360, coat: '#3e7cb1', hat: '#f2c14e',
    lines: ['I counted forty-one clouds today!',
            'Press M and you can see the WHOLE vale.'] },
  { name: 'Old Fen', role: 'fisher', x: 2430, y: 2010, coat: '#4f772d', hat: '#90a955',
    lines: ['Fish jump at Lake Miren when the wind drops.',
            'Gulls stole my sandwich. Twice.'] },
  { name: 'Sister Wren', role: 'keeper', x: 3130, y: 1230, coat: '#6d597a', hat: '#e8e3d9',
    lines: ['The Sky Bell has not rung since the beacon slept.',
            'Ring it after the light returns, courier.'] },
  { name: 'Tomas', role: 'woodcutter', x: 610, y: 520, coat: '#606c38', hat: '#283618',
    lines: ['Pines this tall, you hear the wind first.',
            'Mind the ember sprites — swing your lantern, Space or click.'] },
  { name: 'Captain Rue', role: 'captain', x: 3230, y: 1900, coat: '#1d3557', hat: '#e63946',
    lines: ['No beacon, no night sailing. Light it, courier.',
            'The buggy road hugs the coast — lovely drive.'] },
  { name: 'Ana the Baker', role: 'baker', x: 980, y: 1330, coat: '#e07a5f', hat: '#f4f1de',
    lines: ['Festival buns need a lit beacon, apparently.',
            'Sprint with Shift. Eat later.'] },
];

// Houses of Emberfall Town and the harbour, drawn as roofed cottages.
export const HOUSES = [
  { x: 760, y: 1210, w: 92, h: 70, roof: '#b5502e', wall: '#f2e3c6' },
  { x: 1040, y: 1200, w: 84, h: 66, roof: '#7a4a2b', wall: '#efe0bd' },
  { x: 730, y: 1380, w: 80, h: 62, roof: '#3e7cb1', wall: '#f6ecd4' },
  { x: 1060, y: 1370, w: 96, h: 72, roof: '#606c38', wall: '#f2e3c6' },
  { x: 900, y: 1450, w: 110, h: 76, roof: '#9d4edd', wall: '#f6ecd4' },
  { x: 2280, y: 1990, w: 86, h: 64, roof: '#1d3557', wall: '#eef2f5' },
  { x: 2500, y: 1980, w: 80, h: 60, roof: '#e63946', wall: '#f6ecd4' },
  { x: 1700, y: 800, w: 84, h: 64, roof: '#b5502e', wall: '#f2e3c6' },
];

// Deterministic scatter so every visit (and screenshot) is the same vale.
function rng(seed) {
  let s = seed >>> 0;
  return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296);
}
const rand = rng(20261224);

export const TREES = [];
export const ROCKS = [];
export const FLOWERS = [];
export const TUFTS = [];

function scatter(list, n, place) {
  for (let i = 0; i < n; i++) {
    const p = place();
    if (p) list.push(p);
  }
}
// Pine forest in the north-west, round trees across the meadows.
scatter(TREES, 260, () => {
  const pine = rand() < 0.45;
  const x = pine ? 120 + rand() * 1150 : 150 + rand() * 3300;
  const y = pine ? 120 + rand() * 850 : 250 + rand() * 2000;
  if (y > 1850 && x < 1900) return null;            // keep the desert clear
  if (Math.hypot(x - 900, y - 1280) < 260) return null; // town green
  if (Math.hypot(x - 2520, y - 1330) < 330) return null; // the lake
  for (const lm of LANDMARKS) {
    if (Math.hypot(x - lm.x, y - lm.y) < 250) return null; // landmark clearings
  }
  return { x, y, pine, s: 0.75 + rand() * 0.7, hue: rand() };
});
scatter(ROCKS, 90, () => ({
  x: 120 + rand() * 3360, y: 140 + rand() * 2120, s: 0.6 + rand() * 1.1,
}));
scatter(FLOWERS, 420, () => ({
  x: 80 + rand() * 3440, y: 160 + rand() * 2080,
  c: ['#f2c14e', '#ef476f', '#ffffff', '#c77dff', '#ff8fa3'][Math.floor(rand() * 5)],
}));
scatter(TUFTS, 500, () => ({
  x: 60 + rand() * 3480, y: 120 + rand() * 2160, s: 0.7 + rand() * 0.8,
}));

// Coins and hearts sprinkled along the roads: exploring pays.
export const PICKUPS = [];
for (const road of ROADS) {
  for (let i = 0; i < road.length - 1; i++) {
    const [ax, ay] = road[i], [bx, by] = road[i + 1];
    const steps = Math.floor(Math.hypot(bx - ax, by - ay) / 150);
    for (let k = 1; k < steps; k++) {
      if (rand() < 0.45) continue;
      PICKUPS.push({
        x: ax + (bx - ax) * (k / steps) + (rand() - 0.5) * 60,
        y: ay + (by - ay) * (k / steps) + (rand() - 0.5) * 60,
        kind: rand() < 0.16 ? 'heart' : 'coin',
      });
    }
  }
}

// Where the brass buggy waits, and where the courier starts.
export const BUGGY_START = { x: 1010, y: 1290, angle: -0.4 };
export const PLAYER_START = { x: 900, y: 1330 };
