// SwapMe: swap builder + 3D swap loop (three.js, vendored)
const builder = document.querySelector('[data-builder]');
if (builder) {
  const have = builder.querySelector('#have');
  const want = builder.querySelector('#want');
  const amount = builder.querySelector('#amount');
  const flip = builder.querySelector('[data-flip]');
  const reduceUI = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  flip.addEventListener('click', () => {
    // FLIP: the two currencies physically trade places, so the swap reads as a swap
    const ra = have.getBoundingClientRect(), rb = want.getBoundingClientRect();
    const a = have.value; have.value = want.value; want.value = a;
    flip.classList.toggle('is-turning');
    if (reduceUI || !have.animate) return;
    const dx = rb.left - ra.left, dy = rb.top - ra.top;
    const opts = { duration: 260, easing: 'cubic-bezier(0.77, 0, 0.175, 1)' };
    have.animate([{ transform: `translate(${dx}px, ${dy}px)` }, { transform: 'none' }], opts);
    want.animate([{ transform: `translate(${-dx}px, ${-dy}px)` }, { transform: 'none' }], opts);
  });
  builder.addEventListener('submit', (e) => {
    e.preventDefault();
    const amt = amount.value.trim().replace(/[^\d.,\s]/g, '');
    const msg = builder.dataset.msg
      .replace('{amount}', amt ? amt + ' ' : '')
      .replace('{have}', have.value)
      .replace('{want}', want.value);
    if (!builder.dataset.tg) {
      const note = builder.querySelector('[data-note]');
      note.textContent = builder.dataset.soon;
      note.classList.add('is-alert');
      return;
    }
    const url = 'https://t.me/' + builder.dataset.tg + '?text=' + encodeURIComponent(msg);
    window.open(url, '_blank', 'noopener');
  });
}

const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

// pair ticker: explains "any of these for any of those" without a paragraph
const ticker = document.querySelector('[data-ticker]');
if (ticker && !reduce) {
  const pairs = JSON.parse(ticker.dataset.ticker);
  const slots = [ticker.querySelector('.t-a'), ticker.querySelector('.t-b')];
  let i = 0, timer = 0;
  const roll = (el, text, delay) => setTimeout(() => {
    el.classList.add('is-out');
    setTimeout(() => {
      el.textContent = text;
      el.classList.remove('is-out'); el.classList.add('is-in');
      void el.offsetWidth;
      el.classList.remove('is-in');
    }, 450);
  }, delay);
  const step = () => { i = (i + 1) % pairs.length; roll(slots[0], pairs[i][0], 0); roll(slots[1], pairs[i][1], 90); };
  new IntersectionObserver(([e]) => {
    clearInterval(timer);
    if (e.isIntersecting) timer = setInterval(step, 2400);
  }).observe(ticker);
}

// steps: numbers fill in once when the sequence comes into view
document.querySelectorAll('[data-reveal]').forEach((el) => {
  const io = new IntersectionObserver(([e]) => {
    if (e.isIntersecting) { el.classList.add('is-in'); io.disconnect(); }
  }, { threshold: 0.4 });
  io.observe(el);
});

const stage = document.querySelector('[data-stage]');
function webglOK() {
  try { const c = document.createElement('canvas'); return !!(c.getContext('webgl2') || c.getContext('webgl')); }
  catch (e) { return false; }
}
if (stage && webglOK()) {
  import(new URL('vendor/three.module.min.js', import.meta.url).href).then(start).catch(() => {});
}

function coinTexture(THREE, label) {
  const c = document.createElement('canvas'); c.width = c.height = 256;
  const g = c.getContext('2d');
  const grd = g.createRadialGradient(100, 90, 20, 128, 128, 128);
  grd.addColorStop(0, '#FFD08A'); grd.addColorStop(.55, '#FF8A1E'); grd.addColorStop(1, '#B83E00');
  g.fillStyle = grd; g.beginPath(); g.arc(128, 128, 128, 0, Math.PI * 2); g.fill();
  g.strokeStyle = 'rgba(255,243,230,.55)'; g.lineWidth = 8; g.beginPath(); g.arc(128, 128, 104, 0, Math.PI * 2); g.stroke();
  g.fillStyle = '#FFF3E6'; g.textAlign = 'center'; g.textBaseline = 'middle';
  g.font = '700 ' + (label.length > 1 ? 84 : 120) + 'px Unbounded, "Arial Black", sans-serif';
  g.fillText(label, 128, 136);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
  return t;
}

