import * as THREE from 'three';

/** Pose dari sisi samping (lihat POSES di InteractivePixelCat.tsx): y negatif = ke atas. */
export type Cat3DState = {
  pose: number[];
  /** Titik-titik ekor (x, y berurutan) dari pangkal ke ujung. */
  tail: number[];
  /** Fase langkah (putaran) dan kecepatan jalan, untuk goyangan badan. */
  walk: number; speed: number;
  x: number; ground: number; lift: number; unit: number;
  yaw: number; tilt: number; eyes: number; mouth: number; breath: number;
  lookX: number; lookY: number; wide: number; ear: number; time: number;
};

const SHELLS = 7;
const PITCH = 0.24; // kemiringan bidang tanah agar bayangan terlihat
const Z = new THREE.Vector3(0, 0, 1);
const UP = new THREE.Vector3(0, 1, 0);

/** Tabung lentur yang mengikuti titik-titik tulang, sehingga badan tidak terlihat bersambungan. */
function makeTube(rings: number, sides = 18, flat = 1) {
  const geometry = new THREE.BufferGeometry();
  const position = new Float32Array((rings + 1) * (sides + 1) * 3);
  const normal = new Float32Array(position.length);
  const uv: number[] = [], index: number[] = [];
  for (let i = 0; i <= rings; i++) {
    for (let j = 0; j <= sides; j++) {
      uv.push(j / sides, i / rings);
      if (i < rings && j < sides) {
        const a = i * (sides + 1) + j, b = a + sides + 1;
        index.push(a, b, a + 1, b, b + 1, a + 1);
      }
    }
  }
  geometry.setAttribute('position', new THREE.BufferAttribute(position, 3));
  geometry.setAttribute('normal', new THREE.BufferAttribute(normal, 3));
  geometry.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  geometry.setIndex(index);
  const centre = new THREE.Vector3(), tangent = new THREE.Vector3(), side = new THREE.Vector3(), up = new THREE.Vector3(), n = new THREE.Vector3();
  const update = (points: THREE.Vector3[], radii: number[]) => {
    const curve = new THREE.CatmullRomCurve3(points, false, 'centripetal');
    for (let i = 0; i <= rings; i++) {
      const t = i / rings, at = t * (radii.length - 1), k = Math.min(radii.length - 2, Math.floor(at));
      // Jari-jari dihaluskan (Catmull-Rom) supaya punggung dan kaki tidak bersudut
      const u = at - k;
      const r0 = radii[Math.max(0, k - 1)], r1 = radii[k], r2 = radii[k + 1], r3 = radii[Math.min(radii.length - 1, k + 2)];
      const radius = Math.max(0.05, 0.5 * (2 * r1 + (r2 - r0) * u + (2 * r0 - 5 * r1 + 4 * r2 - r3) * u * u + (3 * r1 - r0 - 3 * r2 + r3) * u * u * u));
      curve.getPoint(t, centre);
      curve.getTangent(t, tangent);
      side.crossVectors(tangent, Math.abs(tangent.z) > 0.9 ? UP : Z).normalize();
      up.crossVectors(side, tangent);
      for (let j = 0; j <= sides; j++) {
        const a = (j / sides) * Math.PI * 2;
        n.set(0, 0, 0).addScaledVector(side, Math.cos(a)).addScaledVector(up, Math.sin(a));
        const o = (i * (sides + 1) + j) * 3;
        position[o] = centre.x + n.x * radius;
        position[o + 1] = centre.y + n.y * radius;
        position[o + 2] = centre.z + n.z * radius * flat;
        normal[o] = n.x;
        normal[o + 1] = n.y;
        normal[o + 2] = n.z;
      }
    }
    geometry.attributes.position.needsUpdate = true;
    geometry.attributes.normal.needsUpdate = true;
  };
  return { geometry, update };
}

