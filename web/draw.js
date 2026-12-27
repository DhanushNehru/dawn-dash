// Draws the list of shapes that the Blood core writes. Nothing here knows the rules of the game.
"use strict";

const SHAPES = 11, MOST_OF_A_SHAPE = 1500, NUMBERS = 16;
const [BOX, TUBE, BALL, CONE, ROOF, HOUSE, GLOW, PATCH, SHAFT, CAPE, TAPER] = Array(SHAPES).keys();

function makeMeshes() {
  const mesh = () => ({ p: [], i: [] });
  const quad = (m, a, b, c, d, n) => {
    const s = m.p.length / 6;
    for (const v of [a, b, c, d]) m.p.push(...v, ...n);
    m.i.push(s, s + 1, s + 2, s, s + 2, s + 3);
  };
  const box = (y0, y1) => {
    const m = mesh(), h = .5;
    quad(m, [-h, y0, h], [h, y0, h], [h, y1, h], [-h, y1, h], [0, 0, 1]);
    quad(m, [h, y0, -h], [-h, y0, -h], [-h, y1, -h], [h, y1, -h], [0, 0, -1]);
    quad(m, [h, y0, h], [h, y0, -h], [h, y1, -h], [h, y1, h], [1, 0, 0]);
    quad(m, [-h, y0, -h], [-h, y0, h], [-h, y1, h], [-h, y1, -h], [-1, 0, 0]);
    quad(m, [-h, y1, h], [h, y1, h], [h, y1, -h], [-h, y1, -h], [0, 1, 0]);
    quad(m, [-h, y0, -h], [h, y0, -h], [h, y0, h], [-h, y0, h], [0, -1, 0]);
    return m;
  };
  const tube = (bottom, top, sides) => {
    const m = mesh(), slope = bottom - top;
    for (let k = 0; k <= sides; k++) {
      const a = k / sides * Math.PI * 2, c = Math.cos(a), s = Math.sin(a), l = Math.hypot(1, slope);
      m.p.push(c * bottom, -.5, s * bottom, c / l, slope / l, s / l, c * top, .5, s * top, c / l, slope / l, s / l);
      if (k < sides) { const o = k * 2; m.i.push(o, o + 1, o + 3, o, o + 3, o + 2); }
    }
    for (const [r, y, n] of [[top, .5, 1], [bottom, -.5, -1]]) {
      if (!r) continue;
      const o = m.p.length / 6;
      m.p.push(0, y, 0, 0, n, 0);
      for (let k = 0; k <= sides; k++) { const a = k / sides * Math.PI * 2; m.p.push(Math.cos(a) * r, y, Math.sin(a) * r, 0, n, 0); }
      for (let k = 1; k <= sides; k++) n > 0 ? m.i.push(o, o + k + 1, o + k) : m.i.push(o, o + k, o + k + 1);
    }
    return m;
  };
  const ball = (rings, sides) => {
    const m = mesh();
    for (let r = 0; r <= rings; r++) for (let k = 0; k <= sides; k++) {
      const t = r / rings * Math.PI, a = k / sides * Math.PI * 2, x = Math.sin(t) * Math.cos(a), y = Math.cos(t), z = Math.sin(t) * Math.sin(a);
      m.p.push(x / 2, y / 2, z / 2, x, y, z);
      if (r < rings && k < sides) { const o = r * (sides + 1) + k, u = o + sides + 1; m.i.push(o, o + 1, u + 1, o, u + 1, u); }
    }
    return m;
  };
  const roof = () => {
    const m = mesh(), h = .5, n = [.894, .447, 0];
    quad(m, [h, -h, h], [h, -h, -h], [0, h, -h], [0, h, h], n);
    quad(m, [-h, -h, -h], [-h, -h, h], [0, h, h], [0, h, -h], [-n[0], n[1], 0]);
    quad(m, [-h, -h, h], [h, -h, h], [0, h, h], [0, h, h], [0, 0, 1]);
    quad(m, [h, -h, -h], [-h, -h, -h], [0, h, -h], [0, h, -h], [0, 0, -1]);
    return m;
  };
  const flat = () => { const m = mesh(), h = .5; quad(m, [-h, 0, h], [h, 0, h], [h, 0, -h], [-h, 0, -h], [0, 1, 0]); return m; };
  const card = () => { const m = mesh(), h = .5; quad(m, [-h, -h, 0], [h, -h, 0], [h, h, 0], [-h, h, 0], [0, 0, 1]); return m; };
  const cape = () => {
    const m = mesh(), w = 16, h = 12;
    for (let v = 0; v <= h; v++) for (let u = 0; u <= w; u++) {
      m.p.push(u / w - .5, v / h, 0, 0, 0, 1);
      if (u < w && v < h) { const o = v * (w + 1) + u, d = o + w + 1; m.i.push(o, d, d + 1, o, d + 1, o + 1); }
    }
    return m;
  };
  return [box(-.5, .5), tube(.5, .5, 14), ball(10, 16), tube(.5, 0, 14), roof(), box(-.5, .5), card(), flat(), box(0, 1), cape(), tube(.5, .32, 14)];
}

