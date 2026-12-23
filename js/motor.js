/* Konuşan Mağaza — çizim motoru (WebGL2, kütüphanesiz)
   Sahneler tek bir tuvale çizilir: LED duvar, fotoğraf içindeki LED yüzeyler,
   3B mağaza, LED şeritler ve küp yığınları. Geçişler ve ışıma son adımda eklenir. */
(function () {
'use strict';
const KM = window.KM = window.KM || {};
let gl, W = 0, H = 0, dpr = 1, kalite = 1;
KM.tex = {};

/* ---------- küçük matematik ---------- */
const m4 = KM.m4 = {
  carp(a, b) { const o = new Float32Array(16); for (let c = 0; c < 4; c++) for (let r = 0; r < 4; r++) { let s = 0; for (let k = 0; k < 4; k++) s += a[k * 4 + r] * b[c * 4 + k]; o[c * 4 + r] = s; } return o; },
  persp(fov, asp, n, f) { const t = 1 / Math.tan(fov / 2), o = new Float32Array(16); o[0] = t / asp; o[5] = t; o[10] = (f + n) / (n - f); o[11] = -1; o[14] = 2 * f * n / (n - f); return o; },
  bak(e, c, u) {
    let zx = e[0] - c[0], zy = e[1] - c[1], zz = e[2] - c[2], l = Math.hypot(zx, zy, zz); zx /= l; zy /= l; zz /= l;
    let xx = u[1] * zz - u[2] * zy, xy = u[2] * zx - u[0] * zz, xz = u[0] * zy - u[1] * zx; l = Math.hypot(xx, xy, xz) || 1; xx /= l; xy /= l; xz /= l;
    const yx = zy * xz - zz * xy, yy = zz * xx - zx * xz, yz = zx * xy - zy * xx;
    return new Float32Array([xx, yx, zx, 0, xy, yy, zy, 0, xz, yz, zz, 0, -(xx * e[0] + xy * e[1] + xz * e[2]), -(yx * e[0] + yy * e[1] + yz * e[2]), -(zx * e[0] + zy * e[1] + zz * e[2]), 1]);
  },
  nokta(m, p) { const x = p[0], y = p[1], z = p[2], w = m[3] * x + m[7] * y + m[11] * z + m[15]; return [(m[0] * x + m[4] * y + m[8] * z + m[12]) / w, (m[1] * x + m[5] * y + m[9] * z + m[13]) / w, w]; }
};
/* birim kare -> dörtgen homografisi (sütun öncelikli mat3) */
function kareden(q) {
  const [x0, y0, x1, y1, x2, y2, x3, y3] = q;           // sol-üst, sağ-üst, sağ-alt, sol-alt
  const dx1 = x1 - x2, dx2 = x3 - x2, dx3 = x0 - x1 + x2 - x3, dy1 = y1 - y2, dy2 = y3 - y2, dy3 = y0 - y1 + y2 - y3;
  const d = dx1 * dy2 - dx2 * dy1, g = (dx3 * dy2 - dx2 * dy3) / d, h = (dx1 * dy3 - dx3 * dy1) / d;
  return [x1 - x0 + g * x1, y1 - y0 + g * y1, g, x3 - x0 + h * x3, y3 - y0 + h * y3, h, x0, y0, 1];
}
function ters3(m) {
  const [a, b, c, d, e, f, g, h, i] = m, A = e * i - f * h, B = f * g - d * i, C = d * h - e * g, t = 1 / (a * A + b * B + c * C);
  return [A * t, (c * h - b * i) * t, (b * f - c * e) * t, B * t, (a * i - c * g) * t, (c * d - a * f) * t, C * t, (b * g - a * h) * t, (a * e - b * d) * t];
}
const rgb = KM.rgb = h => [parseInt(h.slice(1, 3), 16) / 255, parseInt(h.slice(3, 5), 16) / 255, parseInt(h.slice(5, 7), 16) / 255];

/* ---------- program ve uniform ---------- */
function program(vs, fs) {
  const p = gl.createProgram();
  for (const [t, s] of [[gl.VERTEX_SHADER, vs], [gl.FRAGMENT_SHADER, fs]]) {
    const o = gl.createShader(t); gl.shaderSource(o, '#version 300 es\nprecision highp float;precision highp int;\n' + s); gl.compileShader(o);
    if (!gl.getShaderParameter(o, gl.COMPILE_STATUS)) throw new Error('Gölgelendirici: ' + gl.getShaderInfoLog(o) + '\n' + s.slice(0, 200));
    gl.attachShader(p, o);
  }
  ['aP', 'aN', 'iPos', 'iScl', 'iCol', 'iG'].forEach((n, i) => gl.bindAttribLocation(p, i, n));
  gl.linkProgram(p);
  if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p));
  const u = {};
  for (let i = 0, n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); i < n; i++) { const a = gl.getActiveUniform(p, i); u[a.name.replace('[0]', '')] = { t: a.type, n: a.size, l: gl.getUniformLocation(p, a.name) }; }
  return { p, u };
}
function ayarla(P, o) {
  gl.useProgram(P.p); let b = 0;
  for (const k in o) {
    const i = P.u[k], v = o[k]; if (!i || v == null) continue;
    switch (i.t) {
      case gl.FLOAT: v.length !== undefined ? gl.uniform1fv(i.l, v) : gl.uniform1f(i.l, v); break;
      case gl.INT: gl.uniform1i(i.l, v); break;
      case gl.FLOAT_VEC2: gl.uniform2fv(i.l, v); break;
      case gl.FLOAT_VEC3: gl.uniform3fv(i.l, v); break;
      case gl.FLOAT_VEC4: gl.uniform4fv(i.l, v); break;
      case gl.FLOAT_MAT3: gl.uniformMatrix3fv(i.l, false, v); break;
      case gl.FLOAT_MAT4: gl.uniformMatrix4fv(i.l, false, v); break;
      case gl.SAMPLER_2D: gl.activeTexture(gl.TEXTURE0 + b); gl.bindTexture(gl.TEXTURE_2D, v); gl.uniform1i(i.l, b++); break;
    }
  }
}

/* ---------- ortak GLSL ---------- */
const VS2 = `in vec2 aP; uniform vec4 uRect; uniform vec2 uRes; out vec2 vUv;
void main(){ vUv=aP; vec2 p=(uRect.xy+aP*uRect.zw)/uRes*2.-1.; gl_Position=vec4(p.x,-p.y,0.,1.); }`;
const ORTAK = `
float hs(vec2 p){ p=fract(p*vec2(123.34,456.21)); p+=dot(p,p+45.32); return fract(p.x*p.y); }
float hs1(float x){ return fract(sin(x*127.1)*43758.5453); }
float sq(float x){ return x*x; }
vec3 marka(float t){ t=clamp(t,0.,1.); vec3 a=vec3(1.,.42,.102),b=vec3(.875,.09,.435),c=vec3(.467,.157,.847); return t<.52?mix(a,b,t/.52):mix(b,c,(t-.52)/.48); }
float kutu(vec2 f,float r){ vec2 d=abs(f-.5); float m=max(d.x,d.y); float w=fwidth(m)+.0001; return 1.-smoothstep(r-w,r+w*.2,m); }
`;

