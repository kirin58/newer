// All scene coordinates use the upper left as the origin.
export const quadVertex = `
attribute vec2 position;
varying vec2 uv;
void main() {
  uv = vec2(.5 + .5 * position.x, .5 - .5 * position.y);
  gl_Position = vec4(position, 0., 1.);
}`;

export const terrainFragment = `
precision highp float;
varying vec2 uv;
uniform vec2 resolution;
uniform float seed;

float hash(vec2 p) {
  return fract(sin(dot(mod(p, 321.), vec2(41.71,289.33))) * 4375.31);
}

float line(vec2 p, vec2 a, vec2 b, float width) {
  vec2 ab = b - a;
  float h = clamp(dot(p - a, ab) / dot(ab, ab), 0., 1.);
  return 1. - smoothstep(width * .22, width, length(p - a - ab * h));
}

void main() {
  float unit = max(.78, min(resolution.x,resolution.y) / 380.);
  vec2 view = resolution / unit;
  vec2 pixel = uv * view;
  vec2 cell = floor(pixel / vec2(2.65, 3.0));
  vec2 f = fract(pixel / vec2(2.65, 3.0)) - .5;
  float grain = hash(cell + seed);
  // A mixture of small dots, colon marks and crosses on a terminal-like grid.
  float dotMark = exp(-dot(f, f) * 22.);
  float crossMark = max(exp(-abs(f.x) * 19. - abs(f.y) * 5.),
                    exp(-abs(f.y) * 20. - abs(f.x) * 5.));
  float mark = mix(dotMark, crossMark, step(.66, grain));
  float shore = .88;
  float deck = .854;
  float city = 0.;
  float gold = 0.;
  float steel = 0.;
  float silhouette = 0.;
  for (int j=0; j<3; j++) {
    float layer = float(j);
    float b = floor(pixel.x / (4.3 + layer * 2.7));
    float r = hash(vec2(b, layer + seed * 3.7));
    float s = hash(vec2(b, layer + 15.));
    float top = shore - .045 - (.043 + .015 * layer) * pow(r, 2.2) + .009 * layer;
    // A handful of taller distant buildings give the skyline an uneven outline.
    top -= step(.91, s) * (.04 + .022 * hash(vec2(b, 83.)));
    float body = step(top, uv.y) * step(uv.y, shore);
    silhouette = max(silhouette, body);
    float facade = .25 + .75 * step(.16, fract(pixel.x / (4.3 + layer * 2.7)));
    float lamp = hash(cell + vec2(layer * 17., 31.));
    float window = body * mark * facade * (.19 + .81 * pow(lamp, 3.));
    city += window * (.48 - .08 * layer) * step(.16, lamp);
    gold += window * step(.79, lamp) * (.33 + .10 * layer);
  }
  // Two illuminated towers and a fine, straight harp of cable stays.
  for (int tower=0; tower<2; tower++) {
    float tx = mix(.165, .835, float(tower)) * view.x;
    float ty = (.778 + .016 * float(tower)) * view.y;
    float by = deck * view.y;
    float stem = line(pixel, vec2(tx, ty), vec2(tx, shore * view.y), 1.30);
    float edge = line(pixel, vec2(tx + 1.5, ty + 2.), vec2(tx + 1.5, shore * view.y), .68);
    steel += stem * .88 + edge * .39;
    gold += .46 * exp(-length(pixel - vec2(tx, ty)) * .44);
    for (int cable=0; cable<12; cable++) {
      float n = float(cable);
      float end = (.025 + .029 * n) * view.x;
      float attach = ty + n * .20;
      float leftCable = line(pixel, vec2(tx, attach), vec2(tx - end, by), .64);
      float rightCable = line(pixel, vec2(tx, attach), vec2(tx + end, by), .64);
      float dashes = .57 + .43 * step(.48, fract((pixel.x + pixel.y) * .68));
      steel += (leftCable + rightCable) * dashes * (.25 + .15 * grain);
    }
  }
  float deckLight = (1. - smoothstep(.25, .95, abs(pixel.y - deck * view.y))) *
                    (.33 + .67 * step(.53, fract(pixel.x / 2.6)));
  steel += deckLight * .62;
  steel += (1. - smoothstep(.2, .85, abs(pixel.y - (deck + .007) * view.y))) * .38;
  gold += deckLight * step(.82, grain) * .62;
  float shoreLight = (1. - smoothstep(.05, 1.8, abs(pixel.y - shore * view.y))) * mark;
  city += shoreLight * .62;
  gold += shoreLight * .38;
  gl_FragColor = vec4(clamp(city + steel, 0., 1.), clamp(gold, 0., 1.), silhouette, 1.);
}`;

