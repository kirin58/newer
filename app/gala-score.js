// Shared stage score. All distances are fractions of the available sky.
export const SHOW_PERIOD = 390; // 6 minutes 30 seconds grand showcase
export const FADE_SECONDS = 4.5; // gradual fade to black after the last shell dies

// The last shell (382.2s, 4s ascent, ~4.75s of scaled fall at .62 speed) ends
// right at SHOW_PERIOD. Hold the clock there while the scene fades to black.
export function darknessAt(elapsed) {
  const p = Math.max(0, Math.min(1, (elapsed - SHOW_PERIOD) / FADE_SECONDS));
  return p * p * (3 - 2 * p);
}
const TAU = Math.PI * 2;
const gold = [1, .84, .61], amber = [1, .64, .31];
const rose = [1, .30, .52], icy = [.34, .68, 1];
const emerald = [.25, 1, .63], violet = [.73, .42, 1];
const pearl = [1, .92, .83], lemon = [1, .91, .35];
const coral = [1, .48, .36], aqua = [.22, .92, 1];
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

// Act 1 tail (9–19s): bridge the opening crown into Act 2 with soft palms and gold dust.
mirror(9.8, .32, .50, .14, pearl, 'palm', { originDistance: .16, speed: 1.05, duration: 1.35 });
add(11.6, .50, .34, .18, gold, 'doubleRing', { core: [rose], speed: .95 });
mirror(13.8, .25, .42, .16, icy, 'star', { speed: 1.05 });
add(15.6, .50, .44, .16, amber, 'crackle', { secondary: true, speed: 1.25 });
mirror(16.9, .36, .36, .17, rose, 'peony', { originDistance: .30, speed: 1.05 });

// Act 2 (19–42s): symmetrical fan of silver comets, palms, and jewel-colored rings.
for (let i = 0; i < 5; i++) {
  mirror(19 + i * .53, .105 + i * .086, .66 - i * .098, .105 + i * .015,
    i % 2 ? icy : gold, 'palm', { originDistance: .09, duration: 1.35 + i * .08, speed: 1.23 });
}
add(23, .5, .25, .255, pearl, 'chrysanthemum', { core: [rose, icy, emerald] });
mirror(25.0, .235, .36, .19, violet, 'ring', { speed: 1.12 });
add(26.3, .5, .47, .19, emerald, 'peony', { speed: 1.25 });

for (let i = 0; i < 5; i++) {
  add(29.7 + 1.12 * i, .13 + i * .185, .36 - .085 * Math.sin(i), .132,
    rainbow[i], 'ring', { core: [rainbow[(i + 2) % rainbow.length]], speed: 1.12 });
}
mirror(35.9, .23, .36, .19, icy, 'ring', { core: [rose], originDistance: .32 });
add(36.9, .5, .32, .27, rose, 'ring', { core: [lemon, emerald] });
for (let i = 0; i < 5; i++) {
  add(38.3 + i * .20, .12 + i * .19, .62, .088, pearl, 'crackle', { speed: 1.5, secondary: true });
}

// Act 3 (42–67s): broad golden willows, whistling chases, and two-layer shells.
mirror(42.6, .245, .30, .24, gold, 'willow', { speed: .78 });
add(44.05, .5, .22, .31, amber, 'willow', { speed: .74 });
mirror(46.8, .36, .52, .14, pearl, 'palm', { originDistance: .11, speed: 1.1 });
mirror(48.1, .18, .32, .19, rose, 'chrysanthemum', { originDistance: .39 });
add(49.45, .5, .42, .23, emerald, 'chrysanthemum', { core: [icy, lemon] });
mirror(52.2, .28, .35, .17, gold, 'star', { speed: 1.05 });