/* ---------- LED duvar ---------- */
const FS_DUVAR = ORTAK + `
in vec2 vUv; out vec4 o;
uniform vec2 uSize; uniform float uT,uPitch,uP,uP2,uPx; uniform int uKind; uniform vec2 uPix,uFare; uniform vec3 uRenk;
uniform sampler2D uInk; uniform vec4 uInkR; uniform vec4 uSessiz; uniform float uVu[64]; uniform vec4 uLeke[4]; uniform vec3 uLekeR[4];
void main(){
  vec2 px=vUv*uSize; vec2 g=px/uPitch; vec2 id=floor(g), f=fract(g); vec2 c=(id+.5)*uPitch; vec2 n=c/uSize;
  float k=kutu(f,.40);
  float ust=1.-smoothstep(0.,.9,f.y);
  vec3 bos=vec3(.071,.066,.082); vec3 sonuk=vec3(.118,.109,.137)*(0.9+.25*ust)*(.92+.16*hs(id));
  vec3 col=mix(bos,sonuk,k); float e=0.;
  if(uKind==0){                              // kapak: tek piksel
    vec2 pc=(floor(uPix/uPitch)+.5)*uPitch; float d=distance(c,pc)/uSize.y;
    float nefes=.86+.14*sin(uT*2.1);
    vec3 is=vec3(1.,.42,.10)*exp(-d*10.)*1.15+vec3(.875,.09,.435)*exp(-d*4.6)*.52+vec3(.467,.157,.847)*exp(-d*2.5)*.34;
    float hal=0.; for(int i=0;i<2;i++){ float r=fract(uT*.16+float(i)*.5); hal+=exp(-sq((d-r*1.5)*26.))*(1.-r)*.5; }
    is+=vec3(1.,.42,.3)*hal*.35;
    col+=is*uP*nefes*(k*(.62+.5*ust)+.035);
    float df=distance(c,uFare)/uSize.y; col+=marka(n.x)*exp(-df*13.)*.42*k*uP2;
    if(distance(c,pc)<uPitch*.5){ vec3 y=mix(vec3(1.,.42,.10),vec3(1.,.8,.55),.25*sin(uT*2.1)+.2); col=mix(bos,y,k*uP); e=k*uP; }
  } else if(uKind==1){                       // kapanış: bütün duvar
    float d=distance(c,uPix)/uSize.y; float cephe=uP*2.6;
    float a=smoothstep(cephe,cephe-.16,d+hs(id)*.12);
    float ton=clamp(n.x*.62+n.y*.38+.05*sin(uT*.5+n.x*5.),0.,1.);
    vec3 m=marka(ton); float par=.84+.16*sin(uT*1.7+hs(id)*6.28+d*7.);
    float on=exp(-sq((d-cephe)*11.));
    vec2 iu=(c-uInkR.xy)/uInkR.zw; float y=0.;
    if(iu.x>0.&&iu.x<1.&&iu.y>0.&&iu.y<1.) y=texture(uInk,iu).r;
    vec2 q=abs(c-(uSessiz.xy+uSessiz.zw*.5))-uSessiz.zw*.5; float ic=1.-smoothstep(0.,uPitch*1.2,max(q.x,q.y));
    float yaz=y*uP2;
    vec3 L=mix(m*par*mix(1.,.30,uP2*step(uInkR.y-uPitch,c.y)*step(c.y,uInkR.y+uInkR.w+uPitch)),vec3(1.,.97,.93),yaz);
    L=mix(L,vec3(1.),on*.55); float g2=a*(1.-ic);
    col=mix(col,L,k*g2); e=k*g2*(.16+.5*yaz+.5*on);
  } else if(uKind==2){                       // boş ekran: ölü paneller
    vec2 kab=px/(uPitch*24.); vec2 kf=abs(fract(kab)-.5); float dik=smoothstep(.4975,.5,max(kf.x,kf.y));
    vec2 kid=floor(kab); col*=.72+.10*hs(kid); col=mix(col,vec3(.02),dik);
    float par2=exp(-sq((n.x+n.y*.4-fract(uT*.07)*2.2+.3)*5.)); col+=vec3(.05,.05,.062)*par2*k;
    if(uP>0.){ float a=smoothstep(0.,.25,uP*1.5-n.y*.3-hs(kid)*.5); col+=uRenk*.10*a*k*(1.-.4*n.y); }
  } else if(uKind==3){                       // yayın günü: gökyüzü (uP: 0 sabah, 1 akşam)
    float s=uP; vec3 gb=mix(vec3(.46,.20,.12),vec3(.12,.17,.30),smoothstep(0.,.35,s)); gb=mix(gb,vec3(.30,.07,.24),smoothstep(.55,.92,s)); gb=mix(gb,vec3(.10,.05,.20),smoothstep(.93,1.,s));
    vec3 ga=mix(vec3(.85,.36,.12),vec3(.30,.32,.42),smoothstep(0.,.35,s)); ga=mix(ga,vec3(.85,.18,.32),smoothstep(.6,.95,s));
    vec3 sky=mix(gb,ga,pow(n.y,1.6)); vec2 gu=vec2(uPix.x,(.66-.34*sin(3.1416*mix(.06,.94,s)))*uSize.y);
    float d=distance(c,gu)/uSize.y; sky+=vec3(1.,.62,.32)*exp(-d*5.)*.55; float gs=1.-smoothstep(.055,.062,d); sky=mix(sky,vec3(1.,.66,.30),gs);
    col+=sky*k*.62*uP2; e=gs*k*uP2*.9;
  } else if(uKind==4){                       // ses: LED sütunlar
    float x=n.x*64.; int i=int(clamp(floor(x),0.,63.)); float v=uVu[i];
    float h=abs(n.y-uPix.y)*2.; float yan=step(h,v*uP2);
    float orta=exp(-sq((n.x-.5)*2.1));
    vec3 m=mix(vec3(.42,.39,.47),marka((n.x-.18)/.64),uP); m=mix(vec3(.42,.39,.47),m,mix(1.,orta,.4));
    float uc=smoothstep(v*uP2-.10,v*uP2,h);
    col=mix(col,m*(.72+.5*uc),k*yan); col+=marka(n.x)*exp(-h*3.2)*v*uP*.10*k; e=k*yan*uP*(.32+.4*uc);
  } else if(uKind==5){                       // sakin zemin + ışık lekeleri
    for(int i=0;i<4;i++){ float d=distance(c,uLeke[i].xy)/uSize.y; col+=uLekeR[i]*exp(-d*uLeke[i].z)*uLeke[i].w*(k*(.75+.5*ust)+.03); }
  }
  o=vec4(col,e);
}`;

