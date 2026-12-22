// الشيدرز وبناء البرامج واليونيفورمز.
// نُقل ميكانيكيًا من v2-8: نفس المنطق والأرقام وترتيب التهيئة؛ الحالة المشتركة عبر mmRuntime وحالة المحرك الخاصة عبر glRuntime.
export function install_shaders(mmRuntime, glRuntime) {
  glRuntime.mk = mk;
  glRuntime.prog = prog;
  glRuntime.uni = uni;

function mk(type, src) { const s = glRuntime.gl.createShader(type); glRuntime.gl.shaderSource(s, src); glRuntime.gl.compileShader(s); if (!glRuntime.gl.getShaderParameter(s, glRuntime.gl.COMPILE_STATUS)) throw new Error(glRuntime.gl.getShaderInfoLog(s)); return s; }

function prog(vs, fs, defs) {
    const p = glRuntime.gl.createProgram();
    glRuntime.gl.attachShader(p, mk(glRuntime.gl.VERTEX_SHADER, defs ? vs.replace('precision highp float;', 'precision highp float;\n' + defs) : vs));
    glRuntime.gl.attachShader(p, mk(glRuntime.gl.FRAGMENT_SHADER, fs));
    glRuntime.gl.linkProgram(p);
    if (!glRuntime.gl.getProgramParameter(p, glRuntime.gl.LINK_STATUS)) throw new Error(glRuntime.gl.getProgramInfoLog(p));
    return p;
  }

function uni(p, names) { const o = {}; names.forEach((n) => { o[n] = glRuntime.gl.getUniformLocation(p, n); }); return o; }

  return {
    init() {
glRuntime.VS = `#version 300 es
precision highp float;
layout(location=0) in vec3 aP; layout(location=1) in vec3 aN; layout(location=2) in vec4 aC; layout(location=3) in vec4 aM; layout(location=4) in vec2 aUV;
uniform vec3 uCam, uR, uU, uF; uniform vec4 uProj; uniform float uMirror;
uniform vec3 uLr, uLu, uLf, uLmin, uLinv;
out vec3 vP; out vec3 vN; out vec4 vC; out vec4 vM; out vec2 vUv;
void main(){
  vP = aP; vN = aN; vC = aC; vM = aM; vUv = aUV;
#ifdef SHADOW
  gl_Position = vec4((dot(aP,uLr)-uLmin.x)*uLinv.x-1.0, (dot(aP,uLu)-uLmin.y)*uLinv.y-1.0, (dot(aP,uLf)-uLmin.z)*uLinv.z-1.0, 1.0);
#else
  vec3 p = vec3(aP.x, aP.y*uMirror, aP.z);
  vec3 v = p - uCam;
  float xe = dot(v,uR), ye = dot(v,uU), ze = dot(v,uF);
  gl_Position = vec4(xe*uProj.x, ye*uProj.y, ze*uProj.z + uProj.w, ze);
#endif
}`;
glRuntime.FS = `#version 300 es
precision highp float; precision highp sampler2DShadow;
in vec3 vP; in vec3 vN; in vec4 vC; in vec4 vM; in vec2 vUv;
uniform vec3 uCam; uniform vec4 uLamp[12]; uniform int uNL;
uniform sampler2DShadow uSh; uniform sampler2D uRef; uniform sampler2D uAtlas; uniform vec4 uFeat;
uniform vec3 uLr, uLu, uLf, uLmin, uLinv, uToL;
uniform vec4 uBox; uniform vec2 uRes; uniform float uMirror; uniform float uExp;
uniform vec3 uFog; uniform float uTime; uniform float uDay; uniform vec2 uShTexel;
out vec4 o;
float h21(vec2 p){ p=fract(p*vec2(123.34,456.21)); p+=dot(p,p+45.32); return fract(p.x*p.y); }
float vn2(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.0-2.0*f);
  return mix(mix(h21(i),h21(i+vec2(1,0)),f.x), mix(h21(i+vec2(0,1)),h21(i+vec2(1,1)),f.x), f.y); }
float fbm(vec2 p){ float a=0.5, s=0.0; for(int i=0;i<4;i++){ s+=a*vn2(p); p=p*2.03+vec2(1.7,9.2); a*=0.5; } return s; }
vec3 lin(vec3 c){ return pow(c, vec3(2.2)); }
float shadowAt(vec3 P, vec3 N){
  vec3 p = P + N*0.075;
  vec3 s = vec3((dot(p,uLr)-uLmin.x)*uLinv.x-1.0, (dot(p,uLu)-uLmin.y)*uLinv.y-1.0, (dot(p,uLf)-uLmin.z)*uLinv.z-1.0)*0.5+0.5;
  if(s.x<0.0||s.x>1.0||s.y<0.0||s.y>1.0||s.z>1.0) return 1.0;
  float sum=0.0; vec2 t=uShTexel;
  for(int x=-1;x<=1;x++) for(int y=-1;y<=1;y++) sum+=texture(uSh, vec3(s.xy+vec2(float(x),float(y))*t*1.8, s.z-0.0026));
  return sum/9.0;
}
void main(){
  vec3 N = normalize(vN);
  vec3 Vv = normalize(uCam - vec3(vP.x, vP.y*uMirror, vP.z));
  if (uMirror>0.0 && dot(N,Vv)<0.0) N=-N;
  if (uMirror<0.0) { vec3 Vr = normalize(vec3(uCam.x, -uCam.y, uCam.z) - vP); if(dot(N,Vr)<0.0) N=-N; }
  float mat = vM.z, emis = vM.y, al = vC.a;
  vec3 alb = lin(vC.rgb);
  bool indoor = vP.x>uBox.x-0.45 && vP.x<uBox.y+0.45 && vP.z>uBox.z-0.45 && vP.z<uBox.w+0.45 && vP.y<5.2;
  vec3 col;
  if (mat>3.5 && mat<4.5) {
    // سماء حية: تدرج وشمس وسحاب متحرك ونجوم آخر اليوم، من غير صور أو مكتبات
    vec3 dir = normalize(vec3(vP.x-uCam.x, max(vP.y,0.0)+2.0, vP.z-uCam.z));
    float h = clamp(dir.y*1.65, 0.0, 1.0);
    float duskK = smoothstep(0.45, 0.82, uDay);
    float nightK = smoothstep(0.82, 1.0, uDay);
    vec3 zen = mix(mix(vec3(0.16,0.42,0.78), vec3(0.10,0.16,0.40), duskK), vec3(0.025,0.045,0.13), nightK);
    vec3 hor = mix(mix(vec3(0.76,0.87,0.95), vec3(0.99,0.52,0.29), duskK), vec3(0.13,0.15,0.30), nightK);
    col = mix(hor, zen, pow(h, 0.62));
    vec3 sunDir = normalize(vec3(mix(0.25,-0.82,uDay), mix(0.82,0.035,uDay), 0.48));
    float sd = max(dot(dir,sunDir), 0.0);
    vec3 sunC = mix(vec3(1.0,0.92,0.70), vec3(1.0,0.43,0.16), duskK);
    col += sunC*(pow(sd,18.0)*0.16 + pow(sd,180.0)*0.52 + pow(sd,900.0)*1.15)*(1.0-nightK*0.88);
    if (dir.y>0.015) {
      vec2 cp = dir.xz/(dir.y+0.18)*1.35 + vec2(uTime*0.006, uTime*0.0022);
      float cl = fbm(cp);
      float cm = smoothstep(0.52,0.75,cl)*smoothstep(0.01,0.13,dir.y);
      vec3 cloudC = mix(vec3(0.96,0.97,1.0), vec3(0.36,0.29,0.39), max(duskK*0.68,nightK));
      cloudC += sunC*pow(sd,3.0)*0.20;
      col = mix(col, cloudC, cm*0.60);
    }
    vec2 sp = floor(dir.xz/(abs(dir.y)+0.25)*90.0);
    float star = step(0.997,h21(sp))*nightK*smoothstep(0.08,0.35,dir.y);
    col += vec3(star*0.8);
    o = vec4(col, al); return;
  }
  if (mat>2.5 && mat<3.5) {
    col = vC.rgb;
    o = vec4(col, al); return;
  }
  float refl = 0.0; float spec = 0.0; float shin = 40.0;
  float floorM = 0.0;
  if (mat > 4.5) {
    // v2-25 atlas tile (floor/wall/label): luminance-first art tinted by
    // vertex color, so palette recolor/theme colors keep working.
    float tile = floor(mat - 5.0 + 0.5);
    vec2 cell = vec2(mod(tile, 8.0), floor(tile / 8.0));
    vec2 tuv = (cell + fract(vUv)) / 8.0;
    tuv = clamp(tuv, (cell + 0.02) / 8.0, (cell + 0.98) / 8.0);
    vec3 tx = texture(uAtlas, tuv).rgb;
    alb = lin(tx) * lin(vC.rgb) * 1.65;
    spec = 0.10; shin = 60.0;
    if (tile < 0.5) { floorM = 1.0; refl = 0.14; spec = 0.9; shin = 140.0; }
  } else
  if (mat>0.5 && mat<1.5) {
    floorM = 1.0;
    vec2 p = vP.xz; vec2 tid = floor(p / 1.5); vec2 f = fract(p / 1.5);
    float th = h21(tid);
    vec2 e = min(f, 1.0-f);
    float dcam = length(uCam - vP);
    // فاصل البلاط بعرض بكسل واحد على الأقل (anti-alias) عشان مايتكسرش لخطوط من بعيد
    float gg = min(e.x, e.y) * 1.5;
    float gw = max(fwidth(gg) * 0.9, 0.006);
    float grout = 1.0 - smoothstep(gw, gw + 0.010, gg);
    float veins = fbm(p*vec2(0.55,0.95) + th*13.0);
    float v1 = pow(1.0-abs(2.0*veins-1.0), 9.0);
    float cl = fbm(p*2.3+th*7.0);
    vec3 base = vec3(0.90,0.885,0.86) + (th-0.5)*0.05;
    base = mix(base, vec3(0.62,0.60,0.58), v1*0.55);
    base *= 0.94 + 0.10*cl;
    alb = lin(base);
    alb = mix(alb, vec3(0.30,0.29,0.28), grout*0.8);
    refl = 0.14 * (1.0 - grout*0.8);
    spec = 0.9; shin = 140.0;
  } else if (mat>1.5) { refl = 0.23; spec = 0.9; shin = 110.0; if (al<0.9) { refl=0.42; } }
  else {
    // ملمس دقيق جدًا يكسر الأسطح المسطحة من غير ما يوسّخ الشخصيات أو المنتجات
    vec2 mp = abs(N.y)>0.55 ? vP.xz : (abs(N.x)>abs(N.z) ? vP.zy : vP.xy);
    alb *= 0.986 + vn2(mp*11.0)*0.026;
    alb *= 0.991 + vn2(mp*2.7+7.0)*0.018;
    spec = 0.035; shin = 28.0;
  }
  if (vM.x >= 0.0) { shin = mix(150.0, 6.0, clamp(vM.x,0.0,1.0)); spec *= mix(1.0, 0.25, clamp(vM.x,0.0,1.0)); }
  vec3 Lk = normalize(uToL);
  float sh = 1.0;
  float ndk = max(dot(N,Lk),0.0);
  if (ndk>0.0 && uMirror>0.0 && uFeat.x>0.5) sh = shadowAt(vP, N);
  if (uMirror<0.0 && ndk>0.0) sh = 1.0;
  float dusk = smoothstep(0.50, 0.92, uDay);
  vec3 skyC = mix(vec3(0.95,0.97,1.0)*0.46, vec3(0.28,0.34,0.58)*0.36, dusk), grdC = mix(vec3(0.50,0.46,0.40)*0.28, vec3(0.34,0.25,0.24)*0.24, dusk);
  float hemi = N.y*0.5+0.5;
  vec3 amb = mix(grdC, skyC, hemi);
  float aoW = 1.0;
  if (indoor) {
    float dw = min(min(vP.x-uBox.x, uBox.y-vP.x), min(vP.z-uBox.z, uBox.w-vP.z));
    if (abs(N.y)>0.5 && vP.y<0.1) aoW = 0.80 + 0.20*smoothstep(0.0,1.6,dw);
    else if (abs(N.y)<0.5) aoW = 0.80 + 0.20*smoothstep(0.0,0.9,vP.y);
    aoW *= 0.90 + 0.10*smoothstep(0.0,1.3,min(dw, 3.0));
  } else { amb *= 1.15; }
  if (indoor) amb = mix(amb, vec3(0.44,0.43,0.40), 0.62); // إضاءة المحل تفضل واضحة حتى والشمس بتغيب برة
  vec3 lit = amb*aoW;
  vec3 keyC = mix(vec3(1.0,0.96,0.88), vec3(1.0,0.60,0.36), dusk*0.78);
  vec3 sp = vec3(0.0);
  float keyI = indoor ? 0.34-dusk*0.07 : 0.85-dusk*0.47;
  lit += keyC*keyI*ndk*sh;
  vec3 Hk = normalize(Lk+Vv);
  if (uMirror>0.0) sp += keyC*pow(max(dot(N,Hk),0.0),shin)*spec*sh*0.6*keyI;
  if (indoor) {
    for (int i=0;i<12;i++){
      if (i>=uNL) break;
      vec3 d = uLamp[i].xyz - vP; float d2 = dot(d,d); vec3 Ld = d*inversesqrt(d2+1e-4);
      float ndl = max(dot(N,Ld),0.0)*0.85+0.15*max(dot(N,Ld)*0.5+0.5,0.0);
      float at = uLamp[i].w/(1.0+d2*0.045)*(1.0+dusk*0.24);
      lit += mix(vec3(1.0,0.97,0.90),vec3(1.0,0.82,0.62),dusk)*at*ndl;
      if (uMirror>0.0 && spec>0.0) { vec3 H = normalize(Ld+Vv); sp += vec3(1.0,0.97,0.9)*pow(max(dot(N,H),0.0),shin)*spec*at*1.4; }
    }
  }
  col = alb*lit;
  float rim = pow(1.0-max(dot(N,Vv),0.0), 3.0);
  col += alb*rim*(indoor ? 0.09 : 0.15)*vec3(0.66,0.79,1.0);
  if (uFeat.y>0.5 && (floorM>0.5 || refl>0.0)) {
    float fr = pow(1.0-max(dot(N,Vv),0.0), 3.0);
    float k = refl*(0.35+0.65*fr);
    if (floorM>0.5) k = min(k, 0.085);
    vec3 rc = vec3(0.30,0.30,0.32); float cov=0.0;
    if (uMirror>0.0 && floorM>0.5) {
      vec2 uv = gl_FragCoord.xy/uRes;
      float nz = fbm(vP.xz*3.1)-0.5;
      uv += vec2(nz*0.006, nz*0.004);
      vec4 rt = texture(uRef, uv);
      rc = mix(rc, lin(rt.rgb), rt.a); 
    } else if (uMirror>0.0) {
      vec3 Rv = reflect(-Vv, N);
      float up = Rv.y*0.5+0.5;
      rc = mix(vec3(0.12,0.10,0.09), vec3(0.85,0.88,0.92), smoothstep(0.2,0.9,up)) * (0.5+0.5*aoW);
    }
    col = mix(col, rc, clamp(k,0.0,0.9));
  }
  col += sp * mix(vec3(1.0), alb*2.2, clamp(vM.w,0.0,1.0));
  col += alb*emis*1.65 + vec3(emis*0.16); // الانبعاث يحتفظ بلون الخامة بدل ما يبقى أبيض دايمًا
  if (!indoor) col *= 1.0;
  // ضباب خفيف
  float dist = length(uCam - vec3(vP.x, vP.y*uMirror, vP.z));
  float fg = clamp((dist-7.0)/60.0, 0.0, 0.20);
  col = mix(col, lin(mix(uFog, vec3(0.31,0.24,0.31), dusk)), fg);
  // tone mapping
  float lum = dot(col, vec3(0.2126,0.7152,0.0722));
  col = max(mix(vec3(lum), col, 1.10), vec3(0.0)); // تشبع سينمائي محسوب
  col *= uExp;
  col = (col*(2.51*col+0.03))/(col*(2.43*col+0.59)+0.14);
  col = pow(clamp(col,0.0,1.0), vec3(1.0/2.2));
  col += (h21(gl_FragCoord.xy)-0.5)/255.0; // dithering ضد شرائط التدرج
  o = vec4(col, al);
}`;
glRuntime.SVS = `#version 300 es
precision highp float;
uniform vec4 uRect; uniform float uZ; uniform vec2 uScr; uniform vec4 uProj; uniform vec2 uPts[4]; uniform float uDepths[4]; uniform float uPlanar;
out vec2 vUv;
void main(){
  vec2 c = vec2(float(gl_VertexID&1), float((gl_VertexID>>1)&1));
  vUv = vec2(c.x, 1.0-c.y);
  if (uPlanar > 0.5) {
    vec2 pp = uPts[gl_VertexID];
    float dep = max(uDepths[gl_VertexID], 0.05);
    float zn2 = (dep*uProj.z+uProj.w)/dep;
    // w=العمق الحقيقي لكل زاوية: منظور وملمس وعمق صحيح على سطح اللوحة
    gl_Position = vec4((pp.x/uScr.x*2.0-1.0)*dep, (1.0-pp.y/uScr.y*2.0)*dep, zn2*dep, dep);
    return;
  }
  vec2 px = uRect.xy + (c-0.5)*uRect.zw*vec2(1.0,-1.0);
  float zn = uZ*uProj.z+uProj.w; zn/=uZ;
  gl_Position = vec4(px.x/uScr.x*2.0-1.0, 1.0-px.y/uScr.y*2.0, zn, 1.0);
}`;
glRuntime.SFS = `#version 300 es
precision mediump float;
in vec2 vUv; uniform sampler2D uT; uniform float uA; out vec4 o;
void main(){ vec4 t = texture(uT, vUv); o = t*uA; }`;
    },
  };
}
