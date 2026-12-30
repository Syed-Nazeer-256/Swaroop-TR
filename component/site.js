// Story: a flower heart -> a flower garden (pre-rendered film) -> butterflies spin into a vortex and paint her
// portrait from the feet up; ten seconds later the portrait breaks back into butterflies. Everything moves on the GPU, so it stays smooth.
import * as THREE from './three.module.min.js';

const PW = 1282, PH = 2060;                                  // size of the photo (cropped above the ragged hem)
const FIG = { mid: 641, width: 919, height: 1750 };          // where she stands inside it
const T = { gather: 13.8, paint: 18.2, paintEnd: 21.4, burst: 21.4, leave: 31.4, filmEnd: 17.5 };     // leave = picture complete + 10 s
const SWEEP = 2.8;                                           // seconds for the picture to break apart, head to feet
const phone = Math.min(innerWidth, innerHeight) < 700;
// wings stay for the whole story; `extra` ones join only for the opening, over the gardens
const COUNT = phone ? { dust: 6000, wings: 34, extra: 56 } : { dust: 14000, wings: 70, extra: 130 };

const TAU = Math.PI * 2;
const clamp = (x) => Math.min(1, Math.max(0, x));
const ss = (a, b, x) => { const k = clamp((x - a) / (b - a)); return k * k * (3 - 2 * k); };
const rnd = (a = 0, b = 1) => a + Math.random() * (b - a);

const film = document.getElementById('film');
const renderer = new THREE.WebGLRenderer({ canvas: document.getElementById('gl'), alpha: true, antialias: false, premultipliedAlpha: true, powerPreference: 'high-performance' });
let ratio = Math.min(devicePixelRatio || 1, phone ? 1.75 : 1.5);
const scene = new THREE.Scene(), camera = new THREE.OrthographicCamera(-1, 1, 1, -1, -2000, 2000);

const U = { uTime: { value: 0 }, uClock: { value: 0 }, uSize: { value: new THREE.Vector2(1, 1) }, uScale: { value: 1 }, uUnit: { value: 1 }, uRatio: { value: ratio } };
const blend = { transparent: true, depthWrite: false, depthTest: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor };
function material(uniforms, vertexShader, fragmentShader) {
  return new THREE.ShaderMaterial({ uniforms: { ...U, ...uniforms }, vertexShader: HEAD + vertexShader, fragmentShader, ...blend });
}
const HEAD = `uniform float uTime, uClock, uScale, uUnit, uRatio; uniform vec2 uSize;
  // photo pixel -> screen: she is centred, standing on the bottom edge
  vec2 onScreen(vec2 p){ return vec2((p.x - ${FIG.mid.toFixed(1)}) * uScale, -uSize.y * .5 + (${PH.toFixed(1)} - p.y) * uScale); }
`;
function add(object, order) { object.frustumCulled = false; object.renderOrder = order; scene.add(object); return object; }