for (let i = 0; i < 5; i++) {
  add(55.7 + i * .52, .10 + .18 * i, .59 - .24 * Math.sin(i * Math.PI / 4), .12,
    rainbow[i], 'peony', { origin: .09, duration: 1.2, speed: 1.3 });
  add(56 + i * .52, .90 - .18 * i, .41 - .13 * Math.sin(i * Math.PI / 4), .115,
    rainbow[(i + 2) % 5], 'ring', { origin: .91, duration: 1.2, speed: 1.3 });
}
mirror(60.15, .235, .30, .225, gold, 'chrysanthemum', { core: [rose, icy] });
add(61, .5, .25, .30, violet, 'chrysanthemum', { core: [emerald, icy, lemon] });
mirror(62.8, .37, .58, .13, pearl, 'crackle', { secondary: true, speed: 1.3 });
add(65.0, .5, .34, .22, aqua, 'doubleRing', { core: [lemon] });

// Act 4 (68–95s): warm rising bridge & drone accompaniment.
for (let i = 0; i < 4; i++) {
  mirror(68.2 + i * .68, .12 + i * .095, .62 - i * .10, .12 + i * .014,
    rainbow[i], 'palm', { originDistance: .08, speed: 1.2, duration: 1.2 });
}
mirror(72.0, .26, .34, .21, rose, 'heart', { speed: .95 });
add(74.2, .50, .30, .26, pearl, 'chrysanthemum', { core: [rose, icy] });
mirror(77.4, .28, .36, .20, gold, 'willow', { speed: .80 });
add(79.5, .50, .27, .32, gold, 'star', { core: [pearl], speed: .92 });
for (let i = 0; i < 5; i++) {
  add(82.4 + i * .35, .14 + i * .18, .44 - .10 * Math.sin(i), .11, pearl, 'crackle', { secondary: true, speed: 1.35 });
}
mirror(86.0, .24, .32, .22, amber, 'willow', { speed: .78 });
add(88.2, .50, .36, .24, violet, 'flower', { core: [lemon], speed: .95 });
mirror(91.2, .31, .44, .18, icy, 'doubleRing', { core: [aqua] });

// Act 5 (95–132s): Love & Starlight — hearts, stars, double rings, pearl rain.
add(95.0, .50, .29, .26, rose, 'heart', { speed: .90 });
mirror(98.0, .30, .38, .18, coral, 'heart', { speed: .96, originDistance: .20 });
for (let i = 0; i < 4; i++) {
  add(101.2 + i * .85, .18 + i * .21, .28 + (i % 2) * .12, .15,
    i % 2 ? lemon : gold, 'star', { speed: 1.05 });
}
add(105.6, .50, .31, .28, pearl, 'doubleRing', { core: [rose, gold], speed: .92 });
mirror(108.4, .24, .34, .22, icy, 'willow', { speed: .78 });
for (let i = 0; i < 6; i++) {
  add(111.5 + i * .45, .12 + i * .15, .52 - .16 * Math.sin(i * Math.PI / 5), .12,
    i % 2 ? rose : pearl, 'flower', { speed: 1.15 });
}
add(116.0, .50, .27, .30, gold, 'star', { core: [lemon, coral], speed: .90 });
mirror(119.5, .28, .33, .22, violet, 'doubleRing', { core: [emerald] });
add(122.4, .50, .36, .26, rose, 'heart', { core: [pearl], speed: .88 });
mirror(125.6, .34, .46, .16, gold, 'crackle', { secondary: true, speed: 1.2 });
add(127.6, .50, .28, .31, amber, 'willow', { speed: .74 });

// Act 6 (132–172s): Cosmic Vortex — spirals, Saturn ringed planets, icy nebulae.
add(132.4, .50, .32, .25, aqua, 'spiral', { speed: .92 });
mirror(135.2, .27, .35, .20, violet, 'spiral', { speed: .95 });
add(138.6, .50, .29, .26, gold, 'saturn', { core: [icy], speed: .88 });
mirror(142.0, .30, .40, .18, icy, 'saturn', { speed: .92 });
for (let i = 0; i < 5; i++) {
  add(145.4 + i * .72, .14 + i * .18, .32 + .14 * (i % 2), .14,
    [icy, aqua, violet, emerald, lemon][i], 'spiral', { speed: 1.08 });
}
add(150.2, .50, .28, .30, violet, 'saturn', { core: [pearl, rose], speed: .86 });
mirror(153.6, .25, .36, .22, emerald, 'doubleRing', { core: [aqua] });
add(156.8, .50, .34, .27, aqua, 'spiral', { core: [pearl], speed: .90 });
mirror(160.2, .32, .45, .17, pearl, 'crossette', { speed: 1.02 });
add(163.0, .50, .30, .31, icy, 'chrysanthemum', { core: [aqua, violet, lemon], speed: .86 });
mirror(166.4, .24, .32, .22, gold, 'saturn', { speed: .88 });
add(169.5, .50, .42, .20, pearl, 'crackle', { secondary: true, speed: 1.25 });

