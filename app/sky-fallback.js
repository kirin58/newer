import { SHOW_PERIOD, darknessAt, galaCues, rayVector, stagePosition } from './gala-score';

const TAU = Math.PI * 2;
const palettes = [
  { shell: '#ffe4ac', core: ['#ef76b5', '#7ac8ff', '#69e9f0', '#ffe283', '#b8a0ff'] },
  { shell: '#ffc4ba', core: ['#ed6eac', '#92ece7', '#76baff', '#b8a0ff'] },
  { shell: '#91bdff', core: ['#7ac8ff', '#ff8acb', '#bd95ff', '#ffdc7e'] },
  { shell: '#ffcf9c', core: ['#98f1cc', '#f397cf', '#ffe7a1', '#c4baff'] },
];

function randomGenerator(seed) {
  return () => {
    seed = (Math.imul(1664525, seed) + 1013904223) >>> 0;
    return seed / 4294967296;
  };
}

function surface(width, height) {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  return canvas;
}

function glow(ctx, x, y, radius, color, alpha = 1) {
  ctx.save();
  ctx.globalAlpha = alpha;
  const gradient = ctx.createRadialGradient(x, y, 0, x, y, radius);
  gradient.addColorStop(0, color);
  gradient.addColorStop(1, 'transparent');
  ctx.fillStyle = gradient;
  ctx.fillRect(x - radius, y - radius, radius * 2, radius * 2);
  ctx.restore();
}

// On browsers without WebGL the layers are rasterised once per shell and
// composited during flight. This keeps the fine sparks inexpensive on a phone.
function createShell(palette, rng, withCore, pattern) {
  const size = 384;
  const radius = 173;
  const layer = surface(size, size);
  const light = layer.getContext('2d');
  light.translate(size / 2, size / 2);
  light.globalCompositeOperation = 'lighter';
  glow(light, 0, 0, radius * 1.08, palette.shell, .16);
  const count = pattern ? 110 : withCore ? 230 : 250;
  for (let i=0; i<count; i++) {
    const angle=TAU*(i+rng()*.72)/count;
    const depth=rng()*(i%3 === 0 ? .96 : .53);
    const len=(.93+rng()*.08)*Math.sqrt(1-depth*depth);
    const [dx, dy] = pattern ? rayVector(pattern, i, count, rng) : [Math.cos(angle)*len, Math.sin(angle)*len];
    const vx=dx*radius, vy=dy*radius;
    const crisp = pattern === 'ring' || pattern === 'doubleRing' || pattern === 'heart' || pattern === 'star' || pattern === 'flower';
    const trail = crisp ? .06 : .22 + rng() * .33, dots = crisp ? 3 : 9 + Math.round(rng() * 5);
    for(let j=0;j<dots;j++){
      const along=j/dots, d=1-trail*(1-along);
      light.globalAlpha=.15+.67*along;
      light.fillStyle=palette.shell;
      light.fillRect(vx*d,vy*d,.95+along,.95+along*1.8);
    }
    light.globalAlpha=1;
    glow(light,vx,vy,4.5+rng()*3,palette.shell,.57);
    light.fillStyle='#fff5de';
    light.fillRect(vx-.8,vy-1.3,1.7,2.9);
  }
  if (pattern && withCore) {
    for (let layer=0; layer<palette.core.length; layer++) {
      const r = radius * (.25 + layer * .22);
      for(let i=0;i<76;i++) {
        const a=TAU*(i+rng()*.2)/76;
        const x=r*Math.cos(a), y=r*Math.sin(a);
        const color = palette.core[layer];
        glow(light,x,y,4,color,.5);
        light.fillStyle=color;
        light.fillRect(x,y,2.2,2.2);
      }
    }
  } else if(withCore) {
    for(let j=0;j<7;j++){
      const angle=j*TAU/6-.85+.25*rng();
      const offset=j===6?.035:.3+rng()*.135;
      const cx=radius*offset*Math.cos(angle),cy=radius*offset*Math.sin(angle);
      const color=palette.core[j%palette.core.length];
      glow(light,cx,cy,radius*.31,color,.58);
      for(let i=0;i<33;i++){
        const a=i*2.39996+.4*rng();
        const r=radius*(.19+.04*rng())*Math.sqrt(1-(2*(i+.5)/33-1)**2);
        const x=cx+r*Math.cos(a),y=cy+r*Math.sin(a);
        glow(light,x,y,5.4,color,.73);
        light.strokeStyle=color;
        light.lineWidth=1.65;
        light.beginPath();
        if(i%4===0) {
          light.moveTo(x-2.1,y); light.lineTo(x+2.1,y);
          light.moveTo(x,y-2.1); light.lineTo(x,y+2.1);
        } else light.arc(x,y,1.6+rng()*.8,0,TAU);
        light.stroke();
      }
    }
  }
  return layer;
}