// ---------------------------------------------------------------- textures painted once
function paint(w, h, draw) { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d')); const t = new THREE.CanvasTexture(c); t.anisotropy = 4; return t; }
function wingPath(x) {
  const fore = new Path2D(); fore.moveTo(4, -8); fore.bezierCurveTo(30, -112, 150, -238, 226, -196); fore.bezierCurveTo(252, -150, 196, -62, 150, -30); fore.bezierCurveTo(104, -2, 40, 2, 4, 0);
  const hind = new Path2D(); hind.moveTo(4, 2); hind.bezierCurveTo(66, -10, 176, 6, 178, 74); hind.bezierCurveTo(176, 128, 128, 148, 106, 186); hind.bezierCurveTo(96, 150, 62, 146, 40, 118); hind.bezierCurveTo(14, 86, 6, 40, 4, 8);
  return [hind, fore];
}
const COLOURS = [['#0b2cff', '#19b9ff', '#c9fbff'], ['#ff7a00', '#ffc31f', '#fff6c4'], ['#6a12e0', '#b85cff', '#f6dcff'], ['#e0006a', '#ff4fae', '#ffe0f2'], ['#7f9ce8', '#cfe0ff', '#ffffff']];
function glowingWing(x, [deep, mid, hot]) {
  for (const path of wingPath(x)) {
    x.save(); x.shadowColor = mid; x.shadowBlur = 30; x.strokeStyle = mid; x.lineWidth = 8; x.stroke(path); x.stroke(path); x.restore();
    const g = x.createRadialGradient(4, 0, 4, 40, 0, 230);
    g.addColorStop(0, hot); g.addColorStop(.22, mid); g.addColorStop(.6, deep); g.addColorStop(.88, mid); g.addColorStop(1, hot);
    x.save(); x.globalAlpha = .86; x.fillStyle = g; x.fill(path); x.clip(path); x.globalCompositeOperation = 'lighter'; x.strokeStyle = hot;
    for (let k = 0; k < 11; k++) { const a = -1.3 + k * .25; x.globalAlpha = .5; x.lineWidth = 2.6; x.beginPath(); x.moveTo(6, 0); x.quadraticCurveTo(Math.cos(a) * 100, Math.sin(a) * 50, Math.cos(a) * 230, Math.sin(a) * 200); x.stroke(); }
    x.fillStyle = hot; for (let i = 0; i < 220; i++) { x.globalAlpha = rnd(0, .5); x.beginPath(); x.arc(rnd(0, 230), rnd(-200, 180), rnd(.6, 2.2), 0, TAU); x.fill(); }
    x.restore();
    x.save(); x.shadowColor = hot; x.shadowBlur = 10; x.strokeStyle = hot; x.lineWidth = 3.4; x.stroke(path); x.restore();
  }
  x.fillStyle = '#fff'; for (const [px, py, r] of [[214, -180, 5], [220, -156, 4], [204, -124, 4.5], [164, 62, 4.5], [160, 92, 4]]) { x.beginPath(); x.arc(px, py, r, 0, TAU); x.fill(); }
  x.strokeStyle = hot; x.lineWidth = 3; x.beginPath(); x.moveTo(2, -44); x.quadraticCurveTo(14, -130, 46, -176); x.stroke();
  x.beginPath(); x.ellipse(0, 14, 9, 62, 0, 0, TAU); x.fill();
}
const wingTex = paint(1600, 512, (x) => COLOURS.forEach((c, i) => { x.save(); x.beginPath(); x.rect(i * 320, 0, 320, 512); x.clip(); x.translate(i * 320 + 30, 256); glowingWing(x, c); x.restore(); }));
const tinyTex = paint(96, 96, (x) => {                       // a small white butterfly, tinted per particle
  x.translate(48, 48); x.shadowColor = '#fff'; x.shadowBlur = 9; x.fillStyle = 'rgba(255,255,255,.92)';
  for (const s of [1, -1]) { x.save(); x.scale(s * .17, .17); for (const p of wingPath(x)) x.fill(p); x.restore(); }
});

// ---------------------------------------------------------------- the photo, revealed from the feet up
const image = await new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = no; i.src = 'person.webp'; });
const photoTex = new THREE.Texture(image); photoTex.needsUpdate = true; photoTex.anisotropy = 8;
const photo = add(new THREE.Mesh(new THREE.PlaneGeometry(1, 1), material({ uMap: { value: photoTex } }, `
  varying vec2 vUv;
  void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(onScreen(vec2(uv.x * ${PW}., (1. - uv.y) * ${PH}.)), 0., 1.); }`, `
  uniform sampler2D uMap; uniform float uTime, uClock; varying vec2 vUv;
  void main(){
    vec4 c = texture2D(uMap, vUv);
    float front = (uTime - ${T.paint}) / ${(T.paintEnd - T.paint).toFixed(2)};     // 0 at her feet, 1 above her head
    float edge = front * 1.08 - .04 - vUv.y + sin(vUv.x * 38. + uClock * 5.) * .006;
    float shown = smoothstep(0., .025, edge);
    float glow = exp(-abs(edge) * 45.) * step(0., front) * (1. - step(1., front));
    // ten seconds later it breaks into butterflies, head first, along a ragged glowing edge
    float u = (uTime - ${T.leave.toFixed(1)}) / ${SWEEP.toFixed(1)};
    float grain = fract(sin(dot(floor(vUv * vec2(160., 276.)), vec2(12.9898, 78.233))) * 43758.5453);
    float past = u * 1.12 - .08 - (1. - vUv.y) + (grain - .5) * .07;
    float here = 1. - smoothstep(0., .02, past);
    float ember = exp(-abs(past) * 40.) * step(0., u) * (1. - step(1.08, u));
    vec3 rgb = c.rgb * shown * here + vec3(1., .62, .85) * (glow + ember) * 1.3;
    gl_FragColor = vec4(rgb * c.a, c.a * max(shown * here, max(glow, ember)));
  }`)), 2);