// Act 7 (172–215s): Splitting Crossettes & Lotus Garden.
mirror(172.6, .24, .34, .20, gold, 'crossette', { speed: .96 });
add(175.0, .50, .30, .24, coral, 'flower', { core: [lemon], speed: .92 });
mirror(177.8, .33, .42, .18, rose, 'flower', { speed: .98 });
for (let i = 0; i < 5; i++) {
  add(180.6 + i * .68, .12 + i * .19, .38 - .12 * Math.sin(i * Math.PI / 4), .14,
    i % 2 ? gold : pearl, 'crossette', { speed: 1.05 });
}
add(185.4, .50, .27, .30, emerald, 'flower', { core: [lemon, rose], speed: .88 });
mirror(188.6, .28, .35, .21, amber, 'crossette', { speed: .92 });
add(191.8, .50, .33, .26, rose, 'heart', { speed: .90 });
mirror(194.8, .22, .30, .19, violet, 'flower', { core: [aqua], speed: .95 });
for (let i = 0; i < 6; i++) {
  add(198.2 + i * .42, .10 + i * .16, .54 - .15 * Math.cos(i), .12,
    rainbow[i % rainbow.length], 'palm', { origin: .10 + i * .16, speed: 1.22, duration: 1.2 });
}
add(202.4, .50, .28, .31, gold, 'crossette', { core: [pearl], speed: .85 });
mirror(206.0, .30, .36, .22, icy, 'flower', { core: [lemon] });
add(209.6, .50, .34, .28, gold, 'willow', { speed: .76 });
mirror(212.5, .36, .50, .15, pearl, 'crackle', { secondary: true, speed: 1.25 });

// Act 8 (215–260s): Sky Waterfall & Brocade Rain.
add(215.8, .50, .26, .28, gold, 'waterfall', { speed: .68 });
mirror(218.8, .26, .28, .23, pearl, 'waterfall', { speed: .72 });
add(223.2, .50, .36, .22, icy, 'doubleRing', { core: [lemon], speed: 1.0 });
mirror(226.4, .32, .30, .24, amber, 'waterfall', { speed: .68 });
for (let i = 0; i < 5; i++) {
  add(229.8 + i * .58, .12 + i * .19, .54, .11, gold, 'crackle', { secondary: true, speed: 1.32 });
}
add(233.8, .50, .24, .34, gold, 'willow', { speed: .72 });
mirror(237.6, .24, .28, .24, rose, 'waterfall', { speed: .70 });
add(241.0, .50, .32, .25, aqua, 'spiral', { speed: .94 });
mirror(244.2, .28, .34, .21, gold, 'star', { speed: .96 });
add(247.4, .50, .26, .31, pearl, 'waterfall', { speed: .68 });
mirror(251.2, .34, .42, .18, violet, 'saturn', { speed: .90 });
add(254.6, .50, .32, .29, gold, 'chrysanthemum', { core: [rose, emerald, icy], speed: .84 });
mirror(257.8, .22, .48, .16, lemon, 'palm', { originDistance: .08, speed: 1.18 });