function terrain(ctx, light, width, height, seed) {
  const rng = randomGenerator(seed);
  const shore = height * .88;
  const deck = height * .854;
  const unit = Math.max(.78, Math.min(width, height) / 380);
  const stepX = 2.65 * unit;
  const stepY = 3.1 * unit;
  ctx.fillStyle = '#020308';
  ctx.fillRect(0, 0, width, height);
  for (let i = 0; i < Math.round(width * height / 610); i++) {
    ctx.fillStyle = `rgba(166,183,210,${.05 + rng() * .18})`;
    ctx.fillRect(rng() * width, rng() * shore * .88, Math.min(1.2, unit), Math.min(1.2, unit));
  }
  ctx.font = light.font = `${stepY * 1.15}px monospace`;
  ctx.textBaseline = light.textBaseline = 'middle';
  const glyphs = ['.', ':', '+', '.', '·'];
  // Small layered facades give the shore a finely stippled urban silhouette.
  for (let layer = 0; layer < 3; layer++) {
    let x = 0;
    while (x < width) {
      const buildingWidth = (4 + 5 * rng()) * unit;
      const top = shore - height * (.044 + .064 * rng() ** 2 + (rng() > .89 ? .038 : 0));
      ctx.fillStyle = '#060b13';
      ctx.fillRect(x, top, buildingWidth, shore - top);
      for (let row = top + stepY; row < shore; row += stepY) {
        for (let col = x + unit; col < x + buildingWidth; col += stepX) {
          if (rng() < .16) continue;
          const gold = rng() < .21;
          const mark = glyphs[Math.floor(rng() * glyphs.length)];
          ctx.fillStyle = gold
            ? `rgba(217,167,116,${.18 + .48 * rng()})`
            : `rgba(131,163,194,${.16 + .48 * rng()})`;
          ctx.fillText(mark, col, row);
          light.fillStyle = gold ? 'rgba(255,200,137,.46)' : 'rgba(172,190,211,.28)';
          light.fillText(mark, col, row);
        }
      }
      x += buildingWidth + unit * .5;
    }
  }
  const drawLine = (a, b, color, thickness = .65) => {
    ctx.strokeStyle = color;
    ctx.lineWidth = thickness * unit;
    ctx.beginPath();
    ctx.moveTo(a[0], a[1]);
    ctx.lineTo(b[0], b[1]);
    ctx.stroke();
  };
  for (const [tower, top] of [[.165, .778], [.835, .794]]) {
    const tx = tower * width;
    const ty = top * height;
    drawLine([tx, ty], [tx, shore], 'rgba(159,187,207,.72)', 1.1);
    drawLine([tx + unit * 1.5, ty + unit * 2], [tx + unit * 1.5, shore], 'rgba(133,168,198,.43)', .5);
    glow(ctx, tx, ty, unit * 4.2, '#e7c89c', .37);
    for (let i = 0; i < 12; i++) {
      const extent = width * (.025 + .029 * i);
      const cableY = ty + unit * i * .2;
      drawLine([tx, cableY], [tx - extent, deck], 'rgba(126,156,184,.35)');
      drawLine([tx, cableY], [tx + extent, deck], 'rgba(126,156,184,.35)');
    }
  }
  drawLine([0, deck], [width, deck], 'rgba(169,189,207,.59)', .72);
  drawLine([0, deck + unit * 2.3], [width, deck + unit * 2.3], 'rgba(118,151,173,.35)', .6);
  for (let x = 0; x < width; x += stepX) {
    ctx.fillStyle = rng() < .25 ? '#dfc098' : '#a0b9cc';
    ctx.globalAlpha = .20 + rng() * .48;
    ctx.fillRect(x, deck - unit * .5, unit, unit);
  }
  ctx.globalAlpha = 1;
  ctx.fillStyle = '#04070c';
  ctx.fillRect(0, shore, width, height - shore);
  for (let row = shore + stepY * .45; row < height; row += stepY * .7) {
    for (let col = 0; col < width; col += stepX * (.6 + rng() * 1.35)) {
      const gold = rng() < .2;
      const opacity = .06 + .40 * rng() ** 2;
      ctx.fillStyle = gold
        ? `rgba(211,154,91,${opacity})`
        : `rgba(113,145,174,${opacity})`;
      ctx.fillRect(col, row, stepX * (.25 + rng() * 1.5), Math.max(.55, unit * .64));
    }
  }
}