/* ---------- fotoğraf + içindeki LED yüzeyler ---------- */
const FS_FOTO = ORTAK + `
in vec2 vUv; out vec4 o;
uniform sampler2D uTex,uInk; uniform vec2 uSize,uTexSize,uFocus,uOrg,uPar; uniform vec4 uKes; uniform float uT,uZoom,uReveal,uCell,uAmb,uMakro,uSpill,uKoy,uPx;
uniform vec2 uOdak; uniform vec3 uWalk,uNight; uniform int uMode,uNQ;
uniform mat3 uH[10],uF[10]; uniform vec4 uQ[10],uQA[10],uQR[10],uQC[10]; uniform vec3 uQI[10]; uniform vec4 uOcc[3];
vec2 doku(vec2 uv){
  float ra=uSize.x/uSize.y, rt=uTexSize.x*uKes.z/(uTexSize.y*uKes.w); vec2 s=ra>rt?vec2(1.,rt/ra):vec2(ra/rt,1.);
  vec2 q=uFocus+(uv-uFocus)*s; q=uKes.xy+q*uKes.zw;
  q=uOdak+(q-uOdak)/uZoom;
  vec2 p=q-uWalk.xy; vec2 ap=abs(p)/vec2(.62,.55); float r=pow(ap.x*ap.x*ap.x+ap.y*ap.y*ap.y+1e-6,.3333); q=uWalk.xy+p/(1.+uWalk.z*r);
  q+=uPar*(r-.35)*.02; return q;
}
float alan(vec2 px){
  vec2 b=(floor(px/uCell)+.5)*uCell; vec2 n=b/uSize; float g=hs(floor(px/uCell)+3.);
  if(uMode==0) return clamp(distance(b,uOrg*uSize)/length(uSize)*.92+g*.10,0.,1.);
  if(uMode==1) return clamp(n.x*.86+g*.14,0.,1.);
  if(uMode==2) return clamp((1.-n.y)*.8+g*.2,0.,1.);
  if(uMode==3) return g;
  if(uMode==4) return clamp(mod(floor(n.y*6.),2.)<.5?n.x*.8+g*.2:(1.-n.x)*.8+g*.2,0.,1.);
  return clamp(abs(n.x-.5)*1.7+g*.12,0.,1.);
}
void main(){
  vec2 px=vUv*uSize; float cell=1.,yas=2.,f=0.;
  if(uReveal<1.){ f=alan(px); yas=(uReveal*1.42-f)/.42; if(yas<1.) cell=uCell*exp2(-floor(clamp(yas,0.,1.)*6.)); }
  vec2 cc=cell>1.5?(floor(px/cell)+.5)*cell:px;
  vec2 q=doku(cc/uSize), qd=doku(vUv);
  vec2 ogr=uTexSize*uKes.zw/(uSize*uZoom);
  vec3 col; float led=0.;
  if(uMakro>0.){                              // LED'in alt piksellerine kadar yaklaş
    float kol=880.; vec2 lg=q*vec2(kol,kol*uTexSize.y/uTexSize.x); vec2 lf=fract(lg); vec2 lc=(floor(lg)+.5)/vec2(kol,kol*uTexSize.y/uTexSize.x);
    float hp=uSize.x*uZoom/kol;
    vec3 s=textureLod(uTex,lc,1.).rgb; s=pow(s,vec3(1.5));
    float bx=lf.x*3.; int bi=int(floor(bx)); vec2 bf=vec2(fract(bx),lf.y); vec2 bd=abs(bf-.5)-vec2(.30,.36); float bm=1.-smoothstep(0.,.10,length(max(bd,0.)));
    vec3 ch=bi==0?vec3(1.,.10,.06):bi==1?vec3(.10,1.,.22):vec3(.12,.30,1.); float yo=bi==0?s.r:bi==1?s.g:s.b;
    vec3 alt=vec3(.012,.011,.016)+ch*yo*bm*1.55; alt+=ch*yo*.10;
    vec3 duz=texture(uTex,q).rgb; float a=smoothstep(4.,16.,hp)*uMakro; col=mix(duz,alt,a); led=a*.55;
  } else col=cell>1.5?textureLod(uTex,q,log2(max(cell*ogr.x,1.))).rgb:texture(uTex,q).rgb;
  /* LED yüzeyler */
  vec2 qdx=dFdx(qd), qdy=dFdy(qd);
  vec3 isik=vec3(uAmb); float ic=0.; vec3 qcol=vec3(0.); float qe=0.;
  float asp=uTexSize.x/uTexSize.y;
  float ort=0.; for(int i=0;i<3;i++){ if(uOcc[i].z>0.){ vec2 d=(q-uOcc[i].xy)/uOcc[i].zw; ort=max(ort,1.-smoothstep(.85,1.05,length(d))); } }
  for(int i=0;i<10;i++){ if(i>=uNQ) break;
    float on=uQ[i].x, ink=uQ[i].y;
    vec2 dc=(q-uQC[i].xy)*vec2(asp,1.); vec3 rk=mix(vec3(1.),uQI[i]*1.5,ink); isik+=rk*on*uSpill*exp(-dot(dc,dc)/(uQC[i].z*uQC[i].z));
    vec3 h=uH[i]*vec3(q,1.); vec2 s=h.xy/h.z; vec2 N=uQ[i].zw; vec2 lg=s*N;
    if(s.x<0.||s.x>1.||s.y<0.||s.y>1.) continue;
    vec2 lf=fract(lg), lid=floor(lg); vec2 sc=(lid+.5)/N; vec3 hx=uH[i]*vec3(q+qdx,1.), hy=uH[i]*vec3(q+qdy,1.); vec2 fw=max(abs(hx.xy/hx.z-s),abs(hy.xy/hy.z-s))*N; float nokta=clamp(1.25-max(fw.x,fw.y)*4.2,0.,1.);
    float kab=floor(s.x*uQA[i].x)+floor(s.y*uQA[i].y)*7.; float tet=(s.x*uQA[i].z+s.y*uQA[i].w)*.7+hs1(kab+float(i)*13.)*.3;
    float yo=(on*1.5-tet)/.5; float ya=clamp(yo,0.,1.); float tit=ya<1.&&ya>0.?step(.45,fract(sin(uT*38.+kab*7.)*3.)):1.;
    vec3 kap=vec3(.030,.028,.036)*(.6+.8*step(.12,lf.x)*step(.12,lf.y));
    vec3 ff=uF[i]*vec3(sc,1.); vec3 kaba=textureLod(uTex,ff.xy/ff.z,2.).rgb*1.12;
    vec2 ld=abs(lf-.5); float dm=mix(1.,(1.-smoothstep(.36,.47,max(ld.x,ld.y)))*1.25+.04,nokta*.9);
    vec3 ph=mix(kaba*dm,col,smoothstep(.55,1.,ya));
    if(ink>0.){
      float sil=step(sc.x*uQA[i].z+sc.y*uQA[i].w,ink*1.15-hs(lid)*.12);
      vec4 R=uQR[i]; vec2 iu; float yon=uQA[i].z>.5?1.:0.;
      if(uQC[i].w>0.) iu=vec2(fract(R.x+sc.x*R.z+uT*R.w),R.y+sc.y*uQC[i].w); else iu=vec2(R.x+sc.x*R.z,R.y+sc.y*R.w);
      vec3 im=textureLod(uInk,iu,1.).rgb; vec3 iy=im*dm*1.12+vec3(.012); ph=mix(ph,iy,sil);
    }
    vec3 y=mix(kap,ph,ya*tit); y+=vec3(1.,.9,.8)*exp(-sq((yo-.1)*7.))*.5;
    float m=(1.-ort); qcol=mix(qcol,y,m); ic=max(ic,m); qe=max(qe,m*ya*tit*(.16+.26*ink));
  }
  vec3 dis=col*mix(uNight,vec3(1.),clamp(isik,0.,1.3));
  col=mix(dis,qcol,ic*(1.-led*1.8));
  float e=max(ic*qe*dot(col,vec3(.33)),led*dot(col,vec3(.33)));
  /* piksellerden kurulma */
  if(yas<1.){
    vec2 cf=fract(px/cell); float km=cell>5.*uPx?kutu(cf,.44):1.; vec3 kk=vec3(.071,.066,.082);
    if(yas<=0.){ vec2 bf=fract(px/uCell); col=mix(kk,vec3(.11,.102,.128),kutu(bf,.42)); e=0.; col=mix(col,vec3(0.),uKoy); }
    else { float pr=exp(-yas*9.); col=mix(kk,col,km); col=mix(col,marka(vUv.x*.8+vUv.y*.2)*1.15,pr*km); e=max(e,(pr*.9+.10*(1.-yas))*km); }
  }
  o=vec4(col,e);
}`;

