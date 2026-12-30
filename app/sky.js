import { quadVertex, terrainFragment, sparkVertex, sparkFragment, blurFragment, compositeFragment } from "./sky-shaders";
import { animateSky as canvasFallback } from "./sky-fallback";

const TAU = Math.PI * 2;
const PERIOD = 12.003;
const GOLD = [1, .78, .45], ROSE = [1, .59, .67], ICE = [.40, .64, 1];
const PINK = [1, .20, .54], MINT = [.20, 1, .85], BLUE = [.28, .50, 1], LILAC = [.66, .40, 1];
const LEMON = [1, .87, .27], PEARL = [1, .82, .72];

// Time of the break, center in portrait composition, radius in scene widths.
const cues = [
  [1.07, .315, .386, .295, ROSE, [PINK, BLUE, MINT, LILAC, MINT, BLUE]],
  [1.58, .64, .281, .303, GOLD, [LEMON, PINK, PINK, PEARL, PINK]],
  [2.47, .19, .195, .112, GOLD, []],
  [3.11, .49, .32, .377, ICE, [BLUE, MINT, LILAC]],
  [4.16, .18, .46, .169, ROSE, []],
  [4.41, .80, .421, .147, GOLD, []],
  [6.84, .49, .347, .403, GOLD, [PINK, MINT, BLUE, LEMON, LILAC, PINK]],
  [7.97, .83, .292, .091, ICE, []],
  [9.27, .33, .407, .181, ROSE, [PINK, LEMON]],
  [9.67, .69, .322, .195, GOLD, [LILAC, BLUE]],
];

function random(seed) {
  return () => ((seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296);
}

function constellation(cue, index) {
  const rng = random(7651 + 1743 * index);
  const [, , , radius, shell, colors] = cue;
  const points = [];
  function point(vx, vy, tail, life, rgb, glyph, ox, oy, size) {
    points.push(vx, vy, tail, life, ...rgb, glyph, ox, oy, size, rng() * TAU);
  }
  const count = Math.round(56 + 457 * radius);
  for (let i = 0; i < count; i++) {
    const a = TAU * (i + rng() * .73) / count;
    // Project stars on both hemispheres. The brighter, longer outer trails
    // describe the rim while shorter stars give the shell its volume.
    const z = rng() * (i % 3 === 0 ? .98 : .52);
    const len = Math.sqrt(1 - z * z) * (.93 + rng() * .09);
    const vx = Math.cos(a) * len, vy = Math.sin(a) * len;
    const life = 2.14 + rng() * 1.15;
    const endSize = 4.5 + rng() * 2.7;
    const streak = .23 + .28*rng();
    const density = 7 + Math.floor(rng() * 8);
    for (let step=0; step<density; step++) {
      const tail = step / density;
      const position = 1 - streak * (1 - tail);
      point(vx*position, vy*position, tail, life, shell, 0, 0, 0, 2.3 + tail*1.6);
    }
    point(vx,vy,1,life,shell, i % 5 ? 0 : 2,0,0,endSize);
  }
  // Each small flower has a distinct center. Its hollow stars drift out in
  // three dimensions rather than forming solid discs.
  const petals = colors.length;
  for (let j=0; j<petals+Number(petals>0); j++) {
    const a = j*TAU/petals-.85+.3*rng();
    const r = j===petals ? .045 : .30+.12*rng();
    const ox = r*Math.cos(a), oy=r*Math.sin(a);
    const size = .17 + .06*rng();
    const rgb = colors[j%petals];
    const life = 2.21+rng()*.81;
    point(0,0,1,life,rgb,3,ox,oy,38);
    for (let k=0; k<39; k++) {
      const theta=k*2.39996+rng()*.38;
      const distance=size*Math.sqrt(1-(2*(k+.5)/39-1)**2)*(.84+.16*rng());
      point(Math.cos(theta)*distance,Math.sin(theta)*distance,1,life+.48*rng(),rgb,k%4 ? 1 : 2,ox,oy,4.2+3*rng());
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

export function animateSky(canvas, backdrop, seed, kind) {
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
    const stop=canvasFallback(replacement,backdrop,seed,kind);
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
      return {cue,points:buffer(data),count:data.length/12};
    });
    const launchData=[];
    for(let i=0;i<28;i++) launchData.push(0,i/28,1,3,...GOLD,0,0,0,2.4+3*(1-i/28),i*.7);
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
      const radiusScale=Math.min(width,height*.95);
      const left=[0,0,0], right=[0,0,0];
      gl.bindFramebuffer(gl.FRAMEBUFFER,sparks.fbo);
      gl.viewport(0,0,w,h);
      gl.clearColor(0,0,0,1); gl.clear(gl.COLOR_BUFFER_BIT);
      gl.enable(gl.BLEND);gl.blendFunc(gl.ONE,gl.ONE);
      gl.useProgram(stars.p);
      const attrs=[stars.attrs.motion,stars.attrs.pigment,stars.attrs.details];
      layout(attrs);
      gl.uniform2f(stars.u.viewport,width,height);
      gl.uniform1f(stars.u.dpr,dpr);
      for(const {cue,points,count} of shells){
        const [start,nx,ny,scale,color]=cue;
        let age=t-start;
        if(age < -1.2) { if(time < PERIOD) continue; age+=PERIOD; }
        if(age>3.35) continue;
        const x=width*.5+(nx-.5)*radiusScale;
        const y=ny*height;
        const launch=age<0;
        const ascent=Math.min(1,-age/1.2);
        const cy=launch ? y+(height*.846-y)*ascent**1.45 : y;
        gl.uniform2f(stars.u.center,x,cy);
        gl.uniform1f(stars.u.radius,launch ? height*.05 : radiusScale*scale);
        gl.uniform1f(stars.u.age,launch ? .58 : age);
        gl.bindBuffer(gl.ARRAY_BUFFER,launch?launchBuffer:points);
        attrs.forEach((id,i)=>gl.vertexAttribPointer(id,4,gl.FLOAT,false,48,16*i));
        gl.drawArrays(gl.POINTS,0,launch?28:count);
        if(launch)continue;
        const intensity=Math.min(1,age*8)*Math.max(0,1-(age-.75)/2.45)*scale*3.7;
        for(let k=0;k<3;k++) {
          left[k]+=color[k]*intensity*(1-nx);
          right[k]+=color[k]*intensity*nx;
        }
      }
      gl.disable(gl.BLEND);
      plane(blur,bloom,bw,bh);
      sample(blur,"sparks",0,sparks);
      gl.uniform2f(blur.u.stepUV,1.5*dpr/w,1.5*dpr/h);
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