export function animateSky(canvas, backdrop, onTime = () => {}) {
  const seed = 1;
  const landscape = backdrop.getContext('2d');
  const ctx = canvas.getContext('2d');
  const rng = randomGenerator(1355 + seed * 77);
  const reflection = surface(1, 1);
  const reflected = reflection.getContext('2d');
  const smoke = surface(1, 1);
  const smokeContext = smoke.getContext('2d');
  const illuminated = surface(1, 1);
  const light = illuminated.getContext('2d');
  let width, height, dpr, horizon;
  let animationId;
  let lastTime = 0;
  let elapsed = 0;

  let shells = [];
  let visible = !document.hidden;

  function resize() {
    width = canvas.clientWidth;
    height = canvas.clientHeight;
    dpr = Math.min(window.devicePixelRatio || 1, 1.5, 2000 / Math.max(width, height));
    canvas.width = Math.round(width * dpr);
    canvas.height = Math.round(height * dpr);
    backdrop.width = canvas.width;
    backdrop.height = canvas.height;
    reflection.width = canvas.width;
    reflection.height = canvas.height;
    smoke.width = canvas.width;
    smoke.height = canvas.height;
    smokeContext.setTransform(dpr, 0, 0, dpr, 0, 0);
    const mistRng = randomGenerator(seed * 179 + 269);
    for (let i = 0; i < 65; i++) {
      const x = width * mistRng();
      const y = height * (.63 + mistRng() * .12 + .055 * Math.sin(x / width * 9));
      const radius = height * (.035 + mistRng() * .075);
      glow(smokeContext, x, y, radius, '#59718d', .009 + mistRng() * .012);
    }
    illuminated.width = canvas.width;
    illuminated.height = canvas.height;
    light.setTransform(dpr, 0, 0, dpr, 0, 0);
    landscape.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    horizon = height * .88;
    terrain(landscape, light, width, height, seed);
  }

  // Mirror the opening and all subsequent acts from the shared stage score.
  const showPalettes = [...palettes];
  const rgb = color => '#' + color.map(value => Math.round(value * 255).toString(16).padStart(2,'0')).join('');
  const paletteKeys = new Map();
  const extendedScore = galaCues.map(([start,x,y,size,color,core,secondary,speed,pattern,origin,duration]) => {
    const key = [color, core].flat(2).join(',');
    if (!paletteKeys.has(key)) {
      paletteKeys.set(key, showPalettes.length);
      showPalettes.push({shell:rgb(color),core:core.map(rgb)});
    }
    return [start,x,y,size*2,paletteKeys.get(key),core.length>0,secondary,speed,pattern,origin,duration];
  });
  const score = [
    [3.42,.50,.425,.65,0,true,false,.81],
    [6.36,.50,.425,.864,0,false,true,.44],
    ...Array.from({length:21}, (_,index) => {
      const angle = TAU * index / 21 + .09 * Math.sin(index * 2.3);
      const radius = .303 + .022 * Math.sin(index * 4.9);
      return [
        5.42 + .63 * (index % 5) / 4,
        .50 + Math.cos(angle) * radius,
        .425 + Math.sin(angle) * radius * .95,
        2 * (.052 + .014 * Math.sin(index * 7.4)),
        0,false,true,1.16
      ];
    }),
    ...extendedScore
  ];
  const cache = new Map();
  const shellData=score.map(([start,x,y,size,palette,withCore,secondary,speed,pattern,origin=x,launchDuration=3.42], idx)=>{
    const key=palette+":"+withCore+":"+pattern;
    if(!cache.has(key)) cache.set(key,createShell(showPalettes[palette],rng,withCore,pattern));
    const sRng = randomGenerator(5101 + idx * 919);
    const sparkCount = Math.round(5 + size * 112);
    const sparks = Array.from({ length: sparkCount }, (_, i) => {
      const a = sRng() * TAU;
      const spread = .28 + .84 * Math.sqrt(sRng());
      const [vx,vy] = pattern ? rayVector(pattern, i, sparkCount, sRng) : [Math.cos(a)*spread, Math.sin(a)*spread-.08*sRng()];
      const crisp = pattern === 'ring' || pattern === 'doubleRing' || pattern === 'heart' || pattern === 'star' || pattern === 'flower';
      const longFall = pattern === 'willow' || pattern === 'waterfall' || pattern === 'grandFinale';
      return {
        vx,
        vy,
        grav: pattern === 'waterfall' ? .21 + .09 * sRng() : crisp ? .04 + .03 * sRng() : .12 + .13 * sRng(),
        drag: crisp ? 2.4 : 1.9 + 1.0 * sRng(),
        life: pattern && !longFall ? 2.1 + 1.2 * sRng() : 3.4 + 1.45 * sRng(),
        trail: crisp ? .10 : .55 + .45 * sRng(),
        phase: sRng() * TAU,
        wind: (sRng() - .5) * .018,
        size: (pattern === 'grandFinale' ? 1.45 : 1.1) + 1.7 * sRng(),
        gold: (!pattern || longFall) && sRng() < .58,
      };
    });
    return {start,x,y,size,palette,secondary,speed,pattern,origin,launchDuration,shape:cache.get(key),sparks,duration:4.85};
  });

  function frame(now) {
    if (!visible) return;
    const dt = lastTime ? (now - lastTime) / 1000 : 0;
    lastTime = now;
    elapsed += dt;
    const t=Math.min(elapsed,SHOW_PERIOD);
    onTime(t,darknessAt(elapsed));
    shells=shellData.map(shell=>{
      let age=t-shell.start;
      if(age< -shell.launchDuration) age+=SHOW_PERIOD;
      if(age>=0) age*=shell.speed;
      return {...shell,age};
    }).filter(shell=>shell.age>=(shell.secondary ? 0 : -shell.launchDuration) && shell.age<shell.duration);
    ctx.clearRect(0,0,width,height);
    ctx.globalCompositeOperation='source-over';
    const base=Math.min(width,height*.95);
    const shellX=shell=>stagePosition(shell.x,shell.size/2,width,height,Boolean(shell.pattern));
    let illumination = 0;
    for (const shell of shells) {
      const age = shell.age;
      if (age < 0) continue;
      const brightness = Math.min(1, age * 5) * Math.pow(1 - age / shell.duration, .7);
      illumination += brightness * shell.size * .20;
      glow(ctx, shellX(shell), height * (.65 + .05 * Math.sin(shell.x * 5)), height * .29, '#a89480', brightness * shell.size * .11);
      glow(ctx, shellX(shell), height * .72, height * .14, '#716a64', brightness * shell.size * .065);
    }
    ctx.globalAlpha = Math.min(.95, illumination * .88);
    ctx.drawImage(smoke, 0, 0, width, height);
    ctx.globalAlpha = Math.min(.96, illumination);
    ctx.drawImage(illuminated, 0, 0, width, height);
    ctx.globalAlpha = 1;
    for (const shell of shells) {
      const age = shell.age;
      const x = shellX(shell);
      const y = shell.y * height;
      if (age < 0) {
        const progress = 1 + age / shell.launchDuration;
        const originX = stagePosition(shell.origin,0,width,height,Boolean(shell.pattern));
        const rocketX = originX + (x-originX)*progress;
        const rocketY = horizon + (y - horizon) * progress;
        ctx.fillStyle = 'rgba(255,223,160,.9)';
        for (let j = 0; j < 18; j++) {
          ctx.globalAlpha = (1 - j / 18) * .85;
          ctx.fillRect(rocketX + (originX-x)*j*.006 + Math.sin(j * 2.25 + elapsed * 18) * 1.6, rocketY + j * 3.6, 1.4 + (1 - j / 18), 2.1);
        }
        ctx.globalAlpha = 1;
        continue;
      }
      const radius = shell.size * base / 2;
      const alpha = Math.min(1, age * 6) * Math.max(0, 1 - Math.pow(age / shell.duration, 1.15));
      glow(ctx, x, y + radius * .2, radius * 1.55, showPalettes[shell.palette].shell, alpha * .18);
      ctx.globalCompositeOperation = 'screen';
      const diameter=2*radius*(384/346)*(1-Math.exp(-age*2.6));
      const ky = .85;
      const dropTime = Math.max(0, age - .72);
      const fallFactor = (ky * dropTime - (1 - Math.exp(-ky * dropTime))) / (ky * ky);
      const drop = height * .09 * fallFactor;
      ctx.globalAlpha=alpha * Math.max(0, 1 - Math.max(0, age - 2.1) / 1.6);
      ctx.drawImage(shell.shape,x-diameter/2,y-diameter/2+drop,diameter,diameter);
      // Dynamic curved weeping sparks cascading all the way down toward the ground/horizon.
      const shellCol = showPalettes[shell.palette].shell;
      ctx.lineCap = 'round';
      for (const s of shell.sparks) {
        if (age >= s.life) continue;
        const p = age / s.life;
        const decay = 1 - Math.max(0, (p - .38) / .62);
        const twinkle = .5 + .5 * Math.sin(s.phase + age * 15);
        const lag = Math.min(s.trail, age * .82);
        const pos = (at) => {
          const r = 1 - Math.exp(-s.drag * at);
          const dropTime = Math.max(0, at - .72);
          const f = (ky * dropTime - (1 - Math.exp(-ky * dropTime))) / (ky * ky);
          return [x + radius * s.vx * r + height * s.wind * at, y + radius * s.vy * r + height * s.grav * f];
        };
        const [hx, hy] = pos(age);
        if (hy > horizon + 2) continue;
        const groundFade = Math.min(1, Math.max(0, (horizon - hy) / (height * .05)));
        const [mx, my] = pos(Math.max(0, age - lag * .45));
        const [tx, ty] = pos(Math.max(0, age - lag));
        ctx.strokeStyle = s.gold ? '#ffd285' : shellCol;
        ctx.lineWidth = s.size * (.6 + .4 * decay);
        ctx.globalAlpha = decay * groundFade * .52;
        ctx.beginPath();
        ctx.moveTo(tx, Math.min(ty, horizon));
        ctx.quadraticCurveTo(mx, Math.min(my, horizon), hx, hy);
        ctx.stroke();
        ctx.fillStyle = twinkle > .65 ? '#fff8e2' : (s.gold ? '#ffbe61' : shellCol);
        ctx.globalAlpha = decay * groundFade * (.45 + .55 * twinkle);
        ctx.beginPath();
        ctx.arc(hx, hy, s.size * (.65 + .45 * twinkle), 0, TAU);
        ctx.fill();
      }
      ctx.globalAlpha=1;
      ctx.globalCompositeOperation = 'source-over';
    }
    // Copy the luminous sky and sample horizontal rows into the water below.
    // Distorted, broken strips are animated without per-particle reflection work.
    reflected.clearRect(0, 0, reflection.width, reflection.height);
    reflected.drawImage(canvas, 0, 0);
    ctx.globalCompositeOperation = 'screen';
    const waterHeight = height - horizon;
    for (let y = 1; y < waterHeight; y += 2.2) {
      const p = y / waterHeight;
      const sourceY = (horizon - p * horizon * .93) * dpr;
      const offset = Math.sin(elapsed * 2.7 + y * .17) * (2 + p * 18) + Math.sin(y * 1.93) * 4;
      ctx.globalAlpha = (.55 + .4 * Math.sin(y * 1.21 + elapsed) ** 2) * (1 - p * .30);
      ctx.drawImage(reflection, 0, Math.max(0, sourceY - 3), reflection.width, Math.min(5, reflection.height - sourceY), offset, horizon + y, width, 1.6 + p * 1.7);
    }
    // Speckled bright horizontal highlights blend reflected light into the water.
    const waterSpacing = Math.max(2.5, Math.min(width, height) / 120);
    for (const shell of shells) {
      const age = shell.age;
      if (age < 0) continue;
      const strength = Math.min(1, age * 4) * Math.pow(1 - age / shell.duration, .6);
      const center = shellX(shell);
      glow(ctx, center, horizon + waterHeight * .48, waterHeight * 1.4, showPalettes[shell.palette].shell, strength * .22);
      ctx.fillStyle = showPalettes[shell.palette].shell;
      ctx.beginPath();
      for (let y = horizon + 2; y < height; y += waterSpacing * .68) {
        const p = (y - horizon) / waterHeight;
        const spread = base * shell.size * (.22 + p * .13);
        for (let x = Math.max(0, center - spread); x < Math.min(width, center + spread); x += waterSpacing * 1.4) {
          const wave = Math.sin(x * .26 + y * .87 + elapsed * 3.2) * Math.sin(x * 1.8 + y * .14);
          if (wave < .06) continue;
          const falloff = 1 - Math.abs(center - x) / spread;
          if (wave * falloff < .12) continue;
          ctx.rect(x, y, waterSpacing * (.75 + p * 1.1) * (.52 + wave * .48), .65 + wave * .32);
        }
      }
      ctx.globalAlpha = strength * .61;
      ctx.fill();
    }
    ctx.globalAlpha = 1;
    ctx.globalCompositeOperation = 'source-over';
    animationId = requestAnimationFrame(frame);
  }

  function visibilityChanged() {
    visible = !document.hidden;
    cancelAnimationFrame(animationId);
    lastTime = 0;
    if (visible) animationId = requestAnimationFrame(frame);
  }

  resize();
  window.addEventListener('resize', resize);
  document.addEventListener('visibilitychange', visibilityChanged);
  if (visible) animationId = requestAnimationFrame(frame);
  return () => {
    cancelAnimationFrame(animationId);
    window.removeEventListener('resize', resize);
    document.removeEventListener('visibilitychange', visibilityChanged);
  };
}