// The light of the hour, shared by every shader. `dawn` goes from 0, night, to 1, sunrise.
const COMMON = `
precision highp float; precision highp int;
uniform float dawn, time, dist, burn;
vec3 lin(vec3 c){return pow(c,vec3(2.2));}
vec3 hour(vec3 a,vec3 b,vec3 c){return dawn<.5?mix(a,b,dawn*2.):mix(b,c,dawn*2.-1.);}
vec3 skyTop(){return lin(hour(vec3(.05,.06,.25),vec3(.18,.16,.48),vec3(.30,.48,.80)));}
vec3 skyMid(){return lin(hour(vec3(.17,.15,.45),vec3(.60,.28,.58),vec3(.95,.62,.52)));}
vec3 skyLow(){return lin(hour(vec3(.42,.28,.62),vec3(1.,.50,.46),vec3(1.,.83,.58)));}
float hash(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float noise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x),f.y);}
`;
const BEND = `
uniform mat4 view; uniform vec3 eye; uniform float curl;
vec3 bend(vec3 p){float a=max(0.,abs(eye.z-p.z)-6.);p.y-=a*a*.00105;p.x+=a*a*curl;return p;}
`;
const SHAPE_VS = `#version 300 es
${COMMON}${BEND}
layout(location=0) in vec3 pos; layout(location=1) in vec3 nor;
layout(location=2) in vec4 r0; layout(location=3) in vec4 r1; layout(location=4) in vec4 r2; layout(location=5) in vec4 tint;
uniform mat4 sun; uniform int kind; uniform bool depthOnly;
out vec3 wp; out vec3 wn; out vec4 col; out vec3 lp; out vec3 size; out vec4 sp;
void main(){
  vec3 p=pos; vec3 n=nor;
  if(kind==9){ // the cape: hangs from its top edge and flies as far as tint.a says
    float v=pos.y,u=pos.x*2.,l=tint.a;
    float a=clamp(l,.0,1.6)*.95*(.55+.45*v);
    float hem=v>.95?abs(sin(u*6.2832))*.09:0.;
    float w=mix(.5,1.25+l*.12,pow(v,.8));
    p=vec3(u*.5*w,-(v-hem)*1.05*cos(a),(v-hem)*1.05*sin(a));
    float wave=sin(v*5.2-time*13.+u*1.7)*.1+sin(v*3.1-time*8.3-u*2.6)*.07;
    p.z+=wave*v*(.12+min(l,1.2)*.9); p.y+=wave*v*l*.35; p.z-=u*u*.15*(1.-.4*v);
  }
  mat3 m=transpose(mat3(r0.xyz,r1.xyz,r2.xyz));
  vec3 w=m*p+vec3(r0.w,r1.w,r2.w);
  size=vec3(length(m[0]),length(m[1]),length(m[2])); lp=pos;
  if(kind==6){ vec3 rt=vec3(view[0][0],view[1][0],view[2][0]),up=vec3(view[0][1],view[1][1],view[2][1]); w=vec3(r0.w,r1.w,r2.w); wp=w; w=bend(w)+(rt*p.x+up*p.y)*size.x; }
  else { wp=w; if(!depthOnly) w=bend(w); }
  wn=normalize(m*(n/max(size*size,1e-6)));
  col=vec4(lin(tint.rgb),tint.a); if(kind==9) col.a=0.;
  sp=sun*vec4(wp+wn*.05,1.);
  gl_Position=(depthOnly?sun:view)*vec4(w,1.);
}`;
const SHAPE_FS = `#version 300 es
${COMMON}
precision highp sampler2DShadow;
in vec3 wp; in vec3 wn; in vec4 col; in vec3 lp; in vec3 size; in vec4 sp;
uniform sampler2DShadow shade; uniform vec3 eye, toSun; uniform int kind; uniform bool depthOnly; uniform float glowing;
out vec4 frag;
float lit(){
  vec3 q=sp.xyz/sp.w*.5+.5; if(any(lessThan(q,vec3(.01)))||any(greaterThan(q,vec3(.99))))return 1.;
  float s=0.;for(int x=-1;x<=1;x++)for(int y=-1;y<=1;y++)s+=texture(shade,vec3(q.xy+vec2(x,y)/2048.*1.3,q.z-.0012));return s/9.;
}
void main(){
  if(depthOnly){frag=vec4(1);return;}
  float far=length(eye-wp);
  if(kind==6){ float r=length(lp.xy)*2.; frag=vec4(col.rgb*col.a*pow(max(0.,1.-r),2.2)*exp(-far*.008),0.);return; }
  if(kind==7){ // light on the ground: a long patch of sun, or round under a lamp
    if(col.a<0.){float r=length(lp.xz)*2.;frag=vec4(col.rgb*-col.a*pow(max(0.,1.-r),1.5)*(1.-dawn*.7),0.);return;}
    vec2 e=(.5-abs(lp.xz))*size.xz; float k=smoothstep(0.,.22,min(e.x,e.y)), rim=1.-smoothstep(.12,.5,min(e.x,e.y));
    float heat=.75+.25*noise(vec2(wp.x*3.,(wp.z-dist)*3.+time*2.));
    frag=vec4(col.rgb*k*(.72*heat+rim*.9)*exp(-far*.006),0.);return; }
  if(kind==8){ // a leaning block of light, thinner towards the top
    vec3 v=normalize(eye-wp); float f=pow(abs(dot(v,normalize(wn))),.7);
    float up=lp.y; float s=.6+.4*sin(lp.x*19.+time*.7)*sin(lp.z*size.z*1.9-time*.4);
    frag=vec4(col.rgb*(1.-up)*(1.-up)*f*s*.20*smoothstep(1.5,6.,far)*exp(-far*.008),0.);return; }
  vec3 n=normalize(wn), base=col.rgb; float self=col.a;
  if(kind==9){ n=normalize(cross(dFdx(wp),dFdy(wp))); if(dot(n,eye-wp)<0.)n=-n; if(!gl_FrontFacing){base=lin(vec3(.80,.09,.20));self=.12;} else if(lp.y>.93){base=lin(vec3(.85,.12,.24));self=.2;} }
  vec3 more=vec3(0);
  if(kind==5){ // a house: rows of windows, some with somebody still awake
    bool side=abs(n.x)>.5; float u=side?lp.z*size.z:lp.x*size.x; float y=wp.y;
    if(abs(n.y)<.5&&y>2.9){
      vec2 g=vec2(u/1.7+.5,(y-2.9)/2.15), c=floor(g), f=(fract(g)-.5)*vec2(1.7,2.15);
      float room=hash(c+self*97.+(side?0.:31.));
      f.y+=.08; float arch=f.y>.35?length(vec2(f.x,(f.y-.35)*1.05))-.40:abs(f.x)-.40;
      float d=max(arch,-f.y-.62);
      if(abs(u)<size.z*.5-.45&&(c.y+1.)*2.15+2.9<size.y+.3){
        if(d<.10&&d>0.)base=mix(base,lin(vec3(.72,.62,.70)),.55);
        if(d<=0.){ float bar=min(abs(f.x),abs(f.y-.02)); bool on=room<mix(.50,.18,dawn);
          vec3 warm=lin(room<.12?vec3(.75,.55,1.):vec3(1.,.70,.32));
          base=lin(vec3(.10,.10,.20)); if(bar>.035){ if(on)more=warm*(1.15+.5*f.y); else more=skyMid()*.18; } }
        if(f.y<-.66&&f.y>-.80&&abs(f.x)<.55)base=lin(vec3(.45,.38,.50));
      }
      float beam=min(abs(fract(g.y)-.0),abs(fract(g.y)-1.)); if(beam<.035)base*=.55;
    }
    base*=.86+.14*noise(vec2(u*5.,y*7.)); self=0.;
  }
  float s=lit(); float ndl=max(0.,dot(n,toSun));
  vec3 key=hour(vec3(.55,.62,1.25),vec3(1.35,.82,.95),vec3(2.1,1.45,.85));
  vec3 amb=mix(skyLow()*.55+vec3(.05,.03,.08),skyMid()*1.1+vec3(.07,.08,.17),n.y*.5+.5);
  vec3 c=base*(amb+key*ndl*s);
  // Sunrise reaches the tops of the town first and comes down.
  float edge=mix(15.,-1.,smoothstep(.12,1.,dawn)); float high=smoothstep(edge-1.2,edge+2.5,wp.y);
  c+=base*high*lin(vec3(1.,.62,.30))*2.4*max(0.,dot(n,normalize(vec3(.75,.35,.55))))*smoothstep(.05,.3,dawn);
  float rim=pow(1.-max(0.,dot(n,normalize(eye-wp))),3.); c+=rim*skyLow()*.30*(kind==5?.3:1.);
  c+=base*self*1.25+more;
  float fog=1.-exp(-pow(far*.0105,1.7)); frag=vec4(mix(c,mix(skyLow(),skyMid(),.35),fog),1.);
}`;
const ROAD_VS = `#version 300 es
${COMMON}${BEND}
layout(location=0) in vec3 pos; uniform mat4 sun; out vec3 wp; out vec4 sp;
void main(){ wp=vec3(pos.x*4.3,0.,pos.z); sp=sun*vec4(wp,1.); gl_Position=view*vec4(bend(wp),1.); }`;
const ROAD_FS = `#version 300 es
${COMMON}
precision highp sampler2DShadow;
in vec3 wp; in vec4 sp; uniform sampler2DShadow shade; uniform vec3 eye, toSun; out vec4 frag;
void main(){
  float z=wp.z-dist, far=length(eye-wp);
  vec2 g=vec2(wp.x*3.4,z*2.9); g.x+=mod(floor(g.y),2.)*.5; vec2 id=floor(g), f=fract(g)-.5;
  float px=fwidth(g.y); float fine=clamp(1.-px*1.1,0.,1.);
  float stone=mix(.9,mix(.62,1.,smoothstep(.5,.38,max(abs(f.x),abs(f.y))))*(.82+.34*hash(id)),fine);
  vec3 base=lin(vec3(.33,.30,.46))*stone;
  float r=1e3; for(int i=-1;i<=1;i++){float c=abs(wp.x-float(i)*2.5); r=min(r,abs(c-.72));}
  float rail=1.-smoothstep(.045,.075,r), groove=1.-smoothstep(.09,.14,r); base=mix(base,base*.35,groove); 
  float gap=abs(abs(wp.x)-1.25); base=mix(base,lin(vec3(.62,.50,.72)),(1.-smoothstep(.03,.06,gap))*step(.35,fract(z*.22))*.55);
  vec3 q=sp.xyz/sp.w*.5+.5; float s=1.; if(all(greaterThan(q,vec3(.01)))&&all(lessThan(q,vec3(.99)))){s=0.;for(int x=-1;x<=1;x++)for(int y=-1;y<=1;y++)s+=texture(shade,vec3(q.xy+vec2(x,y)/2048.*1.3,q.z-.0015));s/=9.;}
  vec3 key=hour(vec3(.55,.62,1.25),vec3(1.35,.82,.95),vec3(2.1,1.45,.85));
  vec3 c=base*(skyMid()*1.1+vec3(.07,.08,.17)+key*toSun.y*s*(.8+.2*s));
  // Wet stones carry some of the sky.
  vec3 v=normalize(wp-eye); float wet=pow(1.-abs(v.y),4.)*(.35+.3*noise(vec2(wp.x*.7,z*.25)));
  c+=skyLow()*wet*(.35+.5*stone)*.8+rail*(skyLow()*.55+.06);
  float fog=1.-exp(-pow(far*.0105,1.7)); frag=vec4(mix(c,mix(skyLow(),skyMid(),.35),fog),1.);
}`;
const FULL_VS = `#version 300 es
out vec2 uv; void main(){vec2 p=vec2(gl_VertexID==1?3.:-1.,gl_VertexID==2?3.:-1.);uv=p*.5+.5;gl_Position=vec4(p,.99999,1.);}`;
const SKY_FS = `#version 300 es
${COMMON}
in vec2 uv; uniform vec3 fwd, right, up; uniform float sunUp; out vec4 frag;
float town(float a,float step,float lo,float hi,float seed){ // a jagged row of roofs and towers
  float x=a/step, i=floor(x), f=fract(x)-.5, h=lo+(hi-lo)*hash(vec2(i,seed));
  if(hash(vec2(i,seed+7.))>.72) return h*1.1+max(0.,.32-abs(f)*1.5)*step*4.5; return h+max(0.,.5-abs(f))*step*.9*hash(vec2(i,seed+3.)); }
void main(){
  vec3 r=normalize(fwd+right*(uv.x*2.-1.)+up*(uv.y*2.-1.)); float y=r.y, back=smoothstep(-.2,.6,r.z);
  vec3 c=mix(skyLow(),skyMid(),smoothstep(-.02,.22,y)); c=mix(c,skyTop(),smoothstep(.12,.62,y));
  float a=atan(r.x,-r.z);
  float cl=noise(vec2(a*3.+time*.006,y*16.))*.6+noise(vec2(a*7.-time*.01,y*38.))*.4; c+=skyLow()*smoothstep(.52,.85,cl)*.38*smoothstep(.02,.12,y)*(1.-smoothstep(.3,.6,y));
  vec2 g=vec2(a,y)*70.; vec2 k=floor(g); float st=hash(k); if(st>.972){float d=length(fract(g)-.5); c+=vec3(.9,.9,1.2)*smoothstep(.22,.0,d)*(1.-dawn)*(.5+.5*sin(time*2.+st*900.))*smoothstep(.12,.4,y)*1.3;}
  vec3 md=normalize(vec3(-.30,.27-dawn*.08,-1.)); float m=acos(clamp(dot(r,md),-1.,1.));
  vec2 mp=vec2(dot(r-md,vec3(1,0,0)),dot(r-md,vec3(0,1,0)))/.115;
  float cr=noise(mp*2.3+7.)*.5+noise(mp*5.+3.)*.25; vec3 moon=lin(vec3(1.,.95,.86))*(1.45-.55*cr);
  float disc=smoothstep(.115,.111,m); c=mix(c,moon*mix(1.,.62,dawn),disc*mix(1.,.65,dawn)); c+=vec3(.42,.42,.78)*exp(-m*7.)*.55*(1.-dawn*.8);
  // The sun, behind him.
  vec3 sd=normalize(vec3(.10,sunUp,1.)); float s=acos(clamp(dot(r,sd),-1.,1.));
  c+=lin(vec3(1.,.55,.22))*(exp(-s*3.6)*2.4)*(.45+.55*smoothstep(-.12,.1,sunUp))*back; c=mix(c,vec3(4.2,1.9,.55),smoothstep(.17,.155,s)*back);
  float h1=town(a+3.,.055,.035,.10,2.), h2=town(a+3.,.085,.01,.065,5.);
  if(y<h1)c=mix(mix(skyLow(),skyMid(),.75)*.72,c,.12); if(y<h2){c=mix(skyMid(),skyTop(),.45)*.62; vec2 w=vec2(a,y)*230.; if(hash(floor(w))>.90&&y<h2-.012&&y>.0)c+=lin(vec3(1.,.7,.3))*.75*(1.-dawn);}
  float haze=1.-smoothstep(-.02,.05,y); c=mix(c,mix(skyLow(),skyMid(),.35),haze); frag=vec4(c,1.);
}`;
const BRIGHT_FS = `#version 300 es
precision highp float; in vec2 uv; uniform sampler2D img; uniform vec2 px; uniform float cut; out vec4 frag;
void main(){vec3 c=vec3(0);for(int x=0;x<2;x++)for(int y=0;y<2;y++)c+=min(texture(img,uv+(vec2(x,y)-.5)*px).rgb,vec3(6.));c*=.25;float l=max(c.r,max(c.g,c.b));frag=vec4(c*smoothstep(cut,cut+.7,l),1.);}`;
const BLUR_FS = `#version 300 es
precision highp float; in vec2 uv; uniform sampler2D img; uniform vec2 px; out vec4 frag;
void main(){vec3 c=texture(img,uv).rgb*.227;c+=(texture(img,uv+px*1.385).rgb+texture(img,uv-px*1.385).rgb)*.316;c+=(texture(img,uv+px*3.231).rgb+texture(img,uv-px*3.231).rgb)*.0703;frag=vec4(c,1.);}`;
const FINISH_FS = `#version 300 es
${COMMON}
in vec2 uv; uniform sampler2D img, soft, softer; uniform float flash, heat, wide; out vec4 frag;
void main(){
  vec2 e=uv-.5; vec2 u=uv; 
  if(heat>0.)u+=vec2(sin(uv.y*60.+time*22.),cos(uv.x*50.+time*19.))*.0016*heat*smoothstep(.1,.6,length(e)); // hot air
  vec3 c=texture(img,u).rgb+texture(soft,u).rgb*.55+texture(softer,u).rgb*.75;
  // The dawn creeps in from the edges as he burns.
  float r=length(e*vec2(mix(1.,1.15,wide),1.)); float n=noise(vec2(atan(e.y,e.x)*5.,time*1.6))*.10+noise(uv*9.+time)*.06;
  float g=smoothstep(.86-burn*.42,1.02-burn*.18,r+n); c+=lin(vec3(1.,.48,.12))*g*(burn*2.1+heat*.5);
  c+=vec3(1.,.75,.6)*flash;
  c=(c*(2.51*c+.03))/(c*(2.43*c+.59)+.14); c=pow(clamp(c,0.,1.),vec3(1./2.2));
  c*=1.-.42*smoothstep(.45,.95,length(e)*1.15); c+=(hash(uv*913.+fract(time))-.5)*.012; frag=vec4(c,1.);
}`;