// ---------------------------------------------------------------- thousands of little butterflies that build the vortex and her, and carry her away
function dustPoints() {
  const c = document.createElement('canvas'); c.width = PW; c.height = PH; const x = c.getContext('2d', { willReadFrequently: true }); x.drawImage(image, 0, 0);
  const data = x.getImageData(0, 0, PW, PH).data;
  const target = [], colour = [], seed = [];
  while (seed.length < COUNT.dust * 3) {
    const px = Math.floor(rnd(0, PW)), py = Math.floor(rnd(0, PH)), i = (py * PW + px) * 4;
    if (data[i + 3] < 180) continue;
    target.push(px, py, 0); colour.push(data[i] / 255, data[i + 1] / 255, data[i + 2] / 255); seed.push(Math.random(), Math.random(), Math.random());
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(target, 3)); g.setAttribute('aColour', new THREE.Float32BufferAttribute(colour, 3));
  g.setAttribute('aSeed', new THREE.Float32BufferAttribute(seed, 3));
  return add(new THREE.Points(g, material({ uMap: { value: tinyTex } }, `
    attribute vec3 aColour, aSeed; varying vec4 vCol; varying float vFlap;
    void main(){
      float s = aSeed.x, R = min(uSize.x, uSize.y);
      // 1. a spinning galaxy of two arms
      float rad = pow(aSeed.y, .7) * R * .62, th = floor(aSeed.z * 2.) * 3.14159 + rad / R * 9. - uClock * 2.4 + (aSeed.z - .5) * 1.1;
      vec2 V = vec2(cos(th), sin(th) * .62) * rad;
      // fly in from far outside
      float a0 = aSeed.y * 6.2832, come = smoothstep(s * .9, s * .9 + 1.6, uTime - ${T.gather});
      vec2 p = mix(vec2(cos(a0), sin(a0)) * length(uSize) * .75, V, come) + vec2(-V.y, V.x) * sin(come * 3.14159) * .35;
      // 2. stream into her, lowest rows first
      float arrive = ${T.paint} + (1. - position.y / ${PH}.) * ${(T.paintEnd - T.paint).toFixed(2)};
      float k = smoothstep(arrive - 1.25 - s * .35, arrive, uTime);
      vec2 home = onScreen(position.xy);
      p = mix(p, home, k) + vec2(sin(k * 3.14159) * (aSeed.z - .5) * R * .5, sin(k * 3.14159) * (aSeed.y - .3) * R * .12);
      float gone = smoothstep(arrive, arrive + .55, uTime);
      p.y += gone * (10. + 40. * s) * uUnit; p.x += gone * sin(s * 40.) * 18. * uUnit;
      // colours: a rainbow in the vortex, then the photo's own
      vec3 rainbow = .55 + .45 * cos(6.2832 * (th * .08 + vec3(0., .33, .67)));
      vec3 col = mix(rainbow, aColour * 1.15 + .08, smoothstep(.35, .95, k));
      float al = come * (1. - gone) * (.75 + .25 * sin(uClock * 6. + s * 90.));
      float size = (8. + 12. * aSeed.z * aSeed.z) * mix(1., .72, k);
      // 3. goodbye: each one lifts off as the edge passes it, swirls up and stays floating in the night
      float d = uTime - ${T.leave.toFixed(1)} - position.y / ${PH}. * ${SWEEP.toFixed(1)} - s * .35;
      if (d > 0.) {
        float e = smoothstep(0., 4.5, d);
        vec2 far = vec2((fract(s * 17.3) - .5) * uSize.x * 1.05, (fract(aSeed.y * 9.7) - .42) * uSize.y * 1.05)
                 + vec2(sin(uClock * (.25 + s * .3) + s * 40.), cos(uClock * (.2 + aSeed.z * .3) + s * 70.)) * 34. * uUnit;
        vec2 way = far - home, side = vec2(-way.y, way.x);
        p = mix(home, far, e) + side * sin(e * 3.14159) * (.22 + .3 * aSeed.z) * (aSeed.y < .8 ? 1. : -1.)
          + vec2(0., sin(e * 3.14159) * R * .14);
        vec3 glowing = .6 + .4 * cos(6.2832 * (aSeed.y * .35 + d * .05 + vec3(.0, .28, .6)));
        col = mix(aColour * 1.25 + .1, glowing, smoothstep(.3, 2.6, d));
        al = smoothstep(0., .18, d) * (.55 + .45 * sin(uClock * 3. + s * 90.)) * mix(1., step(.82, aSeed.z), smoothstep(3., 7., d));
        size = (9. + 20. * pow(aSeed.z, 3.)) * (1. + .6 * sin(e * 3.14159));
      }
      vCol = vec4(col, al); vFlap = .35 + .65 * abs(sin(uClock * (9. + s * 8.) + s * 60.));
      gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 0., 1.);
      gl_PointSize = al < .01 ? 0. : size * uUnit * uRatio;
    }`, `
    uniform sampler2D uMap; varying vec4 vCol; varying float vFlap;
    void main(){
      vec2 u = gl_PointCoord - .5; u.x /= vFlap; if (abs(u.x) > .5) discard;
      float a = texture2D(uMap, u + .5).a * vCol.a; if (a < .02) discard;
      gl_FragColor = vec4(vCol.rgb * a * 1.15, a * .72);
    }`)), 3);
}
const dust = dustPoints();