export const sparkVertex = `
precision highp float;
attribute vec4 motion;  // x/y initial velocity direction, sample position in trail (0..1), individual lifetime
attribute vec4 pigment; // RGB and glyph shape (0 dot, 1 ring, 2 star, 3 flash, 4 glitter)
attribute vec4 details; // cluster center offset x/y, base point size, flicker phase
attribute vec4 physics; // gravity (viewport-H/s^2), drag (1/s), max trail span (s), wind/sway seed
uniform vec2 viewport, center;
uniform float radius, age, dpr, isLaunch, launchLean;
varying vec3 tint;
varying float alpha, glyph, heat;

vec2 trajectory(vec2 origin, float t, vec2 vel, vec2 driftOffset, float grav, float drag, float windSeed) {
  float radial = 1. - exp(-drag * t);
  float ky = mix(.72, 1.05, fract(windSeed * 3.17));
  // Analytical gravity with linear air resistance so sparks stall and drift down smoothly.
  float dropTime = max(0., t - .72);
  float fall = grav * (ky * dropTime - (1. - exp(-ky * dropTime))) / (ky * ky);
  float breeze = (.008 + .009 * sin(windSeed * 6.2831)) * t;
  float sway = .0038 * sin(t * 2.1 + windSeed * 12.566) * smoothstep(.5, 2.5, t);
  vec2 cluster = driftOffset * (1. - exp(-2.7 * t));
  return origin + radius * (cluster + vel * radial) + vec2(viewport.y * (breeze + sway), viewport.y * fall);
}

void main(){
  float tail = motion.z;
  glyph = pigment.a;
  if (isLaunch > .5) {
    float wobble = sin(age * 14. + tail * 9.5 + details.w) * (1. - tail) * 3.4;
    vec2 location = center + vec2(wobble + (1. - tail) * launchLean, (1. - tail) * radius);
    gl_Position = vec4(2. * location.x / viewport.x - 1., 1. - 2. * location.y / viewport.y, 0., 1.);
    alpha = smoothstep(0., .12, tail) * (.42 + .58 * tail) * (.82 + .18 * sin(details.w + age * 24.));
    heat = pow(tail, 2.2);
    tint = mix(vec3(1., .68, .32), vec3(1., .95, .82), tail);
    gl_PointSize = clamp((2.6 + 5.4 * tail * tail) * dpr, 1.5, 28.);
    return;
  }

  float life = motion.w;
  float grav = physics.x;
  float drag = physics.y;
  float trailSpan = physics.z;
  float windSeed = physics.w;
  // Trail samples lag behind the leading head along the true curved ballistic arc.
  float lag = (1. - tail) * min(trailSpan, age * .86);
  float sampleAge = max(0., age - lag);
  bool child = glyph > 4.5;
  float sinceSplit = max(0., age - details.y);
  vec2 location = trajectory(center, sampleAge, motion.xy, child ? vec2(0.) : details.xy, grav, drag, windSeed);
  if (child) {
    location.x += viewport.y * details.x * (1. - exp(-1.9 * sinceSplit));
    location.y += viewport.y * (.025 + .019 * sin(details.w)) * sinceSplit * sinceSplit;
  }
  float groundY = .88 * viewport.y;
  // Fade sparks softly as they reach the shoreline/ground so nothing clips abruptly.
  float groundFade = 1. - smoothstep(groundY - .055 * viewport.y, groundY + .004 * viewport.y, location.y);
  location.y = min(location.y, groundY + .002 * viewport.y);

  gl_Position = vec4(2. * location.x / viewport.x - 1., 1. - 2. * location.y / viewport.y, 0., 1.);

  float progress = clamp(age / max(.1, life), 0., 1.);
  float decay = 1. - smoothstep(.42, 1., progress);
  float flashFade = 1. - smoothstep(0., .52, age);
  float twinkle = .78 + .22 * sin(details.w + age * (7. + 3.5 * tail) + tail * 4.5);
  float glitter = 1.;
  if (glyph > 3.5) {
    // Crackle / kamuro glitter strobes warmly while falling down toward the ground.
    float wave = sin(details.w * 2.1 + age * (13. + 8. * fract(windSeed * 5.3)));
    float burst = smoothstep(.18, .92, wave);
    glitter = (.15 + .85 * burst * burst) * smoothstep(.28, .85, age);
    decay = 1. - smoothstep(.58, 1., progress);
  }

  float tailCurve = glyph < .5 ? mix(.08, 1., pow(tail, 1.55)) : 1.;
  float onset = glyph > 2.5 && glyph < 3.5 ? smoothstep(0., .06, age) * flashFade : smoothstep(0., .08, age);
  alpha = onset * decay * twinkle * glitter * tailCurve * groundFade;
  if (child) alpha *= smoothstep(0., .14, sinceSplit);
  // Hot white-gold at detonation cooling into vivid tint then deep warm amber embers.
  heat = clamp((1. - smoothstep(0., .45, age)) * .75 + pow(tail, 3.) * (1. - progress * .72) * .55, 0., 1.);
  vec3 cooled = mix(pigment.rgb, vec3(1., .52, .18), smoothstep(.48, 1., progress) * .52);
  tint = mix(cooled, vec3(1., .95, .86), heat * (glyph > 2.5 && glyph < 3.5 ? .65 : .42));

  float sizeScale = max(.31, radius / 128.);
  float ageSize = glyph > 2.5 && glyph < 3.5 ? (.65 + 1.35 * (1. - exp(-age * 5.))) : (.72 + .28 * decay);
  gl_PointSize = clamp(details.z * dpr * sizeScale * ageSize * (glyph > 3.5 ? (.65 + .6 * glitter) : 1.), 1., 96.);
}`;

