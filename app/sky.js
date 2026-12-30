import { quadVertex, terrainFragment, sparkVertex, sparkFragment, blurFragment, compositeFragment } from "./sky-shaders";
import { animateSky as canvasFallback } from "./sky-fallback";
import { SHOW_PERIOD, galaCues, rayVector, stagePosition } from "./gala-score";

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

  // Later acts have distinctive silhouettes and avoid duplicating the dense
  // opening shell's expensive particle cloud for every small firework.
  if (pattern) {
    const longFall = pattern === 'willow';
    const count = Math.round(50 + radius * (longFall ? 650 : 510));
    const denseTrail = longFall ? 17 : pattern === 'ring' ? 4 : pattern === 'palm' ? 14 : 10;
    const trailSpan = longFall ? 1.6 : pattern === 'ring' ? .2 : .65;
    point(0, 0, 1, .4, shell, 3, 0, 0, 54, 0, 2.6, 0, rng(), rng() * TAU);
    for (let i = 0; i < count; i++) {
      const [vx, vy] = rayVector(pattern, i, count, rng);
      const wind = rng(), phase = rng() * TAU;
      const life = longFall ? 3.8 + rng() * 1.2 : 2 + rng() * 1.25;
      const grav = longFall ? .19 + rng() * .1 : pattern === 'ring' ? .045 + .035 * rng() : .08 + .09 * rng();
      const drag = pattern === 'ring' ? 2.4 : 1.8 + rng() * 1.2;
      const color = i % 8 === 0 ? mixRgb(shell, PEARL, .45) : shell;
      const spark = pattern === 'crackle' ? 4 : 0;
      for (let j = 0; j < denseTrail; j++) {
        const tail = j / denseTrail;
        point(vx, vy, tail, life, color, spark, 0, 0, 2.4 + tail * 1.3, grav, drag, trailSpan, wind, phase);
      }
      point(vx, vy, 1, life, color, pattern === 'ring' ? 1 : i % 3 ? spark : 2,
        0, 0, 4 + 2.0 * rng(), grav, drag, trailSpan, wind, phase);
    }
    for (let layer = 0; layer < colors.length; layer++) {
      const r = .25 + layer * .22;
      const count = 50 + 16 * layer;
      for (let i = 0; i < count; i++) {
        const a = TAU * (i + rng() * .35) / count;
        point(Math.cos(a) * r, Math.sin(a) * r, 1, 2.4 + rng() * 1.2, colors[layer],
          i % 3 ? 1 : 2, 0, 0, 5 + rng() * 2, .055, 2.8, .15, rng(), rng() * TAU);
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
    const shells=cues.map((cue,index)=>{
      const data=constellation(cue,index);
      return {cue,points:buffer(data),count:data.length/STRIDE};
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
      const t=time%PERIOD;
      onTime(t);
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