// ---------------------------------------------------------------- the big glowing butterflies (two real wings each)
function wingMesh(base, extra) {
  const n = base + extra;
  const pos = [], uv = [], side = [], index = [], seed = [];
  for (const s of [-1, 1]) { const b = pos.length / 3; for (const [u, v] of [[0, 0], [1, 0], [1, 1], [0, 1]]) { pos.push((u * 320 - 30) / 230, (v - .5) * 512 / 230, 0); uv.push(u, v); side.push(s); } index.push(b, b + 1, b + 2, b, b + 2, b + 3); }
  for (let i = 0; i < n; i++) seed.push(i < base ? (i + rnd()) / base : (i - base + rnd()) / extra, rnd(), rnd(), i);
  const g = new THREE.InstancedBufferGeometry(); g.setIndex(index); g.instanceCount = n;
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setAttribute('aSide', new THREE.Float32BufferAttribute(side, 1));
  g.setAttribute('aSeed', new THREE.InstancedBufferAttribute(new Float32Array(seed), 4));
  const m = material({ uMap: { value: wingTex } }, `
    attribute float aSide; attribute vec4 aSeed; varying vec2 vUv; varying float vShade, vA, vKind;
    void main(){
      float s = aSeed.x, t = uClock * (.3 + aSeed.y * .45) + s * 40.;
      // drifting over the gardens
      vec2 p = vec2((fract(s * 7.31) - .5) * uSize.x, (aSeed.z - .38) * uSize.y * .8)
             + vec2(sin(t) * 70. + sin(uClock * .23 + s * 9.) * 90., cos(t * 1.7) * 45. + sin(uClock * .31 + s * 20.) * 55.) * uUnit;
      float size = (17. + 40. * pow(aSeed.y, 2.)) * uUnit, fade = 1.;
      // gathered into the middle of the vortex...
      float g = smoothstep(s * .8, s * .8 + 1.4, uTime - ${(T.gather - .6).toFixed(2)});
      p = mix(p, vec2(cos(s * 30.), sin(s * 30.)) * 40. * uUnit, g); size *= 1. - .75 * g; fade *= 1. - smoothstep(.75, 1., g);
      // ...and released again in a burst once she is there
      float out_ = smoothstep(0., 1.8, uTime - ${T.burst} - s * .5);
      if (uTime > ${T.burst}) {
        float side = fract(s * 13.7) < .5 ? -1. : 1., clear = ${(FIG.width / 2).toFixed(1)} * uScale + 30. * uUnit;
        float room = max(uSize.x * .5 - clear, 26. * uUnit);
        vec2 ring = vec2(side * (clear + fract(s * 5.1) * room), (aSeed.z - .5) * uSize.y * .92)
                  + vec2(sin(t) * 16., cos(t * 1.3) * 30.) * uUnit;
        p = mix(vec2(0., (aSeed.z - .5) * uSize.y * .3), ring, out_);
        p.x += sin(out_ * 3.14159) * side * 40. * uUnit;
        float free_ = smoothstep(0., 4., uTime - ${(T.leave + SWEEP * .5).toFixed(1)} - s);
        p = mix(p, vec2((fract(s * 7.31) - .5) * uSize.x, (aSeed.z - .5) * uSize.y * .9) + vec2(sin(t) * 60., cos(t * 1.7) * 45.) * uUnit, free_);
        size = (13. + 30. * pow(aSeed.y, 2.)) * uUnit * (${phone ? '.7' : '1.'}); fade = out_;
      }
      float phi = .1 + .95 * abs(sin(uClock * (7. + s * 6.) + s * 50.));
      vec3 l = vec3(aSide * position.x * cos(phi), position.y, abs(position.x) * sin(phi)) * size;
      float tilt = .35 + .3 * sin(t), roll = sin(t * .7) * .65;
      l = vec3(l.x, l.y * cos(tilt) - l.z * sin(tilt), 0.);
      l.xy = mat2(cos(roll), sin(roll), -sin(roll), cos(roll)) * l.xy;
      if (aSeed.w >= ${base.toFixed(1)} && uTime > ${T.burst}) fade = 0.;
      vShade = .85 + .35 * cos(phi); vA = fade; vUv = uv;
      vKind = uTime > ${T.burst} && fract(s * 3.3) < .65 ? 3. : mod(aSeed.w, 5.);
      gl_Position = projectionMatrix * modelViewMatrix * vec4(p + l.xy, 0., 1.);
    }`, `
    uniform sampler2D uMap; varying vec2 vUv; varying float vShade, vA, vKind;
    void main(){ vec4 t = texture2D(uMap, vec2((vKind + vUv.x) / 5., vUv.y)); float a = t.a * vA; if (a < .01) discard;
      gl_FragColor = vec4(t.rgb * a * vShade, a * .82); }`);
  m.side = THREE.DoubleSide;
  return add(new THREE.Mesh(g, m), 4);
}
wingMesh(COUNT.wings, COUNT.extra);