export const sparkFragment = `
precision mediump float;
varying vec3 tint;
varying float alpha, glyph, heat;
void main(){
  vec2 q = gl_PointCoord * 2. - 1.;
  float d = length(q);
  if (d > 1.) discard;
  float halo = exp(-3.4 * d * d) * (1. - smoothstep(.62, 1., d));
  float center = exp(-d * d * 24.);
  vec3 color;
  if (glyph > 2.5 && glyph < 3.5) {
    // Soft luminous burst flash halo.
    color = mix(tint, vec3(1., .96, .88), .35) * halo * .28;
  } else if (glyph > 3.5) {
    // Crisp twinkling falling ember spark.
    float crossSpark = exp(-22. * min(abs(q.x), abs(q.y)) - 7. * d);
    center = max(exp(-d * d * 34.), crossSpark * .65);
    color = tint * halo * .22 + mix(tint, vec3(1., .97, .9), .55) * center * 1.45;
  } else if (glyph > .5 && glyph < 1.5) {
    // Hollow shimmering floral petal ring.
    center = exp(-pow(abs(d - .24) * 12., 2.));
    color = tint * halo * .22 + mix(tint, vec3(1.), .48) * center * 1.1;
  } else if (glyph > 1.5 && glyph < 2.5) {
    // 4-point starburst glint.
    center = max(exp(-d * d * 32.), .82 * exp(-17. * min(abs(q.x), abs(q.y)) - 5.5 * d));
    color = tint * halo * .24 + mix(tint, vec3(1., .96, .9), .52) * center * 1.25;
  } else {
    // Smooth overlapping streak / head ember.
    color = tint * halo * .22 + mix(tint, vec3(1., .96, .88), .35 + .25 * heat) * center * (.95 + .45 * heat);
  }
  float gain = glyph < .5 ? 1.48 : (glyph > 3.5 ? 2.15 : (glyph > 2.5 && glyph < 3.5 ? 1.15 : 1.75));
  gl_FragColor = vec4(color * alpha * gain, 1.);
}`;