/* ---------- 3B mağaza zemini ---------- */
const VSZ = `in vec2 aP; uniform mat4 uVP; uniform vec4 uAlan; out vec2 vW; void main(){ vW=mix(uAlan.xy,uAlan.zw,aP); gl_Position=uVP*vec4(vW.x,0.,vW.y,1.); }`;
const FS_ZEMIN = ORTAK + `
in vec2 vW; out vec4 o; uniform float uT,uKagit,uIsik; uniform vec4 uL[7]; uniform vec3 uLR[7]; uniform float uOn[9]; uniform vec3 uMus; uniform float uSes,uMusG; uniform vec4 uIc;
void main(){
  float P=.19; vec2 g=vW/P, id=floor(g), f=fract(g); vec2 c=(id+.5)*P; float w=max(fwidth(g.x),fwidth(g.y)); float k=mix(kutu(f,.45),.81,clamp(w*1.6-.25,0.,1.));
  vec2 ii=step(uIc.xy,c)*step(c,uIc.zw); float ic=ii.x*ii.y;
  float uz=1.-smoothstep(9.,15.,length(vW*vec2(.8,1.2)));
  vec3 kor=mix(vec3(.094,.088,.108),vec3(.128,.118,.148),ic)*(.95+.1*hs(id)); kor=mix(vec3(.070,.065,.081),kor,k); kor=mix(vec3(.098,.090,.110),kor,uz);
  vec3 kag=mix(vec3(.957,.941,.914),vec3(.925,.905,.872),ic*.9); kag=mix(kag*.972,kag,k); kag=mix(vec3(.957,.941,.914),kag,uz);
  vec3 top=vec3(0.); float gm=0.;
  for(int i=0;i<7;i++){ vec2 q=max(abs(c-uL[i].xy)-uL[i].zw,0.); float d=length(q); float a=exp(-d*1.75)*.62+exp(-d*.7)*.16; top+=uLR[i]*a*uOn[i+1];
    float r=fract(uT*.33+float(i)*.17); float h=exp(-sq((d-r*2.6)*9.))*(1.-r); top+=uLR[i]*h*.55*uOn[i+1]*uSes; gm=max(gm,a*uOn[i+1]); }
  float dm=distance(c,uMus.xz); vec3 mb=vec3(1.,.96,.9)*(exp(-dm*4.2)*.55); float r=fract(uT*.42); mb+=vec3(.7,.68,.72)*exp(-sq((dm-r*1.5)*10.))*pow(1.-r,2.)*.42;
  kor+=(top*uIsik+mb*uMusG)*(k*.95+.05);
  kag=mix(kag,kag*(1.-(1.-top)*.0)-(1.-top/max(gm,.001))*gm*.55,step(.001,gm)); kag-=vec3(.10,.09,.05)*exp(-dm*4.)*uMusG;
  o=vec4(mix(kor,kag,uKagit),dot(top,vec3(.33))*.10*(1.-uKagit)*uIsik);
}`;

/* ---------- örneklenen küpler ---------- */
const VSK = `in vec3 aP,aN,iPos,iScl,iCol; in vec2 iG; uniform mat4 uVP; uniform float uOn[9],uGrow[9],uT,uAsm,uKay; uniform int uKind; uniform vec3 uMus;
out vec3 vC,vN,vL; out float vOn,vY; flat out int vG;
float hs1(float x){ return fract(sin(x*127.1)*43758.5453); }
void main(){
  int g=int(iG.x+.5); vec3 p=iPos, s=iScl; float on=0.;
  if(uKind==0){
    float t=iG.y*.55; on=g==0?0.:smoothstep(t,t+.4,uOn[g]); float gr=uGrow[g]; s*=mix(.0,1.,smoothstep(0.,.6,gr)); p.y*=gr;
    if(g>0) on*=.80+.20*sin(uT*2.6+p.x*2.2+p.z*3.+iG.y*2.);
    if(g==8){ p+=uMus; p.y+=.05*sin(uT*4.); on=1.; }
  } else {
    float kb=iG.y; float t=clamp((uAsm*1.75-kb*.75),0.,1.); float e=1.-pow(1.-t,4.);
    if(g==1){ p.y+=(1.-e)*(4.+hs1(kb*31.)*3.); p.z+=(1.-e)*(5.*(hs1(kb*17.)-.3)); p.x+=(1.-e)*3.*(hs1(kb*7.)-.5); s*=step(.001,t); on=uOn[1]>0.?smoothstep(kb*.7,kb*.7+.25,uOn[1]):0.; }
    else { s*=vec3(uGrow[g]>0.&&g>=2?1.:step(.5,uGrow[g])); if(g>=2&&g<=4){ float a=clamp(uGrow[g]*1.6-iG.y*.6,0.,1.); a=1.-pow(1.-a,3.); vec3 as=step(vec3(max(s.x,max(s.y,s.z)))-.0001,s); s=mix(s,s*a,as); s*=step(.001,a); } on=g==2?1.:0.; }
  }
  vec3 w=p+aP*s; vC=iCol; vN=aN; vL=aP; vOn=on; vG=g; vY=w.y; gl_Position=uVP*vec4(w,1.);
}`;
const FS_KUP = ORTAK + `
in vec3 vC,vN,vL; in float vOn,vY; flat in int vG; out vec4 o; uniform float uKagit; uniform vec3 uSon,uSonK; uniform int uKind;
void main(){
  float l=.62+.38*max(dot(normalize(vN),normalize(vec3(.35,.9,.45))),0.);
  vec3 kor=uSon*l*(.75+.5*vN.y*.5+.25), kag=uSonK*(.80+.20*l+.06*vN.y);
  vec3 b=mix(kor,kag,uKagit); if(vG==0||uKind==1&&vG>=5) b*=mix(vC,uKind==1?vC:clamp(1.6-vC*.5,.35,1.1),uKagit);
  vec3 e=vC*(.88+.30*max(vN.y,0.)+.10*vN.z); vec3 c=mix(b,vG==8?mix(e,vec3(.10,.09,.11),uKagit):e,vOn); o=vec4(c,vOn*.42*(1.-uKagit));
}`;

/* ---------- LED şerit ---------- */
const VSS = `in vec2 aP; uniform mat4 uVP; uniform vec3 uO,uX,uY; out vec2 vUv; out vec3 vW; void main(){ vUv=vec2(aP.x,1.-aP.y); vW=uO+uX*aP.x+uY*aP.y; gl_Position=uVP*vec4(vW,1.); }`;
const FS_SERIT = ORTAK + `
in vec2 vUv; in vec3 vW; out vec4 o; uniform sampler2D uTex; uniform vec2 uLed; uniform float uAc,uKis,uKay,uSis,uYans; uniform vec3 uEye;
void main(){
  vec2 lg=vUv*uLed, lf=fract(lg), c=(floor(lg)+.5)/uLed; vec2 fw=fwidth(lg); float m=max(fw.x,fw.y); float nk=clamp(1.-m*1.8,0.,1.);
  vec2 u=vec2(fract(c.x+uKay),c.y); vec2 us=vec2(vUv.x+uKay,vUv.y);
  vec3 t=mix(textureGrad(uTex,vec2(fract(us.x),us.y),dFdx(vUv),dFdy(vUv)).rgb,textureLod(uTex,u,0.).rgb,nk);
  vec2 d=abs(lf-.5); float nm=1.-smoothstep(.36,.47,length(d)); vec3 col=mix(t,t*(nm*1.55+.05),nk);
  float yan=smoothstep(uAc-.02,uAc-.05,vUv.x); float on=exp(-sq((vUv.x-uAc)*40.)); col=mix(vec3(.03,.028,.036),col,yan)+vec3(1.,.8,.6)*on*step(.001,uAc)*step(uAc,1.02);
  float uz=exp(-max(distance(vW,uEye)-6.,0.)*uSis); col=mix(vec3(.075,.070,.086),col*uKis,uz*mix(1.,smoothstep(1.,0.,1.-vUv.y)*.8,uYans));
  o=vec4(col,mix(.30,0.,uYans)*yan*uz*dot(col,vec3(.33)));
  if(uYans>0.) o.a=0.;
}`;