// Act 9 (260–305s): Rainbow Symphony across the entire skyline.
for (let i = 0; i < 7; i++) {
  add(260.8 + i * .42, .09 + i * .135, .58 - .24 * Math.sin(i * Math.PI / 6), .13,
    rainbow[i % 5], 'palm', { origin: .09 + i * .135, speed: 1.25, duration: 1.15 });
}
mirror(265.0, .26, .32, .21, rose, 'doubleRing', { core: [lemon] });
add(267.4, .50, .28, .28, emerald, 'spiral', { core: [aqua], speed: .90 });
for (let i = 0; i < 5; i++) {
  add(270.4 + i * .68, .14 + i * .18, .34 - .09 * Math.sin(i), .15,
    [coral, lemon, emerald, icy, violet][i], 'star', { speed: 1.04 });
}
mirror(275.2, .28, .34, .21, violet, 'flower', { core: [pearl] });
add(278.0, .50, .30, .28, icy, 'saturn', { core: [rose, gold], speed: .88 });
for (let i = 0; i < 6; i++) {
  add(281.6 + i * .40, .90 - i * .16, .48 - .16 * Math.sin(i * Math.PI / 5), .12,
    rainbow[(i + 1) % 5], 'crossette', { origin: .90 - i * .16, speed: 1.15, duration: 1.1 });
}
add(285.8, .50, .28, .32, gold, 'flower', { core: [rose, icy, emerald], speed: .86 });
mirror(289.2, .25, .36, .22, coral, 'heart', { speed: .92 });
add(292.6, .50, .32, .26, aqua, 'doubleRing', { core: [violet, lemon], speed: .94 });
mirror(296.0, .32, .40, .19, gold, 'spiral', { speed: .98 });
add(299.2, .50, .26, .33, amber, 'willow', { speed: .74 });
mirror(302.4, .28, .52, .14, pearl, 'crackle', { secondary: true, speed: 1.3 });

// Act 10 (305–345s): Midnight Dreams — slow golden canopy, floating hearts & Saturn.
mirror(305.8, .25, .32, .24, gold, 'willow', { speed: .74 });
add(308.4, .50, .30, .25, rose, 'heart', { speed: .88 });
mirror(311.8, .30, .38, .19, pearl, 'saturn', { speed: .88 });
add(315.4, .50, .28, .27, violet, 'crossette', { core: [lemon], speed: .92 });
mirror(318.8, .26, .32, .22, icy, 'star', { speed: .94 });
add(322.2, .50, .25, .31, gold, 'waterfall', { speed: .68 });
mirror(326.0, .32, .36, .21, rose, 'flower', { core: [pearl], speed: .92 });
add(329.6, .50, .34, .26, emerald, 'spiral', { core: [aqua], speed: .92 });
mirror(333.2, .24, .30, .23, amber, 'doubleRing', { core: [coral], speed: .92 });
add(336.8, .50, .28, .30, pearl, 'heart', { core: [rose], speed: .88 });
mirror(340.2, .30, .44, .18, gold, 'crossette', { speed: 1.0 });
add(342.6, .50, .52, .15, pearl, 'crackle', { secondary: true, speed: 1.3 });

// Grand Finale (345–390s = 6:30): sweeping barrage into colossal golden cascades.
for (let i = 0; i < 6; i++) {
  mirror(345.0 + i * .58, .08 + i * .072, .62 - i * .078, .12 + i * .012,
    rainbow[i % 5], 'palm', { originDistance: .04, speed: 1.25, duration: 1.1 });
}
mirror(349.4, .28, .32, .23, rose, 'heart', { speed: .95 });
add(351.0, .50, .25, .30, gold, 'star', { core: [pearl, lemon], speed: .92 });
mirror(353.6, .31, .34, .22, violet, 'saturn', { speed: .92 });
add(355.4, .50, .28, .32, aqua, 'spiral', { core: [emerald, pearl], speed: .92 });
for (let i = 0; i < 7; i++) {
  add(358.0 + i * .32, .10 + i * .133, .46 - .18 * Math.sin(i * Math.PI / 6), .13,
    gold, 'crossette', { secondary: true, speed: 1.22 });
}
mirror(361.4, .26, .30, .26, amber, 'waterfall', { speed: .72 });
add(363.2, .50, .24, .34, gold, 'willow', { speed: .72 });
mirror(366.2, .30, .34, .24, rose, 'flower', { core: [lemon, pearl], speed: .94 });
add(367.8, .50, .29, .36, icy, 'doubleRing', { core: [rose, emerald, lemon], speed: .88 });
for (let i = 0; i < 8; i++) {
  add(370.4 + .18 * Math.abs(i - 3.5), .10 + i * .114, .42 - .22 * Math.sin(i * Math.PI / 7), .10,
    pearl, 'crackle', { secondary: true, speed: 1.4 });
}
mirror(372.4, .24, .28, .28, gold, 'chrysanthemum', { core: [rose, icy, lemon], speed: .84 });
add(374.0, .50, .24, .38, gold, 'chrysanthemum', { core: [rose, icy, emerald, lemon], speed: .80 });
mirror(376.0, .32, .32, .25, gold, 'willow', { speed: .78, secondary: true });
mirror(377.4, .26, .40, .18, pearl, 'star', { speed: .96, secondary: true });
add(378.0, .50, .36, .20, rose, 'heart', { speed: .92, secondary: true });

