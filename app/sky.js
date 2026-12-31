import { quadVertex, terrainFragment, sparkVertex, sparkFragment, blurFragment, compositeFragment } from "./sky-shaders";
import { animateSky as canvasFallback } from "./sky-fallback";
import { SHOW_PERIOD, darknessAt, galaCues, rayVector, stagePosition } from "./gala-score";

const TAU = Math.PI * 2;
const PERIOD = SHOW_PERIOD;
const GOLD = [1, .84, .61], AMBER = [1, .60, .26], ROSE = [1, .59, .67], ICE = [.40, .64, 1];
const PINK = [1, .20, .54], MINT = [.20, 1, .85], BLUE = [.28, .50, 1], LILAC = [.66, .40, 1];
const LEMON = [1, .87, .27], PEARL = [1, .82, .72];
const STRIDE = 16;

// One ascending shell blooms into colorful flowers, followed by a ring of
// small champagne breaks. Its final golden crown slowly falls into rain.
export const cues = [
  [3.42, .50, .425, .325, GOLD, [PINK, BLUE, MINT, LEMON, LILAC, MINT], false, .81],
  [6.36, .50, .425, .432, GOLD, [], true, .44],
  ...Array.from({ length: 21 }, (_, index) => {
    const angle = TAU * index / 21 + .09 * Math.sin(index * 2.3);
    const radius = .303 + .022 * Math.sin(index * 4.9);
    const color = index % 9 === 0 ? PEARL : GOLD;
    return [
      5.42 + .63 * (index % 5) / 4,
      .50 + Math.cos(angle) * radius,
      .425 + Math.sin(angle) * radius * .95,
      .052 + .014 * Math.sin(index * 7.4),
      color, [], true, 1.16
    ];
  }),
  ...galaCues
];