// ---------------------------------------------------------------- floating lights
const lights = (() => {
  const n = phone ? 90 : 200, p = new Float32Array(n * 3).map(() => Math.random());
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(p, 3));
  return add(new THREE.Points(g, material({}, `
    varying float vA;
    void main(){
      vec2 p = vec2((position.x - .5) * uSize.x, (fract(position.y + uClock * (.012 + position.z * .03)) - .5) * uSize.y);
      vA = smoothstep(${(T.filmEnd - 1.5).toFixed(1)}, ${(T.filmEnd + .5).toFixed(1)}, uTime) * (.35 + .65 * abs(sin(uClock * (1. + position.z * 2.) + position.x * 40.)));
      gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 0., 1.); gl_PointSize = (2. + 6. * position.z * position.z) * uRatio;
    }`, `
    varying float vA;
    void main(){ float a = smoothstep(.5, 0., length(gl_PointCoord - .5)) * vA; gl_FragColor = vec4(vec3(1., .82, .92) * a, a * .5); }`)), 1);
})();

// ---------------------------------------------------------------- layout, clock and the loop
function layout() {
  const W = innerWidth, H = innerHeight;
  renderer.setPixelRatio(ratio); renderer.setSize(W, H, false);
  camera.left = -W / 2; camera.right = W / 2; camera.top = H / 2; camera.bottom = -H / 2; camera.updateProjectionMatrix();
  U.uSize.value.set(W, H); U.uUnit.value = Math.max(.62, Math.min(W, H) / 760); U.uRatio.value = ratio;
  U.uScale.value = Math.min(H * (H > W ? .8 : .84) / FIG.height, W * .96 / FIG.width);
  photo.scale.set(1, 1, 1);
}
addEventListener('resize', layout); layout();