// 382.2s: The single largest, most spectacular multi-stage shell of the entire 6:30 show.
// Launches slowly straight up the center for 4 seconds, then fills the entire sky
// with a golden weeping-willow dome, rainbow inner blooms, splitting crossettes,
// and a massive diamond halo ring cascading down to the river.
add(382.2, .50, .33, .56, gold, 'grandFinale', {
  core: [rose, icy, emerald, violet, lemon, pearl],
  origin: .50,
  duration: 4.0,
  speed: .62,
});
for (let i = 0; i < 28; i++) {
  const angle = TAU * i / 28 + .07 * Math.sin(i * 2.7);
  const ringR = .40 + .035 * Math.sin(i * 4.3);
  add(
    383.6 + .75 * (i % 7) / 6,
    .50 + Math.cos(angle) * ringR,
    .33 + Math.sin(angle) * ringR * .86,
    .068 + .018 * Math.sin(i * 5.2),
    i % 4 === 0 ? pearl : (i % 3 === 0 ? lemon : gold),
    'crackle',
    { secondary: true, speed: 1.05 }
  );
}

// Synchronized bridge-wide salvos punctuate the existing acts. Alternate the
// upper crown with a lower fan so each layer remains distinct as they overlap.
function layeredSalvo(time, outerColor, centerColor, accentColor) {
  mirror(time, .36, .42, .15, outerColor, 'chrysanthemum', {
    originDistance: .38, speed: 1.1, duration: 1.15,
  });
  mirror(time + .28, .19, .29, .19, outerColor, 'doubleRing', {
    core: [accentColor], speed: .98, duration: 1.65,
  });
  add(time + .60, .50, .24, .27, centerColor, 'chrysanthemum', {
    core: [accentColor, pearl], speed: .88,
  });
  mirror(time + .95, .30, .64, .10, pearl, 'palm', {
    originDistance: .13, speed: 1.30, duration: 1.0,
  });
}

layeredSalvo(24.1, icy, gold, rose);
layeredSalvo(100.2, coral, pearl, rose);
layeredSalvo(184.0, emerald, gold, violet);
layeredSalvo(267.8, aqua, violet, lemon);
layeredSalvo(355.7, rose, gold, emerald);

// A double-tier golden barrage around the central finale shell. The smaller
// breaks move out across the water and leave the final crown room to fall.
for (let i = 0; i < 5; i++) {
  const x = .12 + .19 * i;
  const stagger = Math.abs(i - 2) * .24;
  add(380.0 + stagger, x, .54, .115, pearl, 'palm', {
    origin: x, speed: 1.35, duration: 1.1,
  });
  add(382.75 + stagger, x, .69, .09, amber, 'crackle', {
    secondary: true, speed: 1.4,
  });
}