/* ---------- rakam karoları (S3) ---------- */
const VSR = `in vec2 aP; in vec3 iPos,iScl,iCol; in vec2 iG; uniform vec2 uRes; uniform float uP,uT,uA; uniform vec4 uYer; uniform vec4 uHed; out vec3 vC; out vec2 vL; out float vG;
void main(){
  // iPos.xy: başlangıç (0..1 ekran), iPos.z: başlangıç boyu; iScl.xy: hedef (0..1 yerleşim), iScl.z: hedef boyu; iG.x: gecikme, iG.y: tohum
  float d=iG.x; float t=clamp((uP*1.5-d*.5),0.,1.); float e=t<.5?8.*t*t*t*t:1.-pow(-2.*t+2.,4.)*.5;
  vec2 a=uYer.xy+iPos.xy*uYer.zw, b=uHed.xy+iScl.xy*uHed.zw; vec2 m=mix(a,b,e); float yay=sin(3.1416*t);
  m+=vec2(cos(iG.y*6.28),sin(iG.y*6.28))*yay*uRes.y*.10*(.4+iG.y);
  float s=mix(iPos.z*uYer.w,iScl.z*uHed.w,e)*(1.+.5*yay); float gir=clamp(uA*2.2-iG.y*1.2,0.,1.); s*=1.-pow(1.-gir,3.);
  float r=yay*(iG.y-.5)*9.; float cy=cos(yay*3.1416*2.*(iG.y>.5?1.:-1.)); vec2 q=(aP-.5)*s*vec2(max(abs(cy),.12),1.); q=vec2(q.x*cos(r)-q.y*sin(r),q.x*sin(r)+q.y*cos(r));
  vec2 p=(m+q)/uRes*2.-1.; gl_Position=vec4(p.x,-p.y,0.,1.); vC=mix(iCol,vec3(.769,.075,.373),e)*mix(1.,.82+.3*abs(cy),yay); vL=aP; vG=e;
}`;
const FS_RAKAM = `in vec3 vC; in vec2 vL; in float vG; out vec4 o; void main(){ vec2 d=abs(vL-.5); float m=mix(1.,step(max(d.x,d.y),.46),.85*vG*step(fwidth(vL.x),.13)); if(m<.5) discard; o=vec4(vC,0.); }`;

/* ---------- geçiş ---------- */
const VSF = `in vec2 aP; void main(){ gl_Position=vec4(aP*2.-1.,0.,1.); }`;
const FS_GECIS = ORTAK + `
out vec4 o; uniform sampler2D uA,uB; uniform float uP,uT,uPx; uniform int uKind; uniform vec2 uRes,uOrg;
vec4 A(vec2 u){ return texture(uA,vec2(u.x,1.-u.y)); } vec4 B(vec2 u){ return texture(uB,vec2(u.x,1.-u.y)); }
vec4 Ac(vec2 px,float c){ return textureLod(uA,vec2(0.,1.)+vec2(1.,-1.)*(floor(px/c)+.5)*c/uRes,0.); }
vec4 Bc(vec2 px,float c){ return textureLod(uB,vec2(0.,1.)+vec2(1.,-1.)*(floor(px/c)+.5)*c/uRes,0.); }
void main(){
  vec2 px=vec2(gl_FragCoord.x,uRes.y-gl_FragCoord.y), u=px/uRes; float P=clamp(uP,0.,1.); float C=40.*uPx; vec4 r;
  if(uKind==0){ r=mix(A(u),B(u),smoothstep(0.,1.,P)); }
  else if(uKind==1){ // ışık halkası
    vec2 b=(floor(px/C)+.5)*C; float d=distance(b,uOrg*uRes)/length(uRes); float f=d+hs(floor(px/C))*.09; float y=(P*1.55-f)/.42;
    if(y<0.) r=A(u); else if(y<1.){ float c=C*exp2(-floor(y*5.)); r=Bc(px,c); float k=kutu(fract(px/c),.45); float h=exp(-y*8.); r.rgb=mix(r.rgb*mix(.35,1.,k),marka(d*1.3)*1.2,h*k); r.a=max(r.a,h*k*.8);} else r=B(u); }
  else if(uKind==2){ // tarama çizgisi
    float x=P*1.24-.12; float d=u.x-x; if(d>0.) { float c=mix(24.*uPx,1.,smoothstep(0.,.16,d)); r=c>2.?Ac(px,floor(c/3.)*3.):A(u); r.rgb*=mix(.4,1.,smoothstep(0.,.1,d)); } else { float c=mix(20.*uPx,1.,smoothstep(0.,.14,-d)); r=c>2.?Bc(px,floor(c/3.)*3.):B(u); }
    float h=exp(-abs(d)*110.); r.rgb+=marka(u.y)*h*1.6+vec3(1.)*exp(-abs(d)*500.); r.a=max(r.a,h); }
  else if(uKind==3){ // LED sütunlar düşer
    float n=48.; float i=floor(u.x*n); float t=clamp(P*1.7-hs1(i)*.7,0.,1.); t=1.-pow(1.-t,3.); float y=u.y+(1.-t); if(u.y<t) { r=B(vec2(u.x,u.y)); r.rgb*=mix(.55,1.,t); } else { r=A(vec2(u.x,u.y-t*.25)); r.rgb*=1.-.6*t; }
    float h=exp(-abs(u.y-t)*70.)*step(.001,t)*step(t,.999); r.rgb+=marka(u.x)*h*1.3; r.a=max(r.a,h*.9); }
  else if(uKind==4){ // modüller döner
    vec2 n=vec2(16.,9.); vec2 id=floor(u*n), f=fract(u*n); float t=clamp(P*2.-(id.x+id.y*.8)/22.-hs(id)*.12,0.,1.); t=t*t*(3.-2.*t); float cx=cos(t*3.14159); float s=max(abs(cx),.001); vec2 q=vec2((f.x-.5)/s+.5,f.y+(f.x-.5)*(1.-s)*.16*(f.y-.5));
    if(q.x<0.||q.x>1.) r=vec4(.05,.046,.058,0.); else { vec2 v=(id+q)/n; r=cx>0.?A(v):B(v); r.rgb*=.45+.55*s; if(t>0.&&t<1.){ r.rgb+=marka(id.x/n.x)*pow(1.-s,3.)*.5; } } }
  else if(uKind==5){ // yatay koşu
    float t=P<.5?16.*P*P*P*P*P:1.-pow(-2.*P+2.,5.)*.5; float v=sin(3.14159*P)*.09; r=vec4(0.); for(int i=0;i<10;i++){ float x=u.x+t+(float(i)/9.-.5)*v; r+=x<1.?A(vec2(x,u.y)):B(vec2(min(x-1.,1.),u.y)); } r/=10.; }
  else if(uKind==6){ // otomatik kapı
    float t=1.-pow(1.-clamp((P-.12)/.88,0.,1.),3.); float s=t*.54; float cz=mix(1.35,1.,t); vec4 bb=B((u-vec2(.5,.55))/cz+vec2(.5,.55)); bb.rgb*=mix(.25,1.,t);
    if(u.x<.5-s+.0001) r=A(vec2(u.x+s,u.y)); else if(u.x>.5+s) r=A(vec2(u.x-s,u.y)); else r=bb;
    float e=min(abs(u.x-(.5-s)),abs(u.x-(.5+s))); float ck=smoothstep(0.,.12,P); if(u.x<.5-s||u.x>.5+s) { r.rgb*=1.-.55*exp(-e*22.)*ck; float cr=step(e,.006); r.rgb=mix(r.rgb,vec3(.05,.047,.058),cr*ck);} else { r.rgb+=vec3(1.,.72,.5)*exp(-e*30.)*(1.-t)*.7; } }
  else if(uKind==7){ // ekrana dalış
    float t=P*P*(3.-2.*P); float z=exp2(t*5.2); vec2 q=uOrg+(u-uOrg)/z; float c=1.; vec4 a=A(q); float s=smoothstep(.45,.8,P); vec4 b=B(u); vec2 cp=(floor(px/C)+.5)*C; float k=kutu(fract(px/C),.44); float h=hs(floor(px/C));
    a.rgb*=1.+t*1.2; float g=step(h,s*1.05); r=mix(a,b,g); float fl=exp(-abs(P-.62)*13.); r.rgb+=marka(u.x)*fl*.55*k; r.a=max(r.a,fl*k*.6); }
  else if(uKind==8){ // e-mürekkep tazeleme
    vec4 a=A(u), b=B(u); float la=dot(a.rgb,vec3(.3,.6,.1)), lb=dot(b.rgb,vec3(.3,.6,.1)); float gr=.93+.07*hs(floor(px/(2.*uPx)));
    float s=floor(P*7.); vec3 bey=vec3(.86,.86,.83)*gr, siy=vec3(.07,.07,.08);
    if(s<1.) r=vec4(mix(siy,bey,step(.34,la)),0.); else if(s<2.) r=vec4(mix(bey,siy,step(.34,la)),0.); else if(s<3.) r=vec4(siy,0.); else if(s<4.) r=vec4(bey,0.); else if(s<5.) r=vec4(mix(bey,siy,step(.16,lb)),0.); else if(s<6.) r=vec4(mix(siy,bey,step(.16,lb)),0.); else r=b; }
  else if(uKind==9){ // raf sıraları
    float n=7.; float i=floor(u.y*n); float d=mod(i,2.)<.5?1.:-1.; float t=clamp(P*1.5-i*.07,0.,1.); t=1.-pow(1.-t,4.); float x=u.x+d*t; if(x>=0.&&x<=1.) r=A(vec2(x,u.y)); else r=B(vec2(x-d,u.y)); float e=min(fract(u.y*n),1.-fract(u.y*n)); r.rgb*=mix(1.,smoothstep(0.,.03,e),sin(3.14159*t)); }
  else if(uKind==10){ // ekran kapanır
    float a=clamp(P/.42,0.,1.), b=clamp((P-.42)/.2,0.,1.), c=clamp((P-.62)/.38,0.,1.); float h=mix(1.,.004,1.-pow(1.-a,4.)), w=mix(1.,.002,b*b); vec2 q=(u-.5)/vec2(w,h)+.5; r=vec4(0.,0.,0.,0.); if(q.x>0.&&q.x<1.&&q.y>0.&&q.y<1.&&P<.62){ r=A(q); r.rgb=mix(r.rgb,vec3(1.),a*a*.9); r.a=a; } r=mix(r,B(u),c); }
  else if(uKind==11){ // göz kapağı
    float a=smoothstep(0.,.5,P), b=smoothstep(.62,1.,P); float eg=(.5-.5*a)*(1.-.35*pow(abs(u.x-.5)*2.,2.)*(1.-a)); float d=min(u.y,1.-u.y); float ac=1.-smoothstep(-.02,.02,(.5-eg)*1.-d); r=A(u)*ac*(1.-a*.6); if(P>.55) r=B(u)*b; }
  else { // piksel dağılması (geri)
    float t=P; float h=hs(floor(px/C)); float s=step(h,t*1.05); r=mix(A(u),B(u),s); }
  o=r;
}`;
const FS_KUCUK = `out vec4 o; uniform sampler2D uTex; uniform vec2 uRes; uniform vec2 uY; void main(){ vec2 u=gl_FragCoord.xy/uRes; vec4 s=vec4(0.); vec3 t=vec3(0.); float w[5]=float[5](.227,.194,.121,.054,.016); for(int i=-4;i<=4;i++){ vec4 a=texture(uTex,u+uY*float(i)*1.35); t+=a.rgb*w[abs(i)]; } o=vec4(t,1.); }`;
const FS_PARLAK = `out vec4 o; uniform sampler2D uTex; uniform vec2 uRes; void main(){ vec2 u=gl_FragCoord.xy/uRes,d=.5/uRes; vec4 a=texture(uTex,u+d),b=texture(uTex,u-d),c=texture(uTex,u+vec2(d.x,-d.y)),e=texture(uTex,u+vec2(-d.x,d.y)); o=vec4((a.rgb*a.a+b.rgb*b.a+c.rgb*c.a+e.rgb*e.a)*.25,1.); }`;
const FS_SON = `out vec4 o; uniform sampler2D uTex,uIs; uniform vec2 uRes; uniform float uT,uIsim; float h(vec2 p){ p=fract(p*vec2(123.34,456.21)); p+=dot(p,p+45.32); return fract(p.x*p.y); } void main(){ vec2 u=gl_FragCoord.xy/uRes; vec3 c=texture(uTex,u).rgb+texture(uIs,u).rgb*uIsim; c+=(h(gl_FragCoord.xy+fract(uT)*91.)-.5)*.016; o=vec4(c,1.); }`;

