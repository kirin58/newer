const TAU = Math.PI * 2;
const palettes = [
  { shell: '#ffe4ac', core: ['#ff63ad', '#ffe283', '#ff76a4', '#fff4cd'] },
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
function createShell(palette, rng, withCore) {
  const size = 384;
  const radius = 173;
  const layer = surface(size, size);
  const light = layer.getContext('2d');
  light.translate(size / 2, size / 2);
  light.globalCompositeOperation = 'lighter';
  glow(light, 0, 0, radius * 1.08, palette.shell, .16);
  const count = withCore ? 168 : 100;
  for (let i=0; i<count; i++) {
    const angle=TAU*(i+rng()*.72)/count;
    const depth=rng()*(i%3 === 0 ? .96 : .53);
    const len=(.93+rng()*.08)*Math.sqrt(1-depth*depth);
    const vx=Math.cos(angle)*len*radius, vy=Math.sin(angle)*len*radius;
    const trail=.22+rng()*.33, dots=9+Math.round(rng()*5);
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
  if(withCore) {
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

function terrain(ctx, light, width, height, seed, kind) {
  const rng = randomGenerator(seed);
  const horizon = height * .84;
  const step = Math.max(3.1, Math.min(width, height) / 136);
  ctx.fillStyle = '#020207';
  ctx.fillRect(0, 0, width, height);
  glow(ctx, width * .53, horizon * .86, height * .33, '#292435', .25);
  for (let i = 0; i < 300; i++) {
    ctx.fillStyle = `rgba(160,170,184,${.025 + rng() * .09})`;
    ctx.fillRect(rng() * width, rng() * horizon * .82, .4 + rng() * 1.05, .6 + rng() * .65);
  }
  // Mountain ridges and foliage use a regular character grid. The corresponding
  // warm layer is cached so the same marks can respond to flashes in the sky.
  const glyphs = ['.', '+', ':', '-', ';', '*', ',', '·'];
  ctx.font = light.font = `${step * 1.55}px monospace`;
  ctx.textBaseline = light.textBaseline = 'middle';
  for (let layer = 0; layer < 3; layer++) {
    const base = horizon - height * (.03 - layer * .008);
    const amplitude = height * (.32 - layer * .077);
    const ridge = (x) => {
      const z = x / width;
      const largePeak = Math.exp(-Math.pow((z - .77) / .16, 2));
      const slope = .25 + .46 * largePeak + .20 * Math.sin(z * 10 + layer * 1.5 + seed * .033);
      return base - amplitude * (slope + .11 * Math.sin(z * 31 + seed * .1) + .07 * Math.sin(z * 91 + layer));
    };
    const path = new Path2D();
    path.moveTo(0, horizon);
    for (let x = 0; x <= width + step; x += step) path.lineTo(x, ridge(x));
    path.lineTo(width, horizon);
    path.closePath();
    ctx.fillStyle = ['#100f19', '#090b10', '#06070b'][layer];
    ctx.fill(path);
    light.save();
    light.globalCompositeOperation = 'destination-out';
    light.fill(path);
    light.restore();
    for (let x = 0; x < width; x += step) {
      const top = ridge(x);
      for (let y = Math.ceil(top / step) * step; y < horizon; y += step) {
        const depth = (y - top) / Math.max(1, horizon - top);
        const texture = (.55 + .28 * Math.sin(x * .13 + y * .06) + .17 * rng()) * (1 - depth * .46);
        const glyph = glyphs[Math.floor(rng() * glyphs.length)];
        const value = layer === 0 ? .8 : (layer === 1 ? .46 : .21);
        ctx.fillStyle = `rgba(104,122,151,${texture * value * .46})`;
        ctx.fillText(glyph, x, y);
        light.fillStyle = `rgba(255,157,116,${Math.min(1, texture * value * 1.65)})`;
        light.fillText(glyph, x, y);
      }
    }
  }
  // A fine irregular treeline obscures the base of the illuminated mountains.
  for (let i = 0; i < Math.ceil(width / 3); i++) {
    const x = rng() * width;
    const h = height * (.014 + Math.pow(rng(), 2) * .072);
    ctx.fillStyle = '#08070b';
    if ((kind === 'city' || kind === 'bridge') && x < width * .27) {
      const w = step * (1 + rng() * 2);
      ctx.fillRect(x, horizon - h, w, h);
      for (let y = horizon - h + 3; y < horizon - 3; y += step * 1.6) {
        if (rng() < .37) continue;
        light.fillStyle = 'rgba(255,184,114,.45)';
        light.fillRect(x + 1, y, 1.2, .7);
      }
    } else {
      ctx.beginPath();
      ctx.moveTo(x, horizon - h);
      ctx.lineTo(x - h * .16, horizon);
      ctx.lineTo(x + h * .18, horizon);
      ctx.fill();
    }
  }
  ctx.fillStyle = '#07060a';
  ctx.fillRect(0, horizon, width, height - horizon);
  for (let y = horizon + step * .5; y < height; y += step * .72) {
    for (let x = 0; x < width; x += step * (1 + rng() * 1.45)) {
      const alpha = .05 + rng() * .22;
      ctx.fillStyle = `rgba(128,133,163,${alpha})`;
      ctx.fillRect(x, y, step * (.2 + rng() * .8), Math.max(.6, step * .16));
    }
  }
}

export function animateSky(canvas, backdrop, seed, kind) {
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
      const y = height * (.59 + mistRng() * .18 + .055 * Math.sin(x / width * 9));
      const radius = height * (.035 + mistRng() * .075);
      glow(smokeContext, x, y, radius, i % 3 ? '#c97672' : '#c45281', .035 + mistRng() * .045);
    }
    illuminated.width = canvas.width;
    illuminated.height = canvas.height;
    light.setTransform(dpr, 0, 0, dpr, 0, 0);
    landscape.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    horizon = height * .84;
    terrain(landscape, light, width, height, seed, kind);
  }

  // Break times, centers, diameters and colors use the same twelve-second
  // score as the GPU renderer.
  const score = [
    [1.07,.315,.386,.59,1,true],[1.58,.64,.281,.606,0,true],
    [2.47,.19,.195,.224,0,false],[3.11,.49,.32,.754,2,true],
    [4.16,.18,.46,.338,1,false],[4.41,.80,.421,.294,0,false],
    [6.84,.49,.347,.806,0,true],[7.97,.83,.292,.182,2,false],
    [9.27,.33,.407,.362,1,true],[9.67,.69,.322,.39,0,true],
  ];
  const cache = new Map();
  const shellData=score.map(([start,x,y,size,palette,withCore])=>{
    const key=palette*2+Number(withCore);
    if(!cache.has(key)) cache.set(key,createShell(palettes[palette],rng,withCore));
    return {start,x,y,size,palette,shape:cache.get(key),duration:3.3};
  });

  function frame(now) {
    if (!visible) return;
    const dt = lastTime ? (now - lastTime) / 1000 : 0;
    lastTime = now;
    elapsed += dt;
    const t=elapsed%12.003;
    shells=shellData.map(shell=>{
      let age=t-shell.start;
      if(age< -1.2) age+=12.003;
      return {...shell,age};
    }).filter(shell=>shell.age>=-1.2 && shell.age<shell.duration);
    ctx.clearRect(0,0,width,height);
    ctx.globalCompositeOperation='source-over';
    const base=Math.min(width,height*.95);
    const shellX=shell=>width*.5+(shell.x-.5)*base;
    let illumination = 0;
    for (const shell of shells) {
      const age = shell.age;
      if (age < 0) continue;
      const brightness = Math.min(1, age * 4) * Math.pow(1 - age / shell.duration, .6);
      illumination += brightness * .41;
      glow(ctx, shellX(shell), height * (.65 + .05 * Math.sin(shell.x * 5)), height * .29, '#ea7667', brightness * .52);
      glow(ctx, shellX(shell), height * .72, height * .14, '#b94e67', brightness * .23);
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
        
        const progress = 1 + age / 1.2;
        const rocketY = horizon + (y - horizon) * progress;
        ctx.fillStyle = 'rgba(255,223,160,.8)';
        for (let j = 0; j < 14; j++) {
          ctx.globalAlpha = (1 - j / 14) * .8;
          ctx.fillRect(x + Math.sin(j * 2.25) * 1.3, rocketY + j * 3.5, 1.4, 1.7);
        }
        ctx.globalAlpha = 1;
        continue;
      }
      const radius = shell.size * base / 2;
      const alpha = Math.min(1, age * 5) * Math.pow(1 - age / shell.duration, .7);
      glow(ctx, x, y + radius * .2, radius * 1.65, palettes[shell.palette].shell, alpha * .16);
      ctx.globalCompositeOperation = 'screen';
      const diameter=2*radius*(384/346)*(1-Math.exp(-age*2.5));
      const drop=.019*age*age*radius;
      ctx.globalAlpha=alpha;
      ctx.drawImage(shell.shape,x-diameter/2,y-diameter/2+drop,diameter,diameter);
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
      glow(ctx, center, horizon + waterHeight * .48, waterHeight * 1.4, palettes[shell.palette].shell, strength * .22);
      ctx.fillStyle = palettes[shell.palette].shell;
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