const V = {
  sub: (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], dot: (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2],
  cross: (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]],
  unit: (a) => { const l = Math.hypot(...a) || 1; return [a[0] / l, a[1] / l, a[2] / l]; },
};
const times = (a, b) => { const o = new Float32Array(16); for (let c = 0; c < 4; c++) for (let r = 0; r < 4; r++) o[c * 4 + r] = a[r] * b[c * 4] + a[r + 4] * b[c * 4 + 1] + a[r + 8] * b[c * 4 + 2] + a[r + 12] * b[c * 4 + 3]; return o; };
function look(eye, at, roll = 0) {
  const b = V.unit(V.sub(eye, at)); let r = V.unit(V.cross([Math.sin(roll), Math.cos(roll), 0], b)); const u = V.cross(b, r);
  return { r, u, b, m: new Float32Array([r[0], u[0], b[0], 0, r[1], u[1], b[1], 0, r[2], u[2], b[2], 0, -V.dot(r, eye), -V.dot(u, eye), -V.dot(b, eye), 1]) };
}

class Painter {
  constructor(canvas) {
    const gl = this.gl = canvas.getContext("webgl2", { antialias: false, alpha: false, powerPreference: "high-performance" });
    if (!gl) throw new Error("This browser cannot draw the game: it needs WebGL 2.");
    this.canvas = canvas; this.scale = 1;
    this.deep = !!gl.getExtension("EXT_color_buffer_float") || !!gl.getExtension("EXT_color_buffer_half_float");
    gl.getExtension("OES_texture_float_linear");
    const program = (vs, fs) => {
      const p = gl.createProgram();
      for (const [type, text] of [[gl.VERTEX_SHADER, vs], [gl.FRAGMENT_SHADER, fs]]) {
        const s = gl.createShader(type); gl.shaderSource(s, text); gl.compileShader(s);
        if (!gl.getShaderParameter(s, gl.COMPILE_STATUS) && !gl.isContextLost()) throw new Error(gl.getShaderInfoLog(s));
        gl.attachShader(p, s);
      }
      gl.linkProgram(p); if (!gl.getProgramParameter(p, gl.LINK_STATUS) && !gl.isContextLost()) throw new Error(gl.getProgramInfoLog(p));
      const at = {}; for (let i = 0; i < gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); i++) { const n = gl.getActiveUniform(p, i).name; at[n] = gl.getUniformLocation(p, n); }
      return { p, at };
    };
    this.shape = program(SHAPE_VS, SHAPE_FS); this.road = program(ROAD_VS, ROAD_FS); this.sky = program(FULL_VS, SKY_FS);
    this.bright = program(FULL_VS, BRIGHT_FS); this.blur = program(FULL_VS, BLUR_FS); this.finish = program(FULL_VS, FINISH_FS);
    this.list = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, this.list); gl.bufferData(gl.ARRAY_BUFFER, SHAPES * MOST_OF_A_SHAPE * NUMBERS * 4, gl.DYNAMIC_DRAW);
    this.meshes = makeMeshes().map((m) => {
      const vao = gl.createVertexArray(); gl.bindVertexArray(vao);
      const v = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, v); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(m.p), gl.STATIC_DRAW);
      for (const k of [0, 1]) { gl.enableVertexAttribArray(k); gl.vertexAttribPointer(k, 3, gl.FLOAT, false, 24, k * 12); }
      const i = gl.createBuffer(); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, i); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array(m.i), gl.STATIC_DRAW);
      for (let k = 2; k < 6; k++) { gl.enableVertexAttribArray(k); gl.vertexAttribDivisor(k, 1); }
      return { vao, n: m.i.length };
    });
    // The road is a strip with enough rows to bend.
    const rows = []; for (let i = 0; i < 70; i++) { const a = 95 - i * 4, b = a - 4; rows.push(-1, 0, a, 1, 0, a, 1, 0, b, -1, 0, a, 1, 0, b, -1, 0, b); }
    this.roadVao = gl.createVertexArray(); gl.bindVertexArray(this.roadVao); gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(rows), gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 0, 0); this.roadCount = rows.length / 3;
    this.none = gl.createVertexArray(); gl.bindVertexArray(null);
    this.shade = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, this.shade); gl.texImage2D(gl.TEXTURE_2D, 0, gl.DEPTH_COMPONENT24, 2048, 2048, 0, gl.DEPTH_COMPONENT, gl.UNSIGNED_INT, null);
    for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE], [gl.TEXTURE_COMPARE_MODE, gl.COMPARE_REF_TO_TEXTURE], [gl.TEXTURE_COMPARE_FUNC, gl.LEQUAL]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
    this.shadeFrame = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, this.shadeFrame); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.TEXTURE_2D, this.shade, 0); gl.drawBuffers([gl.NONE]);
    this.toSun = V.unit([.42, .80, .52]);
    const at = [0, 0, -15], l = look([at[0] + this.toSun[0] * 40, at[1] + this.toSun[1] * 40, at[2] + this.toSun[2] * 40], at);
    this.sun = times(new Float32Array([1 / 21, 0, 0, 0, 0, 1 / 24, 0, 0, 0, 0, -2 / 95, 0, 0, 0, -1, 1]), l.m);
  }
  resize() {
    const gl = this.gl, dpr = Math.min(window.devicePixelRatio || 1, 2);
    let w = this.canvas.clientWidth * dpr, h = this.canvas.clientHeight * dpr; const cap = Math.min(1, Math.sqrt(2.4e6 / (w * h))) * this.scale;
    w = Math.max(2, Math.round(w * cap)); h = Math.max(2, Math.round(h * cap)); if (w === this.w && h === this.h) return;
    this.w = this.canvas.width = w; this.h = this.canvas.height = h;
    for (const t of this.targets || []) { gl.deleteTexture(t.t); gl.deleteFramebuffer(t.f); } if (this.ms) { gl.deleteRenderbuffer(this.msc); gl.deleteRenderbuffer(this.msd); gl.deleteFramebuffer(this.ms); }
    const inner = this.deep ? gl.RGBA16F : gl.RGBA8, type = this.deep ? gl.HALF_FLOAT : gl.UNSIGNED_BYTE;
    const target = (w, h) => { const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); gl.texImage2D(gl.TEXTURE_2D, 0, inner, w, h, 0, gl.RGBA, type, null);
      for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
      const f = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, f); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t, 0); return { t, f, w, h }; };
    const q = (n) => [Math.max(1, w / n | 0), Math.max(1, h / n | 0)];
    this.targets = [target(w, h), target(...q(4)), target(...q(4)), target(...q(12)), target(...q(12))];
    this.ms = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, this.ms); const n = Math.min(4, gl.getParameter(gl.MAX_SAMPLES));
    this.msc = gl.createRenderbuffer(); gl.bindRenderbuffer(gl.RENDERBUFFER, this.msc); gl.renderbufferStorageMultisample(gl.RENDERBUFFER, n, inner, w, h); gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.RENDERBUFFER, this.msc);
    this.msd = gl.createRenderbuffer(); gl.bindRenderbuffer(gl.RENDERBUFFER, this.msd); gl.renderbufferStorageMultisample(gl.RENDERBUFFER, n, gl.DEPTH_COMPONENT24, w, h); gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, this.msd);
  }
  shapes(which, counts) {
    const gl = this.gl; let from = 0; gl.bindBuffer(gl.ARRAY_BUFFER, this.list);
    for (let k = 0; k < SHAPES; k++) {
      const n = counts[k];
      if (n && which.includes(k)) {
        const m = this.meshes[k]; gl.bindVertexArray(m.vao);
        for (let a = 0; a < 4; a++) gl.vertexAttribPointer(2 + a, 4, gl.FLOAT, false, 64, from * 64 + a * 16);
        gl.uniform1i(this.shape.at.kind, k); k === CAPE ? gl.disable(gl.CULL_FACE) : gl.enable(gl.CULL_FACE);
        gl.drawElementsInstanced(gl.TRIANGLES, m.n, gl.UNSIGNED_SHORT, 0, n);
      }
      from += n;
    }
  }
  /** `cam` is { eye, at, roll, fov }, `air` is { dawn, time, dist, burn, flash, heat, sunUp, curl }. */
  paint(list, counts, cam, air) {
    this.resize(); const gl = this.gl, { w, h } = this, solid = [BOX, TUBE, BALL, CONE, ROOF, HOUSE, CAPE, TAPER];
    gl.bindBuffer(gl.ARRAY_BUFFER, this.list); gl.bufferSubData(gl.ARRAY_BUFFER, 0, list);
    const l = look(cam.eye, cam.at, cam.roll), t = 1 / Math.tan(cam.fov / 2), a = w / h, n = .15, f = 420;
    const view = times(new Float32Array([t / a, 0, 0, 0, 0, t, 0, 0, 0, 0, (f + n) / (n - f), -1, 0, 0, 2 * f * n / (n - f), 0]), l.m);
    const use = (p) => { gl.useProgram(p.p); for (const k of ["dawn", "time", "dist", "burn"]) if (p.at[k]) gl.uniform1f(p.at[k], air[k]);
      if (p.at.view) gl.uniformMatrix4fv(p.at.view, false, view); if (p.at.sun) gl.uniformMatrix4fv(p.at.sun, false, this.sun); if (p.at.eye) gl.uniform3fv(p.at.eye, cam.eye); if (p.at.toSun) gl.uniform3fv(p.at.toSun, this.toSun); if (p.at.curl) gl.uniform1f(p.at.curl, air.curl); return p.at; };
    const shape = use(this.shape); gl.enable(gl.DEPTH_TEST); gl.depthMask(true); gl.disable(gl.BLEND);
    gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, null);
    gl.bindFramebuffer(gl.FRAMEBUFFER, this.shadeFrame); gl.viewport(0, 0, 2048, 2048); gl.clear(gl.DEPTH_BUFFER_BIT); gl.uniform1i(shape.depthOnly, 1); this.shapes(solid.filter((k) => k !== HOUSE && k !== ROOF), counts);
    gl.bindFramebuffer(gl.FRAMEBUFFER, this.ms); gl.viewport(0, 0, w, h); gl.clear(gl.DEPTH_BUFFER_BIT | gl.COLOR_BUFFER_BIT); gl.bindTexture(gl.TEXTURE_2D, this.shade);
    gl.uniform1i(shape.depthOnly, 0); this.shapes(solid, counts); gl.disable(gl.CULL_FACE);
    use(this.road); gl.bindVertexArray(this.roadVao); gl.drawArrays(gl.TRIANGLES, 0, this.roadCount);
    const sky = use(this.sky); gl.depthFunc(gl.LEQUAL); gl.uniform3fv(sky.fwd, l.b.map((v) => -v)); gl.uniform3fv(sky.right, l.r.map((v) => v * a / t)); gl.uniform3fv(sky.up, l.u.map((v) => v / t)); gl.uniform1f(sky.sunUp, air.sunUp); gl.bindVertexArray(this.none); gl.drawArrays(gl.TRIANGLES, 0, 3); gl.depthFunc(gl.LESS);
    gl.useProgram(this.shape.p); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE); gl.depthMask(false); this.shapes([PATCH, SHAFT, GLOW], counts); gl.depthMask(true); gl.disable(gl.BLEND); gl.disable(gl.DEPTH_TEST); gl.disable(gl.CULL_FACE);
    gl.bindVertexArray(this.none); const [full, s1, s2, t1, t2] = this.targets;
    gl.bindFramebuffer(gl.READ_FRAMEBUFFER, this.ms); gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, full.f); gl.blitFramebuffer(0, 0, w, h, 0, 0, w, h, gl.COLOR_BUFFER_BIT, gl.NEAREST);
    const pass = (p, from, to, px, extra) => { gl.bindFramebuffer(gl.FRAMEBUFFER, to.f); gl.viewport(0, 0, to.w, to.h); gl.bindTexture(gl.TEXTURE_2D, from.t); const u = use(p); gl.uniform2fv(u.px, px); if (extra !== undefined) gl.uniform1f(u.cut, extra); gl.drawArrays(gl.TRIANGLES, 0, 3); };
    pass(this.bright, full, s1, [2 / w, 2 / h], .85); pass(this.blur, s1, s2, [1 / s1.w, 0]); pass(this.blur, s2, s1, [0, 1 / s1.h]);
    pass(this.bright, s1, t1, [2 / s1.w, 2 / s1.h], -1); pass(this.blur, t1, t2, [1 / t1.w, 0]); pass(this.blur, t2, t1, [0, 1 / t1.h]); pass(this.blur, t1, t2, [2 / t1.w, 0]); pass(this.blur, t2, t1, [0, 2 / t1.h]);
    gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, w, h); const u = use(this.finish);
    [full, s1, t1].forEach((x, i) => { gl.activeTexture(gl.TEXTURE0 + i); gl.bindTexture(gl.TEXTURE_2D, x.t); }); gl.uniform1i(u.img, 0); gl.uniform1i(u.soft, 1); gl.uniform1i(u.softer, 2);
    gl.uniform1f(u.flash, air.flash); gl.uniform1f(u.heat, air.heat); gl.uniform1f(u.wide, a > 1 ? 1 : 0); gl.drawArrays(gl.TRIANGLES, 0, 3); gl.activeTexture(gl.TEXTURE0);
  }
}
