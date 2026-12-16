import * as THREE from "three";

const T = THREE;
const V = (x, y, z) => new T.Vector3(x, y, z);
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const lerp = (a, b, t) => a + (b - a) * t;
const rnd = (a = 0, b = 1) => a + Math.random() * (b - a);
const sm = (a, b, x) => {
  const t = clamp((x - a) / (b - a));
  return t * t * (3 - 2 * t);
};

const WS = [
  [1, 0.3, 0.35, 0.2, 0.9],
  [-0.6, 1, 0.6, 0.12, 1.2],
  [0.4, -0.9, 1.1, 0.065, 1.7],
  [0.9, 0.9, 1.9, 0.03, 2.2],
];

function wave(x, z, t) {
  const r = [0, 0, 0];
  for (const [dx, dz, k, a, s] of WS) {
    const ph = (x * dx + z * dz) * k + t * s;
    const c = Math.cos(ph);
    r[0] += a * Math.sin(ph);
    r[1] += a * k * c * dx;
    r[2] += a * k * c * dz;
  }
  return r;
}

export function initOceanScene({
  canvas,
  trackEl,
  markerEl,
  depthEl,
  cueEl,
  onProgress,
}) {
  const R = new T.WebGLRenderer({ canvas, antialias: true });
  R.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.75));

  const S = new T.Scene();
  const cam = new T.PerspectiveCamera(55, 1, 0.1, 1500);
  S.fog = new T.FogExp2(0xb8a08a, 0.004);

  const sunD = V(0.25, 0.11, 0.96).normalize();
  const LAND = V(3.5, 0, 11);

  /* ---------- shared GLSL ---------- */
  const H = "uniform float uT,uDen,uUW;uniform vec3 uSun,uFog;";
  const U = {
    uT: { value: 0 },
    uDen: { value: 0.004 },
    uUW: { value: 0 },
    uSun: { value: sunD },
    uFog: { value: new T.Color(0.72, 0.62, 0.52) },
  };
  const SKY = `vec3 skyC(vec3 d){float h=max(d.y,0.);vec3 c=mix(vec3(1.,.66,.42),vec3(.95,.78,.62),smoothstep(0.,.08,h));
c=mix(c,vec3(.10,.32,.55),smoothstep(.04,.6,h));float s=max(dot(d,uSun),0.);
return c+vec3(1.,.55,.2)*pow(s,8.)*.6+vec3(1.,.85,.6)*pow(s,200.)*3.;}`;
  const WV = `vec3 w1(vec2 p,float t,vec2 d,float k,float a,float s){float ph=dot(p,d)*k+t*s;return vec3(a*sin(ph),a*k*cos(ph)*d.x,a*k*cos(ph)*d.y);}
vec3 wv(vec2 p,float t){return w1(p,t,vec2(1.,.3),.35,.2,.9)+w1(p,t,vec2(-.6,1.),.6,.12,1.2)+w1(p,t,vec2(.4,-.9),1.1,.065,1.7)+w1(p,t,vec2(.9,.9),1.9,.03,2.2);}`;

  const mat = (v, f, extra = {}, o = {}) =>
    new T.ShaderMaterial(
      Object.assign(
        {
          uniforms: Object.assign({}, U, extra),
          vertexShader: H + v,
          fragmentShader: H + f,
        },
        o
      )
    );

  /* ---------- sky ---------- */
  const sky = new T.Mesh(
    new T.SphereGeometry(900, 32, 16),
    mat(
      `varying vec3 vD;void main(){vD=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
      SKY + `varying vec3 vD;void main(){gl_FragColor=vec4(skyC(normalize(vD)),1.);}`,
      {},
      { side: T.BackSide, depthWrite: false }
    )
  );
  sky.renderOrder = -1;
  sky.frustumCulled = false;
  S.add(sky);

  /* ---------- water ---------- */
  const wg = new T.PlaneGeometry(700, 700, 350, 350);
  wg.rotateX(-Math.PI / 2);
  const water = new T.Mesh(
    wg,
    mat(
      WV +
        `varying vec3 vP;void main(){vec4 w=modelMatrix*vec4(position,1.);w.y+=wv(w.xz,uT).x;vP=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}`,
      SKY +
        WV +
        `varying vec3 vP;void main(){
vec3 g=wv(vP.xz,uT);
vec2 m=vec2(sin(vP.x*3.1+uT*1.7)+sin(vP.z*4.3-uT*1.3)+sin((vP.x+vP.z)*7.+uT*2.1),sin(vP.z*3.3+uT*1.5)+sin(vP.x*5.1-uT*1.1)+sin((vP.x-vP.z)*6.+uT*2.));
vec3 n=normalize(vec3(-g.y-m.x*.025,1.,-g.z-m.y*.025));
vec3 v=normalize(vP-cameraPosition);float d=length(vP-cameraPosition);vec3 col;
if(gl_FrontFacing){
 vec3 r=reflect(v,n);r.y=abs(r.y);
 float f=.02+.98*pow(1.-max(dot(n,-v),0.),5.);
 vec3 base=mix(vec3(.01,.13,.2),vec3(.05,.4,.44),smoothstep(-.1,.4,g.x));
 col=mix(base,skyC(r),f);
 col+=smoothstep(.27,.42,g.x+m.x*.015)*vec3(.9,.95,1.)*.45;
 col=mix(col,skyC(normalize(vec3(v.x,0.,v.z))),1.-exp(-d*.0035));
}else{
 vec3 vv=normalize(v-vec3(g.y+m.x*.02,0.,g.z+m.y*.02)*.9);
 float win=smoothstep(.6,.72,vv.y);
 col=mix(uFog*1.2+m.x*.01,skyC(vv)*.85,win*.9);
 col=mix(col,uFog,1.-exp(-d*uDen*.5));
}
gl_FragColor=vec4(col,1.);}`,
      {},
      { side: T.DoubleSide }
    )
  );
  water.frustumCulled = false;
  S.add(water);

  /* ---------- seabed, rocks, rays, particles ---------- */
  const sg = new T.PlaneGeometry(170, 170, 100, 100);
  sg.rotateX(-Math.PI / 2);
  for (let i = 0; i < sg.attributes.position.count; i++) {
    const p = sg.attributes.position;
    p.setY(
      i,
      -16.2 +
        Math.sin(p.getX(i) * 0.25) * 0.5 +
        Math.sin(p.getZ(i) * 0.18 + p.getX(i) * 0.1) * 0.6
    );
  }
  const sea = new T.Mesh(
    sg,
    mat(
      `varying vec3 vP;void main(){vec4 w=modelMatrix*vec4(position,1.);vP=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}`,
      `varying vec3 vP;void main(){vec2 p=vP.xz*.35;float a=sin(p.x*4.+sin(p.y*3.+uT*.7)*1.5),b=sin(p.y*4.+sin(p.x*3.-uT*.6)*1.5);
float c=pow(1.-abs(a*b),6.);vec3 col=vec3(.56,.46,.33)*(.3+.9*c*vec3(.7,1.,1.))*(.9+.1*sin(vP.x*.7)*sin(vP.z*.6));
col=mix(col,uFog,1.-exp(-length(vP-cameraPosition)*uDen));gl_FragColor=vec4(col,1.);}`
    )
  );
  sea.position.set(LAND.x, 0, LAND.z);
  S.add(sea);

  const rockM = new T.MeshPhongMaterial({ color: 0x3a4650, flatShading: true });
  for (let i = 0; i < 16; i++) {
    const r = new T.Mesh(new T.DodecahedronGeometry(rnd(0.8, 2.2), 0), rockM);
    r.scale.y = 0.6;
    r.position.set(LAND.x + rnd(-24, 24), -16.5, LAND.z + rnd(-24, 24));
    r.rotation.set(rnd(0, 3), rnd(0, 3), 0);
    S.add(r);
  }

  const rayM = mat(
    `varying vec2 vU;void main(){vU=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    `varying vec2 vU;void main(){float a=pow(1.-abs(vU.x-.5)*2.,2.)*pow(vU.y,.8)*(.55+.45*sin(uT*.5+vU.x*7.+vU.y*3.))*uUW*.35;gl_FragColor=vec4(vec3(.55,.95,1.)*a,a);}`,
    {},
    { transparent: true, depthWrite: false, blending: T.AdditiveBlending, side: T.DoubleSide }
  );
  for (let i = 0; i < 9; i++) {
    const r = new T.Mesh(new T.PlaneGeometry(rnd(2, 5), 16), rayM);
    r.position.set(LAND.x + rnd(-14, 14), -8.2, LAND.z + rnd(-14, 12));
    r.rotation.set(0, rnd(0, 3), 0.22);
    S.add(r);
  }

  const pp = new Float32Array(900);
  for (let i = 0; i < 900; i += 3) {
    pp[i] = rnd(-24, 24);
    pp[i + 1] = rnd(0, 24);
    pp[i + 2] = rnd(-24, 24);
  }
  const pg = new T.BufferGeometry();
  pg.setAttribute("position", new T.BufferAttribute(pp, 3));
  const snow = new T.Points(
    pg,
    mat(
      `uniform vec3 uC;varying float vF;void main(){vec3 p=position;p.y=mod(p.y-uT*.25,24.)-22.;p.x+=uC.x;p.z+=uC.z;vec4 mv=viewMatrix*vec4(p,1.);gl_PointSize=clamp(120./-mv.z,1.,6.);vF=-mv.z;gl_Position=projectionMatrix*mv;}`,
      `varying float vF;void main(){float a=1.-smoothstep(.1,.5,length(gl_PointCoord-.5));gl_FragColor=vec4(.8,.95,1.,a*.5*uUW*exp(-vF*.04));}`,
      { uC: { value: LAND } },
      { transparent: true, depthWrite: false }
    )
  );
  snow.frustumCulled = false;
  S.add(snow);

  /* ---------- lights ---------- */
  const hemi = new T.HemisphereLight(0xffe2c0, 0x16324a, 0.9);
  const sun = new T.DirectionalLight(0xffd2a0, 1.4);
  const fill = new T.DirectionalLight(0x9ec8ff, 0.5);
  sun.position.copy(sunD).multiplyScalar(100);
  fill.position.set(-30, 40, -60);
  S.add(hemi, sun, fill);

  /* ---------- boat ---------- */
  const boat = new T.Group();
  S.add(boat);
  const sh = new T.Shape();
  sh.moveTo(-3.5, 0.85);
  sh.lineTo(-3.3, 0.15);
  sh.quadraticCurveTo(-2.4, -0.55, -0.8, -0.55);
  sh.quadraticCurveTo(2.2, -0.5, 3.3, 0.4);
  sh.lineTo(3.9, 1.55);
  sh.lineTo(3.1, 0.85);
  sh.lineTo(-3.5, 0.85);
  const hg = new T.ExtrudeGeometry(sh, {
    depth: 1.8,
    bevelEnabled: true,
    bevelThickness: 0.05,
    bevelSize: 0.05,
    bevelSegments: 1,
  });
  {
    const P = hg.attributes.position;
    for (let i = 0; i < P.count; i++) {
      const x = P.getX(i);
      const y = P.getY(i);
      P.setZ(
        i,
        (P.getZ(i) - 0.9) *
          (0.5 + 0.5 * sm(-0.55, 0.7, y)) *
          (1 - 0.9 * sm(1.6, 3.9, x)) *
          (1 - 0.3 * sm(-2.8, -3.6, x))
      );
    }
    hg.computeVertexNormals();
    const N = hg.attributes.normal;
    const C = new Float32Array(P.count * 3);
    for (let i = 0; i < P.count; i++) {
      const y = P.getY(i);
      const c =
        N.getY(i) > 0.8
          ? [0.42, 0.3, 0.19]
          : y > 0.55
            ? [0.93, 0.9, 0.82]
            : y > 0.28
              ? [0.72, 0.16, 0.13]
              : [0.08, 0.32, 0.52];
      C.set(c, i * 3);
    }
    hg.setAttribute("color", new T.BufferAttribute(C, 3));
  }
  boat.add(new T.Mesh(hg, new T.MeshPhongMaterial({ vertexColors: true, shininess: 35 })));

  const box = (w, h, d, c, x, y, z, p = boat) => {
    const m = new T.Mesh(new T.BoxGeometry(w, h, d), new T.MeshPhongMaterial({ color: c }));
    m.position.set(x, y, z);
    p.add(m);
    return m;
  };
  box(5, 0.12, 0.1, 0xf1ece0, -0.7, 0.92, 0.88);
  box(5, 0.12, 0.1, 0xf1ece0, -0.7, 0.92, -0.88);
  box(1.3, 1.1, 1.3, 0xefe9da, -2.2, 1.4, 0);
  box(1.5, 0.08, 1.5, 0x1f4a6b, -2.2, 1.98, 0);
  box(1.32, 0.35, 1.0, 0x10222f, -2.2, 1.6, 0);
  box(0.35, 0.7, 0.3, 0x222222, -3.65, 0.9, 0);
  box(0.7, 0.35, 0.5, 0x2f6fa3, -0.2, 1.0, -0.5);
  box(0.7, 0.35, 0.5, 0x3b82b8, -0.2, 1.35, -0.5);

  const mast = new T.Mesh(
    new T.CylinderGeometry(0.04, 0.06, 3.4, 8),
    new T.MeshPhongMaterial({ color: 0x6b4a2f })
  );
  mast.position.set(2.1, 2.5, 0);
  boat.add(mast);
  const lamp = new T.Mesh(new T.SphereGeometry(0.1, 10, 8), new T.MeshBasicMaterial({ color: 0xffd27a }));
  lamp.position.set(2.1, 4.2, 0);
  boat.add(lamp);
  const buoy = new T.Mesh(new T.SphereGeometry(0.2, 12, 10), new T.MeshPhongMaterial({ color: 0xfb6a22 }));
  buoy.position.set(0.7, 1, -0.6);
  boat.add(buoy);

  /* ---------- fisherman ---------- */
  const fm = new T.Group();
  fm.position.set(1.0, 0.82, 0.45);
  boat.add(fm);
  const cyl = (a, b, h, c, x, y, z, p = fm) => {
    const m = new T.Mesh(new T.CylinderGeometry(a, b, h, 10), new T.MeshPhongMaterial({ color: c }));
    m.position.set(x, y, z);
    p.add(m);
    return m;
  };
  const skin = 0x8c5a3a;
  cyl(0.2, 0.26, 0.75, 0xe4dcc4, 0, 0.4, 0);
  cyl(0.19, 0.22, 0.62, 0x3d6b8c, 0, 1.08, 0);
  cyl(0.06, 0.07, 0.1, skin, 0, 1.45, 0);
  const head = new T.Mesh(new T.SphereGeometry(0.16, 14, 10), new T.MeshPhongMaterial({ color: skin }));
  head.position.y = 1.6;
  fm.add(head);
  const cap = new T.Mesh(
    new T.SphereGeometry(0.175, 14, 8, 0, 6.3, 0, 1.3),
    new T.MeshPhongMaterial({ color: 0xf2efe6 })
  );
  cap.position.y = 1.63;
  fm.add(cap);

  function arm(x) {
    const g = new T.Group();
    g.position.set(x, 1.35, 0);
    fm.add(g);
    cyl(0.06, 0.05, 0.32, 0x3d6b8c, 0, -0.16, 0, g);
    const e = new T.Group();
    e.position.y = -0.32;
    e.rotation.x = -0.5;
    g.add(e);
    cyl(0.05, 0.04, 0.3, skin, 0, -0.15, 0, e);
    const h = new T.Object3D();
    h.position.y = -0.32;
    e.add(h);
    return { g, e, h };
  }
  const aR = arm(0.27);
  const aL = arm(-0.27);

  /* ---------- net ---------- */
  const NR = 22;
  const NT = 44;
  const np = new Float32Array((NR + 1) * (NT + 1) * 3);
  const nuv = new Float32Array((NR + 1) * (NT + 1) * 2);
  const ni = [];
  for (let i = 0; i <= NR; i++) {
    for (let j = 0; j <= NT; j++) {
      const k = i * (NT + 1) + j;
      nuv[k * 2] = i / NR;
      nuv[k * 2 + 1] = j / NT;
      if (i < NR && j < NT) {
        const a = k;
        const c = k + NT + 1;
        ni.push(a, c, a + 1, a + 1, c, c + 1);
      }
    }
  }
  const ng = new T.BufferGeometry();
  ng.setAttribute("position", new T.BufferAttribute(np, 3));
  ng.setAttribute("uv", new T.BufferAttribute(nuv, 2));
  ng.setIndex(ni);
  const net = new T.Mesh(
    ng,
    mat(
      `varying vec2 vU;varying vec3 vW;void main(){vU=uv;vec4 w=modelMatrix*vec4(position,1.);vW=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}`,
      `varying vec2 vU;varying vec3 vW;void main(){float du=abs(fract(vU.x*22.+.5)-.5),dv=abs(fract(vU.y*44.+.5)-.5);
float a=1.-smoothstep(.05,.11,min(du,dv));float rim=step(.965,vU.x);a=max(a,rim);if(a<.05)discard;
vec3 c=mix(vec3(.92,.9,.78),vec3(.22,.22,.25),rim);c*=mix(vec3(1.),vec3(.7,.95,1.1),uUW);
c=mix(c,uFog,1.-exp(-length(vW-cameraPosition)*uDen));gl_FragColor=vec4(c,a*.92);}`,
      {},
      { transparent: true, depthWrite: false, side: T.DoubleSide }
    )
  );
  net.frustumCulled = false;
  S.add(net);

  let T_ = 0;
  function setNet(C, L, ph, wob) {
    const Rs = L / ph;
    for (let i = 0; i <= NR; i++) {
      for (let j = 0; j <= NT; j++) {
        const k = (i * (NT + 1) + j) * 3;
        const u = i / NR;
        const a = (j / NT) * 6.2832;
        const f = u * ph;
        np[k] = C.x + Rs * Math.sin(f) * Math.cos(a);
        np[k + 1] =
          C.y - Rs * (1 - Math.cos(f)) + Math.sin(a * 5 + T_ * 3 + u * 4) * 0.09 * u * wob;
        np[k + 2] = C.z + Rs * Math.sin(f) * Math.sin(a);
      }
    }
    ng.attributes.position.needsUpdate = true;
  }

  const ropeG = new T.BufferGeometry();
  ropeG.setAttribute("position", new T.BufferAttribute(new Float32Array(6), 3));
  const rope = new T.Line(ropeG, new T.LineBasicMaterial({ color: 0x8a6a45 }));
  rope.frustumCulled = false;
  S.add(rope);

  const ring = new T.Mesh(
    new T.RingGeometry(0.9, 1, 48).rotateX(-Math.PI / 2),
    new T.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0, depthWrite: false })
  );
  ring.position.set(LAND.x, 0.1, LAND.z);
  S.add(ring);

  /* ---------- fish school (GPU) ---------- */
  const sf = new T.SphereGeometry(0.5, 14, 9);
  {
    const P = sf.attributes.position;
    for (let i = 0; i < P.count; i++) {
      const s = lerp(0.16, 1, sm(-0.5, 0.1, P.getX(i)));
      P.setY(i, P.getY(i) * 0.4 * s);
      P.setZ(i, P.getZ(i) * 0.22 * s);
    }
  }
  const pos = Array.from(sf.attributes.position.array);
  const idx = Array.from(sf.index.array);
  const n0 = pos.length / 3;
  pos.push(-0.42, 0, 0, -0.78, 0.26, 0, -0.7, 0, 0, -0.78, -0.26, 0, 0.12, 0.19, 0, -0.18, 0.19, 0, -0.12, 0.36, 0);
  idx.push(n0, n0 + 1, n0 + 2, n0, n0 + 2, n0 + 3, n0 + 4, n0 + 5, n0 + 6);

  const fb = new T.BufferGeometry();
  fb.setAttribute("position", new T.BufferAttribute(new Float32Array(pos), 3));
  fb.setIndex(idx);
  fb.computeVertexNormals();

  const SCH = [
    [-2, -6, 9, 0.6, 0.75, 0.85, 0.55, 0.55, 110, 5],
    [9, -9, 14, 0.95, 0.72, 0.2, 0.8, 0.4, 60, 6],
    [3, -12, 5, 0.85, 0.28, 0.22, 1, 0.35, 50, 4.5],
    [-6, -8, 18, 0.16, 0.26, 0.4, 1.5, 0.3, 40, 8],
  ];
  const NF = 260;
  const fg = new T.InstancedBufferGeometry().copy(fb);
  fg.instanceCount = NF;
  const aS = new Float32Array(NF * 4);
  const aO = new Float32Array(NF * 4);
  const aC = new Float32Array(NF * 3);
  let fi = 0;
  for (const [cx, cy, cz, r, g, b, sz, sp, cnt, Rr] of SCH) {
    const ph = rnd(0, 6.28);
    for (let i = 0; i < cnt; i++, fi++) {
      aS.set([ph + rnd(0, 0.7), sp * rnd(0.9, 1.1), Rr * rnd(0.9, 1.1), Math.random()], fi * 4);
      aO.set(
        [cx + LAND.x * 0.3 + rnd(-1.5, 1.5), cy + rnd(-1, 1), cz + rnd(-1.5, 1.5), sz * rnd(0.85, 1.15)],
        fi * 4
      );
      aC.set([r, g, b], fi * 3);
    }
  }
  fg.setAttribute("aS", new T.InstancedBufferAttribute(aS, 4));
  fg.setAttribute("aO", new T.InstancedBufferAttribute(aO, 4));
  fg.setAttribute("aC", new T.InstancedBufferAttribute(aC, 3));

  const fishX = { uCatch: { value: 0 }, uNet: { value: V(0, 0, 0) } };
  const fish = new T.Mesh(
    fg,
    mat(
      `attribute vec4 aS,aO;attribute vec3 aC;uniform float uCatch;uniform vec3 uNet;varying vec3 vC,vL,vN;varying float vF;
void main(){float t=uT*aS.y+aS.x,R=aS.z;
vec3 pp=aO.xyz+vec3(cos(t)*R,sin(t*.7+aS.x)*1.6,sin(t)*R*.7);vec3 tg=vec3(-sin(t)*R,1.12*cos(t*.7+aS.x),cos(t)*R*.7);
float k=step(aS.w,.62)*clamp((uCatch-aS.w*.8)/.25,0.,1.);k=k*k*(3.-2.*k);
float u=uT*2.+aS.x*5.;vec3 sp=uNet+vec3(cos(u),sin(u*1.3),sin(u*.9+1.))*(.45+.3*sin(aS.x*7.));
vec3 st=vec3(-sin(u),1.3*cos(u*1.3),.9*cos(u*.9+1.));
pp=mix(pp,sp,k);tg=mix(normalize(tg),normalize(st),k);
vec3 f=normalize(tg),z=normalize(cross(f,vec3(0.,1.,0.))),y=cross(z,f);
float tail=1.-smoothstep(-.8,.1,position.x);
vec3 l=position*aO.w*(1.-.45*k);l.z+=sin(uT*(9.+7.*k)+position.x*5.+aS.x*9.)*.15*tail*aO.w;
vec3 w=pp+f*l.x+y*l.y+z*l.z;vN=f*normal.x+y*normal.y+z*normal.z;vL=position;vC=aC;
vec4 mv=viewMatrix*vec4(w,1.);vF=length(mv.xyz);gl_Position=projectionMatrix*mv;}`,
      `varying vec3 vC,vL,vN;varying float vF;void main(){
vec3 n=normalize(gl_FrontFacing?vN:-vN);
vec3 col=vC*(.7+.45*smoothstep(.15,-.15,vL.y));col=mix(col,vec3(.92,.95,.97),smoothstep(.0,-.14,vL.y)*.85);
if(vL.x<-.4)col=vC*.8;
col+=.2*pow(1.-abs(n.z),3.)*vec3(.5,.8,1.);
if(length(vec3(vL.x-.33,vL.y,abs(vL.z)-.08))<.035)col=vec3(.02);
col*=(.4+.6*(n.y*.5+.5));col*=mix(vec3(1.),vec3(.7,.95,1.1),uUW);
gl_FragColor=vec4(mix(col,uFog,1.-exp(-vF*uDen)),1.);}`,
      fishX,
      { side: T.DoubleSide }
    )
  );
  fish.frustumCulled = false;
  S.add(fish);

  /* ---------- squid ---------- */
  const Mp = (c, e = 0, o = {}) =>
    new T.MeshPhongMaterial(Object.assign({ color: c, emissive: e, shininess: 70 }, o));

  function makeSquid() {
    const g = new T.Group();
    const b = new T.Group();
    b.rotation.z = -Math.PI / 2;
    g.add(b);
    const mm = Mp(0xe2a898, 0x3a1410, { side: T.DoubleSide });
    const mantle = new T.Mesh(
      new T.LatheGeometry(
        [
          [0, 1.12],
          [0.07, 1.05],
          [0.15, 0.85],
          [0.2, 0.5],
          [0.215, 0.15],
          [0.19, -0.05],
          [0.14, -0.12],
        ].map((a) => new T.Vector2(a[0], a[1])),
        18
      ),
      mm
    );
    b.add(mantle);
    const fs = new T.Shape();
    fs.moveTo(-0.5, 0.78);
    fs.lineTo(0, 0.5);
    fs.lineTo(0.5, 0.78);
    fs.lineTo(0, 1.0);
    const fg2 = new T.ShapeGeometry(fs);
    fg2.rotateY(Math.PI / 2);
    b.add(
      new T.Mesh(
        fg2,
        Mp(0xd99a8a, 0x2a0c08, { side: T.DoubleSide, transparent: true, opacity: 0.85 })
      )
    );
    const hd = new T.Mesh(new T.SphereGeometry(0.17, 12, 8), mm);
    hd.position.y = -0.2;
    b.add(hd);
    for (const s of [-1, 1]) {
      const e = new T.Mesh(new T.SphereGeometry(0.05, 8, 6), Mp(0x111111, 0, { shininess: 120 }));
      e.position.set(0, -0.2, s * 0.15);
      b.add(e);
    }
    const arms = [];
    for (let i = 0; i < 10; i++) {
      const th = (i / 10) * 6.283;
      const n = i >= 8 ? 7 : 5;
      let par = new T.Group();
      par.position.set(Math.cos(th) * 0.1, -0.2, Math.sin(th) * 0.1);
      par.rotation.set(-Math.sin(th) * 0.3, 0, Math.cos(th) * 0.3);
      b.add(par);
      const segs = [];
      for (let k = 0; k < n; k++) {
        const sg2 = new T.Group();
        sg2.position.y = k ? -0.3 : 0;
        const c = new T.Mesh(
          new T.CylinderGeometry(0.035 - k * 0.004, 0.03 - k * 0.004, 0.3, 6),
          mm
        );
        c.position.y = -0.15;
        sg2.add(c);
        par.add(sg2);
        par = sg2;
        segs.push(sg2);
      }
      arms.push(segs);
    }
    g.scale.setScalar(1.3);
    g.userData = { mantle, arms };
    return g;
  }

  const SQ = [0, 1, 2].map((i) => {
    const g = makeSquid();
    S.add(g);
    return {
      g,
      cx: LAND.x + rnd(-5, 5),
      cy: -7 - i * 2,
      cz: LAND.z + rnd(-5, 6),
      R: 4 + i,
      ph: i * 2.1,
      caught: i < 2,
    };
  });

  /* ---------- prawns ---------- */
  function makePrawn() {
    const g = new T.Group();
    const m = Mp(0xcf8f7c, 0x2a0f08, { shininess: 40 });
    const b = new T.Mesh(new T.TorusGeometry(0.14, 0.045, 6, 12, 3.6), m);
    b.rotation.z = Math.PI / 2 - 1.8;
    g.add(b);
    const t = new T.Mesh(new T.ConeGeometry(0.07, 0.14, 6), m);
    t.position.set(-0.15, -0.06, 0);
    t.rotation.z = 1.2;
    g.add(t);
    for (const s of [-1, 1]) {
      const a = new T.Mesh(new T.CylinderGeometry(0.004, 0.004, 0.5, 4), m);
      a.position.set(0.38, 0.12, s * 0.04);
      a.rotation.z = Math.PI / 2 - 0.35;
      g.add(a);
    }
    g.scale.setScalar(1.7);
    return g;
  }

  const PR = [];
  for (let i = 0; i < 26; i++) {
    const g = makePrawn();
    S.add(g);
    PR.push({
      g,
      x: LAND.x + rnd(-8, 8),
      z: LAND.z + rnd(-8, 8),
      ph: rnd(0, 6.3),
      caught: i % 2 === 0,
      i,
    });
  }

  /* ---------- birds ---------- */
  const BD = [];
  for (let i = 0; i < 4; i++) {
    const g = new T.Group();
    const bm = new T.MeshBasicMaterial({ color: 0xfff6ea, side: T.DoubleSide });
    const w = [];
    for (const s of [-1, 1]) {
      const p = new T.Group();
      const m = new T.Mesh(new T.PlaneGeometry(0.9, 0.3).translate(s * 0.45, 0, 0), bm);
      p.add(m);
      g.add(p);
      w.push(p);
    }
    S.add(g);
    BD.push({ g, w, ph: i * 1.7, r: 18 + i * 5 });
  }

  /* ---------- net timeline ---------- */
  const HP = V();
  const BAG = V();
  const END = V();

  function netState(p) {
    const C = V(0, 0, 0);
    let L = 0.45;
    let ph = 0.06;
    let wob = 0.4;
    if (p < 0.24) {
      C.copy(HP);
    } else if (p < 0.37) {
      const s = (p - 0.24) / 0.13;
      C.lerpVectors(HP, LAND, s);
      C.y += Math.sin(Math.PI * s) * 3.2;
      L = lerp(0.45, 5.2, sm(0, 0.7, s));
      ph = 0.06 + 0.25 * sm(0, 1, s);
      wob = 1.2;
    } else if (p < 0.62) {
      const e = sm(0, 1, (p - 0.37) / 0.25);
      C.set(LAND.x + Math.sin(e * 3) * 0.8, lerp(0, -12.5, e), LAND.z);
      L = 5.2;
      ph = 0.31 + 1.0 * e;
      wob = 1;
    } else if (p < 0.74) {
      const c = sm(0, 1, (p - 0.62) / 0.12);
      C.set(LAND.x, -12.5, LAND.z);
      L = 5.2;
      ph = 1.31 + 1.7 * c;
      wob = 0.6;
    } else {
      const h = sm(0, 1, (p - 0.74) / 0.18);
      L = 5.2;
      ph = 3.01;
      wob = 0.5;
      C.set(
        lerp(LAND.x, END.x, h),
        lerp(-12.5, END.y, h) + Math.sin(Math.PI * h) * 1.5,
        lerp(LAND.z, END.z, h)
      );
    }
    return { C, L, ph, wob };
  }

  /* ---------- camera ---------- */
  const AP = new T.CatmullRomCurve3([
    V(-11, 1.6, -13),
    V(-7, 2.2, -8.5),
    V(-3, 3, -5.6),
    V(-0.4, 3.5, -4.6),
  ]);
  const AT = new T.CatmullRomCurve3([
    V(0.5, 2, 0),
    V(1, 1.9, 0.4),
    V(1.1, 1.9, 1),
    V(1.2, 1.9, 2),
  ]);
  const FP = V(9.5, 2.8, -7.5);
  const FT = V(0, 2.2, 1.2);
  const camT = V();
  let started = false;

  function camera(p, ns) {
    const a = AP.getPoint(clamp(p / 0.3));
    const at = AT.getPoint(clamp(p / 0.3));
    const ang = -0.5 + clamp(p - 0.3, 0, 1) * 3.2;
    const B = V(ns.C.x + 7 * Math.sin(ang), ns.C.y + 1.5, ns.C.z - 7 * Math.cos(ang));
    const Bt = ns.C.clone();
    Bt.y -= 1.4;
    a.lerp(B, sm(0.22, 0.31, p));
    at.lerp(Bt, sm(0.2, 0.3, p));
    const f = sm(0.88, 0.99, p);
    a.lerp(FP, f);
    at.lerp(FT, f);
    if (!window.matchMedia("(prefers-reduced-motion:reduce)").matches) {
      a.y += Math.sin(T_ * 0.6) * 0.1 * (1 - sm(0, 0.2, p));
    }
    if (!started) {
      cam.position.copy(a);
      camT.copy(at);
      started = true;
    }
    cam.position.lerp(a, 0.12);
    camT.lerp(at, 0.12);
    cam.lookAt(camT);
  }

  /* ---------- loop ---------- */
  const cSky = new T.Color(0.72, 0.62, 0.52);
  const cA = new T.Color(0.02, 0.27, 0.4);
  const cB = new T.Color(0, 0.09, 0.18);
  const cT = new T.Color();
  const hA = new T.Color(0xffe2c0);
  const hB = new T.Color(0x3a88a8);

  let tgt = 0;
  let sp = 0;
  let rafId = 0;

  const onScroll = () => {
    const maxScroll = trackEl
      ? Math.max(1, trackEl.offsetHeight - window.innerHeight)
      : Math.max(1, document.body.scrollHeight - window.innerHeight);
    tgt = clamp(window.scrollY / maxScroll);
  };
  window.addEventListener("scroll", onScroll, { passive: true });
  onScroll();

  const resize = () => {
    R.setSize(window.innerWidth, window.innerHeight, false);
    cam.aspect = window.innerWidth / window.innerHeight;
    cam.fov = cam.aspect < 1 ? 72 : 55;
    cam.updateProjectionMatrix();
  };
  window.addEventListener("resize", resize);
  resize();

  const clock = new T.Clock();

  function frame() {
    T_ = clock.getElapsedTime();
    U.uT.value = T_;
    sp += (tgt - sp) * 0.07;
    const p = sp;

    /* boat */
    const w = wave(0, 0, T_);
    boat.position.y = w[0] + 0.1;
    boat.rotation.z = Math.atan(w[1]) * 1.2;
    boat.rotation.x = -Math.atan(w[2]) * 1.2;

    /* fisherman arm */
    let th;
    if (p < 0.17) th = -0.7 + Math.sin(T_ * 1.2) * 0.04;
    else if (p < 0.24) th = lerp(-0.7, 1.1, sm(0.17, 0.24, p));
    else if (p < 0.27) th = lerp(1.1, -2, sm(0.24, 0.27, p));
    else if (p < 0.4) th = lerp(-2, -0.4, sm(0.27, 0.4, p));
    else if (p < 0.74) th = -0.4 + Math.sin(T_ * 0.8) * 0.05;
    else th = -0.4 - 0.5 * Math.abs(Math.sin(T_ * 2.6)) * sm(0.74, 0.78, p);

    aR.g.rotation.x = th;
    aL.g.rotation.x = p < 0.24 ? -0.7 : -0.5;
    aR.e.rotation.x = -0.5 - (p > 0.24 && p < 0.3 ? 0.3 : 0);
    fm.rotation.y = -0.12 * sm(0.17, 0.24, p) + 0.12 * sm(0.24, 0.28, p);
    boat.updateMatrixWorld(true);
    aR.h.getWorldPosition(HP);
    END.set(boat.position.x + 1.4, 3.3, boat.position.z + 1.9);

    /* net */
    const ns = netState(p);
    setNet(ns.C, ns.L, ns.ph, ns.wob);
    const Rs = ns.L / ns.ph;
    BAG.copy(ns.C);
    BAG.y -= Rs;
    const catchV = sm(0, 1, (p - 0.6) / 0.14);
    fishX.uCatch.value = catchV;
    fishX.uNet.value.copy(BAG);
    const rp = ropeG.attributes.position;
    rp.setXYZ(0, HP.x, HP.y, HP.z);
    rp.setXYZ(1, ns.C.x, ns.C.y, ns.C.z);
    rp.needsUpdate = true;

    /* splash ring */
    const rs = sm(0.35, 0.5, p);
    ring.scale.setScalar(1 + rs * 7);
    ring.material.opacity = p > 0.35 && p < 0.5 ? 0.55 * (1 - rs) : 0;

    /* camera */
    camera(p, ns);

    /* underwater blend */
    const wy = wave(cam.position.x, cam.position.z, T_)[0];
    const uw = sm(0.3, -0.6, cam.position.y - wy);
    U.uUW.value = uw;
    cT.copy(cA).lerp(cB, clamp(-cam.position.y / 18));
    U.uFog.value.copy(cSky).lerp(cT, uw);
    U.uDen.value = lerp(0.004, 0.05, uw);
    S.fog.color.copy(U.uFog.value);
    S.fog.density = U.uDen.value;
    R.setClearColor(U.uFog.value);
    sky.visible = uw < 0.5;
    sky.position.copy(cam.position);
    water.position.set(Math.round(cam.position.x / 2) * 2, 0, Math.round(cam.position.z / 2) * 2);

    const dk = clamp(1 + cam.position.y / 30, 0.35, 1);
    hemi.color.copy(hA).lerp(hB, uw);
    hemi.intensity = lerp(0.9, 0.8 * dk, uw);
    sun.intensity = lerp(1.4, 1.1 * dk, uw);
    fill.intensity = lerp(0.5, 0.3, uw);

    /* squid */
    SQ.forEach((q, i) => {
      const t = T_ * 0.35 + q.ph;
      const x = q.cx + Math.cos(t) * q.R;
      const y = q.cy + Math.sin(t * 0.8) * 1.2;
      const z = q.cz + Math.sin(t) * q.R * 0.8;
      const k = q.caught ? sm(0.15 + i * 0.12, 0.6 + i * 0.12, catchV) : 0;
      const u = T_ * 1.6 + i * 2;
      q.g.position.set(
        lerp(x, BAG.x + Math.cos(u) * 0.6, k),
        lerp(y, BAG.y + Math.sin(u * 1.3) * 0.5, k),
        lerp(z, BAG.z + Math.sin(u * 0.9) * 0.6, k)
      );
      q.g.rotation.set(
        0,
        Math.atan2(-Math.cos(t) * q.R * 0.8, -Math.sin(t) * q.R) * (1 - k) + k * u,
        k * Math.sin(u) * 1.1
      );
      const pulse = Math.sin(T_ * 2.4 + i) * 0.5 + 0.5;
      const d = q.g.userData;
      d.mantle.scale.set(1 + 0.15 * pulse, 1, 1 + 0.15 * pulse);
      d.arms.forEach((segs, a) =>
        segs.forEach((s, j) => {
          s.rotation.x = Math.sin(T_ * 2.2 - j * 0.7 + a * 1.3) * 0.22;
          s.rotation.z = Math.cos(T_ * 1.7 - j * 0.7 + a * 1.7) * 0.22;
        })
      );
    });

    /* prawns */
    PR.forEach((q) => {
      const t = T_ * 0.4 + q.ph;
      const hop = Math.abs(Math.sin(T_ * 1.5 + q.ph)) * (q.i % 3 ? 0.1 : 0.5);
      const k = q.caught ? sm(0.1 + (q.i / 26) * 0.5, 0.75, catchV) : 0;
      const u = T_ * 2 + q.ph;
      const x = q.x + Math.cos(t) * 1.5;
      const y = -15.4 + hop;
      const z = q.z + Math.sin(t) * 1.5;
      q.g.position.set(
        lerp(x, BAG.x + Math.cos(u) * 0.5, k),
        lerp(y, BAG.y + Math.sin(u * 1.2) * 0.4, k),
        lerp(z, BAG.z + Math.sin(u * 0.8) * 0.5, k)
      );
      q.g.rotation.set(
        0,
        Math.atan2(-Math.cos(t), -Math.sin(t)) * (1 - k) + k * u,
        k * Math.sin(u) * 0.9
      );
    });

    /* birds */
    BD.forEach((b) => {
      const t = T_ * 0.15 + b.ph;
      b.g.position.set(
        Math.cos(t) * b.r + LAND.x,
        16 + Math.sin(t * 2) * 1.5 + b.ph,
        Math.sin(t) * b.r + 30
      );
      b.g.rotation.y = -t;
      const f = Math.sin(T_ * 5 + b.ph) * 0.5;
      b.w[0].rotation.z = f;
      b.w[1].rotation.z = -f;
      b.g.visible = uw < 0.5;
    });

    /* UI */
    if (onProgress) onProgress(p);
    if (cueEl) cueEl.style.opacity = p < 0.03 ? "0.85" : "0";
    const depth = Math.max(0, -cam.position.y);
    if (markerEl) markerEl.style.top = `calc(${clamp(depth / 14) * 100}% - 6px)`;
    if (depthEl) depthEl.textContent = depth < 0.6 ? "Surface" : `${depth.toFixed(0)} m deep`;

    R.render(S, cam);
    rafId = window.requestAnimationFrame(frame);
  }

  rafId = window.requestAnimationFrame(frame);

  return () => {
    window.cancelAnimationFrame(rafId);
    window.removeEventListener("scroll", onScroll);
    window.removeEventListener("resize", resize);
    R.dispose();
  };
}
