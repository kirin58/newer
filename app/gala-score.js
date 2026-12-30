// Shared stage score. All distances are fractions of the available sky.
export const SHOW_PERIOD = 101;
const TAU = Math.PI * 2;
const gold = [1, .84, .61], amber = [1, .64, .31];
const rose = [1, .30, .52], icy = [.34, .68, 1];
const emerald = [.25, 1, .63], violet = [.73, .42, 1];
const pearl = [1, .92, .83], lemon = [1, .91, .35];
const rainbow = [rose, icy, emerald, violet, lemon];
const cues = [];

function add(time, x, y, radius, color, pattern, options = {}) {
  const { secondary = false, speed = 1, origin = x, core = [], duration = 1.45 } = options;
  cues.push([time, x, y, radius, color, core, secondary, speed, pattern, origin, duration]);
}

function mirror(time, distance, y, radius, color, pattern, options = {}) {
  add(time, .5 - distance, y, radius, color, pattern, { ...options, origin: .5 - (options.originDistance ?? distance) });
  add(time, .5 + distance, y, radius, color, pattern, { ...options, origin: .5 + (options.originDistance ?? distance) });
}

// 18–29: an ascending symmetrical fan of silver comets and colorful palms.
for (let i = 0; i < 5; i++) {
  mirror(19 + i * .53, .105 + i * .086, .66 - i * .098, .105 + i * .015,
    i % 2 ? icy : gold, 'palm', { originDistance: .09, duration: 1.35 + i * .08, speed: 1.23 });
}
add(23, .5, .25, .255, pearl, 'chrysanthemum', { core: [rose, icy, emerald] });
mirror(25.0, .235, .36, .19, violet, 'ring', { speed: 1.12 });
add(26.3, .5, .47, .19, emerald, 'peony', { speed: 1.25 });

// 29–42: a parade of jewel-colored rings with contrasting concentric cores.
for (let i = 0; i < 5; i++) {
  add(29.7 + 1.12 * i, .13 + i * .185, .36 - .085 * Math.sin(i), .132,
    rainbow[i], 'ring', { core: [rainbow[(i + 2) % rainbow.length]], speed: 1.12 });
}
mirror(35.9, .23, .36, .19, icy, 'ring', { core: [rose], originDistance: .32 });
add(36.9, .5, .32, .27, rose, 'ring', { core: [lemon, emerald] });
for (let i = 0; i < 5; i++) {
  add(38.3 + i * .20, .12 + i * .19, .62, .088, pearl, 'crackle', { speed: 1.5, secondary: true });
}

// 42–55: two broad golden willows with a silver, pink and emerald crossing.
mirror(42.6, .245, .30, .24, gold, 'willow', { speed: .78 });
add(44.05, .5, .22, .31, amber, 'willow', { speed: .74 });
mirror(46.8, .36, .52, .14, pearl, 'palm', { originDistance: .11, speed: 1.1 });
mirror(48.1, .18, .32, .19, rose, 'chrysanthemum', { originDistance: .39 });
add(49.45, .5, .42, .23, emerald, 'chrysanthemum', { core: [icy, lemon] });

// 55–67: whistling chases cross the bridge followed by two-layer shells.
for (let i = 0; i < 5; i++) {
  add(55.7 + i * .52, .10 + .18 * i, .59 - .24 * Math.sin(i * Math.PI / 4), .12,
    rainbow[i], 'peony', { origin: .09, duration: 1.2, speed: 1.3 });
  add(56 + i * .52, .90 - .18 * i, .41 - .13 * Math.sin(i * Math.PI / 4), .115,
    rainbow[(i + 2) % 5], 'ring', { origin: .91, duration: 1.2, speed: 1.3 });
}
mirror(60.15, .235, .30, .225, gold, 'chrysanthemum', { core: [rose, icy] });
add(61, .5, .25, .30, violet, 'chrysanthemum', { core: [emerald, icy, lemon] });
mirror(62.8, .37, .58, .13, pearl, 'crackle', { secondary: true, speed: 1.3 });

// 67–88: finale builds from low mines to giant gold cascades across the sky.
for (let i = 0; i < 4; i++) {
  mirror(67.0 + i * .62, .08 + i * .105, .64 - i * .115, .115 + i * .014,
    rainbow[i], 'palm', { originDistance: .035, speed: 1.3, duration: 1.12 });
}
mirror(70.0, .285, .33, .23, rose, 'chrysanthemum', { core: [pearl, lemon] });
add(70.8, .5, .24, .29, icy, 'chrysanthemum', { core: [emerald, violet] });
mirror(72.15, .39, .49, .145, pearl, 'crackle', { secondary: true });
mirror(73.5, .235, .28, .245, gold, 'willow', { speed: .85 });
add(74.5, .5, .32, .365, gold, 'chrysanthemum', { core: [rose, icy, emerald, lemon], speed: .85 });
for (let i = 0; i < 7; i++) {
  add(76.25 + .16 * Math.abs(i - 3), .13 + i * .123, .44 - .25 * Math.sin(i * Math.PI / 6), .092,
    pearl, 'crackle', { secondary: true, speed: 1.45 });
}
mirror(77.7, .31, .34, .20, gold, 'willow', { speed: .77, secondary: true });
add(78.45, .5, .365, .42, gold, 'willow', { speed: .70, secondary: true });

const droneAccompaniment = [
  [67.6, .22, .53, .13, icy, [], false, 1.05, 'palm', .10, 1.3],
  [68.15, .78, .53, .13, rose, [], false, 1.05, 'palm', .90, 1.3],
  [70.5, .18, .48, .15, emerald, [pearl], false, 1.1, 'ring', .18, 1.25],
  [71.5, .82, .48, .15, violet, [lemon], false, 1.1, 'ring', .82, 1.25],
  [73.6, .29, .54, .18, gold, [], false, .9, 'willow', .20, 1.4],
  [74.0, .71, .54, .18, gold, [], false, .9, 'willow', .80, 1.4],
  [76.3, .5, .52, .18, rose, [emerald, icy], false, 1.1, 'chrysanthemum', .5, 1.2],
];
export const galaCues = [...cues.map(cue => cue[0] >= 67 ? [cue[0] + 13, ...cue.slice(1)] : cue), ...droneAccompaniment]
  .sort((a, b) => a[0] - b[0]);

// Projection spreads low and small shells over the bridge on wide displays,
// and keeps the large circular shells within the visible sky on narrow ones.
export function stagePosition(nx, radius, width, height, extended) {
  const scale = Math.min(width, height * .95);
  if (!extended) return width * .5 + (nx - .5) * scale;
  const span = Math.min(width * .91, Math.max(scale, width - scale * radius * 2.5));
  const margin = Math.min(width * .5, scale * radius + 7);
  return Math.max(margin, Math.min(width - margin, width * .5 + (nx - .5) * span));
}

// Both rendering paths generate different shapes from the same radial geometry.
export function rayVector(pattern, index, count, rng) {
  const angle = TAU * (index + .65 * rng()) / count;
  let a = angle;
  let length = Math.sqrt(1 - (.94 * rng()) ** 2) * (.87 + .16 * rng());
  if (pattern === 'ring') length = .94 + .065 * rng();
  if (pattern === 'palm') {
    const branch = index % 9;
    a = -Math.PI + .20 + branch * (Math.PI - .40) / 8 + (rng() - .5) * .14;
    length = .63 + .39 * rng();
  }
  if (pattern === 'crackle') length = Math.sqrt(rng()) * (.95 + .10 * rng());
  return [Math.cos(a) * length, Math.sin(a) * length];
}