export const blurFragment=`
precision mediump float;
uniform sampler2D sparks;
uniform vec2 stepUV;
varying vec2 uv;
void main(){
  vec2 p=vec2(uv.x,1.-uv.y);
  vec3 c=vec3(0.);
  for(int j=-2;j<=2;j++) for(int i=-2;i<=2;i++){
    vec2 o=vec2(float(i),float(j));
    c+=texture2D(sparks,p+stepUV*o).rgb*exp(-dot(o,o)*.24);
  }
  gl_FragColor=vec4(c*.115,1.);
}`;

export const compositeFragment=`
precision highp float;
uniform sampler2D sparks, bloom, land;
uniform vec2 resolution;
uniform float t, seed;
uniform vec3 lightLeft,lightRight;
varying vec2 uv;
float hash(vec2 p){ return fract(sin(dot(mod(p,321.),vec2(41.71,289.33)))*4375.31); }
vec3 skyLight(vec2 p){
  p.y=1.-p.y;
  return texture2D(sparks,p).rgb+texture2D(bloom,p).rgb*1.55;
}
void main(){
  vec2 p=uv;
  vec3 field=texture2D(land,vec2(p.x,1.-p.y)).rgb;
  float scale=max(.78,min(resolution.x,resolution.y)/380.);
  vec2 pixel=p*resolution/scale;
  vec2 cell=floor(pixel/vec2(2.65,3.7));
  vec2 f=abs(fract(pixel/vec2(2.65,3.7))-.5);
  float mark=max(1.-smoothstep(.08,.28,f.x),.82*(1.-smoothstep(.07,.24,f.y)));
  mark=(.27+.73*mark)*(.73+.27*hash(cell));
  vec3 fire=skyLight(p);
  float star=step(.996,hash(floor(pixel/2.2)))*exp(-dot(f-.1,f-.1)*18.);
  vec3 base=vec3(.008,.008,.020)+star*vec3(.18,.19,.24)*(1.-p.y);
  vec3 lamps=mix(lightLeft,lightRight,smoothstep(.22,.78,p.x));
  vec3 city = field.r * vec3(.38, .51, .64) + field.g * vec3(.82, .55, .29);
  vec3 reflectedGlow = lamps * vec3(.075, .045, .065) * exp(-pow(abs((p.y - .65) / .18), 2.));
  vec3 sky = base + reflectedGlow + city + fire;
  if (p.y > .88) {
    float depth = (p.y - .88) / .12;
    float row = floor(pixel.y / 2.);
    float r = hash(vec2(row, seed));
    float shift = sin(t * 1.8 + row * .47) * .020 * depth + (r - .5) * .019;
    vec2 reflected = vec2(clamp(p.x + shift, 0., 1.), .875 - depth * .105);
    vec3 shore = texture2D(land, vec2(reflected.x, 1. - reflected.y)).rgb;
    vec3 mirror = skyLight(vec2(reflected.x, .81 - depth * .78));
    float glint = hash(vec2(floor(pixel.x / (1.2 + depth * 1.8) + sin(t * 1.4 + row)), row));
    float slit = 1. - smoothstep(.19, .48, abs(fract(pixel.y / 2.) - .5));
    vec3 lights = shore.r * vec3(.25, .38, .53) + shore.g * vec3(1., .65, .30);
    vec3 water = vec3(.004, .006, .010);
    vec3 ripple = (lights * 2.2 + lamps * vec3(.32, .23, .28) + mirror * 1.6) * pow(glint, 3.) * slit;
    sky = water + lights * (.04 + .28 * slit) + mirror * .19 * slit + ripple;
  }
  gl_FragColor=vec4(1.-exp(-sky*1.25),1.);
}`;