function random(seed) {
  return () => ((seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296);
}

function mixRgb(a, b, t) {
  return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
}

function constellation(cue, index) {
  const rng = random(7651 + 1743 * index);
  const [, , , radius, shell, colors, , , pattern] = cue;
  const points = [];
  function point(vx, vy, tail, life, rgb, glyph, ox, oy, size, gravity, drag, trailLen, windSeed, phase) {
    points.push(
      vx, vy, tail, life,
      rgb[0], rgb[1], rgb[2], glyph,
      ox, oy, size, phase,
      gravity, drag, trailLen, windSeed
    );
  }

  // Bespoke colossal multi-stage grand finale shell: enormous golden weeping dome,
  // rainbow floral/ring core, mid-air splitting crossettes, and dense kamuro stardust.
  if (pattern === 'grandFinale') {
    const fPhase = rng() * TAU;
    // Layered incandescent flash core.
    point(0, 0, 1, .55, [1, .98, .90], 3, 0, 0, 165, 0, 2.2, 0, rng(), fPhase);
    point(0, 0, 1, .95, GOLD, 3, 0, 0, 125, .02, 2.0, 0, rng(), fPhase + 1.1);
    point(0, 0, 1, 1.35, AMBER, 3, 0, 0, 88, .05, 1.8, 0, rng(), fPhase + 2.3);

    // Enormous outer 3D golden brocade dome with long silky weeping trails.
    const domeCount = 360;
    for (let i = 0; i < domeCount; i++) {
      const a = TAU * (i + rng() * .72) / domeCount;
      const z = rng() * (i % 2 === 0 ? .98 : .62);
      const len = Math.sqrt(1 - z * z) * (.86 + rng() * .20);
      const vx = Math.cos(a) * len, vy = Math.sin(a) * len - .05 * rng();
      const life = 3.6 + rng() * 1.15;
      const grav = .14 + .12 * rng();
      const drag = 1.65 + .85 * rng();
      const trailLen = 1.15 + .55 * rng();
      const wind = rng(), phase = rng() * TAU;
      const color = i % 7 === 0 ? mixRgb(PEARL, GOLD, .35) : mixRgb(GOLD, AMBER, rng() * .42);
      const steps = 18;
      for (let j = 0; j < steps; j++) {
        const tail = j / steps;
        point(vx, vy, tail, life, color, 0, 0, 0, 2.7 + tail * 2.5, grav, drag, trailLen, wind, phase);
      }
      point(vx, vy, 1, life, color, i % 3 === 0 ? 2 : 4, 0, 0, 5.8 + rng() * 3.2, grav, drag, trailLen, wind, phase);

      // Every 5th main ray bursts into a fanning secondary crossette shower mid-flight.
      if (i % 5 === 0) {
        const splitAt = .65 + rng() * .85;
        for (let s = -2; s <= 2; s++) {
          point(vx, vy, 1, Math.min(4.75, splitAt + 2.1 + rng() * .7),
            i % 10 === 0 ? PEARL : GOLD, 5,
            s * .034 + (rng() - .5) * .012, splitAt, 4.4 + rng() * 2.6,
            grav + .05, drag, 0, wind, phase + s * 1.5);
        }
      }
    }

    // Concentric rainbow rings blooming inside the giant golden dome.
    for (let layer = 0; layer < colors.length; layer++) {
      const r = .20 + layer * .115;
      const ringCount = 68 + layer * 16;
      const rgb = colors[layer];
      for (let i = 0; i < ringCount; i++) {
        const a = TAU * (i + rng() * .25) / ringCount;
        const vx = Math.cos(a) * r, vy = Math.sin(a) * r;
        const wind = rng(), phase = rng() * TAU;
        const life = 2.6 + rng() * 1.25;
        const grav = .055 + .04 * rng();
        for (let j = 0; j < 4; j++) {
          point(vx, vy, j / 4, life, rgb, 0, 0, 0, 2.1 + j * .6, grav, 2.3, .28, wind, phase);
        }
        point(vx, vy, 1, life, rgb, i % 4 === 0 ? 2 : 1, 0, 0, 5.4 + rng() * 2.6, grav, 2.3, .28, wind, phase);
      }
    }

    // Inner petal rosette clusters arranged symmetrically inside the dome.
    for (let j = 0; j < 6; j++) {
      const a = j * TAU / 6 - .52;
      const ox = .34 * Math.cos(a), oy = .34 * Math.sin(a);
      const rgb = colors[j % colors.length];
      point(0, 0, 1, 1.5, rgb, 3, ox, oy, 56, .06, 2.3, 0, rng(), rng() * TAU);
      for (let k = 0; k < 44; k++) {
        const theta = k * 2.39996 + rng() * .3;
        const dist = .17 * Math.sqrt(1 - (2 * (k + .5) / 44 - 1) ** 2) * (.85 + .18 * rng());
        point(Math.cos(theta) * dist, Math.sin(theta) * dist, 1, 2.9 + rng() * 1.1,
          rgb, k % 4 === 0 ? 2 : (k % 5 === 0 ? 4 : 1), ox, oy, 4.6 + 2.8 * rng(),
          .08 + .04 * rng(), 2.2, 0, rng(), rng() * TAU);
      }
    }

    // Dense kamuro gold & pearl stardust cloud slowly raining all the way to the river.
    for (let i = 0; i < 3200; i++) {
      const a = rng() * TAU, r = Math.sqrt(rng()) * 1.02;
      const vx = Math.cos(a) * r, vy = Math.sin(a) * r;
      const life = 2.0 + rng() * 2.7, phase = rng() * TAU;
      const grav = .095 + rng() * .15, wind = rng(), drag = 2.1 + rng() * 1.1;
      const color = i % 6 === 0 ? mixRgb(PEARL, GOLD, .3) : mixRgb(AMBER, GOLD, rng());
      point(vx, vy, 1, life, color, 4, 0, 0, 2.4 + rng() * 3.0, grav, drag, 0, wind, phase);
      if (i % 16 === 0) {
        for (let j = 0; j < 10; j++) {
          point(vx, vy, j / 10, life, color, 0, 0, 0, 1.65, grav, drag, .62, wind, phase);
        }
      }
    }
    return new Float32Array(points);
  }

  // Later acts have distinctive silhouettes and avoid duplicating the dense
  // opening shell's expensive particle cloud for every small firework.
  if (pattern) {
    const longFall = pattern === 'willow' || pattern === 'waterfall';
    const isWaterfall = pattern === 'waterfall';
    const isCrossette = pattern === 'crossette';
    const isCrispShape = pattern === 'ring' || pattern === 'doubleRing' || pattern === 'heart' || pattern === 'star' || pattern === 'flower';
    const isSaturn = pattern === 'saturn';
    const count = Math.round(54 + radius * (longFall ? 640 : isCrispShape ? 560 : 500));
    const denseTrail = longFall ? 16 : isCrispShape ? 5 : pattern === 'palm' ? 14 : isCrossette ? 11 : pattern === 'spiral' ? 9 : 8;
    const trailSpan = isWaterfall ? 1.85 : longFall ? 1.6 : isCrispShape ? .26 : isCrossette ? .55 : .68;
    point(0, 0, 1, .42, shell, 3, 0, 0, isWaterfall ? 34 : 56, 0, 2.6, 0, rng(), rng() * TAU);
    for (let i = 0; i < count; i++) {
      const [vx, vy] = rayVector(pattern, i, count, rng);
      const wind = rng(), phase = rng() * TAU;
      const life = isWaterfall ? 4.4 + rng() * 1.1 : longFall ? 3.8 + rng() * 1.2 : 2.15 + rng() * 1.3;
      const grav = isWaterfall
        ? .22 + rng() * .11
        : longFall
          ? .19 + rng() * .1
          : isCrispShape
            ? .048 + .042 * rng()
            : isSaturn
              ? .06 + .045 * rng()
              : .08 + .09 * rng();
      const drag = isCrispShape ? 2.5 : isWaterfall ? 1.55 + rng() * .6 : 1.8 + rng() * 1.1;
      const color = isSaturn && i % 9 < 4
        ? mixRgb(PEARL, shell, .45)
        : i % 8 === 0
          ? mixRgb(shell, PEARL, .45)
          : shell;
      const spark = pattern === 'crackle' ? 4 : 0;
      for (let j = 0; j < denseTrail; j++) {
        const tail = j / denseTrail;
        point(vx, vy, tail, life, color, spark, 0, 0, (isWaterfall ? 2.6 : 2.3) + tail * 1.35, grav, drag, trailSpan, wind, phase);
      }
      point(vx, vy, 1, life, color, isCrispShape ? (i % 4 ? 1 : 2) : (i % 3 ? spark : 2),
        0, 0, (isWaterfall ? 4.6 : 4.1) + 2.1 * rng(), grav, drag, trailSpan, wind, phase);

      // Crossette comets split mid-flight into a fanning shower of secondary embers.
      if (isCrossette && i % 4 === 0) {
        const splitAt = .58 + rng() * .55;
        for (let s = -2; s <= 2; s++) {
          point(vx, vy, 1, splitAt + 1.9 + rng() * .7, mixRgb(shell, GOLD, .5), 5,
            s * .038 + (rng() - .5) * .014, splitAt, 4.2 + rng() * 2.2,
            grav + .05, drag, 0, wind, phase + s * 1.4);
        }
      }
      // Waterfall streams sprout extra twinkling droplets on their way down.
      if (isWaterfall && i % 3 === 0) {
        point(vx, vy, 1, life + .25, mixRgb(GOLD, PEARL, .35), 4, 0, 0, 4.5 + rng() * 2.4, grav + .04, drag, 0, wind, phase + 2.1);
      }
    }
    for (let layer = 0; layer < colors.length; layer++) {
      const r = .24 + layer * .20;
      const innerCount = 46 + 14 * layer;
      for (let i = 0; i < innerCount; i++) {
        const a = TAU * (i + rng() * .35) / innerCount;
        point(Math.cos(a) * r, Math.sin(a) * r, 1, 2.4 + rng() * 1.2, colors[layer],
          i % 3 ? 1 : 2, 0, 0, 4.8 + rng() * 2, .055, 2.8, .15, rng(), rng() * TAU);
      }
    }
    return new Float32Array(points);
  }

  // Initial warm burst flash so detonation feels crisp and radiant.
  const corePhase = rng() * TAU;
  point(0, 0, 1, .6, mixRgb(shell, [1, .95, .86], .5), 3, 0, 0, 120 * Math.max(.20, radius * 2.8), 0, 2.5, 0, rng(), corePhase);
  point(0, 0, 1, .9, shell, 3, 0, 0, 68 * Math.max(.20, radius * 2.8), .04, 2.2, 0, rng(), corePhase + 1.2);

  // Outer 3D spherical burst with real ballistic drag + weeping gravity arcs.
  const count = Math.round(radius < .10 ? 25 + 315 * radius : 45 + 615 * radius);
  for (let i = 0; i < count; i++) {
    const a = TAU * (i + rng() * .76) / count;
    const z = rng() * (radius > .4 ? 1 : (i % 3 === 0 ? .96 : .56));
    const len = Math.sqrt(1 - z * z) * (.84 + rng() * .24);
    const vx = Math.cos(a) * len, vy = Math.sin(a) * len;
    const life = 2.9 + rng() * 1.45;
    const grav = .085 + .065 * rng();
    const drag = 2.0 + 1.05 * rng();
    const trailLen = .62 + .46 * rng();
    const windSeed = rng();
    const phase = rng() * TAU;
    const hueShift = rng() * .22;
    const sparkColor = shell === GOLD ? mixRgb(GOLD, AMBER, hueShift) : mixRgb(shell, [1, .92, .85], hueShift * .6);
    const endSize = 4.0 + rng() * 2.6;
    const density = radius < .10 ? 5 + Math.floor(rng() * 5) : 16 + Math.floor(rng() * 6);
    for (let step = 0; step < density; step++) {
      const tail = step / density;
      point(vx, vy, tail, life, sparkColor, 0, 0, 0, 2.8 + tail * 2.4, grav, drag, trailLen, windSeed, phase);
    }
    point(vx, vy, 1, life, sparkColor, i % 4 === 0 ? 2 : 0, 0, 0, endSize, grav, drag, trailLen, windSeed, phase);
  }

  // Fine suspended gold dust inside the final crown, with a few long-burning stars.
  if (radius > .4) {
    for (let i = 0; i < 3300; i++) {
      const a = rng() * TAU, r = Math.sqrt(rng()) * .91;
      const vx = Math.cos(a) * r, vy = Math.sin(a) * r;
      const life = 1.8 + rng() * 2.55, phase = rng() * TAU;
      const grav = .08 + rng() * .12, wind = rng(), drag = 2.5 + rng();
      const color = mixRgb(AMBER, GOLD, rng());
      point(vx, vy, 1, life, color, 4, 0, 0, 2.1 + rng() * 2.6, grav, drag, 0, wind, phase);
      if (i % 14 === 0) {
        for (let j = 0; j < 9; j++) {
          point(vx, vy, j/9, life, color, 0, 0, 0, 1.45, grav, drag, .55, wind, phase);
        }
      }
    }
  }
  // Dedicated heavy weeping-willow / brocade streams that cascade all the way toward the ground.
  const willowCount = Math.round(12 + 240 * radius);
  const willowBase = shell === GOLD ? AMBER : mixRgb(shell, GOLD, .42);
  for (let i = 0; i < willowCount; i++) {
    const a = TAU * (i + rng() * .85) / willowCount;
    const spread = .32 + .78 * Math.sqrt(rng());
    const vx = Math.cos(a) * spread;
    // Slight upward arc lift on some rays makes the fall feel even more graceful.
    const vy = Math.sin(a) * spread - .08 * rng();
    const life = 3.7 + rng() * 1.25;
    const grav = .16 + .10 * rng();
    const drag = 1.9 + .9 * rng();
    const trailLen = .92 + .52 * rng();
    const windSeed = rng();
    const phase = rng() * TAU;
    const streamColor = mixRgb(willowBase, GOLD, rng() * .55);
    const density = 18 + Math.floor(rng() * 5);
    for (let step = 0; step < density; step++) {
      const tail = step / density;
      point(vx, vy, tail, life, streamColor, 0, 0, 0, 2.5 + tail * 2.2, grav, drag, trailLen, windSeed, phase);
    }
    // Twinkling ember tip riding down each willow curtain stream.
    point(vx, vy, 1, life + .25 * rng(), mixRgb(GOLD, streamColor, .35), 4, 0, 0, 5.4 + rng() * 3.0, grav, drag, trailLen, windSeed, phase);
    // A subset of bright tips breaks into a small fan of independently cooling stars.
    if (i % 3 === 0) {
      const splitAt = .75 + rng() * .95;
      for (let j = -2; j <= 2; j++) {
        point(vx, vy, 1, Math.min(5, splitAt + 2.2 + rng()), GOLD, 5,
          j * .025 + .012 * (rng() - .5), splitAt, 4 + rng() * 2.8,
          grav, drag, 0, windSeed, phase + j * 1.7);
      }
    }
  }

  // Fine falling crackle / kamuro glitter embers that shimmer across the cascade.
  const glitterCount = Math.round(45 + 240 * radius);
  for (let i = 0; i < glitterCount; i++) {
    const a = rng() * TAU;
    const r = .2 + .92 * Math.sqrt(rng());
    const vx = Math.cos(a) * r, vy = Math.sin(a) * r;
    const grav = .12 + .13 * rng();
    const drag = 1.85 + 1.15 * rng();
    const life = 3.1 + rng() * 1.75;
    const color = i % 3 === 0 ? mixRgb(shell, PEARL, .4) : mixRgb(GOLD, AMBER, rng() * .45);
    point(vx, vy, 1, life, color, 4, 0, 0, 3.8 + rng() * 3.2, grav, drag, 0, rng(), rng() * TAU);
  }

  // Each inner flower cluster blooms in 3D and falls together with the main shell under gravity.
  const petals = colors.length;
  for (let j = 0; j < petals + Number(petals > 0); j++) {
    const a = j * TAU / petals - .85 + .3 * rng();
    const r = j === petals ? .045 : .28 + .13 * rng();
    const ox = r * Math.cos(a), oy = r * Math.sin(a);
    const size = .18 + .07 * rng();
    const rgb = colors[j % petals];
    const life = 2.8 + rng() * 1.05;
    const clusterGrav = .07 + .045 * rng();
    const clusterWind = rng();
    const clusterPhase = rng() * TAU;
    point(0, 0, 1, life * .55, rgb, 3, ox, oy, 42, clusterGrav, 2.5, 0, clusterWind, clusterPhase);
    for (let k = 0; k < 38; k++) {
      const theta = k * 2.39996 + rng() * .38;
      const distance = size * Math.sqrt(1 - (2 * (k + .5) / 38 - 1) ** 2) * (.82 + .2 * rng());
      const pv = Math.cos(theta) * distance, pw = Math.sin(theta) * distance;
      const pGrav = clusterGrav + .04 * rng();
      const pDrag = 2.1 + .7 * rng();
      const pLife = life + .65 * rng();
      const pWind = clusterWind + (rng() - .5) * .18;
      const pPhase = rng() * TAU;
      // Short curved trailing tail on alternating petals as they droop downward.
      if (k % 2 === 0) {
        for (let step = 0; step < 5; step++) {
          const tail = step / 5;
          point(pv, pw, tail, pLife, rgb, 0, ox, oy, 2.1 + tail * 1.4, pGrav, pDrag, .52, pWind, pPhase);
        }
      }
      point(pv, pw, 1, pLife, rgb, k % 4 === 0 ? 2 : (k % 5 === 0 ? 4 : 1), ox, oy, 4.4 + 2.9 * rng(), pGrav, pDrag, .52, pWind, pPhase);
    }
  }
  return new Float32Array(points);
}

function program(gl, vertex, fragment, resources) {
  const p=gl.createProgram();
  resources.push(()=>gl.deleteProgram(p));
  for(const [type,source] of [[gl.VERTEX_SHADER,vertex],[gl.FRAGMENT_SHADER,fragment]]){
    const shader=gl.createShader(type);
    gl.shaderSource(shader,source);
    gl.compileShader(shader);
    if(!gl.getShaderParameter(shader,gl.COMPILE_STATUS)) {
      const log=gl.getShaderInfoLog(shader);
      gl.deleteShader(shader);
      throw Error(log);
    }
    gl.attachShader(p,shader);
    gl.deleteShader(shader);
  }
  gl.linkProgram(p);
  if(!gl.getProgramParameter(p,gl.LINK_STATUS)) throw Error(gl.getProgramInfoLog(p));
  const attrs={}, uniforms={};
  for(let i=0;i<gl.getProgramParameter(p,gl.ACTIVE_ATTRIBUTES);i++){
    const name=gl.getActiveAttrib(p,i).name;
    attrs[name]=gl.getAttribLocation(p,name);
  }
  for(let i=0;i<gl.getProgramParameter(p,gl.ACTIVE_UNIFORMS);i++){
    const name=gl.getActiveUniform(p,i).name;
    uniforms[name]=gl.getUniformLocation(p,name);
  }
  return {p,attrs,u:uniforms};
}

export function animateSky(canvas, backdrop, onTime = () => {}) {
  const seed = 1;
  let disposed=false, frameId=0, fallbackStop, resizeHandler, onVisibility;
  const resources=[];
  const gl=canvas.getContext("webgl",{alpha:false,antialias:false,depth:false,stencil:false,powerPreference:"high-performance"});
  function fallback(){
    // Canvas context types are immutable. Use a fresh drawing surface on GPU loss.
    const replacement=document.createElement("canvas");
    replacement.className=canvas.className;
    replacement.setAttribute("aria-hidden","true");
    canvas.after(replacement);
    canvas.style.visibility="hidden";
    const stop=canvasFallback(replacement,backdrop,onTime);
    fallbackStop=()=>{stop();replacement.remove();canvas.style.visibility="";};
  }
  function lost(event){
    event.preventDefault();
    cancelAnimationFrame(frameId);
    if(!disposed && !fallbackStop) fallback();
  }
  function cleanup(){
    disposed=true;
    cancelAnimationFrame(frameId);
    canvas.removeEventListener("webglcontextlost",lost);
    if(resizeHandler) window.removeEventListener("resize",resizeHandler);
    if(onVisibility) document.removeEventListener("visibilitychange",onVisibility);
    fallbackStop?.();
    resources.reverse().forEach(release=>release());
  }
  if(!gl || gl.isContextLost()) {fallback();return cleanup;}
  try{
    const terrain=program(gl,quadVertex,terrainFragment,resources);
    const stars=program(gl,sparkVertex,sparkFragment,resources);
    const blur=program(gl,quadVertex,blurFragment,resources);
    const final=program(gl,quadVertex,compositeFragment,resources);
    function buffer(data) {
      const b=gl.createBuffer();
      resources.push(()=>gl.deleteBuffer(b));
      gl.bindBuffer(gl.ARRAY_BUFFER,b);
      gl.bufferData(gl.ARRAY_BUFFER,data,gl.STATIC_DRAW);
      return b;
    }
    const quad=buffer(new Float32Array([-1,-1,1,-1,-1,1,1,1]));
    // Reuse GPU vertex buffers for repeated pattern/color/size combinations so a
    // 6.5-minute gala with 200+ cues loads fast and stays light on VRAM.
    const bufferCache=new Map();
    const shells=cues.map((cue,index)=>{
      const [,,,radius,shell,colors,,,pattern]=cue;
      const key=pattern
        ? `${pattern}|${Math.round(radius*16)}|${shell.join(",")}|${colors.map(c=>c.join(",")).join(";")}|${index%2}`
        : `hero|${index}`;
      let entry=bufferCache.get(key);
      if(!entry){
        const data=constellation(cue,index);
        entry={points:buffer(data),count:data.length/STRIDE};
        bufferCache.set(key,entry);
      }
      return {cue,points:entry.points,count:entry.count};
    });
    const launchData=[];
    const launchCount=36;
    for(let i=0;i<launchCount;i++){
      const tail=i/(launchCount-1);
      launchData.push(
        0, 1, tail, 3,
        ...GOLD, 0,
        0, 0, 2.8+3.6*tail, i*.65,
        0, 0, 0, 0
      );
    }
    const launchBuffer=buffer(new Float32Array(launchData));
    function target(){
      const texture=gl.createTexture(), fbo=gl.createFramebuffer();
      resources.push(()=>gl.deleteTexture(texture),()=>gl.deleteFramebuffer(fbo));
      gl.bindTexture(gl.TEXTURE_2D,texture);
      for(const key of [gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D,key,gl.CLAMP_TO_EDGE);
      for(const key of [gl.TEXTURE_MIN_FILTER,gl.TEXTURE_MAG_FILTER]) gl.texParameteri(gl.TEXTURE_2D,key,gl.LINEAR);
      gl.bindFramebuffer(gl.FRAMEBUFFER,fbo);
      gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,texture,0);
      return {texture,fbo};
    }
    const field=target(), sparks=target(), bloom=target();
    const enabled=new Set();
    function layout(attributes){
      for(const id of enabled) if(!attributes.includes(id)) gl.disableVertexAttribArray(id);
      enabled.clear();
      for(const id of attributes){gl.enableVertexAttribArray(id);enabled.add(id);}
    }
    function plane(pass,target,w,h) {
      gl.useProgram(pass.p);
      gl.bindFramebuffer(gl.FRAMEBUFFER,target?.fbo??null);
      gl.viewport(0,0,w,h);
      layout([pass.attrs.position]);
      gl.bindBuffer(gl.ARRAY_BUFFER,quad);
      gl.vertexAttribPointer(pass.attrs.position,2,gl.FLOAT,false,0,0);
    }
    function sample(pass,name,unit,source) {
      gl.activeTexture(gl.TEXTURE0+unit);
      gl.bindTexture(gl.TEXTURE_2D,source.texture);
      gl.uniform1i(pass.u[name],unit);
    }
    let width,height,w,h,bw,bh,dpr;
    resizeHandler=()=>{
      if(fallbackStop) return;
      width=Math.max(1,canvas.clientWidth);height=Math.max(1,canvas.clientHeight);
      dpr=Math.min(devicePixelRatio||1,1.65,1900/Math.max(width,height));
      w=canvas.width=Math.max(1,Math.round(width*dpr));
      h=canvas.height=Math.max(1,Math.round(height*dpr));
      bw=Math.max(1,w>>2);bh=Math.max(1,h>>2);
      for(const [out,tw,th] of [[field,w,h],[sparks,w,h],[bloom,bw,bh]]){
        gl.bindTexture(gl.TEXTURE_2D,out.texture);
        gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,tw,th,0,gl.RGBA,gl.UNSIGNED_BYTE,null);
      }
      gl.disable(gl.BLEND);
      plane(terrain,field,w,h);
      gl.uniform2f(terrain.u.resolution,width,height);
      gl.uniform1f(terrain.u.seed,seed);
      gl.drawArrays(gl.TRIANGLE_STRIP,0,4);
    };
    let time=0,previous=0;
    function frame(now) {
      if(disposed||document.hidden||fallbackStop) return;
      if(previous) time+=(now-previous)/1000;
      previous=now;
      const t=Math.min(time,PERIOD);
      onTime(t,darknessAt(time));
      const radiusScale=Math.min(width,height*.95);
      const left=[0,0,0], right=[0,0,0];
      gl.bindFramebuffer(gl.FRAMEBUFFER,sparks.fbo);
      gl.viewport(0,0,w,h);
      gl.clearColor(0,0,0,1); gl.clear(gl.COLOR_BUFFER_BIT);
      gl.enable(gl.BLEND);gl.blendFunc(gl.ONE,gl.ONE);
      gl.useProgram(stars.p);
      const attrs=[stars.attrs.motion,stars.attrs.pigment,stars.attrs.details,stars.attrs.physics];
      layout(attrs);
      gl.uniform2f(stars.u.viewport,width,height);
      gl.uniform1f(stars.u.dpr,dpr);
      for(const {cue,points,count} of shells){
        const [start,nx,ny,scale,color,,secondary,speed,pattern,origin=nx,launchDuration=3.42]=cue;
        let age=t-start;
        if (age < -launchDuration) age += PERIOD;
        if (secondary && age < 0) continue;
        if (age >= 0) age *= speed;
        if(age>5.1) continue;
        const x=stagePosition(nx,scale,width,height,Boolean(pattern));
        const y=ny*height;
        const launch=age<0;
        const ascent=Math.min(1,-age/launchDuration);
        const originX=stagePosition(origin,0,width,height,Boolean(pattern));
        const cx=launch ? x+(originX-x)*ascent : x;
        const cy=launch ? y+(height*.88-y)*ascent**1.45 : y;
        gl.uniform2f(stars.u.center,cx,cy);
        gl.uniform1f(stars.u.launchLean, launch ? (originX-x)*.11 : 0);
        gl.uniform1f(stars.u.radius,launch ? height*.072 : radiusScale*scale);
        gl.uniform1f(stars.u.age,launch ? t : age);
        gl.uniform1f(stars.u.isLaunch,launch ? 1 : 0);
        gl.bindBuffer(gl.ARRAY_BUFFER,launch?launchBuffer:points);
        attrs.forEach((id,i)=>gl.vertexAttribPointer(id,4,gl.FLOAT,false,STRIDE*4,16*i));
        gl.drawArrays(gl.POINTS,0,launch?launchCount:count);
        if(launch)continue;
        const intensity=Math.min(1,age*9)*Math.max(0,1-(age-.85)/3.8)*scale*1.65;
        for(let k=0;k<3;k++) {
          left[k]+=color[k]*intensity*(1-nx);
          right[k]+=color[k]*intensity*nx;
        }
      }
      gl.disable(gl.BLEND);
      plane(blur,bloom,bw,bh);
      sample(blur,"sparks",0,sparks);
      gl.uniform2f(blur.u.stepUV,2.0*dpr/w,2.0*dpr/h);
      gl.drawArrays(gl.TRIANGLE_STRIP,0,4);
      plane(final,null,w,h);
      sample(final,"sparks",0,sparks); sample(final,"bloom",1,bloom);sample(final,"land",2,field);
      gl.uniform2f(final.u.resolution,width,height);
      gl.uniform1f(final.u.t,t);gl.uniform1f(final.u.seed,seed);
      gl.uniform3fv(final.u.lightLeft,left);gl.uniform3fv(final.u.lightRight,right);
      gl.drawArrays(gl.TRIANGLE_STRIP,0,4);
      frameId=requestAnimationFrame(frame);
    }
    onVisibility=()=>{
      cancelAnimationFrame(frameId);previous=0;
      if(!document.hidden&&!fallbackStop)frameId=requestAnimationFrame(frame);
    };
    resizeHandler();
    canvas.addEventListener("webglcontextlost",lost);
    window.addEventListener("resize",resizeHandler);
    document.addEventListener("visibilitychange",onVisibility);
    onVisibility();
  }catch(error){
    console.warn("Using canvas fireworks renderer",error);
    fallback();
  }
  return cleanup;
}