function start(THREE) {
  const canvas = document.createElement('canvas');
  canvas.className = 'stage-canvas'; canvas.setAttribute('aria-hidden', 'true');
  stage.appendChild(canvas);
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(32, 1, 0.1, 100);
  camera.position.set(0, 0, 9);
  scene.add(new THREE.HemisphereLight(0xffe2c4, 0x1a0f08, 1.3));
  const key = new THREE.DirectionalLight(0xffc58a, 2.6); key.position.set(3, 4, 6); scene.add(key);
  const rim = new THREE.PointLight(0xff5900, 40, 24); rim.position.set(-3, 1.5, -2.5); scene.add(rim);

  const world = new THREE.Group(); scene.add(world);

  // mascot as a cut-out billboard
  const FOX_H = 4.2;
  const foxMat = new THREE.MeshBasicMaterial({ transparent: true, alphaTest: 0.45, toneMapped: false });
  const fox = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), foxMat);
  world.add(fox);

  // the SwapMe mark: two paper-plane arrows chasing each other around the fox
  const s = new THREE.Shape();
  s.moveTo(-1, 0); s.lineTo(0.9, 0.62); s.quadraticCurveTo(0.52, 0, 0.9, -0.62); s.lineTo(-1, 0);
  const arrowGeo = new THREE.ExtrudeGeometry(s, { depth: 0.22, bevelEnabled: true, bevelThickness: 0.07, bevelSize: 0.07, bevelSegments: 5, curveSegments: 20 });
  arrowGeo.center();
  const orange = new THREE.Mesh(arrowGeo, new THREE.MeshStandardMaterial({ color: 0xff5900, roughness: 0.3, metalness: 0.2 }));
  const white = new THREE.Mesh(arrowGeo, new THREE.MeshStandardMaterial({ color: 0xfff3e6, roughness: 0.38, metalness: 0.05 }));
  world.add(orange, white);

  // coins drifting in the night behind
  const labels = ['₮', '₿', '€', 'Kč', '$', '₮', '€', '₿'];
  const coinGeo = new THREE.CylinderGeometry(0.42, 0.42, 0.09, 48);
  const edge = new THREE.MeshStandardMaterial({ color: 0xd9741f, roughness: 0.35, metalness: 0.6 });
  const coins = labels.map((l, i) => {
    const face = new THREE.MeshStandardMaterial({ map: coinTexture(THREE, l), roughness: 0.4, metalness: 0.35 });
    const m = new THREE.Mesh(coinGeo, [edge, face, face]);
    const ang = (i / labels.length) * Math.PI * 2;
    m.userData = { ang, r: 2.7 + (i % 3) * 0.6, y: -1.6 + ((i * 37) % 10) / 10 * 3.4, z: -2.5 - (i % 4) * 1.4, spin: 0.3 + (i % 5) * 0.12 };
    world.add(m);
    return m;
  });

  let rx = 2.4, coinK = 1; const rz = 1.5;
  function resize() {
    const w = canvas.clientWidth, h = canvas.clientHeight;
    if (!w || !h) return;
    renderer.setSize(w, h, false);
    camera.aspect = w / h; camera.updateProjectionMatrix();
    const visH = 2 * camera.position.z * Math.tan(THREE.MathUtils.degToRad(camera.fov / 2));
    const visW = visH * camera.aspect * (stage.clientWidth / w);  // width of the fox column, not the bleed
    rx = Math.min(2.4, visW / 2 - 0.15);
    coinK = Math.min(1, visW / 5.2);
    const sc = Math.max(0.34, Math.min(0.56, visW / 10));
    orange.scale.setScalar(sc); white.scale.setScalar(sc);
  }
  resize();

  const pointer = { x: 0, y: 0, tx: 0, ty: 0 };
  window.addEventListener('pointermove', (e) => {
    pointer.tx = (e.clientX / window.innerWidth) * 2 - 1;
    pointer.ty = (e.clientY / window.innerHeight) * 2 - 1;
  }, { passive: true });

  const from = new THREE.Vector3(-1, 0, 0), tan = new THREE.Vector3(), q = new THREE.Quaternion(), roll = new THREE.Quaternion();
  // intro: arrows fly in from a wide orbit and settle (once, on load)
  let intro = reduce ? 1 : 0, introStart = -1;
  // scrolling nudges the orbit forward, then it eases back to cruising speed
  let boost = 0, lastY = window.scrollY, phase = 0, lastT = 0;
  window.addEventListener('scroll', () => {
    const dy = window.scrollY - lastY; lastY = window.scrollY;
    boost = Math.min(boost + Math.abs(dy) * 0.004, 3);
  }, { passive: true });

  function place(mesh, a) {
    const k = 1 + 2.2 * (1 - intro);
    mesh.position.set(Math.cos(a) * rx * k, Math.sin(a * 2) * 0.35 + Math.sin(a) * 0.5 + (1 - intro) * 1.5, Math.sin(a) * rz * k);
    tan.set(-Math.sin(a) * rx, Math.cos(a * 2) * 0.7 + Math.cos(a) * 0.5, Math.cos(a) * rz).normalize();
    q.setFromUnitVectors(from, tan);
    roll.setFromAxisAngle(tan, Math.sin(a) * 0.6);
    mesh.quaternion.copy(roll.multiply(q));
  }

  function render(t) {
    pointer.x += (pointer.tx - pointer.x) * 0.05;
    pointer.y += (pointer.ty - pointer.y) * 0.05;
    world.rotation.y = pointer.x * 0.22;
    world.rotation.x = pointer.y * 0.08;
    fox.position.y = Math.sin(t * 1.3) * 0.05;
    fox.rotation.y = -world.rotation.y * 0.6;
    if (introStart < 0) introStart = t;
    if (intro < 1) { const p = Math.min(1, (t - introStart) / 1.4); intro = 1 - Math.pow(1 - p, 3); }
    const dt = Math.min(0.05, Math.max(0, t - lastT)); lastT = t;
    boost *= 0.94;
    phase += dt * (0.75 + boost);
    const a = reduce ? t * 0.75 : phase;
    place(orange, a);
    place(white, a + Math.PI);
    for (const m of coins) {
      const d = m.userData;
      m.position.set(Math.cos(d.ang + t * 0.06) * d.r * coinK, d.y + Math.sin(t * 0.5 + d.ang) * 0.15, d.z);
      m.rotation.set(Math.PI / 2 + Math.sin(t * 0.4 + d.ang) * 0.5, 0, t * d.spin + d.ang);
    }
    renderer.render(scene, camera);
  }

  let running = false, visible = true, raf = 0, loaded = false;
  const clock = new THREE.Clock();
  function loop() { raf = requestAnimationFrame(loop); render(clock.getElapsedTime() + 1.2); }
  function play() { if (loaded && !running && visible && !document.hidden && !reduce) { running = true; loop(); } }
  function pause() { running = false; cancelAnimationFrame(raf); }
  new ResizeObserver(() => { resize(); if (loaded && !running) render(1.2); }).observe(stage);
  new IntersectionObserver(([e]) => { visible = e.isIntersecting; visible ? play() : pause(); }).observe(stage);
  document.addEventListener('visibilitychange', () => (document.hidden ? pause() : play()));

  new THREE.TextureLoader().load(stage.dataset.fox, (tex) => {
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = renderer.capabilities.getMaxAnisotropy();
    foxMat.map = tex; foxMat.needsUpdate = true;
    fox.scale.set(FOX_H * tex.image.width / tex.image.height, FOX_H, 1);
    loaded = true;
    render(1.2);
    stage.classList.add('is-live');
    play();
  });
}