export const galaCues = cues.sort((a, b) => a[0] - b[0]);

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

  if (pattern === 'ring') {
    length = .94 + .065 * rng();
    return [Math.cos(a) * length, Math.sin(a) * length];
  }
  if (pattern === 'doubleRing') {
    const outer = index % 2 === 0;
    const r = (outer ? .98 : .54) + .05 * (rng() - .5);
    return [Math.cos(a) * r, Math.sin(a) * r];
  }
  if (pattern === 'palm') {
    const branch = index % 9;
    a = -Math.PI + .20 + branch * (Math.PI - .40) / 8 + (rng() - .5) * .14;
    length = .63 + .39 * rng();
    return [Math.cos(a) * length, Math.sin(a) * length];
  }
  if (pattern === 'crackle') {
    length = Math.sqrt(rng()) * (.95 + .10 * rng());
    return [Math.cos(a) * length, Math.sin(a) * length];
  }
  if (pattern === 'heart') {
    const t = TAU * index / count + (rng() - .5) * .04;
    const fill = index % 5 === 0 ? (.45 + .50 * rng()) : (.94 + .08 * rng());
    const x = 16 * Math.sin(t) ** 3;
    const y = -(13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t));
    return [(x / 16) * fill, (y / 16) * fill];
  }
  if (pattern === 'star') {
    const points = 5;
    const sector = TAU / points;
    const u = (index / count) * points;
    const seg = Math.floor(u);
    const f = u - seg;
    const a0 = -Math.PI / 2 + seg * sector;
    const a1 = a0 + sector * .5;
    const a2 = a0 + sector;
    const outerR = 1.0, innerR = .42;
    const [sx, sy, ex, ey] = f < .5
      ? [Math.cos(a0) * outerR, Math.sin(a0) * outerR, Math.cos(a1) * innerR, Math.sin(a1) * innerR]
      : [Math.cos(a1) * innerR, Math.sin(a1) * innerR, Math.cos(a2) * outerR, Math.sin(a2) * outerR];
    const t = f < .5 ? f * 2 : (f - .5) * 2;
    const fill = index % 6 === 0 ? (.35 + .62 * rng()) : (.96 + .06 * (rng() - .5));
    return [(sx + (ex - sx) * t) * fill, (sy + (ey - sy) * t) * fill];
  }
  if (pattern === 'spiral') {
    const arms = 5;
    const arm = index % arms;
    const t = Math.floor(index / arms) / Math.max(1, Math.floor(count / arms));
    const r = .12 + .92 * t;
    const twist = arm * (TAU / arms) + t * 4.2 + (rng() - .5) * .16;
    return [Math.cos(twist) * r, Math.sin(twist) * r];
  }
  if (pattern === 'saturn') {
    // 45% dense glowing planet core, 55% wide tilted elliptical ring.
    if (index % 9 < 4) {
      const r = .42 * Math.sqrt(rng());
      return [Math.cos(a) * r, Math.sin(a) * r];
    }
    const tilt = -.38;
    const ex = Math.cos(a) * (1.02 + .07 * (rng() - .5));
    const ey = Math.sin(a) * .26 + .03 * (rng() - .5);
    return [ex * Math.cos(tilt) - ey * Math.sin(tilt), ex * Math.sin(tilt) + ey * Math.cos(tilt)];
  }
  if (pattern === 'crossette') {
    const arms = 12;
    const armAngle = TAU * (index % arms) / arms + (rng() - .5) * .06;
    const r = .52 + .52 * rng();
    return [Math.cos(armAngle) * r, Math.sin(armAngle) * r];
  }
  if (pattern === 'waterfall') {
    // Wide horizontal curtain spreading sideways before pouring straight downward.
    const spread = ((index / count) * 2 - 1) * 1.15 + (rng() - .5) * .12;
    const dropLift = -.14 + .24 * rng();
    return [spread, dropLift];
  }
  if (pattern === 'flower') {
    const petals = 6;
    const t = TAU * index / count + (rng() - .5) * .05;
    const r = (.38 + .64 * Math.abs(Math.cos(petals * .5 * t))) * (.93 + .09 * rng());
    return [Math.cos(t) * r, Math.sin(t) * r];
  }

  return [Math.cos(a) * length, Math.sin(a) * length];
}