/* ---------- tamponlar ---------- */
let P = {}, vaoKare, B = {}, ms = null, ornek = 4;
function fbo(w, h, derin) { const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, w, h, 0, gl.RGBA, gl.UNSIGNED_BYTE, null); for (const [a, b] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, a, b); const f = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, f); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t, 0); return { f, t, w, h }; }
function sil(o) { if (o) { gl.deleteFramebuffer(o.f); gl.deleteTexture(o.t); } }
function tamponlar() {
  ['sahne', 'karisim', 'onceki', 'p1', 'p2'].forEach(k => sil(B[k]));
  if (ms) { gl.deleteFramebuffer(ms.f); gl.deleteRenderbuffer(ms.c); gl.deleteRenderbuffer(ms.d); }
  B.sahne = fbo(W, H); B.karisim = fbo(W, H); B.onceki = fbo(W, H);
  const kw = Math.max(2, W >> 2), kh = Math.max(2, H >> 2); B.p1 = fbo(kw, kh); B.p2 = fbo(kw, kh);
  ms = { f: gl.createFramebuffer(), c: gl.createRenderbuffer(), d: gl.createRenderbuffer() };
  gl.bindRenderbuffer(gl.RENDERBUFFER, ms.c); gl.renderbufferStorageMultisample(gl.RENDERBUFFER, ornek, gl.RGBA8, W, H);
  gl.bindRenderbuffer(gl.RENDERBUFFER, ms.d); gl.renderbufferStorageMultisample(gl.RENDERBUFFER, ornek, gl.DEPTH_COMPONENT24, W, H);
  gl.bindFramebuffer(gl.FRAMEBUFFER, ms.f); gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.RENDERBUFFER, ms.c); gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, ms.d);
}

/* ---------- küp kümesi ---------- */
const KUP = (() => { const v = [], n = [], F = [[[1, 0, 0], [0, 1, 0], [0, 0, 1]], [[-1, 0, 0], [0, 0, 1], [0, 1, 0]], [[0, 1, 0], [0, 0, 1], [1, 0, 0]], [[0, -1, 0], [1, 0, 0], [0, 0, 1]], [[0, 0, 1], [1, 0, 0], [0, 1, 0]], [[0, 0, -1], [0, 1, 0], [1, 0, 0]]];
  for (const [N, U, V] of F) for (const [a, b] of [[-1, -1], [1, -1], [1, 1], [-1, -1], [1, 1], [-1, 1]]) { v.push((N[0] + U[0] * a + V[0] * b) / 2, (N[1] + U[1] * a + V[1] * b) / 2, (N[2] + U[2] * a + V[2] * b) / 2); n.push(...N); } return { v: new Float32Array(v), n: new Float32Array(n) }; })();
