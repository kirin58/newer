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
  return fract(sin(dot(mod(p, 321.),vec2(41.71,289.33))) * 4375.31);
}
float noise(vec2 p) {
  vec2 i=floor(p), f=fract(p);
  f=f*f*(3.-2.*f);
  return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),
             mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x),f.y);
}
float fbm(vec2 p) {
  return .5*noise(p)+.25*noise(2.12*p+11.)+.15*noise(4.17*p-23.)+.10*noise(8.47*p);
}
void main(){
  vec2 p=uv;
  float world=(p.x-.5)*resolution.x/resolution.y+.5;
  float k=seed*.137;
  float hill=.731-.163*exp(-pow(abs((world-.82)/.16),2.))-.142*exp(-pow(abs((world-.15)/.16),2.));
  hill+=.058*(fbm(vec2(world*30.+k,k))-.5)+.01*sin(world*33.+k);
  float behind=step(hill,p.y);
  vec2 n=vec2(world,p.y);
  float carved=fbm(vec2(world*80.+6.*sin(p.y*25.+world*11.),p.y*22.)+k);
  float slope=clamp(.39+1.4*(carved-.39)+.23*sin(world*38.+p.y*18.),.03,1.);
  float ridges=slope*exp(-max(0.,p.y-hill)*9.);
  // Fir crowns across successive steep, irregular slopes.
  float trees=0.;
  for(int j=0;j<3;j++){
    float layer=float(j);
    float terrain=hill+.045+layer*.039+.025*sin(world*20.+layer*3.+k);
    float gx=world*(110.+45.*layer)+k+layer;
    float r=hash(vec2(floor(gx),layer+k));
    float branch=.009+.054*r;
    float crown=1.-abs(fract(gx)*2.-1.);
    float top=terrain-branch*crown;
    float leaf=step(top,p.y);
    trees=max(trees,leaf*(.44+.22*layer));
  }
  float textureLight=ridges*(1.-trees)+.065*trees*carved;
  float valley=.643+.035*sin(world*8.+.8);
  float mist=exp(-pow(abs((p.y-valley)/.155),2.))*(.24+.76*smoothstep(.12,.92,fbm(n*vec2(9.,23.)+k)));
  gl_FragColor=vec4(textureLight, behind, mist, 1.);
}`;

export const sparkVertex = `
precision highp float;
attribute vec4 motion;  // x/y direction, sample position in trail, individual lifetime
attribute vec4 pigment; // RGB and glyph shape
attribute vec4 details; // region center x/y, size, flicker phase
uniform vec2 viewport, center;
uniform float radius, age, dpr;
varying vec3 tint;
varying float alpha, glyph;
void main(){
  float tail=motion.z;
  float sampleAge=max(0.,age-(1.-tail)*min(.56,age*.58));
  float expansion=1.-exp(-sampleAge*2.5);
  vec2 drift=details.xy*(1.-exp(-age*2.9));
  vec2 location=center+radius*(drift+motion.xy*expansion+vec2(.006*sampleAge,.019*sampleAge*sampleAge));
  gl_Position=vec4(2.*location.x/viewport.x-1.,1.-2.*location.y/viewport.y,0.,1.);
  glyph=pigment.a;
  float decay=1.-smoothstep(motion.w*.54,motion.w,age);
  float twinkle=.76+.24*sin(details.w+age*(6.+3.*tail)+tail*4.);
  alpha=smoothstep(0.,.17,age)*decay*twinkle*mix(.38,1.,tail);
  tint=pigment.rgb;
  gl_PointSize=clamp(details.z*dpr*max(.79,radius/99.)*(.64+.36*decay),1.,64.);
}`;

export const sparkFragment = `
precision mediump float;
varying vec3 tint;
varying float alpha,glyph;
void main(){
  vec2 q=gl_PointCoord*2.-1.;
  float d=length(q);
  if(d>1.) discard;
  float halo=exp(-3.7*d*d)*(1.-smoothstep(.65,1.,d));
  float center=exp(-d*d*39.);
  if(glyph>.5 && glyph<1.5) center=exp(-pow(abs(d-.23)*14.,2.));
  if(glyph>1.5 && glyph<2.5) center=max(center,.78*exp(-18.*min(abs(q.x),abs(q.y))-6.*d));
  vec3 color=tint*halo*.15+mix(tint,vec3(1.),.44)*center;
  if(glyph>2.5) color=tint*halo*.14;
  gl_FragColor=vec4(color*alpha*(glyph<.5 ? 3.1 : 1.72),1.);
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
    c+=texture2D(sparks,p+stepUV*o).rgb*exp(-dot(o,o)*.26);
  }
  gl_FragColor=vec4(c*.11,1.);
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
  return texture2D(sparks,p).rgb+texture2D(bloom,p).rgb*1.7;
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
  vec3 haze=field.b*lamps*vec3(.82,.49,.53);
  vec3 slope=field.r*mark*(vec3(.12,.15,.22)+lamps*vec3(1.52,.68,.54));
  vec3 sky=mix(base+haze+fire+lamps*vec3(.070,.041,.055)*exp(-pow(abs((p.y-.44)/.24),2.)),vec3(.009,.007,.014)+slope,field.g);
  if(p.y>.846){
    float depth=(p.y-.846)/.154;
    float row=floor(pixel.y/2.);
    float r=hash(vec2(row,seed));
    float shift=sin(t*1.8+row*.47)*.021*depth+(r-.5)*.038;
    vec2 reflected=vec2(p.x+shift,.80-depth*.78+.09*sin(row*1.93+t));
    vec3 mirror=skyLight(reflected);
    float glint=hash(vec2(floor(pixel.x/(1.4+depth*2.2)+sin(t*1.4+row)),row));
    float slit=(1.-smoothstep(.19,.48,abs(fract(pixel.y/2.)-.5)));
    float columns=.27+.73*pow(abs(sin(p.x*19.+.5*sin(row*.09+t))),1.8);
    vec3 water=vec3(.020,.014,.025)+lamps*vec3(.23,.14,.17)*columns;
    vec3 ripple=(lamps*.91+mirror*2.5+vec3(.035,.04,.065))*pow(glint,5.)*slit*columns;
    sky=water*(.4+.6*glint)+mirror*.25*slit+ripple;
  }
  gl_FragColor=vec4(1.-exp(-sky*1.27),1.);
}`;