/** Tekstur titik acak untuk helai bulu. */
function furTexture() {
  const c = document.createElement('canvas');
  c.width = c.height = 256;
  const g = c.getContext('2d')!;
  g.fillStyle = '#000';
  g.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 5200; i++) {
    const v = 50 + Math.floor(Math.random() * 205);
    g.strokeStyle = `rgb(${v},${v},${v})`;
    g.lineWidth = 0.9 + Math.random() * 0.8;
    const x = Math.random() * 256, y = Math.random() * 256;
    const lean = (Math.random() - 0.5) * 3, len = 7 + Math.random() * 9;
    for (const ox of [-256, 0, 256]) {
      for (const oy of [-256, 0]) {
        g.beginPath();
        g.moveTo(x + ox, y + oy);
        g.lineTo(x + ox + lean, y + oy + len);
        g.stroke();
      }
    }
  }
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(4, 2);
  return t;
}

export function createCat3D(canvas: HTMLCanvasElement) {
  const renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true });
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.15;

  const scene = new THREE.Scene();
  const camera = new THREE.OrthographicCamera(0, 1, 1, 0, -3000, 3000);
  const stage = new THREE.Group(); // titik asal di garis tanah
  stage.rotation.x = PITCH;
  scene.add(stage, new THREE.HemisphereLight(0xe9e4ff, 0x4f5222, 1.6));
  const rim = new THREE.DirectionalLight(0xffb066, 1.5);
  rim.position.set(1, 0.6, -1);
  scene.add(rim);

  // Matahari di kanan: bayangan jatuh ke kiri depan
  const sun = new THREE.DirectionalLight(0xfff0d6, 2.4);
  sun.castShadow = true;
  sun.shadow.mapSize.set(1024, 1024);
  sun.shadow.radius = 4;
  stage.add(sun, sun.target);

  const floor = new THREE.Mesh(new THREE.PlaneGeometry(6000, 600), new THREE.ShadowMaterial({ opacity: 0.26, depthWrite: false }));
  floor.rotation.x = -Math.PI / 2;
  floor.receiveShadow = true;
  stage.add(floor);

  // Bayangan kontak: cakram bergradasi di bawah badan dan tiap telapak
  const dot = document.createElement('canvas');
  dot.width = dot.height = 64;
  const dg = dot.getContext('2d')!;
  const grad = dg.createRadialGradient(32, 32, 0, 32, 32, 32);
  grad.addColorStop(0, 'rgba(30,14,2,1)');
  grad.addColorStop(0.5, 'rgba(30,14,2,0.55)');
  grad.addColorStop(1, 'rgba(30,14,2,0)');
  dg.fillStyle = grad;
  dg.fillRect(0, 0, 64, 64);
  const dotMap = new THREE.CanvasTexture(dot);
  const contacts = Array.from({ length: 5 }, () => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: dotMap, transparent: true, depthWrite: false }));
    m.rotation.x = -Math.PI / 2;
    m.position.y = 0.5;
    stage.add(m);
    return m;
  });

  const noise = furTexture();
  const solid = (color: number, roughness = 0.75) => new THREE.MeshStandardMaterial({ color, roughness });
  const skin = solid(0x121016, 0.65);
  const flow = { value: new THREE.Vector3() }; // arah condong ujung bulu (piksel)
  const cache = new Map<number, THREE.MeshStandardMaterial[]>();
  const shellsFor = (thick: number) => {
    let list = cache.get(thick);
    if (!list) {
      list = Array.from({ length: SHELLS }, (_, i) => {
        const h = (i + 1) / SHELLS;
        const m = solid(new THREE.Color(0x121016).lerp(new THREE.Color(0x56516a), i / SHELLS).getHex(), 0.55);
        m.alphaMap = noise;
        m.alphaTest = 0.22 + (i / SHELLS) * 0.6;
        m.onBeforeCompile = (shader) => {
          shader.uniforms.uFlow = flow;
          shader.uniforms.uOff = { value: thick * h };
          shader.uniforms.uTip = { value: h * h };
          shader.vertexShader = 'uniform vec3 uFlow; uniform float uOff; uniform float uTip;\n' + shader.vertexShader
            .replace('#include <begin_vertex>', '#include <begin_vertex>\ntransformed += objectNormal * uOff;')
            .replace('#include <project_vertex>', '#include <project_vertex>\nmvPosition.xyz += uFlow * uTip;\ngl_Position = projectionMatrix * mvPosition;');
        };
        return m;
      });
      cache.set(thick, list);
    }
    return list;
  };

  const sphere = new THREE.SphereGeometry(1, 28, 20);
  const mesh = (geo: THREE.BufferGeometry, mat: THREE.Material, parent: THREE.Object3D, shadow = true) => {
    const m = new THREE.Mesh(geo, mat);
    m.castShadow = shadow;
    m.frustumCulled = false;
    parent.add(m);
    return m;
  };
  /** Bagian tubuh berbulu: inti padat dibungkus beberapa lapis helai. */
  const furry = (geo: THREE.BufferGeometry, parent: THREE.Object3D, thick = 0.12) => {
    const core = mesh(geo, skin, parent);
    shellsFor(thick).forEach((mat) => mesh(geo, mat, core, false));
    return core;
  };

  const root = new THREE.Group();
  const cat = new THREE.Group();
  root.add(cat);
  stage.add(root);

  const torso = makeTube(44, 24, 0.84);
  furry(torso.geometry, cat, 0.75);
  const tailTube = makeTube(40, 12);
  furry(tailTube.geometry, cat, 0.6);

  // Kaki: satu tabung menerus dari paha sampai pergelangan, ditambah telapak
  const makeLeg = (hind: boolean, side: number) => {
    const tube = makeTube(20, 12);
    furry(tube.geometry, cat, 0.35);
    const paw = new THREE.Group();
    cat.add(paw);
    furry(sphere, paw, 0.1).scale.set(1.6, 1, 1.35);
    for (let i = 0; i < 4; i++) {
      const toe = furry(sphere, paw, 0.1);
      toe.scale.set(0.75, 0.6, 0.4);
      toe.position.set(1.25 - Math.abs(i - 1.5) * 0.18, -0.35, (i - 1.5) * 0.68);
    }
    const muscle = furry(sphere, cat, 0.1); // paha atau bahu yang ikut bergerak
    return { hind, side, tube, paw, muscle };
  };
  const legs = [makeLeg(true, 1), makeLeg(true, -1), makeLeg(false, 1), makeLeg(false, -1)];

  // Kepala menghadap +x
  const head = new THREE.Group();
  cat.add(head);
  head.scale.setScalar(0.82); // kepala lebih kecil, mendekati proporsi kucing dewasa
  furry(sphere, head, 0.055).scale.set(5.6, 5.2, 5.9);
  for (const s of [-1, 1]) {
    const cheek = furry(sphere, head, 0.2);
    cheek.scale.set(2.7, 2.2, 2.6);
    cheek.position.set(1.8, -2.1, s * 3);
    const muzzle = furry(sphere, head, 0.08);
    muzzle.scale.set(1.7, 1.35, 1.6);
    muzzle.position.set(4.7, -1.9, s * 1.05);
  }
  const chin = furry(sphere, head, 0.08);
  chin.scale.set(1.5, 0.95, 1.7);
  const inside = solid(0xb06a72, 0.8);
  const ears = [-1, 1].map((s) => {
    const ear = new THREE.Group();
    ear.position.set(-0.5, 3.9, s * 3.3);
    ear.rotation.x = s * 0.42;
    head.add(ear);
    const outer = furry(new THREE.ConeGeometry(2.4, 4.8, 24), ear, 0.3);
    outer.position.y = 1.5;
    outer.scale.x = 0.85;
    const inner = mesh(new THREE.ConeGeometry(1.45, 3.4, 20), inside, ear, false);
    inner.position.set(1.25, 1.2, 0);
    inner.scale.x = 0.3;
    return ear;
  });
  const gold = new THREE.MeshStandardMaterial({ color: 0xd9a21c, roughness: 0.08, emissive: 0x4a3300 });
  const black = solid(0x050408, 0.05);
  const white = new THREE.MeshBasicMaterial({ color: 0xffffff });
  const lidGeo = new THREE.SphereGeometry(1, 24, 14, 0, Math.PI * 2, 0, Math.PI / 2);
  const eyes = [-1, 1].map((s) => {
    const eye = new THREE.Group();
    eye.position.set(4.65, 0.4, s * 2.35);
    eye.rotation.y = -s * 0.36;
    head.add(eye);
    mesh(sphere, gold, eye, false).scale.set(0.95, 1.25, 1.35);
    const pupil = mesh(sphere, black, eye, false);
    pupil.position.x = 0.82;
    const glint = mesh(sphere, white, eye, false);
    glint.position.set(1.08, 0.5, -0.4);
    glint.scale.setScalar(0.24);
    const upper = mesh(lidGeo, skin, eye, false);
    upper.scale.set(1.08, 1.38, 1.48);
    const lower = mesh(lidGeo, skin, eye, false);
    lower.scale.set(1.06, 1.36, 1.46);
    return { pupil, glint, upper, lower };
  });
  const nose = mesh(sphere, solid(0x8a4a55, 0.3), head, false);
  nose.position.set(6.35, -1.25, 0);
  nose.scale.set(0.45, 0.42, 0.68);
  const mouth = mesh(sphere, solid(0x7a2a38), head, false);
  mouth.position.set(5.5, -2.9, 0);
  // Kumis melengkung
  const whiskers = new THREE.LineBasicMaterial({ color: 0xd9d4e4, transparent: true, opacity: 0.5 });
  const whiskerGroup = new THREE.Group();
  head.add(whiskerGroup);
  for (const s of [-1, 1]) {
    for (const d of [-1, -0.2, 0.6, 1.3]) {
      const curve = new THREE.QuadraticBezierCurve3(
        new THREE.Vector3(5.9, -2 + d * 0.3, s * 1.4),
        new THREE.Vector3(6.4, -1.6 + d * 0.9, s * 4.8),
        new THREE.Vector3(4.6, -2.8 + d * 1.5, s * 7.8),
      );
      whiskerGroup.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(curve.getPoints(14)), whiskers));
    }
  }

  // Rumput pendek di depan telapak (posisinya tetap), supaya kucing menyatu dengan tanah
  const blade = new THREE.ConeGeometry(0.16, 1, 4);
  blade.translate(0, 0.5, 0);
  const grass = new THREE.InstancedMesh(blade, new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.9 }), 700);
  grass.frustumCulled = false;
  stage.add(grass);
  let grassKey = '';
  const plantGrass = (w: number, u: number) => {
    const key = `${w}|${u}`;
    if (key === grassKey) return;
    grassKey = key;
    const rnd = () => Math.random();
    const dummy = new THREE.Object3D();
    const greens = [0x5f8f1f, 0x7fae2a, 0xa6c944, 0x8a7a30].map((c) => new THREE.Color(c));
    let n = 0;
    for (let x = 0; x < w && n < 690; x += (5 + rnd() * 12) * u) {
      const z = (3.6 + rnd() * 3.5) * u;
      for (let j = 0; j < 7 && n < 700; j++, n++) {
        dummy.position.set(x + (rnd() - 0.5) * 3 * u, 0, z + (rnd() - 0.5) * u);
        dummy.rotation.set((rnd() - 0.5) * 0.5, 0, (rnd() - 0.5) * 1.1);
        dummy.scale.set(u, (1.1 + rnd() * 2.1) * u, u);
        dummy.updateMatrix();
        grass.setMatrixAt(n, dummy.matrix);
        grass.setColorAt(n, greens[Math.floor(rnd() * greens.length)]);
      }
    }
    grass.count = n;
    grass.instanceMatrix.needsUpdate = true;
    if (grass.instanceColor) grass.instanceColor.needsUpdate = true;
  };

  const v = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
  const poseLeg = (leg: ReturnType<typeof makeLeg>, ax: number, ay: number, az: number, px: number, py: number) => {
    const z = leg.side * (leg.hind ? 2.9 : 2.5); // kaki lebih rapat di bawah badan
    const fx = px, fy = Math.max(1.05, -py + 1.05);
    const curl = Math.max(0, Math.min(1, -py / 2.6));
    const angle = (leg.hind ? 1.95 : 1.68) + curl * (leg.hind ? 0.6 : 1.3);
    const len = leg.hind ? 3.1 : 2.3; // pergelangan sampai telapak
    const wx = fx + Math.cos(angle) * len, wy = fy + Math.sin(angle) * len;
    const upper = leg.hind ? 3.7 : 3.9; // sesuai tinggi badan yang baru
    const dist = Math.max(0.1, Math.hypot(wx - ax, wy - ay));
    const h = Math.sqrt(Math.max(0, upper * upper - (Math.min(dist, upper * 2) / 2) ** 2)) * (leg.hind ? 0.85 : -0.55);
    const jx = (ax + wx) / 2 - ((wy - ay) / dist) * h;
    const jy = (ay + wy) / 2 + ((wx - ax) / dist) * h;
    leg.tube.update(
      [v(ax, ay - 8.8, az), v(jx, jy - 10, z), v(wx, wy - 10, z), v(fx, fy - 10, z), v(fx + 0.7, fy - 10.2, z)],
      leg.hind ? [2.7, 1.75, 1.15, 1.1, 0.7] : [2.05, 1.5, 1.25, 1.2, 0.7],
    );
    leg.paw.position.set(fx + 0.6, fy - 10, z);
    // Saat terangkat telapak menekuk; saat turun ujung jari menyentuh lebih dulu
    leg.paw.rotation.z = -curl * (leg.hind ? 0.7 : 1.4);
    const top = v(ax, ay - 9.4, az), knee = v(jx, jy - 10, z);
    leg.muscle.position.lerpVectors(top, knee, 0.52);
    leg.muscle.quaternion.setFromUnitVectors(UP, top.sub(knee).normalize());
    leg.muscle.scale.set(leg.hind ? 2.1 : 1.45, leg.hind ? 2.7 : 2.3, leg.hind ? 1.5 : 1.2);
  };

  // Gerak sekunder yang berpegas: bulu dan putaran kepala
  const sway = { x: 0, y: 0, vx: 0, vy: 0, lastX: 0, lastLift: 0, lastTime: 0, headY: 0, headZ: 0, lastYaw: Math.PI, bend: 0, land: 0, landV: 0, air: 0, rise: 0, ears: 0 };

  let width = 0, height = 0;
  return {
    render(s: Cat3DState, w: number, h: number) {
      if (w !== width || h !== height) {
        width = w;
        height = h;
        renderer.setPixelRatio(Math.min(2, window.devicePixelRatio || 1));
        renderer.setSize(w, h, false);
        camera.right = w;
        camera.top = h;
        camera.updateProjectionMatrix();
      }
      const p = s.pose, u = s.unit;
      stage.position.set(0, h - s.ground, 0);
      root.position.set(s.x, s.lift, 0);
      root.scale.setScalar(u);
      root.rotation.y = -s.yaw; // di tengah putaran, kucing menghadap penonton
      cat.position.y = 10;
      cat.rotation.z = s.tilt;

      const dt = Math.min(0.05, Math.max(0.001, s.time - sway.lastTime));
      sway.lastTime = s.time;
      const pushX = Math.max(-4, Math.min(4, -(s.x - sway.lastX) / dt * 0.03));
      const pushY = Math.max(-4, Math.min(4, -(s.lift - sway.lastLift) / dt * 0.02));
      sway.lastX = s.x;
      sway.lastLift = s.lift;
      sway.vx += ((pushX - sway.x) * 120 - sway.vx * 9) * dt;
      sway.vy += ((pushY - sway.y) * 120 - sway.vy * 9) * dt;
      sway.x += sway.vx * dt;
      sway.y += sway.vy * dt;
      flow.value.set(sway.x + Math.sin(s.time * 2.3) * 0.35, sway.y - 0.3 + Math.sin(s.time * 3.1) * 0.2, 0);

      // Semua posisi dihitung relatif terhadap pusat putar setinggi 10 satuan
      const clamp01 = (v: number) => Math.max(0, Math.min(1, v));
      // Kecepatan naik turun dipakai untuk regangan lompat; mendarat memicu pegas peredam
      const rise = clamp01(Math.abs(s.lift - sway.rise) / dt / (45 * u));
      sway.rise = s.lift;
      if (s.lift > 2 * u) sway.air = 1;
      else if (sway.air) {
        sway.air = 0;
        sway.landV += 16;
      }
      sway.landV += (-sway.land * 190 - sway.landV * 15) * dt;
      sway.land += sway.landV * dt;
      const running = clamp01((Math.abs(s.speed) - 20) / 12);
      const gallop = Math.sin(s.walk * Math.PI * 2 * 0.55);
      const stretch = 1 + (sway.air ? rise * 0.16 : 0) + running * gallop * 0.1;
      // Badan hanya ditinggikan saat berdiri; berbaring dan tidur tetap menempel tanah
      const hipRaise = 2 * clamp01((-p[1] - 5.5) / 3.5), chestRaise = 2 * clamp01((-p[4] - 5.5) / 3.5);
      const hx = p[0] * stretch, hy = -p[1] - 10 + hipRaise - sway.land, hr = p[2], sx = p[3] * stretch, sy = -p[4] - 10 + chestRaise - sway.land * 1.15, sr = p[5];
      const kx = p[6] * stretch + 0.9, ky = -p[7] - 10 + chestRaise + 0.7 - sway.land * 0.7;
      const br = 1 + s.breath * 1.6;
      const turnRate = Math.max(-7, Math.min(7, (s.yaw - sway.lastYaw) / dt));
      sway.lastYaw = s.yaw;
      sway.bend += (turnRate * 0.55 - sway.bend) * (1 - Math.exp(-dt * 10));
      plantGrass(w, u);
      // Tulang punggung meliuk ke samping dan tulang belikat naik bergantian saat berjalan
      const walking = Math.min(1, Math.abs(s.speed) / 8);
      const phase = s.walk * Math.PI * 2;
      const roll = Math.sin(phase) * 0.9 * walking;
      const blade = Math.abs(Math.cos(phase)) * 0.55 * walking;
      const midX = (hx + sx) / 2, midY = (hy + sy) / 2 - 0.35 - walking * 0.25;
      const hipPoint = v(hx, hy, roll - sway.bend * 0.5), chestPoint = v(sx, sy + blade, -roll + sway.bend * 0.7);
      // Punggung melengkung: cembung saat duduk, cekung saat meregang, melentur saat berlari
      const slope = (sy - hy) / Math.max(4, Math.abs(sx - hx));
      const arch = Math.max(-1.3, Math.min(1.7, slope * 1.9)) + running * gallop * 1.6;
      torso.update(
        [
          v(hx - hr * 0.92, hy + 0.1, roll * 1.3 - sway.bend * 0.6),
          v(hx - hr * 0.5, hy + 0.35, roll * 1.2 - sway.bend * 0.55),
          hipPoint,
          v(hx * 0.62 + sx * 0.38, hy * 0.62 + sy * 0.38 + arch * 0.8, -sway.bend * 0.4),
          v(midX + (sx - hx) * 0.14, midY + arch * 0.6, -sway.bend * 0.1),
          v(sx, sy + blade * 0.5 - 0.35, chestPoint.z),
          v(sx * 0.62 + kx * 0.38, sy * 0.62 + ky * 0.38 + 0.35, -roll * 0.5 + sway.bend * 0.8),
          v(sx * 0.22 + kx * 0.78, sy * 0.22 + ky * 0.78, sway.bend),
        ],
        [1.5, hr * 0.8, hr * 0.92, hr * 0.74, sr * 0.84 * br, sr * 0.92 * br, sr * 0.64, sr * 0.48],
      );

      const points: THREE.Vector3[] = [];
      const count = s.tail.length / 2;
      for (let i = 0; i < count; i += 2) {
        const t = i / (count - 1);
        points.push(v(s.tail[i * 2] * stretch, -s.tail[i * 2 + 1] - 10 + (hipRaise - sway.land) * (1 - t * 0.6),
          roll * (1 - t) - Math.sin(t * 2.8 + Math.sin(s.time * 1.3)) * 2.5 * t + Math.sin(s.time * 2.1 - t * 3.6) * 3 * t * t));
      }
      points.push(v(s.tail[count * 2 - 2] * stretch, -s.tail[count * 2 - 1] - 10 + (hipRaise - sway.land) * 0.4, points[points.length - 1].z));
      tailTube.update(points, [1.9, 1.5, 1.25, 1.05, 0.9, 0.65, 0.12]);

      legs.forEach((leg, i) => {
        const idx = [8, 10, 12, 14][i];
        const root = leg.hind ? hipPoint : chestPoint;
        poseLeg(leg, root.x + (leg.hind ? 0 : 1), root.y + 10 - 1.2, root.z + leg.side * 1.8, p[idx], p[idx + 1]);
      });

      // Kepala tetap stabil walau badan bergoyang
      head.position.set(kx, ky - blade * 0.3, sway.bend);
      const c = Math.cos(s.yaw);
      const follow = 1 - Math.exp(-dt * 8);
      sway.headY += (-0.9 * c - s.lookX * 0.45 - turnRate * 0.11 - sway.headY) * follow;
      sway.headZ += (-s.lookY * 0.25 + Math.sin(phase * 2) * 0.04 * walking - sway.headZ) * follow;
      head.rotation.set(Math.sin(s.time * 0.7) * 0.04, sway.headY, sway.headZ, 'YZX');
      // Telinga rebah saat berlari atau di udara, tegak saat waspada, kadang berkedut
      const back = Math.max(running, sway.air) * 0.75 + (s.mouth > 1.2 ? 0.45 : 0) - (s.wide > 0.5 && !sway.air ? 0.12 : 0);
      sway.ears += (back - sway.ears) * (1 - Math.exp(-dt * 9));
      ears[0].rotation.z = sway.ears + Math.sin(s.time * 1.3) * 0.05 - s.ear * 0.25;
      ears[1].rotation.z = sway.ears + Math.cos(s.time * 1.1) * 0.04 + Math.max(0, Math.sin(s.time * 0.83) - 0.96) * 5;
      ears[0].rotation.y = s.lookX * 0.18;
      ears[1].rotation.y = s.lookX * 0.18;
      whiskerGroup.rotation.z = sway.y * 0.05 - sway.land * 0.08 + Math.sin(s.time * 4.3) * 0.015;
      whiskerGroup.rotation.y = Math.sin(s.time * 2.7) * 0.025 - sway.ears * 0.1;
      whiskerGroup.scale.z = 1 + Math.min(0.12, s.mouth * 0.08) + (s.wide > 0.5 ? 0.06 : 0);
      const shut = 1 - Math.max(0, Math.min(1, s.eyes));
      eyes.forEach(({ pupil, glint, upper, lower }) => {
        // Kelopak atas turun dan kelopak bawah naik; bola mata tidak ikut gepeng
        upper.rotation.z = 1.02 - shut * 2.45;
        lower.rotation.z = Math.PI - 0.95 + shut * 1.2;
        pupil.scale.set(0.22, 0.95, 0.22 + s.wide * 0.58);
        glint.visible = shut < 0.5;
      });
      mouth.scale.set(0.45, Math.max(0.03, s.mouth * 0.8), 0.65);
      chin.position.set(4.5, -3.15 - s.mouth * 0.9, 0);

      const near = Math.max(0, 1 - s.lift / (16 * u));
      const cy = Math.cos(s.yaw), sy2 = Math.sin(s.yaw);
      contacts.forEach((m, n) => {
        const idx = [8, 10, 12, 14][n];
        const side = n % 2 ? -3.2 : 3.2;
        const local = idx === undefined ? 0 : p[idx] + 0.6;
        const lateral = idx === undefined ? 0 : side;
        m.position.x = s.x + (local * cy - lateral * sy2) * u;
        m.position.z = (local * sy2 + lateral * cy) * u;
        m.scale.set((idx === undefined ? 24 : 6) * u, (idx === undefined ? 11 : 4) * u, 1);
        const touch = idx === undefined ? 0.35 + 0.65 * near : Math.max(0, 1 + p[idx + 1] / 1.6) * near;
        m.material.opacity = (idx === undefined ? 0.35 : 0.7) * touch;
      });
      sun.position.set(s.x + 45 * u, 50 * u, -5 * u);
      sun.target.position.set(s.x, 8 * u, 0);
      const cam = sun.shadow.camera;
      cam.left = cam.bottom = -40 * u;
      cam.right = cam.top = 40 * u;
      cam.near = 1;
      cam.far = 200 * u;
      cam.updateProjectionMatrix();
      renderer.render(scene, camera);
    },
    clear: () => renderer.clear(),
    dispose: () => renderer.dispose(),
  };
}