function tampon(veri, yer, boy, bolen) { const b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, veri, gl.STATIC_DRAW); gl.enableVertexAttribArray(yer); gl.vertexAttribPointer(yer, boy, gl.FLOAT, false, 0, 0); if (bolen) gl.vertexAttribDivisor(yer, 1); }
KM.kume = function (liste, duz) { // liste: {p,s,c,g,t}
  const n = liste.length, a = new Float32Array(n * 3), s = new Float32Array(n * 3), c = new Float32Array(n * 3), g = new Float32Array(n * 2);
  liste.forEach((k, i) => { a.set(k.p, i * 3); s.set(k.s, i * 3); c.set(k.c, i * 3); g[i * 2] = k.g; g[i * 2 + 1] = k.t; });
  const v = gl.createVertexArray(); gl.bindVertexArray(v);
  if (duz) tampon(new Float32Array([0, 0, 1, 0, 0, 1, 1, 1]), 0, 2); else { tampon(KUP.v, 0, 3); tampon(KUP.n, 1, 3); }
  tampon(a, 2, 3, 1); tampon(s, 3, 3, 1); tampon(c, 4, 3, 1); tampon(g, 5, 2, 1); gl.bindVertexArray(null); return { v, n };
};

/* ---------- dokular ---------- */
KM.doku = function (kaynak, ayar = {}) {
  const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, kaynak);
  if (!ayar.sade) gl.generateMipmap(gl.TEXTURE_2D);
  const an = gl.getExtension('EXT_texture_filter_anisotropic'); if (an && !ayar.sade) gl.texParameterf(gl.TEXTURE_2D, an.TEXTURE_MAX_ANISOTROPY_EXT, 8);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, ayar.sade ? gl.LINEAR : gl.LINEAR_MIPMAP_LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, ayar.tekrar ? gl.REPEAT : gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  return { t, w: kaynak.width, h: kaynak.height };
};
KM.dokuYenile = function (d, kaynak) { gl.bindTexture(gl.TEXTURE_2D, d.t); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, kaynak); d.w = kaynak.width; d.h = kaynak.height; };

/* ---------- kurulum ---------- */
KM.kur = function (tuval) {
  gl = tuval.getContext('webgl2', { alpha: false, antialias: false, depth: false, powerPreference: 'high-performance' });
  if (!gl) return false;
  KM.gl = gl; KM.tuval = tuval;
  ornek = Math.min(4, gl.getParameter(gl.MAX_SAMPLES));
  P.duvar = program(VS2, FS_DUVAR); P.foto = program(VS2, FS_FOTO); P.zemin = program(VSZ, FS_ZEMIN); P.kup = program(VSK, FS_KUP); P.serit = program(VSS, FS_SERIT); P.rakam = program(VSR, FS_RAKAM);
  P.gecis = program(VSF, FS_GECIS); P.kucuk = program(VSF, FS_KUCUK); P.parlak = program(VSF, FS_PARLAK); P.son = program(VSF, FS_SON);
  vaoKare = gl.createVertexArray(); gl.bindVertexArray(vaoKare); tampon(new Float32Array([0, 0, 1, 0, 0, 1, 1, 1]), 0, 2); gl.bindVertexArray(null);
  KM.bosDoku = KM.doku(new ImageData(new Uint8ClampedArray([0, 0, 0, 255]), 1, 1), { sade: 1 });
  KM.boyut(); return true;
};
KM.boyut = function () {
  dpr = Math.min(window.devicePixelRatio || 1, 1.5); dpr *= Math.min(1, Math.sqrt(3.7e6 / (innerWidth * innerHeight * dpr * dpr))) * kalite; // büyük ekranlarda çizim 2560×1440 dolayında kalır
  const w = Math.max(2, Math.round(innerWidth * dpr)), h = Math.max(2, Math.round(innerHeight * dpr));
  if (w === W && h === H) return; W = w; H = h; KM.tuval.width = W; KM.tuval.height = H; tamponlar();
};
KM.kaliteAyarla = k => { kalite = k; W = 0; KM.boyut(); };
KM.olcu = () => ({ W, H, dpr, kalite });
KM.birim = () => parseFloat(getComputedStyle(document.documentElement).fontSize) / 10 * dpr; // tasarımdaki 1 px kaç tuval pikseli