let t = 0, clock = 0, last = 0, filmWorks = true, slowFor = 0, frames = 0, spent = 0;
const frozen = new URLSearchParams(location.search).get('t');

function draw() {
  U.uTime.value = t; U.uClock.value = clock;
  film.style.opacity = filmWorks ? 1 - ss(15.4, 17.2, t) : 0;
  photo.visible = t > T.paint && t < T.leave + SWEEP + 1;
  dust.visible = t > T.gather && (t < T.paintEnd + 1.5 || t > T.leave - .1); lights.visible = t > T.filmEnd - 1.6;
  renderer.render(scene, camera);
}

// if a weak device cannot keep up, lower the resolution first and then the particle count
function adapt(dt) {
  frames++; spent += dt;
  if (spent < 1.5) return;
  const average = spent / frames; frames = 0; spent = 0;
  if (average < .024) return;
  if (ratio > 1) { ratio = Math.max(1, ratio - .25); layout(); }
  else if (++slowFor > 1) dust.geometry.setDrawRange(0, Math.floor(Math.min(dust.geometry.drawRange.count, COUNT.dust) * .7));
}

function loop(now) {
  const dt = last ? Math.min(.1, (now - last) / 1000) : 0; last = now; clock += dt;
  // while the film is on screen it IS the clock: it is never rewound, so it cannot stutter
  if (filmWorks && t < T.filmEnd && !film.ended) t = Math.max(t, film.currentTime);
  else t += dt;
  draw(); adapt(dt);
}

async function start() {
  const tall = innerHeight > innerWidth;
  try {
    const blob = await (await fetch(tall ? 'film_tall.mp4' : 'film_wide.mp4')).blob();   // whole file first: no buffering mid-story
    film.src = URL.createObjectURL(blob);
    await new Promise((ok, no) => { film.onloadeddata = ok; film.onerror = no; film.load(); });
  } catch { filmWorks = false; }
  renderer.compile(scene, camera);
  for (const at of [15, 19, 23, 33]) { t = at; draw(); }                                       // warm the shaders up out of sight
  t = 0;
  if (frozen !== null) { t = +frozen; if (filmWorks) film.currentTime = Math.min(t, T.filmEnd); }
  document.getElementById('wait').classList.add('done');
  if (frozen !== null) return renderer.setAnimationLoop(() => { clock += 1 / 60; draw(); });
  if (filmWorks) film.play().catch(() => {                                                // e.g. iPhone low-power mode
    filmWorks = false;
    addEventListener('pointerdown', () => { film.play().then(() => { filmWorks = true; t = 0; film.currentTime = 0; }); }, { once: true });
  });
  renderer.setAnimationLoop(loop);
}
start();