/* ---------- çizim komutları ---------- */
function kare() { gl.bindVertexArray(vaoKare); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); }
const tam = () => [0, 0, W, H];
const pxr = r => [r[0] * dpr, r[1] * dpr, r[2] * dpr, r[3] * dpr];
KM.temizle = c => { gl.clearColor(c[0], c[1], c[2], 0); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT); };
const TUR = { kapak: 0, kapanis: 1, bos: 2, gok: 3, ses: 4, sakin: 5 };
KM.duvar = function (tur, a) {
  gl.disable(gl.DEPTH_TEST); const b = KM.birim(), r = a.kutu ? pxr(a.kutu) : tam();
  const lek = new Float32Array(16), lr = new Float32Array(12); (a.leke || []).forEach((l, i) => { lek.set([l[0] * W, l[1] * H, l[2], l[3]], i * 4); lr.set(l[4], i * 3); });
  ayarla(P.duvar, { uRect: r, uRes: [W, H], uSize: [r[2], r[3]], uKind: TUR[tur], uT: a.t, uPitch: Math.max(4, Math.round((a.adim || 40) * b)), uP: a.p || 0, uP2: a.p2 || 0, uPx: b,
    uPix: a.pix ? [a.pix[0] * r[2], a.pix[1] * r[3]] : [0, 0], uFare: a.fare ? [a.fare[0] * W, a.fare[1] * H] : [-9999, -9999], uRenk: a.renk || [0, 0, 0], uInk: (a.yazi || KM.bosDoku).t, uInkR: a.yaziKutu ? pxr(a.yaziKutu) : [-9, -9, 1, 1],
    uSessiz: a.sessiz ? pxr(a.sessiz) : [-9999, -9999, 1, 1], uVu: a.vu || new Float32Array(64), uLeke: lek, uLekeR: lr });
  if (tur === 'ses') gl.uniform2f(P.duvar.u.uPix.l, a.pix[0], a.pix[1]);
  kare();
};
/* fotoğraf tanımı: yüzeyler (dörtgenler) önceden homografiye çevrilir */
KM.fotoTanim = function (tw, th, yuzey, ort, ek = {}) {
  const q = yuzey.map(y => { const n = y.k.map((v, i) => v / (i % 2 ? th : tw)); const F = kareden(n), I = ters3(F); const cx = (n[0] + n[2] + n[4] + n[6]) / 4, cy = (n[1] + n[3] + n[5] + n[7]) / 4;
    const gen = Math.hypot(y.k[2] - y.k[0], y.k[3] - y.k[1]), yuk = Math.hypot(y.k[6] - y.k[0], y.k[7] - y.k[1]); return Object.assign({ F, I, cx, cy, en: y.en || gen / yuk }, y); });
  return Object.assign({ q, ort: (ort || []).map(o => [o[0] / tw, o[1] / th, o[2] / tw, o[3] / th]), kes: [0, 0, 1, 1], odak: [.5, .5], gece: [.10, .11, .17], yay: .55 }, ek);
};
KM.foto = function (doku, T, a) {
  gl.disable(gl.DEPTH_TEST); const d = KM.tex[doku], r = pxr(a.kutu), b = KM.birim(); if (!d || r[2] < 1 || r[3] < 1) return;
  if (a.kirp) { const k = pxr(a.kirp); gl.enable(gl.SCISSOR_TEST); gl.scissor(k[0], H - k[1] - k[3], Math.max(0, k[2]), Math.max(0, k[3])); }
  const n = T.q.length, H3 = new Float32Array(90), F3 = new Float32Array(90), Q = new Float32Array(40), QA = new Float32Array(40), QR = new Float32Array(40), QC = new Float32Array(40), QI = new Float32Array(30), O = new Float32Array(12);
  T.q.forEach((q, i) => {
    const on = a.yan ? a.yan(i, q) : 1, ink = a.murekkep ? a.murekkep(i, q) : 0, rows = q.sat || 40, cols = Math.max(4, Math.round(rows * q.en));
    H3.set(q.I, i * 9); F3.set(q.F, i * 9); Q.set([on, ink, cols, rows], i * 4); const dik = q.dik ? 1 : 0; QA.set([q.mod || (dik ? 2 : 6), dik ? 6 : 1, dik ? 0 : 1, dik ? 1 : 0], i * 4);
    const m = q.yaz && KM.atlas.yer[q.yaz]; let kayan = 0;
    if (m) { if (m.tip === 's') { kayan = m.h; QR.set([q.faz || 0, m.y, q.en * m.oran, (q.hiz || .05)], i * 4); } else QR.set([m.x, m.y, m.w, m.h], i * 4); QI.set(m.renk, i * 3); }
    QC.set([q.cx, q.cy, q.isik || T.yay, kayan], i * 4);
  });
  T.ort.forEach((o, i) => O.set(o, i * 4));
  ayarla(P.foto, { uRect: r, uRes: [W, H], uSize: [r[2], r[3]], uTex: d.t, uInk: KM.atlas.doku.t, uTexSize: [d.w, d.h], uFocus: a.merkez || T.odak, uOrg: a.kaynak || [.5, .5], uPar: a.kayma || [0, 0], uKes: T.kes, uT: a.t, uZoom: a.yakin || 1, uOdak: a.nokta || [.5, .5],
    uReveal: a.ac == null ? 1 : a.ac, uCell: Math.max(8, Math.round((a.hucre || 64) * b)), uAmb: a.ortam == null ? 1 : a.ortam, uMakro: a.makro || 0, uSpill: a.sacilma == null ? 1 : a.sacilma, uKoy: a.koyu || 0, uPx: b, uWalk: a.yuru || [.5, .5, 0], uNight: a.gece || T.gece, uMode: a.bicim || 0, uNQ: n,
    uH: H3, uF: F3, uQ: Q, uQA: QA, uQR: QR, uQC: QC, uQI: QI, uOcc: O });
  kare(); gl.disable(gl.SCISSOR_TEST);
};
KM.magaza = function (a) { // zemin + küpler
  gl.enable(gl.DEPTH_TEST); gl.depthFunc(gl.LEQUAL);
  ayarla(P.zemin, { uVP: a.vp, uAlan: [-26, -16, 26, 16], uT: a.t, uKagit: a.kagit || 0, uIsik: a.isik == null ? 1 : a.isik, uL: KM.MGZ.isik, uLR: KM.MGZ.renk, uOn: a.on, uMus: a.musteri, uSes: a.ses == null ? 1 : a.ses, uMusG: a.musG == null ? 1 : a.musG, uIc: KM.MGZ.ic });
  kare(); 
  ayarla(P.kup, { uVP: a.vp, uKind: 0, uOn: a.on, uGrow: a.buyu, uT: a.t, uKagit: a.kagit || 0, uMus: a.musteri, uSon: [.225, .205, .262], uSonK: [.835, .805, .755] });
  gl.bindVertexArray(KM.MGZ.kume.v); gl.drawArraysInstanced(gl.TRIANGLES, 0, 36, a.musG === 0 ? KM.MGZ.kume.n - 1 : KM.MGZ.kume.n); gl.disable(gl.DEPTH_TEST);
};
KM.kupler = function (kume, a) {
  gl.enable(gl.DEPTH_TEST); ayarla(P.kup, { uVP: a.vp, uKind: 1, uOn: a.on, uGrow: a.buyu, uAsm: a.montaj || 0, uT: a.t, uKagit: a.kagit || 0, uMus: [0, 0, 0], uSon: a.sonuk || [.16, .15, .19], uSonK: a.sonukK || [.16, .15, .18] });
  gl.bindVertexArray(kume.v); gl.drawArraysInstanced(gl.TRIANGLES, 0, 36, kume.n); gl.disable(gl.DEPTH_TEST);
};
KM.serit = function (a) {
  gl.enable(gl.DEPTH_TEST); ayarla(P.serit, { uVP: a.vp, uO: a.o, uX: a.x, uY: a.y, uTex: a.doku.t, uLed: a.led, uAc: a.ac == null ? 1.2 : a.ac, uKis: a.kis || 1, uKay: a.kay || 0, uSis: a.sis || 0, uYans: a.yansi || 0, uEye: a.goz }); kare(); gl.disable(gl.DEPTH_TEST);
};
KM.rakam = function (kume, a) {
  gl.disable(gl.DEPTH_TEST); ayarla(P.rakam, { uRes: [W, H], uP: a.p, uA: a.gir, uT: a.t, uYer: pxr(a.yer), uHed: pxr(a.hedef) }); gl.bindVertexArray(kume.v); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, kume.n);
};

/* ---------- kare: sahne -> geçiş -> ışıma -> ekran ---------- */
KM.anlik = function () { gl.bindFramebuffer(gl.READ_FRAMEBUFFER, B.karisim.f); gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, B.onceki.f); gl.blitFramebuffer(0, 0, W, H, 0, 0, W, H, gl.COLOR_BUFFER_BIT, gl.NEAREST); };
KM.kareCiz = function (sahneCiz, gecis, t) {
  gl.bindFramebuffer(gl.FRAMEBUFFER, ms.f); gl.viewport(0, 0, W, H); gl.disable(gl.BLEND); sahneCiz();
  gl.bindFramebuffer(gl.READ_FRAMEBUFFER, ms.f); gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, gecis ? B.sahne.f : B.karisim.f); gl.blitFramebuffer(0, 0, W, H, 0, 0, W, H, gl.COLOR_BUFFER_BIT, gl.NEAREST);
  if (gecis) { gl.bindFramebuffer(gl.FRAMEBUFFER, B.karisim.f); ayarla(P.gecis, { uA: B.onceki.t, uB: B.sahne.t, uP: gecis.p, uKind: gecis.tur, uRes: [W, H], uOrg: gecis.org || [.5, .5], uT: t, uPx: KM.birim() }); kare(); }
  gl.viewport(0, 0, B.p1.w, B.p1.h); gl.bindFramebuffer(gl.FRAMEBUFFER, B.p1.f); ayarla(P.parlak, { uTex: B.karisim.t, uRes: [B.p1.w, B.p1.h] }); kare();
  for (const s of [1, 2.6]) { gl.bindFramebuffer(gl.FRAMEBUFFER, B.p2.f); ayarla(P.kucuk, { uTex: B.p1.t, uRes: [B.p1.w, B.p1.h], uY: [s / B.p1.w, 0] }); kare(); gl.bindFramebuffer(gl.FRAMEBUFFER, B.p1.f); ayarla(P.kucuk, { uTex: B.p2.t, uRes: [B.p1.w, B.p1.h], uY: [0, s / B.p1.h] }); kare(); }
  gl.viewport(0, 0, W, H); gl.bindFramebuffer(gl.FRAMEBUFFER, null); ayarla(P.son, { uTex: B.karisim.t, uIs: B.p1.t, uRes: [W, H], uT: t, uIsim: 1.15 }); kare();
};
})();
