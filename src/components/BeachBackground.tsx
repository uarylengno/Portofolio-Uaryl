import React, { useEffect, useMemo, useRef } from "react";

/**
 * BeachBackground
 * Latar belakang pantai animasi (SVG + CSS, tanpa library tambahan),
 * mengikuti tata letak ilustrasi pantai milik pemilik website.
 *
 *   <section className="relative overflow-hidden">
 *     <BeachBackground />
 *     <div className="relative z-10">...konten hero...</div>
 *   </section>
 *
 * Ikan melompat (tuna, ikan terbang, marlin, kawanan sarden)
 * - Semua ikan memakai siklus yang sama (CYCLE) dan jadwal lompatan digilir
 *   (SLOT), jadi saat satu ikan melompat, ikan lain hanya berenang.
 * - Ikan yang sedang tidak melompat terlihat berenang: sirip punggung
 *   kecil membelah permukaan air dan jejak air.
 * - Lompatan berbentuk parabola, badan 3 segmen meliuk berantai, rotasi
 *   mengikuti arah lintasan, ada percikan, riak, dan tetesan air.
 *
 * Perahu nelayan melintas, dan transisi siang <-> malam (matahari terbenam,
 * langit senja, bulan terbit, lampu perahu menyala) mengikuti atribut
 * data-theme='night' pada .portfolio-app. Lama transisi: DAY_NIGHT_SECONDS.
 *
 * Efek render: procedural noise, bump map, roughness map (tekstur dibuat
 * sekali di canvas), ambient occlusion, bayangan searah matahari,
 * subsurface, pantulan planar, fresnel, rim light, kabut jarak, bloom,
 * dan tone mapping ACES (dihitung sekali pada warna, bukan filter).
 *
 * Burung camar, ikan, pohon, dan perahu digerakkan tiap frame lewat
 * satu jam bersama (useFishClock), bukan putaran CSS.
 */

const W = 2353;
const H = 1568;
const HORIZON = 940;
const view = { left: 0, width: W }; // bagian gambar yang tampak di layar

const NIGHT_STARS = [
  { x: '8%', y: '12%', size: 2, delay: 0.2 },
  { x: '15%', y: '31%', size: 3, delay: 1.1 },
  { x: '23%', y: '18%', size: 2, delay: 2.4 },
  { x: '38%', y: '9%', size: 3, delay: 1.8 },
  { x: '46%', y: '27%', size: 2, delay: 3.2 },
  { x: '53%', y: '15%', size: 2, delay: 0.5 },
  { x: '69%', y: '11%', size: 2, delay: 1.5 },
  { x: '77%', y: '28%', size: 2, delay: 3.7 },
  { x: '94%', y: '36%', size: 3, delay: 0.9 },
];

/* ------------------------------------------------------------
   JADWAL LOMPATAN
   Semua ikan punya siklus sama (detik). Tiap ikan dapat "slot"
   (detik ke berapa dalam siklus ia melompat).
   ------------------------------------------------------------ */
const CYCLE = 24;
const SLOT = {
  tunaMain: 1.5,
  sardines: 5.5,
  marlin: 9.5,
  flying: 14,
  tunaFar: 21,
};

/* ============================================================
   PROCEDURAL NOISE -> BUMP MAP + ROUGHNESS MAP
   Value noise bertumpuk yang bisa disambung (tileable). Tinggi
   permukaan diterangi dari kiri atas (bump), lalu kilap hanya
   muncul di bagian yang halus (roughness). Dibuat sekali saja.
   ============================================================ */
function tileNoise(size: number, seed: number) {
  const rnd = rockRandom(seed);
  const out = new Float32Array(size * size);
  [[8, 0.5], [16, 0.25], [32, 0.15], [64, 0.1]].forEach(([cells, amp]) => {
    const g = Array.from({ length: cells * cells }, () => rnd());
    const at = (x: number, y: number) => g[(y % cells) * cells + (x % cells)];
    for (let y = 0; y < size; y++) {
      for (let x = 0; x < size; x++) {
        const fx = (x / size) * cells, fy = (y / size) * cells;
        const ix = Math.floor(fx), iy = Math.floor(fy);
        const u = (fx - ix) ** 2 * (3 - 2 * (fx - ix));
        const v = (fy - iy) ** 2 * (3 - 2 * (fy - iy));
        const a = at(ix, iy) + (at(ix + 1, iy) - at(ix, iy)) * u;
        const b = at(ix, iy + 1) + (at(ix + 1, iy + 1) - at(ix, iy + 1)) * u;
        out[y * size + x] += (a + (b - a) * v) * amp;
      }
    }
  });
  return out;
}

function surfaceTexture(seed: number, bump: number, gloss: number) {
  if (typeof document === "undefined") return "";
  const size = 256;
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = size;
  const ctx = canvas.getContext("2d");
  if (!ctx) return "";
  const height = tileNoise(size, seed);
  const rough = tileNoise(size, seed + 101);
  const img = ctx.createImageData(size, size);
  const h = (x: number, y: number) => height[((y + size) % size) * size + ((x + size) % size)];
  const L = [-0.55, -0.65, 0.52]; // arah matahari
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const nx = (h(x - 1, y) - h(x + 1, y)) * bump;
      const ny = (h(x, y - 1) - h(x, y + 1)) * bump;
      const len = Math.hypot(nx, ny, 1);
      const diffuse = (nx * L[0] + ny * L[1] + L[2]) / len;
      const smoothness = Math.max(0, 0.62 - rough[y * size + x]) * 4;
      const spec = Math.pow(Math.max(0, diffuse), 12) * smoothness * gloss;
      const shade = diffuse - L[2] + spec;
      const i = (y * size + x) * 4;
      const c = shade > 0 ? 255 : 25;
      img.data[i] = c;
      img.data[i + 1] = shade > 0 ? 244 : 18;
      img.data[i + 2] = shade > 0 ? 220 : 30;
      img.data[i + 3] = Math.min(190, Math.abs(shade) * 230);
    }
  }
  ctx.putImageData(img, 0, 0);
  return canvas.toDataURL();
}

/* ============================================================
   ACES TONE MAPPING
   Diterapkan sekali ke semua warna SVG (jauh lebih ringan daripada
   filter yang harus dihitung ulang tiap frame).
   ============================================================ */
const ACES_EXPOSURE = 0.9;
const ACES_STRENGTH = 0.6; // 0 = warna asli, 1 = ACES penuh

function acesHex(hex: string) {
  const full = hex.length === 4 ? hex.replace(/[0-9a-f]/gi, "$&$&") : hex;
  return (
    "#" +
    [1, 3, 5]
      .map((i) => {
        const c = parseInt(full.slice(i, i + 2), 16) / 255;
        const x = Math.pow(c, 2.2) * ACES_EXPOSURE;
        const y = clamp01((x * (2.51 * x + 0.03)) / (x * (2.43 * x + 0.59) + 0.14));
        const v = c + (Math.pow(y, 1 / 2.2) - c) * ACES_STRENGTH;
        return Math.round(clamp01(v) * 255).toString(16).padStart(2, "0");
      })
      .join("")
  );
}

function useToneMapping(ref: React.RefObject<HTMLDivElement | null>) {
  useEffect(() => {
    const root = ref.current;
    if (!root || root.dataset.graded) return; // jangan sampai dua kali
    root.dataset.graded = "1";
    root.querySelectorAll(".bb-layer [fill], .bb-layer [stroke], .bb-layer [stop-color]").forEach((el) => {
      // mask, clip, dan warna sambungan ke halaman tidak diubah
      if (el.closest("mask, clipPath, [data-raw]")) return;
      for (const name of ["fill", "stroke", "stop-color"]) {
        const value = el.getAttribute(name);
        if (value && /^#([0-9a-f]{3}|[0-9a-f]{6})$/i.test(value)) el.setAttribute(name, acesHex(value));
      }
    });
  }, [ref]);
}

// Tinggi ombak: tiga gelombang dengan arah dan laju berbeda saling
// bertemu, jadi bentuknya terus berubah, tidak sekadar digeser.
type Wave = { y: number; amp: number; wl: number; speed: number; color: string; opacity: number };

const WAVES: Wave[] = [
  { y: 985, amp: 8, wl: 520, speed: 24, color: "#25c6e2", opacity: 0.45 },
  { y: 1040, amp: 10, wl: 420, speed: -19, color: "#1fb7dc", opacity: 0.42 },
  { y: 1075, amp: 12, wl: 600, speed: 15, color: "#19b5e0", opacity: 0.4 },
  { y: 1160, amp: 14, wl: 480, speed: -12, color: "#5ff0fa", opacity: 0.4 },
  { y: 1235, amp: 16, wl: 700, speed: 11, color: "#6df2fa", opacity: 0.45 },
  { y: 1320, amp: 14, wl: 560, speed: -9, color: "#9bf6f6", opacity: 0.4 },
];

function waveHeight(w: Wave, x: number, t: number) {
  const k = (Math.PI * 2) / w.wl;
  const v = ((w.speed < 0 ? -1 : 1) * Math.PI * 2) / Math.abs(w.speed);
  const h =
    0.58 * Math.sin(k * x - v * t + w.y) +
    0.3 * Math.sin(1.73 * k * x + v * t * 0.83 + 1.7) +
    0.14 * Math.sin(3.1 * k * x - v * t * 1.9 + 4);
  return h + 0.22 * h * h - 0.08; // puncak lebih runcing, lembah lebih landai
}

function wavePaths(w: Wave, t: number) {
  let line = "";
  for (let x = -40; x <= W + 40; x += 42) line += `${line ? "L" : "M"}${x} ${(w.y - w.amp * waveHeight(w, x, t)).toFixed(1)}`;
  return { line, body: `${line}V${H}H-40Z` };
}

const Sea: React.FC<Wave & { id: number }> = ({ id, ...w }) => {
  const body = useRef<SVGPathElement>(null);
  const glow = useRef<SVGPathElement>(null);
  const shade = useRef<SVGPathElement>(null);
  useTicker((t) => {
    const s = wavePaths(w, t);
    set(body.current, "d", s.body);
    set(glow.current, "d", s.line);
    set(shade.current, "d", s.line);
  });
  const s = wavePaths(w, 0);
  return (
    <g>
      <linearGradient id={`bb-wave-${id}`} x1="0" y1={w.y - w.amp} x2="0" y2={w.y + 150} gradientUnits="userSpaceOnUse">
        <stop offset="0" stopColor={w.color} stopOpacity="0" />
        <stop offset="0.13" stopColor={w.color} stopOpacity={w.opacity * 1.2} />
        <stop offset="1" stopColor={w.color} stopOpacity={w.opacity * 0.45} />
      </linearGradient>
      <path ref={body} d={s.body} fill={`url(#bb-wave-${id})`} />
      {/* lembah gelap di depan puncak, puncak tembus cahaya */}
      <path ref={shade} d={s.line} fill="none" stroke="#04628c" strokeWidth={w.amp * 1.4} opacity="0.05" transform={`translate(0 ${w.amp * 1.3})`} />
      <path ref={glow} d={s.line} fill="none" stroke="#a6ffe4" strokeWidth={w.amp * 0.9} opacity="0.07" transform={`translate(0 ${w.amp * 0.3})`} />
    </g>
  );
};

// Piringan matahari yang halus: tengah putih hangat, tepi keemasan yang
// memudar lembut, tanpa butiran atau bintik. Dibuat sekali di canvas.
function sunTexture() {
  if (typeof document === "undefined") return "";
  const size = 256;
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = size;
  const ctx = canvas.getContext("2d");
  if (!ctx) return "";
  const c = size / 2;
  const glow = ctx.createRadialGradient(c, c, 0, c, c, size * 0.5);
  glow.addColorStop(0, "#fffef6");
  glow.addColorStop(0.55, "#fff8da");
  glow.addColorStop(0.82, "#ffe7a0");
  glow.addColorStop(0.91, "#ffd87a");
  glow.addColorStop(0.95, "rgba(255, 212, 112, 0.75)");
  glow.addColorStop(1, "rgba(255, 205, 100, 0)");
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, size, size);
  return canvas.toDataURL();
}

// Awan kumulus: noise bertumpuk di dalam gumpalan-gumpalan, alas agak rata,
// puncak putih terkena matahari dan bawahnya kebiruan.
function cloudTexture(seed: number) {
  if (typeof document === "undefined") return "";
  const w = 384, h = 160, size = 256;
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext("2d");
  if (!ctx) return "";
  const noise = tileNoise(size, seed);
  const at = (x: number, y: number) => noise[(Math.floor(y) % size) * size + (Math.floor(x) % size)];
  const rnd = rockRandom(seed + 5);
  const puffs = Array.from({ length: 9 }, (_, i) => {
    const u = (i + 0.5) / 9;
    const r = 20 + Math.sin(Math.PI * u) * 34 * (0.6 + rnd() * 0.6);
    return [54 + u * (w - 108) + (rnd() - 0.5) * 22, 116 - r * 0.55, r];
  });
  const img = ctx.createImageData(w, h);
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      let body = -0.9; // di luar gumpalan harus benar-benar bening
      for (const [px, py, r] of puffs) body = Math.max(body, 1 - Math.hypot((x - px) / 1.25, y - py) / r);
      const grain = (at(x, y * 1.4) - 0.5) * 1.5 + (at(x * 3 + 71, y * 3) - 0.5) * 0.6;
      const base = clamp01((128 - y) / 20);
      const edge = clamp01(Math.min(x, w - x, y) / 22);
      const alpha = clamp01((body + grain * 0.75) * 2.1) * base * edge;
      const shade = clamp01((y - 55) / 70 - grain * 0.6);
      const i = (y * w + x) * 4;
      img.data[i] = 255 - shade * 70;
      img.data[i + 1] = 255 - shade * 48;
      img.data[i + 2] = 255 - shade * 22;
      img.data[i + 3] = alpha * 235;
    }
  }
  ctx.putImageData(img, 0, 0);
  return canvas.toDataURL();
}

// [x, y, lebar, kecepatan, kepekatan, bentuk]
const CLOUDS = [
  [150, 150, 520, 5, 0.9, 0],
  [980, 330, 300, 3.4, 0.75, 1],
  [1330, 120, 430, 4.4, 0.85, 2],
  [1930, 420, 340, 2.8, 0.7, 3],
  [420, 590, 250, 2, 0.55, 4],
  [1250, 560, 210, 1.7, 0.5, 5],
];

const Clouds: React.FC = () => {
  const textures = useMemo(() => [31, 87, 143, 59, 107, 171].map((seed) => cloudTexture(seed)), []);
  const root = useRef<SVGGElement>(null);
  const place = (c: number[], t: number) => `translate(${mod(c[0] + t * c[3] + c[2], W + c[2]) - c[2]} ${c[1]})`;
  useTicker((t) => {
    Array.from(root.current?.children ?? []).forEach((el, i) => set(el, "transform", place(CLOUDS[i], t)));
  });
  return (
    <g ref={root}>
      {CLOUDS.map((c, i) => (
        <g key={i} transform={place(c, 0)}>
          <image href={textures[c[5]]} width={c[2]} height={(c[2] * 160) / 384} opacity={c[4]} preserveAspectRatio="none" />
        </g>
      ))}
    </g>
  );
};

// Riak halus permukaan: dua lapis tekstur noise yang bergerak berlawanan
function waterTexture(seed: number) {
  if (typeof document === "undefined") return "";
  const size = 256;
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = size;
  const ctx = canvas.getContext("2d");
  if (!ctx) return "";
  const noise = tileNoise(size, seed);
  const img = ctx.createImageData(size, size);
  for (let i = 0; i < noise.length; i++) {
    const v = noise[i] - 0.52;
    img.data[i * 4] = v > 0 ? 205 : 0;
    img.data[i * 4 + 1] = v > 0 ? 255 : 80;
    img.data[i * 4 + 2] = v > 0 ? 250 : 130;
    img.data[i * 4 + 3] = Math.min(120, Math.abs(v) * 520);
  }
  ctx.putImageData(img, 0, 0);
  return canvas.toDataURL();
}

// Riak berperspektif: di cakrawala kecil dan rapat, makin dekat makin besar.
function waveMarks(seed: number, from: number, to: number) {
  const rnd = rockRandom(seed);
  let dark = "", light = "";
  for (let y = HORIZON + 8; y < to; ) {
    const d = (y - HORIZON) / 450;
    const len = 9 + d * 62;
    for (let x = -60 + rnd() * len; y >= from && x < W + 60; x += len * (1.5 + rnd() * 2.2)) {
      const l = len * (0.45 + rnd());
      const yy = y + (rnd() - 0.5) * (4 + d * 14);
      // ada petak air tenang dan petak beriak (hembusan angin)
      if (Math.sin(x * 0.0052 + yy * 0.031) + Math.sin(x * 0.0017 - yy * 0.047) + Math.sin(x * 0.011 + yy * 0.013) < -0.55) continue;
      const h = (0.8 + d * 4.6) * (0.5 + rnd());
      // lembah gelap berbentuk lensa, lalu bibir puncak yang terang di bawahnya
      dark += `M${x.toFixed(0)} ${yy.toFixed(1)}q${(l / 2).toFixed(0)} ${(-h).toFixed(1)} ${l.toFixed(0)} 0q${(-l / 2).toFixed(0)} ${(h * 0.35).toFixed(1)} ${(-l).toFixed(0)} 0z`;
      if (rnd() < 0.34) {
        const w2 = l * (0.6 + rnd() * 1.1), lift = (rnd() - 0.5) * h;
        light += `M${x.toFixed(0)} ${(yy + h * 0.5).toFixed(1)}q${(w2 * 0.3).toFixed(0)} ${(h * 0.9).toFixed(1)} ${(w2 * 0.55).toFixed(0)} ${(h * 0.25 + lift).toFixed(1)}t${(w2 * 0.45).toFixed(0)} ${(-h * 0.3).toFixed(1)}q${(-w2 * 0.4).toFixed(0)} ${(h * 0.1).toFixed(1)} ${(-w2).toFixed(0)} ${(-lift).toFixed(1)}`;
      }
    }
    y += 4.5 + d * 17;
  }
  return { dark, light };
}

// dipasang per lapisan laut (from-to) supaya tidak menimpa pulau dan pohon
const WaveDetail: React.FC<{ from: number; to: number }> = ({ from, to }) => {
  const layers = useMemo(() => [waveMarks(61, from, to), waveMarks(97, from, to)], [from, to]);
  const root = useRef<SVGGElement>(null);
  useTicker((t) => {
    Array.from(root.current?.children ?? []).forEach((el, i) => {
      set(el, "transform", `translate(${Math.sin(t * 0.55 + i * 3.1) * 14} ${Math.sin(t * 1.15 + i * 2.2) * 2.2})`);
      set(el, "opacity", 0.55 + 0.4 * Math.sin(t * 0.9 + i * Math.PI));
    });
  });
  return (
    <g ref={root}>
      {layers.map((m, i) => (
        <g key={i} opacity="0.7">
          <path d={m.dark} fill="#056a92" opacity="0.3" />
          <path d={m.light} fill="#d6fdfb" opacity="0.42" />
        </g>
      ))}
    </g>
  );
};

// Pantulan gunung di air: dicerminkan, dipipihkan, dan terpotong riak
const MountainReflection: React.FC = () => {
  const shapes = useMemo(
    () =>
      [
        { pts: ridge(FAR_RANGE.points, 46, FAR_SEED), color: "#4f83ae", k: 0.3 },
        { pts: ridge(NEAR_RANGE.points, 46, NEAR_SEED), color: "#1f5566", k: 0.36 },
      ].map(({ pts, color, k }) => ({
        color,
        d: `M-60 ${HORIZON}${pts.map(([x, y]) => `L${x.toFixed(0)} ${(HORIZON + (HORIZON - y) * k).toFixed(1)}`).join("")}L${W + 60} ${HORIZON}Z`,
      })),
    []
  );
  // celah riak acak: makin ke bawah makin lebar dan makin jarang utuh
  const slits = useMemo(() => {
    const rnd = rockRandom(313);
    let d = "";
    for (let y = HORIZON + 4; y < HORIZON + 160; y += 2.4 + rnd() * 3) {
      const depth = (y - HORIZON) / 160;
      for (let x = -80 + rnd() * 120; x < W + 80; x += 50 + rnd() * 150) {
        const l = 30 + rnd() * 130;
        const h = 0.8 + depth * 5 * rnd();
        d += `M${x.toFixed(0)} ${y.toFixed(1)}q${(l / 2).toFixed(0)} ${(-h).toFixed(1)} ${l.toFixed(0)} 0q${(-l / 2).toFixed(0)} ${h.toFixed(1)} ${(-l).toFixed(0)} 0z`;
      }
    }
    return d;
  }, []);
  return (
    <g mask="url(#bb-mirrormask)">
      <g filter="url(#bb-mirrorblur)">
  {shapes.map((m) => (
          <path key={m.color} d={m.d} fill={m.color} opacity="0.3" />
        ))}
      </g>
      <path d={slits} fill="#5fc4d6" opacity="0.28" />
    </g>
  );
};

const Ripples: React.FC<{ href: string; id: string; top: number }> = ({ href, id, top }) => {
  return (
    <g>
      <pattern id={`${id}-a`} width="620" height="110" patternUnits="userSpaceOnUse">
        <image href={href} width="620" height="110" preserveAspectRatio="none" />
      </pattern>
      <pattern id={`${id}-b`} width="430" height="74" patternUnits="userSpaceOnUse">
        <image href={href} width="430" height="74" preserveAspectRatio="none" />
      </pattern>
      <rect y={top} width={W} height={H - top} fill={`url(#${id}-a)`} opacity="0.34" />
      <rect y={top + 70} width={W} height={H - top} fill={`url(#${id}-b)`} opacity="0.24" />
    </g>
  );
};

/* ============================================================
   POHON KELAPA (digerakkan angin, bukan sekadar diputar)
   - Batang melengkung: pangkal diam, pucuk paling banyak bergerak.
   - Tiap pelepah punya irama sendiri dan sedikit tertinggal
     dari batang, anak daunnya ikut bergetar.
   - Angin datang berupa hembusan yang menjalar dari kiri ke kanan.
   ============================================================ */

// arah pelepah (derajat) dan panjangnya
// Garis tepi pasir dan hiasannya
const SAND_EDGE = `M0 1372 C 260 1340 470 1400 760 1384 C 1040 1368 1210 1420 1520 1392 C 1820 1366 2060 1340 ${W} 1362`;
const SAND_RIPPLES = [
  [60, 1424, 190], [330, 1450, 150], [640, 1420, 210], [880, 1478, 180], [1130, 1446, 230],
  [1420, 1430, 170], [150, 1492, 220], [520, 1508, 260], [1240, 1510, 200], [1650, 1520, 220],
];
const SHELLS = [
  [190, 1440, 15, -20], [262, 1470, 9, 30], [330, 1418, 8, 0], [760, 1442, 13, 25], [815, 1462, 8, -40],
  [905, 1416, 7, 10], [1150, 1482, 12, -15], [1215, 1428, 9, 35], [1290, 1462, 7, 0], [620, 1478, 10, -30],
];

const FRONDS: [number, number][] = [
  [112, 86], [66, 78], // dua yang paling belakang: pelepah kering
  // lapisan belakang (lebih gelap)
  [-78, 100], [-122, 116], [-42, 128], [-160, 126], [-4, 126], [184, 118], [40, 112], [140, 114],
  // lapisan depan
  [-100, 108], [-60, 128], [-142, 134], [-22, 142], [-174, 136], [20, 128], [160, 126],
];

// kekuatan angin, kira-kira -1 sampai 1
function windAt(t: number, phase: number) {
  const gust = 0.65 + 0.35 * Math.sin(t * 0.23 + phase * 0.6);
  return gust * (0.6 * Math.sin(t * 0.8 + phase) + 0.28 * Math.sin(t * 1.7 + phase * 1.7) + 0.12 * Math.sin(t * 3.3 + phase));
}

// Batang disusun dari ruas-ruas bekas pelepah: pangkal membengkak, makin ke
// atas makin ramping, sisi kiri kena matahari dan sisi kanan teduh.
const RINGS = 24;
function trunkShape(t: number, phase: number, height: number, lean: number) {
  const bend = (windAt(t, phase) + 0.25) * height * 0.045;
  const tipX = lean + bend;
  const tipY = -height + Math.abs(bend) * 0.12;
  const cx = lean * 0.15 + bend * 0.2;
  const cy = -height * 0.55;
  const n = (v: number) => v.toFixed(1);

  // titik pada batang: u = ketinggian (0-1), side = -1 tepi kiri, 1 tepi kanan
  const at = (u: number, side: number, flare = 1) => {
    const x = 2 * (1 - u) * u * cx + u * u * tipX;
    const y = 2 * (1 - u) * u * cy + u * u * tipY;
    const tx = 2 * (1 - u) * cx + 2 * u * (tipX - cx);
    const ty = 2 * (1 - u) * cy + 2 * u * (tipY - cy);
    const len = Math.hypot(tx, ty) || 1;
    const half = (8.6 - 4.6 * u + 6 * Math.pow(Math.max(0, 1 - u * 7), 2)) * flare;
    return `${n(x - (ty / len) * side * half)} ${n(y + (tx / len) * side * half)}`;
  };

  let body = "", shade = "", light = "", rings = "", edges = "", fibers = "";
  const joint = (i: number) => (i <= 0 ? 0 : i >= RINGS ? 1 : (i + 0.36 * Math.sin(i * 12.9 + height * 0.7)) / RINGS);
  for (let i = 0; i < RINGS; i++) {
    const u0 = joint(i), u1 = Math.min(1, joint(i + 1) + 0.08 / RINGS);
    const mid = (u0 + u1) / 2;
    const band = (from: number, to: number) =>
      `M${at(u0, from, 0.9)} L${at(u1, from, 1.12)} L${at(u1, to, 1.12)} L${at(u0, to, 0.9)}Z`;
    body += band(-1, 1);
    shade += band(0.15, 1);
    light += band(-0.82, -0.42);
    // bibir ruas yang menonjol dan celah di bawahnya
    rings += `M${at(u0, -0.95, 0.92)} Q${at(u0 - 0.35 / RINGS, i % 2 ? 0.15 : -0.15, 0.3)} ${at(u0, 0.95, 0.92)}`;
    edges += `M${at(u1 - 0.3 / RINGS, -0.95, 1.1)} L${at(u1 - 0.22 / RINGS, 0.4, 1.05)}`;
    // serat kulit kayu yang retak-retak
    for (let k = 0; k < 4; k++) {
      const side = -0.8 + ((i * 7 + k * 13) % 17) / 10;
      fibers += `M${at(u0 + 0.12 / RINGS, side)} L${at(mid + ((k % 3) * 0.12) / RINGS, side + 0.06)}`;
    }
  }

  return { tipX, tipY, body, shade, light, rings, edges, fibers, rim: "M" + Array.from({ length: 13 }, (_, i) => at(i / 12, -0.92)).join("L") };
}

// Satu pelepah: tulang daun yang meruncing + anak daun panjang di kedua sisinya.
// Tiap anak daun dilipat: separuh terang, separuh teduh, dengan urat tengah.
function frondShape(t: number, phase: number, index: number, angle: number, length: number) {
  const a = (angle * Math.PI) / 180;
  const wind = windAt(t - 0.3 - index * 0.04, phase); // tertinggal dari batang
  const flutter = Math.sin(t * (2.1 + (index % 4) * 0.35) + index * 2.3 + phase) * (0.5 + Math.abs(wind));
  const push = wind * 18 + 6;

  const x1 = Math.cos(a) * length * 0.5 + push * 0.3;
  const y1 = Math.sin(a) * length * 0.55 - 30;
  const x2 = Math.cos(a) * length + push + flutter * 2;
  const y2 = Math.sin(a) * length * 0.5 + 44 + flutter * 6 - wind * 5;

  let leaves = "", folds = "", veins = "", tips = "";
  const upper: string[] = [], lower: string[] = [];
  const n = (v: number) => v.toFixed(1);
  const curve = (u: number) => {
    const x = 2 * (1 - u) * u * x1 + u * u * x2;
    const y = 2 * (1 - u) * u * y1 + u * u * y2;
    const heading = Math.atan2(2 * (1 - u) * y1 + 2 * u * (y2 - y1), 2 * (1 - u) * x1 + 2 * u * (x2 - x1));
    return { x, y, heading };
  };

  for (let i = 0; i <= 8; i++) {
    const u = i / 8;
    const c = curve(u);
    const half = 3.4 * (1 - u) + 0.4;
    upper.push(`${n(c.x - Math.sin(c.heading) * half)} ${n(c.y + Math.cos(c.heading) * half)}`);
    lower.unshift(`${n(c.x + Math.sin(c.heading) * half)} ${n(c.y - Math.cos(c.heading) * half)}`);
  }

  const COUNT = 23;
  for (let k = 1; k <= COUNT; k++) {
    const u = k / (COUNT + 1);
    const { x, y, heading } = curve(u);
    for (const side of [-1, 1]) {
      // panjang tiap helai sedikit berbeda supaya tidak seperti sisir
      const vary = 0.8 + 0.34 * Math.abs(Math.sin(k * 7.3 + index * 3.1 + side));
      const size = (12 + 38 * Math.sin(Math.PI * Math.min(1, u * 0.9 + 0.05))) * vary;
      const spread = heading + side * (0.95 - u * 0.45) + Math.sin(t * 4.2 + k * 0.9 + index + side) * 0.05 * (1 + Math.abs(wind));
      const droop = size * (0.42 + 0.2 * Math.abs(Math.sin(k * 2.9 + index)));
      const tx = x + Math.cos(spread) * size + wind * 5;
      const ty = y + Math.sin(spread) * size + droop;
      const mx = x + Math.cos(spread) * size * 0.58;
      const my = y + Math.sin(spread) * size * 0.58 + droop * 0.16;
      // lebar helai tegak lurus arahnya
      const len = Math.hypot(tx - x, ty - y) || 1;
      const px = (-(ty - y) / len) * 2.7, py = ((tx - x) / len) * 2.7;
      const bx = Math.cos(heading) * 2.4, by = Math.sin(heading) * 2.4;
      const tip = `${n(tx)} ${n(ty)}`;

      leaves += `M${n(x - bx)} ${n(y - by)}Q${n(mx + px)} ${n(my + py)} ${tip}Q${n(mx - px)} ${n(my - py)} ${n(x + bx)} ${n(y + by)}Z`;
      folds += `M${n(x)} ${n(y)}Q${n(mx)} ${n(my)} ${tip}Q${n(mx - px)} ${n(my - py)} ${n(x + bx)} ${n(y + by)}Z`;
      veins += `M${n(x)} ${n(y)}Q${n(mx)} ${n(my)} ${tip}`;
      if ((k * 5 + index * 3 + side) % 6 === 0) {
        // ujung helai yang mengering
        tips += `M${n(mx * 0.45 + tx * 0.55)} ${n(my * 0.45 + ty * 0.55)}L${tip}`;
      }
    }
  }
  return { rib: `M${upper.join("L")}L${lower.join("L")}Z`, leaves, folds, veins, tips };
}

/* Buah kelapa: berlekuk tiga, berserat, dengan kelopak di pangkalnya */
const Coconut: React.FC<{ x: number; y: number; r: number; turn: number; ripe?: boolean }> = ({ x, y, r, turn, ripe }) => {
  const husk = `M0 ${-r} C ${r * 0.75} ${-r * 1.02} ${r * 1.02} ${-r * 0.25} ${r * 0.86} ${r * 0.4} C ${r * 0.68} ${r * 0.98} ${r * 0.25} ${r * 1.2} 0 ${r * 1.18} C ${-r * 0.35} ${r * 1.16} ${-r * 0.8} ${r * 0.9} ${-r * 0.92} ${r * 0.3} C ${-r * 1.04} ${-r * 0.35} ${-r * 0.72} ${-r * 1.02} 0 ${-r}Z`;
  return (
    <g transform={`translate(${x} ${y}) rotate(${turn})`}>
      <path d={husk} transform="translate(1.6 1.8)" fill="#1d1406" opacity="0.4" />
      <path d={husk} fill={`url(#bb-coco-${ripe ? "ripe" : "young"})`} />
      {/* lekuk sabut */}
      <path d={`M${-r * 0.1} ${-r * 0.8} Q ${-r * 0.62} ${r * 0.1} ${-r * 0.1} ${r * 1.1} M${r * 0.15} ${-r * 0.8} Q ${r * 0.68} ${r * 0.1} ${r * 0.1} ${r * 1.08}`} fill="none" stroke={ripe ? "#4a2f14" : "#4f6316"} strokeWidth={r * 0.1} opacity="0.55" />
      {/* serat dan bintik kulit */}
      <path
        d={Array.from({ length: 16 }, (_, i) => {
          const px = (((i * 37) % 21) / 10 - 1) * r * 0.68;
          const py = (((i * 53) % 23) / 11 - 0.85) * r * 0.8;
          return `M${px.toFixed(1)} ${py.toFixed(1)}l${(px * 0.08).toFixed(1)} ${(r * 0.24).toFixed(1)}`;
        }).join("")}
        fill="none"
        stroke={ripe ? "#e0bd7c" : "#e4ee8e"}
        strokeWidth="0.55"
        opacity="0.7"
      />
      {Array.from({ length: 9 }, (_, i) => (
        <circle key={i} cx={(((i * 29) % 17) / 8 - 1) * r * 0.65} cy={(((i * 43) % 19) / 9 - 0.9) * r * 0.8} r={0.5 + (i % 3) * 0.28} fill={ripe ? "#3d2710" : "#6a5a14"} opacity="0.6" />
      ))}
      {/* kilap */}
      <ellipse cx={-r * 0.38} cy={-r * 0.3} rx={r * 0.2} ry={r * 0.34} transform={`rotate(28 ${-r * 0.38} ${-r * 0.3})`} fill="#fff8cf" opacity="0.42" />
      {/* kelopak pangkal */}
      <path d={`M${-r * 0.66} ${-r * 0.72} Q ${-r * 0.42} ${-r * 0.5} ${-r * 0.28} ${-r * 0.74} Q ${-r * 0.08} ${-r * 0.42} ${r * 0.12} ${-r * 0.74} Q ${r * 0.42} ${-r * 0.46} ${r * 0.66} ${-r * 0.72} Q ${r * 0.3} ${-r * 1.24} 0 ${-r * 1.2} Q ${-r * 0.36} ${-r * 1.22} ${-r * 0.66} ${-r * 0.72}Z`} fill="#8a7a2c" stroke="#4d3d12" strokeWidth="0.7" />
    </g>
  );
};

// Gundukan pasir yang menimbun pangkal tanaman agar menyatu dengan pantai
const SandFoot: React.FC<{ w?: number; roots?: string }> = ({ w = 1, roots }) => {
  const mound = "M-50 9 C -36 3 -24 -7 -10 -6 C 0 -3 12 -9 24 -4 C 36 0 44 5 56 9 C 30 18 -24 18 -50 9 Z";
  return (
    <g>
      <g transform={`scale(${w} 1)`}>
        <path d={mound} transform="translate(0 2) scale(1.25 1.15)" fill="url(#bb-mound)" opacity="0.5" />
        <path d={mound} fill="url(#bb-mound)" />
        <path d={mound} fill="url(#bb-grain)" opacity="0.7" />
        <path d={mound} fill="url(#bb-sandtex)" opacity="0.85" />
        {/* sisi teduh dan sisi yang kena matahari */}
        <path d="M2 -3 C 18 -7 34 0 52 9 C 36 9 18 4 2 -3 Z" fill="#a9743c" opacity="0.25" />
        <path d="M-40 5 C -28 -3 -18 -7 -8 -5" fill="none" stroke="#ffe9c2" strokeWidth="2" strokeLinecap="round" opacity="0.8" />
      </g>
      {roots && (
        <>
          {/* akar menyembul, ujungnya tertimbun pasir */}
          <path d="M-7 -5 Q -10 2 -22 6 M-3 -3 Q -5 4 -9 9 M4 -3 Q 6 4 12 8 M7 -5 Q 11 1 23 5" fill="none" stroke={roots} strokeWidth="3.4" strokeLinecap="round" />
          <path d="M-28 6 Q -18 2 -10 8 Q -2 5 6 8 Q 16 3 28 6 Q 8 14 -28 6 Z" fill="#f6c27a" opacity="0.95" />
        </>
      )}
      {/* rumput kecil, kerikil, dan butiran pasir */}
      <g transform={`scale(${w} 1)`}>
        <path d="M-34 8 q -3 -10 -10 -14 M-32 8 q 0 -11 3 -17 M-30 8 q 4 -8 11 -10 M32 9 q -2 -10 -8 -13 M34 9 q 2 -12 8 -16 M36 9 q 5 -6 11 -7" fill="none" stroke="#7d9a3a" strokeWidth="1.6" strokeLinecap="round" />
        {[[-44, 12, 2.4], [-22, 13, 1.6], [-4, 15, 2], [18, 13, 1.4], [40, 14, 2.6], [58, 11, 1.5]].map(([x, y, r]) => (
          <ellipse key={x} cx={x} cy={y} rx={r} ry={r * 0.65} fill="#b9874f" opacity="0.7" />
        ))}
      </g>
    </g>
  );
};

const Palm: React.FC<{
  x: number;
  y: number;
  height: number;
  lean: number;
  scale?: number;
  delay?: number;
  trunk?: string;
  nuts?: number; // jumlah buah kelapa (0 = tidak berbuah)
  ground: string; // id pulau, agar bayangan hanya jatuh di pasir
}> = ({ x, y, height, lean, scale = 1, delay = 0, trunk = "#8d6c4b", nuts = 0, ground }) => {
  // tajuk mengikuti tinggi batang: pohon muda tajuknya lebih kecil
  const own = FRONDS.map(([angle, length], i) => [
    angle + (dice(i, height) - 0.5) * 30,
    length * (0.72 + dice(i, height + 7) * 0.5) * (dice(i, x) < 0.2 ? 0.55 : 1),
  ]);
  const size = Math.min(1.08, Math.max(0.7, 0.45 + height / 600));
  const tilt = (dice(x, 3) - 0.5) * 36;
  const wideness = 0.8 + dice(x, 5) * 0.36, tallness = 0.76 + dice(x, 9) * 0.46;
  const phase = delay - x * 0.002;
  const body = useRef<SVGPathElement>(null);
  const rings = useRef<SVGPathElement>(null);
  const crown = useRef<SVGGElement>(null);
  const shade = useRef<SVGPathElement>(null);
  const shadeCrown = useRef<SVGGElement>(null);
  // posisi bayangan tajuk di tanah, tepat di ujung bayangan batang
  const fallen = (tipX: number, tipY: number) =>
    `translate(${tipX - 0.3 * tipY} ${8 - 0.03 * tipY}) scale(${size} ${size * 0.26})`;
  const underCrown = useRef<SVGEllipseElement>(null);
  const rim = useRef<SVGPathElement>(null);
  const sides = useRef<SVGPathElement>(null);
  const light = useRef<SVGPathElement>(null);
  const edges = useRef<SVGPathElement>(null);
  const fibers = useRef<SVGPathElement>(null);

  const whole = useRef<SVGGElement>(null);
  const whole2 = useRef<SVGGElement>(null);
  // Geometri digambar sekali; angin menggerakkannya lewat rotasi tiap frame,
  // sehingga ayunannya mulus. Pelepah menyusul batang dengan jeda berbeda.

  // gambar awal (juga dipakai saat "reduce motion")
  const start = trunkShape(0, phase, height, lean);

  return (
    <g>
      {/* bayangan asli bentuk pohon: matahari di kiri atas, jatuh ke kanan */}
      <g clipPath={`url(#${ground})`}>
        <g data-dn="shadow">
          <g transform={`translate(${x} ${y + 2}) scale(${scale})`} opacity="0.26" fill="#3d220c">
            <path ref={shade} d={start.body} transform="matrix(1 0 -0.3 -0.03 0 0)" />
            <g ref={shadeCrown} transform={fallen(start.tipX, start.tipY)} stroke="#3d220c" strokeWidth="2.5">
              {own.map(([angle, length], i) => (
                <path key={i} d={frondShape(0, phase, i, angle, length).leaves} />
              ))}
            </g>
          </g>
        </g>
      </g>
      <g transform={`translate(${x} ${y}) scale(${scale})`}>
      {/* bayangan kontak di pangkal */}
      <ellipse cx="14" cy="5" rx="46" ry="11" fill="url(#bb-ao)" />
      <g ref={whole}>
      <path ref={body} d={start.body} fill={trunk} />
      <path ref={sides} d={start.shade} fill="#2f1d0c" opacity="0.36" />
      <path ref={light} d={start.light} fill="#efd3a6" opacity="0.38" />
      <path ref={fibers} d={start.fibers} fill="none" stroke="#3f2a17" strokeWidth="0.7" opacity="0.6" />
      <path ref={rings} d={start.rings} fill="none" stroke="#3d2814" strokeWidth="1.3" strokeLinecap="round" opacity="0.55" />
      <path ref={edges} d={start.edges} fill="none" stroke="#e6c798" strokeWidth="1.1" strokeLinecap="round" opacity="0.7" />
      {/* rim light di sisi yang kena matahari */}
      <path ref={rim} d={start.rim} fill="none" stroke="#ffe3ad" strokeWidth="1.3" opacity="0.6" />
      </g>
      <SandFoot roots={trunk} />
      <g ref={whole2}>
      {/* batang di bawah tajuk ikut teduh */}
      <ellipse ref={underCrown} cx={start.tipX} cy={start.tipY + 26 * size} rx={24 * size} ry={40 * size} fill="url(#bb-ao)" />
      <g ref={crown} transform={`translate(${start.tipX} ${start.tipY}) rotate(${tilt}) scale(${size * wideness} ${size * tallness})`}>
        {own.map(([angle, length], i) => {
          const frond = frondShape(0, phase, i, angle, length);
          return (
            <g key={i}>
              <path d={frond.leaves} fill={i < 1 ? "#8d6f3c" : i < 2 ? "#7c7a31" : i < 10 ? ["#1c5219", "#25631d"][i % 2] : `url(#bb-sss-${i % 3})`} />
              <path d={frond.rib} fill={i < 1 ? "#735a2c" : i < 2 ? "#77742c" : i < 10 ? "#5d7a26" : "#b9ae45"} />
              <path d={frond.veins} fill="none" stroke={i < 2 ? "#b9a45c" : i < 10 ? "#5c9440" : "#d8f27e"} strokeWidth="0.6" opacity="0.7" />
              <path d={frond.folds} fill="#06220a" opacity="0.3" />
              <path d={frond.tips} fill="none" stroke="#a8903c" strokeWidth="0.8" strokeLinecap="round" opacity="0.7" />
            </g>
          );
        })}
        {/* buah kelapa: setandan, dari yang belakang ke depan */}
        {nuts > 0 && (
          <g transform="scale(1.15)">
            <path d="M0 -2 Q -7 3 -10 7 M0 -2 Q 5 5 9 8 M0 -2 Q 0 7 1 12" fill="none" stroke="#8c8a2e" strokeWidth="2.4" strokeLinecap="round" />
            {/* bayangan tandan pada daun di belakangnya */}
            <ellipse cx="6" cy="17" rx="19" ry="15" fill="url(#bb-ao)" />
            {([[-9, 8, 6.6, 24, true], [9, 9, 6.8, -22, false], [-4, 14, 7.2, 8, false], [5, 16, 6.6, -10, true], [1, 7, 5.8, -3, false]] as const)
              .slice(5 - nuts)
              .map(([cx, cy, r, turn, ripe], i) => (
                <Coconut key={i} x={cx} y={cy} r={r} turn={turn} ripe={ripe} />
              ))}
          </g>
        )}
        {/* serabut pelepah di pangkal tajuk */}
        <path d="M-9 -3 q -3 9 -1 16 M-4 -4 q -1 8 -4 12 M5 -4 q 2 8 5 13 M9 -3 q 4 7 2 15" fill="none" stroke="#9a7a45" strokeWidth="1.2" opacity="0.8" />
      </g>
      </g>
      </g>
    </g>
  );
};

/* ============================================================
   BATU KARANG
   Bentuknya tidak beraturan (acak tapi selalu sama), dengan sisi
   terang-gelap, retakan, bintik, lumut, bagian basah, dan buih.
   Matahari ada di kiri atas, jadi sisi kiri atas paling terang.
   ============================================================ */
function rockRandom(seed: number) {
  let a = seed;
  return () => {
    a = (a * 16807) % 2147483647;
    return a / 2147483647;
  };
}

const smoothPath = (pts: number[][]) =>
  pts.reduce((d, [x, y], i) => {
    const [nx, ny] = pts[(i + 1) % pts.length];
    // sudut dibulatkan sedikit, tetap terasa keras seperti batu
    const ax = x + (nx - x) * 0.18, ay = y + (ny - y) * 0.18;
    const bx = x + (nx - x) * 0.82, by = y + (ny - y) * 0.82;
    return `${d}${i ? ` Q ${x.toFixed(1)} ${y.toFixed(1)} ${ax.toFixed(1)} ${ay.toFixed(1)}` : `M${ax.toFixed(1)} ${ay.toFixed(1)}`} L ${bx.toFixed(1)} ${by.toFixed(1)}`;
  }, "") + ` Q ${pts[0][0].toFixed(1)} ${pts[0][1].toFixed(1)} ${(pts[0][0] + (pts[1][0] - pts[0][0]) * 0.18).toFixed(1)} ${(pts[0][1] + (pts[1][1] - pts[0][1]) * 0.18).toFixed(1)}Z`;

const bubble = (x: number, y: number, r: number) =>
  `M${(x - r).toFixed(1)} ${y.toFixed(1)}a${r.toFixed(1)} ${(r * 0.62).toFixed(1)} 0 1 0 ${(2 * r).toFixed(1)} 0a${r.toFixed(1)} ${(r * 0.62).toFixed(1)} 0 1 0 ${(-2 * r).toFixed(1)} 0`;

const Rock: React.FC<{
  x: number; // tengah dasar batu
  y: number;
  w: number;
  h: number;
  seed: number;
  moss?: boolean;
}> = ({ x, y, w, h, seed, moss }) => {
  const rnd = rockRandom(seed);
  const jitter = (v: number) => v * (0.88 + rnd() * 0.24);

  // garis luar: setengah lingkaran atas yang tidak rata, dasar agak datar
  const tone = ["#a7a29a", "#9b9187", "#8f9296", "#a89682"][seed % 4];
  const top = Array.from({ length: 9 }, (_, i) => {
    const a = Math.PI + (i / 8) * Math.PI;
    const c = Math.cos(a), sn = Math.sin(a);
    return [
      jitter((w / 2) * Math.sign(c) * Math.pow(Math.abs(c), 0.8)),
      jitter(-h * Math.pow(Math.abs(sn), 0.7)),
    ];
  });
  const outline = [...top, [w * 0.4, h * 0.12], [0, h * 0.18], [-w * 0.42, h * 0.1]];
  const peak = [-w * 0.08 + rnd() * w * 0.16, -h * (0.48 + rnd() * 0.16)];
  const d = smoothPath(outline);
  const id = `bb-rock-${seed}`;
  const face = (pts: number[][]) => pts.map((p) => p.map((v) => v.toFixed(1)).join(" ")).join(" L ");

  return (
    <g transform={`translate(${x} ${y})`}>
      {/* bayangan jatuh ke kanan */}
      <ellipse cx={w * 0.1} cy={h * 0.14} rx={w * 0.6} ry={h * 0.16} fill="#3d3428" opacity="0.28" />
      <g data-dn="shadow">
        <path d={d} transform="matrix(1 0 -0.6 -0.22 0 4)" fill="#3d2a1a" opacity="0.26" />
      </g>
      {/* ambient occlusion: gelap di titik sentuh */}
      <ellipse cy={h * 0.12} rx={w * 0.62} ry={h * 0.22} fill="url(#bb-ao)" />
      <clipPath id={id}>
        <path d={d} />
      </clipPath>
      <path d={d} fill={tone} />
      <path d={d} fill="url(#bb-rock3d)" />
      <g clipPath={`url(#${id})`}>
        {/* bidang terang (atas) dan bidang gelap (kanan) */}
        <path d={`M ${face([top[1], top[2], top[3], top[4], peak, top[2]])}Z`} fill="#ffffff" opacity="0.2" />
        <path d={`M ${face([top[5], top[7], top[8], outline[9], [w * 0.1, h * 0.2], peak])}Z`} fill="#2b2733" opacity="0.28" />
        <path d={`M ${face([top[0], top[1], peak, [-w * 0.12, h * 0.2], outline[11]])}Z`} fill="#2b2733" opacity="0.08" />
        {/* retakan */}
        <path
          d={`M ${face([peak, [peak[0] + w * 0.05, peak[1] + h * 0.2], [peak[0] - w * 0.02, peak[1] + h * 0.36], [peak[0] + w * 0.07, h * 0.1]])} M ${face([top[6], [w * 0.24, -h * 0.4], [w * 0.27, -h * 0.2]])}`}
          fill="none"
          stroke="#3c3742"
          strokeWidth="2.5"
          strokeLinejoin="round"
          opacity="0.55"
        />
        {/* bintik-bintik */}
        {Array.from({ length: Math.round(w / 7) }, (_, i) => (
          <circle
            key={i}
            cx={(rnd() - 0.5) * w}
            cy={-rnd() * h}
            r={1 + rnd() * 2.6}
            fill={i % 3 ? "#4a4452" : "#eee6da"}
            opacity={0.3 + rnd() * 0.25}
          />
        ))}
        {/* bump + roughness */}
        <rect x={-w} y={-h * 1.3} width={w * 2} height={h * 1.6} fill="url(#bb-rocktex)" opacity="0.85" />
        <rect x={-w} y={-h * 0.45} width={w * 2} height={h * 0.75} fill="url(#bb-aofade)" />
        {/* bagian bawah basah */}
        <path d={`M ${-w} ${-h * 0.16} q ${w / 4} -8 ${w / 2} 0 t ${w / 2} 0 t ${w / 2} 0 t ${w / 2} 0 V ${h} H ${-w}Z`} fill="#241f2b" opacity="0.32" />
        {/* pantulan langit di punggung batu dan kilap basah */}
        <ellipse cx={-w * 0.14} cy={-h * 0.86} rx={w * 0.34} ry={h * 0.2} fill="url(#bb-rockshine)" />
        <path
          d={Array.from({ length: Math.round(w / 12) }, () => bubble((rnd() - 0.5) * w * 0.85, -rnd() * h * 0.14, 0.8 + rnd() * 1.8)).join("")}
          fill="#e9f4ff"
          opacity="0.55"
        />
        {/* lumut: butiran halus bergerombol, bukan bulatan cat */}
        {moss &&
          [0, 1, 2].map((tint) => (
            <path
              key={tint}
              d={Array.from({ length: Math.round(w / 2.4) }, () => {
                const patch = Math.floor(rnd() * 4);
                const px = [-0.3, -0.1, 0.08, -0.2][patch] * w + (rnd() - 0.5) * (rnd() - 0.2) * w * 0.3;
                const py = -h * [0.82, 0.94, 0.72, 0.55][patch] + (rnd() - 0.5) * (rnd() - 0.2) * h * 0.4;
                return bubble(px, py, 0.8 + rnd() * 2.4);
              }).join("")}
              fill={["#3f5226", "#566b30", "#788a45"][tint]}
              opacity="0.62"
            />
          ))}
      </g>
      {/* fresnel rim: tepi menghadap matahari berpendar */}
      <path d={d} fill="none" stroke="url(#bb-rim)" strokeWidth="2" opacity="0.7" />
      {/* kerikil dan pasir yang menimbun kaki batu */}
      <path d={Array.from({ length: 16 }, () => bubble((rnd() - 0.5) * w * 1.2, h * (0.08 + rnd() * 0.14), 1.2 + rnd() * 3.6)).join("")} fill="#8d7658" opacity="0.8" />
    </g>
  );
};

// Serumpun rumput: banyak helai meruncing, warna beragam, bertulang tengah
// Angin untuk tanaman rendah: tiap lapisan miring dari pangkalnya (y = 0)
function useSway(phase: number, amount: number) {
  const root = useRef<SVGGElement>(null);
  return root;
}

const Grass: React.FC<{ x: number; y: number; s?: number }> = ({ x, y, s = 1 }) => {
  const sway = useSway(x * 0.01, 9);
  const rnd = rockRandom(Math.round(x * 7 + y));
  const blades = Array.from({ length: 28 }, (_, i) => {
        const a = (rnd() - 0.5) * 120;
        const len = 28 + rnd() * 38 - Math.abs(a) * 0.15;
        const bend = a * 0.35 + (rnd() - 0.5) * 14;
        const bx = (rnd() - 0.5) * 34;
        return (
          <g key={i} transform={`translate(${bx} 0) rotate(${a})`}>
            <g className="bb-frond">
              <path d={`M-3 0 Q ${bend * 0.3 - 3} ${-len * 0.6} ${bend} ${-len} Q ${bend * 0.3 + 3} ${-len * 0.55} 3 0Z`} fill={["#245c1c", "#33782a", "#4f9c33", "#72b83f", "#98c94c", "#a8974a"][i % 6]} />
              <path d={`M0 0 Q ${bend * 0.3} ${-len * 0.58} ${bend} ${-len}`} fill="none" stroke="#d8ee8a" strokeWidth="0.7" opacity="0.6" />
            </g>
          </g>
        );
      });
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`}>
      <ellipse rx="44" ry="9" fill="url(#bb-ao)" />
      <g ref={sway}>
        {[0, 1, 2, 3].map((layer) => (
          <g key={layer} data-layer="">
            {blades.slice(layer * 7, layer * 7 + 7)}
          </g>
        ))}
      </g>
      <SandFoot w={0.75} />
    </g>
  );
};

/* ============================================================
   PULAU PASIR DI TENGAH LAUT
   Air dangkal di sekelilingnya, pasir berbutir, tepi basah,
   dan semak di pangkal pohon.
   ============================================================ */
// titik-titik garis pantai depan (dipakai untuk bentuk pulau dan buihnya)
const SHORE_RIGHT = [[2373, 1036], [2300, 1045], [2215, 1039], [2140, 1049], [2050, 1042], [1960, 1053], [1885, 1046], [1800, 1045], [1720, 1055], [1640, 1059], [1565, 1053], [1500, 1058], [1420, 1048], [1330, 1051], [1260, 1041], [1190, 1034]];
const SHORE_LEFT = [[715, 1148], [660, 1157], [600, 1153], [535, 1163], [460, 1159], [385, 1169], [320, 1164], [250, 1173], [170, 1167], [90, 1172], [20, 1165], [-20, 1167]];
const curveThrough = (pts: number[][]) =>
  pts.slice(1, -1).map(([x, y], i) => `Q ${x} ${y} ${(x + pts[i + 2][0]) / 2} ${(y + pts[i + 2][1]) / 2}`).join(" ") + ` L ${pts[pts.length - 1].join(" ")}`;
const ISLAND_RIGHT = `M1190 1034 C 1300 1022 1440 1020 1560 1004 C 1640 986 1720 976 1800 990 C 1860 1000 1900 996 1950 988 C 2010 978 2050 958 2100 956 C 2130 955 2150 962 2185 944 C 2230 916 2285 900 ${W + 20} 898 L ${W + 20} 1036 ${curveThrough(SHORE_RIGHT)} Z`;
const ISLAND_LEFT = `M-20 1042 C 30 1032 90 1048 135 1076 C 170 1092 205 1070 255 1078 C 305 1086 325 1102 385 1098 C 435 1092 470 1102 510 1118 C 580 1136 660 1134 715 1148 ${curveThrough(SHORE_LEFT)} Z`;

// busa di garis pantai: gumpalan kecil tak beraturan, ada celah-celahnya
function shoreFoam(pts: number[][], seed: number, offset: number) {
  const rnd = rockRandom(seed);
  let d = "";
  for (let i = 1; i < pts.length; i++) {
    const [x0, y0] = pts[i - 1], [x1, y1] = pts[i];
    for (let k = 0; k < 24; k++) {
      const u = rnd();
      const x = x0 + (x1 - x0) * u;
      if (Math.sin(x * 0.037 + seed) + Math.sin(x * 0.011 - seed) < -0.5) continue;
      const yy = y0 + (y1 - y0) * u + offset + (rnd() - 0.5) * 5;
      const l = 2 + rnd() * rnd() * 22, h = 0.7 + rnd() * 2.2;
      d += `M${x.toFixed(1)} ${yy.toFixed(1)}q${(l * 0.3).toFixed(1)} ${(-h).toFixed(1)} ${(l * 0.6).toFixed(1)} ${(-h * 0.2).toFixed(1)}t${(l * 0.4).toFixed(1)} ${(h * 0.2).toFixed(1)}q${(-l * 0.5).toFixed(1)} ${h.toFixed(1)} ${(-l).toFixed(1)} 0z`;
      if (rnd() < 0.3) d += bubble(x + rnd() * 8, yy + 3 + rnd() * 4, 0.6 + rnd() * 1.4);
    }
  }
  return d;
}

// gundukan: [tengah x, kaki y, setengah lebar, tinggi]
const MOUNDS: Record<string, number[][]> = {
  "bb-island-l": [[70, 1112, 120, 38], [215, 1118, 90, 22]],
  "bb-island-r": [[2225, 990, 150, 48], [2065, 1004, 105, 24], [1690, 1016, 100, 13]],
};
const mound = ([x, y, w, h]: number[]) =>
  `M${x - w} ${y}C${x - w * 0.55} ${y - h * 0.2} ${x - w * 0.4} ${y - h} ${x - w * 0.05} ${y - h}C${x + w * 0.35} ${y - h} ${x + w * 0.6} ${y - h * 0.25} ${x + w} ${y}Q${x} ${y + h * 0.35} ${x - w} ${y}Z`;

const Island: React.FC<{ id: string; d: string; ripples: number[][] }> = ({ id, d, ripples }) => {
  const rnd = rockRandom(id.endsWith("l") ? 811 : 977);
  const [x0, x1, y0, y1] = id.endsWith("l") ? [0, 700, 1070, 1165] : [1290, 2400, 925, 1065];
  let bits = "", bitShade = "", tufts = "", streaks = "";
  for (let i = 0; i < 330; i++) {
    const x = x0 + rnd() * (x1 - x0), y = y0 + rnd() * (y1 - y0), r = 0.7 + rnd() * rnd() * 3.4;
    bitShade += `M${(x + r).toFixed(1)} ${(y + r * 0.6).toFixed(1)}h${(r * 1.6).toFixed(1)}`;
    bits += `M${(x - r).toFixed(1)} ${y.toFixed(1)}q${r.toFixed(1)} ${(-r * 1.3).toFixed(1)} ${(2 * r).toFixed(1)} 0q${(-r).toFixed(1)} ${(r * 0.5).toFixed(1)} ${(-2 * r).toFixed(1)} 0z`;
    if (i % 9 === 0) for (let k = -2; k <= 2; k++) tufts += `M${(x + 9).toFixed(1)} ${(y + 2).toFixed(1)}q${k * 1.5} -5 ${(k * 3.4 + rnd() * 2).toFixed(1)} ${(-6 - rnd() * 6).toFixed(1)}`;
    if (i % 3 === 0) streaks += `M${x.toFixed(1)} ${(y + 5).toFixed(1)}q${(6 + rnd() * 14).toFixed(1)} ${(-2 - rnd() * 3).toFixed(1)} ${(16 + rnd() * 30).toFixed(1)} 0`;
  }
  return (
    <g>
      {/* air dangkal: makin jauh dari pulau makin samar */}
      {[[54, 0.025], [40, 0.035], [27, 0.05], [15, 0.07], [6, 0.12]].map(([wide, opacity]) => (
        <path key={wide} d={d} transform={`translate(0 ${wide * 0.3})`} fill="none" stroke="#5a9c8a" strokeWidth={wide} strokeLinejoin="round" opacity={opacity * 2} />
      ))}
      {/* bayangan pulau di air, lalu dinding pasir: dasar gelap basah, atas terang */}
      <path d={d} transform="translate(0 20)" fill="#0b5866" opacity="0.2" />
      <path d={d} transform="translate(0 11)" fill="#7d6442" opacity="0.8" />
      <path d={d} transform="translate(0 7)" fill="#9c7c4e" />
      <path d={d} transform="translate(0 3.5)" fill="#b39260" />
      <clipPath id={id}>
        <path d={d} />
      </clipPath>
      <path d={d} fill="url(#bb-sand)" />
      <path d={d} fill="url(#bb-grain)" opacity="0.8" />
      <path d={d} fill="url(#bb-sandtex)" />
      <path d={d} fill="url(#bb-islevol)" />
      <g clipPath={`url(#${id})`} fill="none">
        {/* pasir basah: gelap di dekat air */}
        <path d={d} stroke="#8a6438" strokeWidth="34" opacity="0.3" />
        <path d={d} stroke="#7a5a36" strokeWidth="14" opacity="0.28" />
        {/* gundukan: atasnya disinari, kakinya teduh */}
        <path d={d} fill="url(#bb-dune)" />
                {/* bukit kecil: sisi kiri disinari, sisi kanan teduh; juga bercak pasir */}
        {(id.endsWith("l")
          ? [[40, 1064, 110, 26, 1], [150, 1100, 90, 26, 0], [235, 1092, 80, 20, 1], [330, 1118, 110, 24, 0], [440, 1120, 90, 18, 1], [520, 1148, 120, 14, 0]]
          : [[2240, 945, 120, 36, 1], [2320, 985, 110, 40, 0], [2075, 975, 90, 24, 1], [2160, 1010, 110, 26, 0], [1760, 995, 90, 16, 1], [1870, 1025, 130, 18, 0], [1500, 1035, 150, 14, 0]]
        ).map(([x, y, rx, ry, lit]) => (
          <ellipse key={x} cx={x} cy={y} rx={rx} ry={ry} fill={lit ? "url(#bb-patchlit)" : "url(#bb-patchdark)"} opacity="1" />
        ))}
        <path d={streaks} stroke="#a5743f" strokeWidth="1.2" opacity="0.35" strokeLinecap="round" />
        <path d={bitShade} stroke="#6d4a23" strokeWidth="2" opacity="0.35" strokeLinecap="round" />
        <path d={bits} fill="#cdbb98" stroke="#7d6446" strokeWidth="0.5" />
        <path d={tufts} stroke="#6f8a34" strokeWidth="1.3" strokeLinecap="round" />
        {/* lekuk gundukan pasir */}
        {ripples.map(([x, y, len], i) => (
          <g key={i} strokeLinecap="round">
            <path d={`M${x} ${y} q ${len / 2} -12 ${len} 0`} stroke="#b88248" strokeWidth="3" opacity="0.4" />
            <path d={`M${x + 8} ${y - 4} q ${len / 2} -12 ${len - 16} 0`} stroke="#ffeac4" strokeWidth="2.5" opacity="0.55" />
          </g>
        ))}
      </g>
      {MOUNDS[id]?.map((m) => {
        const [x, y, w, h] = m;
        return (
          <g key={x}>
            <ellipse cx={x + w * 0.45} cy={y + 2} rx={w * 0.8} ry={h * 0.3} fill="#5a3d1c" opacity="0.22" />
            <path d={mound(m)} fill="url(#bb-sand)" />
            <path d={mound(m)} fill="url(#bb-sandtex)" />
            <path d={`M${x - w * 0.05} ${y - h}C${x + w * 0.35} ${y - h} ${x + w * 0.6} ${y - h * 0.25} ${x + w} ${y}Q${x + w * 0.4} ${y + h * 0.1} ${x + w * 0.1} ${y}Q${x + w * 0.2} ${y - h * 0.6} ${x - w * 0.05} ${y - h}Z`} fill="#7a5630" opacity="0.28" />
            <path d={`M${x - w * 0.7} ${y - h * 0.28}C${x - w * 0.45} ${y - h * 0.8} ${x - w * 0.25} ${y - h * 0.97} ${x} ${y - h * 0.98}`} fill="none" stroke="#fff0cc" strokeWidth="2.5" strokeLinecap="round" opacity="0.6" />
          </g>
        );
      })}
    </g>
  );
};

// Buih di bibir pulau: dipisah dari pulau supaya pasirnya tidak ikut digambar ulang
const IslandFoam: React.FC<{ id: string }> = ({ id }) => {
  const foamRef = useRef<SVGGElement>(null);
  const foamArt = useMemo(() => {
    const pts = id.endsWith("l") ? SHORE_LEFT : SHORE_RIGHT;
    return [shoreFoam(pts, 17, 2)];
  }, [id]);
  const phase = id.length + (id.endsWith("l") ? 2 : 0);
  useTicker((t) => {
    // buih naik-turun di bibir pasir
    Array.from(foamRef.current?.children ?? []).forEach((el, i) => {
      const wave = Math.sin(t * 1.1 + phase + i * 2.4);
      set(el, "transform", `translate(${Math.sin(t * 0.5 + i * 3) * 5} ${wave * 3.5})`);
      set(el, "opacity", (i ? 0.34 : 0.66) + 0.22 * wave);
    });
  });
  return (
    <g ref={foamRef} fill="#f4ffff">
      <path d={foamArt[0]} opacity="0.66" />
    </g>
  );
};

// Semak pantai: rimbun berbentuk kubah. Daunnya lonjong berkelompok di ujung
// ranting, berlapis dari dalam (gelap) ke luar (terang kena matahari).
const LEAF = "M0 0 C 4 -1.6 9 -6 14 -4.6 C 18 -3.4 18 3 14 4.2 C 9 5.6 4 1.6 0 0Z";
const LEAF_LIT = "M0 0 C 4 -1.6 9 -6 14 -4.6 C 17 -3.8 17.6 -1 17 0 C 11 -0.6 5 -0.4 0 0Z";
const LEAF_COLORS = ["#163d17", "#1f5220", "#2c6a27", "#3d8430", "#549c39", "#72b446", "#93c956"];

const Bush: React.FC<{ x: number; y: number; s?: number; seed: number }> = ({ x, y, s = 1, seed }) => {
  const rnd = rockRandom(seed);
  const narrow = seed % 2 === 1; // sebagian berdaun panjang
  const sway = useSway(seed * 0.9, 3.4);
  // kelompok daun di dalam kubah, diurutkan dari yang belakang ke depan
  const clusters = Array.from({ length: 62 }, (_, i) => {
    const depth = i / 61;
    const a = Math.PI * (0.03 + rnd() * 0.94);
    const reach = Math.sqrt(rnd()) * (1.08 - depth * 0.22);
    const cx = -Math.cos(a) * 52 * reach;
    const cy = -Math.sin(a) * 40 * reach - 4;
    // matahari dari kiri atas
    const light = depth * 3.6 + (-cy / 40) * 2.2 - (cx / 52) * 1.2 + rnd() - 0.6;
    return { cx, cy, tone: Math.max(0, Math.min(6, Math.round(light))), turn: (Math.atan2(cy + 12, cx) * 180) / Math.PI };
  });

  const leaves = clusters.map(({ cx, cy, tone, turn }, i) => (
        <g key={i} transform={`translate(${cx.toFixed(1)} ${cy.toFixed(1)})`}>
          {Array.from({ length: 5 }, (_, k) => {
            const a = turn + (k - 2) * 38 + (rnd() - 0.5) * 75;
            const len = 0.5 + rnd() * 0.5;
            return (
              <g key={k} transform={`rotate(${a.toFixed(0)}) scale(${(len * (narrow ? 1.25 : 0.95)).toFixed(2)} ${(len * (narrow ? 0.34 : 0.62) * (0.8 + rnd() * 0.5)).toFixed(2)})`}>
                <path d={LEAF} fill={LEAF_COLORS[tone]} stroke="#0f2e0e" strokeWidth="0.5" strokeOpacity="0.55" />
                <path d={LEAF_LIT} fill="#e6f59a" opacity={0.04 + tone * 0.028} />
                <path d="M1 0 Q 8 -0.6 15 -0.2" fill="none" stroke="#cfe88a" strokeWidth="0.6" opacity="0.55" />
              </g>
            );
          })}
          {/* bunga putih kecil di beberapa pucuk */}
          {i > 40 && i % 8 === 1 && (
            <g transform="scale(0.7)">
              {[-70, -35, 0, 35, 70].map((a) => (
                <ellipse key={a} cy="-3.4" rx="1.1" ry="3" transform={`rotate(${a})`} fill="#fdfbf0" />
              ))}
              <circle r="1.4" fill="#e8c84a" />
            </g>
          )}
        </g>
      ));

  return (
    <g transform={`translate(${x} ${y}) scale(${s})`}>
      {/* bayangan jatuh ke kanan, lalu bayangan kontak */}
      <g data-dn="shadow">
        <path d="M-30 6 C -6 -6 30 -5 56 -1 C 80 -6 108 2 112 9 C 96 17 74 14 58 19 C 30 24 -6 19 -30 6Z" fill="#6b4520" opacity="0.28" />
      </g>
      <ellipse cx="8" cy="5" rx="66" ry="14" fill="url(#bb-ao)" />
      {/* bagian dalam yang gelap */}
      <path d="M-42 2 C -46 -22 -24 -36 -4 -34 C 22 -40 46 -20 42 2 C 20 10 -20 10 -42 2Z" fill="#12310f" opacity="0.85" />
      {/* ranting */}
      <path d="M-4 4 Q -10 -10 -28 -20 M0 4 Q 0 -16 -6 -30 M4 4 Q 12 -12 30 -24 M2 4 Q 16 -2 40 -8 M-4 4 Q -20 -2 -40 -6" fill="none" stroke="#6b5230" strokeWidth="2.4" strokeLinecap="round" />
      <g ref={sway}>
        {[0, 1, 2, 3].map((layer) => (
          <g key={layer} data-layer="">
            {leaves.slice(layer * 16, layer * 16 + 16)}
          </g>
        ))}
      </g>
      {/* pucuk yang menjulur keluar dari rimbunan */}
      {[[-44, -22, -160], [-20, -40, -118], [6, -46, -82], [32, -34, -48], [48, -14, -14]].map(([px, py, a]) => (
        <g key={a} transform={`translate(${px} ${py}) rotate(${a})`}>
          <path d="M-10 0 L 8 0" stroke="#5c6b2a" strokeWidth="1.2" />
          {[[-4, -40], [0, 38], [5, -22], [7, 8]].map(([lx, la]) => (
            <path key={la} d={LEAF} transform={`translate(${lx} 0) rotate(${la}) scale(0.7 0.5)`} fill={LEAF_COLORS[py < -30 ? 5 : 4]} />
          ))}
        </g>
      ))}
      {/* volume: kanan bawah teduh, kiri atas disinari */}
      <ellipse cx="16" cy="-12" rx="56" ry="34" fill="url(#bb-ao)" opacity="0.75" />
      <ellipse cx="-18" cy="-30" rx="34" ry="20" fill="url(#bb-leafglow)" />
      <SandFoot w={1.2} />
      {/* helai rumput dan daun gugur di pasir */}
      <path d="M-56 9 q -4 -14 -14 -19 M-52 10 q 0 -15 5 -23 M54 11 q 3 -15 14 -20 M50 11 q -2 -12 -7 -17" fill="none" stroke="#6f8f34" strokeWidth="1.5" strokeLinecap="round" />
      <path d={LEAF} transform="translate(-66 14) rotate(8) scale(0.7)" fill="#b39a46" />
      <path d={LEAF} transform="translate(58 17) rotate(-160) scale(0.65)" fill="#9c8a3a" />
    </g>
  );
};

/* ============================================================
   BENTUK IKAN
   Badan digambar dari "tulang belakang" yang bergelombang, jadi
   meliuk mulus dari kepala ke ekor tanpa sambungan.
   ============================================================ */
// Angka acak yang tetap untuk tiap kemunculan ke-n. spread() memakai rasio
// emas sehingga dua kemunculan berurutan selalu berjauhan.
const frac = (v: number) => v - Math.floor(v);
const spread = (n: number, seed: number) => frac(n * 0.618034 + seed * 0.7548777);
const dice = (n: number, seed: number) => frac(Math.sin(n * 127.1 + seed * 311.7) * 43758.5453);

// Tempat muncul ikan: di mana saja di laut, tanpa menabrak pulau pasir.
// Ikan yang lebih dekat (y besar) tampak lebih besar.
function fishSpot(seed: number, n: number, dx: number) {
  const x = view.left + 60 + spread(n, seed) * Math.max(80, view.width - 120 - Math.abs(dx)) + (dx < 0 ? -dx : 0);
  const nearLeftIsland = Math.min(x, x + dx) < 800;
  const y = nearLeftIsland ? 1200 + dice(n, seed) * 50 : 1095 + dice(n, seed) * 150;
  return { x, y, k: 0.8 + (y - 1095) / 330 };
}

type FishKind = "tuna" | "flying" | "marlin" | "sardine";

const FISH: Record<FishKind, { nose: number; len: number; girth: number; fin: string; tail: number }> = {
  tuna: { nose: 63, len: 116, girth: 16, fin: "#f0bd3a", tail: 24 },
  flying: { nose: 56, len: 100, girth: 10, fin: "#4f7fb5", tail: 19 },
  marlin: { nose: 62, len: 122, girth: 18, fin: "#173f86", tail: 33 },
  sardine: { nose: 32, len: 56, girth: 7.5, fin: "#4a7aa5", tail: 11 },
};

// u: 0 = hidung, 1 = pangkal ekor. power = kekuatan kibasan, arch = lengkung badan
function fishPaths(kind: FishKind, phase: number, power: number, arch: number): string[] {
  const f = FISH[kind];
  const X = (u: number) => f.nose - u * f.len;
  const Y = (u: number) => power * f.len * 0.085 * (0.06 + u * u) * Math.sin(phase - u * 3.6) + arch * f.len * 0.09 * (Math.sin(Math.PI * u) - 0.6);
  const half = (u: number) => f.girth * Math.pow(Math.sin(Math.PI * Math.min(1, u * 0.86 + 0.015)), 0.75) * (1 - 0.35 * u * u) + 1.6 * u;
  const n = (v: number) => v.toFixed(1);
  const pt = (u: number, off: number) => `${n(X(u))} ${n(Y(u) + off)}`;
  const us = Array.from({ length: 15 }, (_, i) => i / 14);
  const line = (k: (u: number) => number) => us.map((u) => pt(u, k(u))).join(" L ");
  const back = (k: (u: number) => number) => [...us].reverse().map((u) => pt(u, k(u))).join(" L ");

  const body = `M ${line((u) => -half(u))} L ${back((u) => half(u) * 0.9)} Z`;
  const top = `M ${line((u) => -half(u))} L ${back((u) => -half(u) * 0.3)} Z`;
  const belly = `M ${line((u) => half(u) * 0.3)} L ${back((u) => half(u) * 0.9)} Z`;
  const shine = `M ${us.slice(2, 11).map((u) => pt(u, -half(u) * 0.22)).join(" L ")}`;

  // sirip ekor bercabang, arahnya mengikuti ujung tulang belakang
  const a = Math.atan2(Y(1) - Y(0.9), f.len * 0.1) + 0.35 * power * Math.sin(phase - 4.6);
  const tp = (dx: number, dy: number) => `${n(X(1) - dx * Math.cos(a) - dy * Math.sin(a))} ${n(Y(1) + dx * Math.sin(a) + dy * Math.cos(a))}`;
  const t = f.tail;
  const tail = `M ${tp(-3, -2.5)} Q ${tp(t * 0.35, -t * 0.3)} ${tp(t * 0.95, -t)} Q ${tp(t * 0.45, -t * 0.25)} ${tp(t * 0.4, 0)} Q ${tp(t * 0.45, t * 0.25)} ${tp(t * 0.95, t)} Q ${tp(t * 0.35, t * 0.3)} ${tp(-3, 2.5)} Z`;

  const tall = kind === "marlin" ? 1.55 : 0.7;
  const dorsal = `M ${pt(0.24, -half(0.24) * 0.85)} Q ${pt(0.3, -half(0.3) - f.girth * tall)} ${pt(kind === "marlin" ? 0.48 : 0.42, -half(0.4) - f.girth * tall * 0.75)} Q ${pt(0.46, -half(0.46) - 2)} ${pt(0.6, -half(0.6) * 0.85)} Z`;
  const anal = `M ${pt(0.62, half(0.62) * 0.7)} Q ${pt(0.72, half(0.7) + f.girth * 0.55)} ${pt(0.76, half(0.7) + f.girth * 0.45)} L ${pt(0.76, half(0.76) * 0.7)} Z`;

  // sirip dada: ikan terbang punya "sayap" panjang
  const flap = Math.sin(phase * 1.7) * 3;
  const reach = kind === "flying" ? 0.5 : 0.2;
  const drop = kind === "flying" ? -f.girth * 3.4 + flap : f.girth * 1.15 + flap * 0.4;
  const pectoral = `M ${pt(0.22, 1)} Q ${pt(0.26 + reach * 0.3, drop * 0.75)} ${pt(0.24 + reach, drop)} Q ${pt(0.3 + reach * 0.35, drop * 0.25)} ${pt(0.34, 3)} Z`;

  const bill = kind === "marlin" ? `M ${pt(0.01, -4)} L ${n(f.nose + 56)} ${n(Y(0) - 1)} L ${pt(0.01, 2)} Z` : "M0 0";
  const gill = `M ${pt(0.19, -half(0.19) * 0.7)} Q ${pt(0.245, 0)} ${pt(0.19, half(0.19) * 0.65)}`;
  const eye = (r: number) => `M ${n(X(0.085) - r)} ${n(Y(0.085) - f.girth * 0.16)} a ${n(r)} ${n(r)} 0 1 0 ${n(r * 2)} 0 a ${n(r)} ${n(r)} 0 1 0 ${n(-r * 2)} 0 Z`;

  // sisik: deretan lengkung kecil berselang-seling mengikuti lekuk badan
  let scales = "";
  [-0.62, -0.36, -0.1, 0.16, 0.42, 0.66].forEach((v, row) => {
    for (let u = 0.27 + (row % 2) * 0.022; u < 0.88; u += 0.044) {
      const h = half(u);
      const r = Math.max(0.6, h * 0.14);
      scales += `M ${pt(u, v * h - r)} Q ${pt(u + 0.03, v * h)} ${pt(u, v * h + r)}`;
    }
  });

  // bintik-bintik halus di punggung
  let speckles = "";
  for (let i = 0; i < 46; i++) {
    const u = 0.2 + ((i * 37) % 67) / 100;
    const v = -0.9 + ((i * 53) % 29) / 34;
    speckles += `M ${pt(u, v * half(u))} l 0.1 0`;
  }

  // corak tiap jenis
  let marks = "";
  if (kind === "marlin" || kind === "tuna") {
    for (let u = 0.3; u < 0.82; u += kind === "marlin" ? 0.075 : 0.1) {
      marks += `M ${pt(u, -half(u) * 0.95)} Q ${pt(u + 0.025, -half(u) * 0.35)} ${pt(u + 0.005, half(u) * 0.2)}`;
    }
  } else {
    for (let u = 0.24; u < 0.82; u += 0.07) marks += `M ${pt(u, -half(u) * 0.34)} l 0.1 0`;
  }
  const stripe = `M ${us.slice(2, 14).map((u) => pt(u, half(u) * 0.02)).join(" L ")}`; // garis sisi

  // sirip kecil bergerigi menuju ekor (khas tuna dan marlin)
  let finlets = "";
  if (kind === "tuna" || kind === "marlin") {
    for (let u = 0.64; u < 0.94; u += 0.058) {
      for (const side of [-1, 1]) {
        const edge = side * half(u) * (side < 0 ? 0.92 : 0.84);
        finlets += `M ${pt(u, edge)} L ${pt(u + 0.045, edge + side * f.girth * 0.3)} L ${pt(u + 0.042, edge - side * 0.8)} Z`;
      }
    }
  }

  // jari-jari sirip
  const rays =
    [-0.82, -0.52, -0.24, 0.24, 0.52, 0.82].map((k) => `M ${tp(0, k * 1.6)} L ${tp(t * (0.4 + Math.abs(k) * 0.5), k * t * 0.95)}`).join("") +
    [0.28, 0.33, 0.38, 0.44, 0.5].map((u) => `M ${pt(u, -half(u) * 0.85)} L ${pt(u + 0.015, -half(u) - f.girth * tall * (0.82 - (u - 0.28) * 2.2))}`).join("") +
    [0.35, 0.6, 0.85].map((k) => `M ${pt(0.23, 1.5)} L ${pt(0.22 + reach * k + 0.04, drop * k)}`).join("");

  const mouth = `M ${pt(0, 1.2)} Q ${pt(0.05, f.girth * 0.22)} ${pt(0.11, f.girth * 0.24)}`;
  const cheek = `M ${pt(0.04, -half(0.04) * 0.9)} Q ${pt(0.2, -half(0.2) * 0.85)} ${pt(0.19, -half(0.19) * 0.1)} Q ${pt(0.19, half(0.19) * 0.6)} ${pt(0.08, half(0.08) * 0.75)}`;

  return [
    tail, dorsal, anal, finlets, bill, body, top, belly, body, body, speckles, marks, scales, stripe, shine, rays,
    cheek, gill, mouth, eye(f.girth * 0.21), eye(f.girth * 0.14), eye(f.girth * 0.075), pectoral,
  ];
}

const fishStyles = (kind: FishKind): React.SVGProps<SVGPathElement>[] => {
  const { fin } = FISH[kind];
  const skin = `url(#bb-fish-${kind})`;
  const stripe = { tuna: "#f2cf5a", flying: "#9fd4ea", marlin: "#9fd8f2", sardine: "#7fd0c4" }[kind];
  const line = { fill: "none", strokeLinecap: "round" as const };
  return [
    { fill: fin, opacity: 0.92 }, { fill: fin, opacity: 0.9 }, { fill: fin, opacity: 0.88 }, // ekor, punggung, dubur
    { fill: kind === "tuna" ? "#f0c030" : "#2a4f86" }, // sirip kecil
    { fill: "#1d3550" }, // paruh
    { fill: skin },
    { fill: "#06182f", opacity: 0.42 }, // punggung gelap
    { fill: "#f4f8fa", opacity: 0.5 }, // perut perak
    { fill: "url(#bb-scaleskin)" }, // tekstur sisik
    { fill: "url(#bb-fishsheen)", stroke: "#0b2036", strokeWidth: 0.8, strokeOpacity: 0.55 }, // kilau warna-warni
    { ...line, stroke: "#061a30", strokeWidth: 1.5, strokeOpacity: 0.55 }, // bintik
    { ...line, stroke: "#0a2540", strokeWidth: kind === "marlin" ? 2.6 : 2, strokeOpacity: kind === "marlin" ? 0.38 : 0.28 },
    { ...line, stroke: "#eaf6ff", strokeWidth: 0.55, strokeOpacity: 0.55 }, // sisik
    { ...line, stroke: stripe, strokeWidth: 2.2, strokeOpacity: 0.75 },
    { ...line, stroke: "#ffffff", strokeWidth: 2.4, strokeOpacity: 0.5 }, // kilap basah
    { ...line, stroke: "#08203c", strokeWidth: 0.6, strokeOpacity: 0.5 }, // jari sirip
    { ...line, stroke: "#14324f", strokeWidth: 0.9, strokeOpacity: 0.5 },
    { ...line, stroke: "#10294a", strokeWidth: 1.4, strokeOpacity: 0.65 },
    { ...line, stroke: "#0e2238", strokeWidth: 1, strokeOpacity: 0.8 },
    { fill: "#dfe7ea", stroke: "#1b3450", strokeWidth: 0.6 }, // mata
    { fill: "#0b1420" },
    { fill: "#ffffff" },
    { fill: fin, opacity: kind === "flying" ? 0.66 : 0.82, stroke: "#08203c", strokeWidth: 0.5, strokeOpacity: 0.6 },
  ];
};

// Tetesan air: [lontar-x, lontar-y, radius]
const DROPS: [number, number, number][] = [
  [-36, -48, 3.2],
  [-18, -64, 2.6],
  [12, -60, 3],
  [32, -42, 2.4],
  [-50, -24, 2],
  [46, -26, 2.2],
];

/* ============================================================
   IKAN (digerakkan JavaScript supaya luwes)
   - Lompatan memakai lintasan parabola, hidung ikan selalu
     mengikuti arah lintasan.
   - Badan meliuk berantai: kuat saat keluar air, rileks di puncak.
   - Ikan berenang: berkelok, sesekali melesat lalu meluncur,
     kibasan ekor mengikuti kecepatannya.
   ============================================================ */

const TAU = Math.PI * 2;
const mod = (a: number, n: number) => ((a % n) + n) % n;

// Satu jam bersama: semua ikan mendaftar di sini, hanya satu requestAnimationFrame
type Tick = (t: number) => void;
const tickers = new Set<Tick>();

function useTicker(tick: Tick) {
  useEffect(() => {
    tickers.add(tick);
    return () => {
      tickers.delete(tick);
    };
  });
}

const FPS = 30; // turunkan ke 24 bila masih terasa berat

// Jalankan jam hanya saat latar terlihat di layar
function useFishClock(ref: React.RefObject<HTMLDivElement | null>) {
  useEffect(() => {
    const el = ref.current;
    if (!el || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    let frame = 0;
    let last = 0;
    const loop = (now: number) => {
      frame = requestAnimationFrame(loop);
      if (now - last < 1000 / FPS - 2) return; // hemat: tidak perlu 60/120 fps
      last = now;
      tickers.forEach((tick) => tick(now / 1000));
    };
    const observer = new IntersectionObserver(([entry]) => {
      cancelAnimationFrame(frame);
      if (entry.isIntersecting) frame = requestAnimationFrame(loop);
    });
    observer.observe(el);

    return () => {
      observer.disconnect();
      cancelAnimationFrame(frame);
    };
  }, [ref]);
}

const set = (el: Element | null | undefined, name: string, value: string | number) =>
  el?.setAttribute(name, String(value));

// Percikan: riak melebar, mahkota air, dan tetesan yang jatuh
function drawSplash(group: SVGGElement | null, age: number, s: number) {
  if (!group) return;
  if (age < 0 || age > 1.2) {
    set(group, "opacity", 0);
    return;
  }
  set(group, "opacity", 1);
  const [ringA, ringB, crown, ...drops] = Array.from(group.children);

  [ringA, ringB].forEach((ring, i) => {
    const p = Math.max(0, age - i * 0.18) / 1.0;
    const grow = 1 - Math.pow(1 - Math.min(p, 1), 3); // cepat lalu melambat
    set(ring, "rx", (8 + 55 * grow) * s);
    set(ring, "ry", (2 + 12 * grow) * s);
    set(ring, "opacity", p > 0 ? Math.max(0, 0.9 * (1 - p)) : 0);
  });

  const c = Math.min(age / 0.45, 1);
  set(crown, "transform", `scale(${s * (0.7 + 0.6 * c)} ${s * Math.sin(Math.PI * c) * 1.2})`);
  set(crown, "opacity", 1 - c * c);

  drops.forEach((drop, i) => {
    const [sx, sy] = DROPS[i];
    const a = age / 0.65;
    set(drop, "cx", sx * s * a);
    set(drop, "cy", sy * s * 4 * a * (1 - a)); // parabola
    set(drop, "opacity", a < 1 ? 1 - a * 0.5 : 0);
  });
}

const Splash = React.forwardRef<SVGGElement, { x: number; s: number }>(({ x, s }, ref) => (
  <g transform={`translate(${x} 0)`}>
    <g ref={ref} opacity="0">
      <ellipse fill="none" stroke="#e6fbff" strokeWidth="1.8" strokeDasharray="19 7 8 12 4 6" />
      <ellipse fill="none" stroke="#e6fbff" strokeWidth="1.2" strokeDasharray="7 11 15 5" />
      <path d="M-16 0 Q-14 -12 -8 -3 Q-6 -24 0 -4 Q6 -24 8 -3 Q14 -12 16 0 Z" fill="#ffffff" />
      {DROPS.map(([, , r], i) => (
        <circle key={i} r={r * s} fill="#ffffff" />
      ))}
    </g>
  </g>
));

const Fish: React.FC<{
  kind: FishKind;
  s: number; // ukuran
  dx: number; // jarak lompat (negatif = ke kiri)
  h: number; // tinggi lompatan
  slot: number; // detik ke berapa dalam siklus ia melompat
  air?: number; // lama di udara (detik)
  beat?: number; // kibasan ekor per detik
  group: number; // ikan satu kawanan muncul di tempat yang sama
  ox?: number; // posisi di dalam kawanan
  oy?: number;
}> = ({ kind, s, dx, h, slot, air = 1.6, beat = 3.2, group, ox = 0, oy = 0 }) => {
  const dir = dx >= 0 ? 1 : -1;
  const sink = 40 * s;
  const rise = h + sink;
  // bagian lintasan saat ikan menembus permukaan air
  const exit = (1 - Math.sqrt(1 - sink / rise)) / 2;

  const home = useRef<SVGGElement>(null);
  const body = useRef<SVGGElement>(null);
  const splashOut = useRef<SVGGElement>(null);
  const splashIn = useRef<SVGGElement>(null);

  const place = (n: number) => {
    const spot = fishSpot(group, n, dx);
    return `translate(${spot.x + ox} ${spot.y + oy}) scale(${spot.k})`;
  };

  useTicker((t) => {
    set(home.current, "transform", place(Math.floor((t - slot) / CYCLE))); // pindah tiap lompatan
    const time = mod(t - slot, CYCLE);
    const p = time / air;
    drawSplash(splashOut.current, time - exit * air, s);
    drawSplash(splashIn.current, time - (1 - exit) * air, s);

    if (p > 1) {
      set(body.current, "opacity", 0);
      return;
    }
    const px = dx * p;
    const py = sink - rise * 4 * p * (1 - p);
    const slope = -rise * 4 * (1 - 2 * p); // kemiringan lintasan
    const pitch = (Math.atan2(slope, Math.abs(dx)) * 180) / Math.PI;

    set(body.current, "opacity", 1);
    set(body.current, "transform", `translate(${px} ${py}) rotate(${pitch * dir}) scale(${dir * s} ${s})`);

    const power = 0.25 + 0.75 * Math.abs(1 - 2 * p); // tenaga kibasan
    const arch = -Math.sin(Math.PI * p); // badan melengkung di puncak
    const paths = fishPaths(kind, time * TAU * beat, power, arch);
    Array.from(body.current?.children ?? []).forEach((el, n) => set(el, "d", paths[n]));
  });

  return (
    <g ref={home} transform={place(0)}>
      <Splash ref={splashOut} x={dx * exit} s={s} />
      <g clipPath="url(#bb-fishclip)">
        <g ref={body} opacity="0">
          {fishStyles(kind).map((style, n) => (
            <path key={n} d={fishPaths(kind, 0, 0, 0)[n]} {...style} />
          ))}
        </g>
      </g>
      <Splash ref={splashIn} x={dx * (1 - exit)} s={s} />
    </g>
  );
};

// Ikan berenang: sirip punggung membelah air
const Swimmer: React.FC<{
  s: number;
  dx: number; // jarak renang (negatif = ke kiri)
  dur: number; // lama satu perjalanan (detik)
  offset: number; // posisi awal (0 - 1)
  seed: number;
}> = ({ s, dx, dur, offset, seed }) => {
  const dir = dx >= 0 ? 1 : -1;
  const root = useRef<SVGGElement>(null);

  const home = useRef<SVGGElement>(null);
  const place = (n: number) => {
    const spot = fishSpot(seed, n, dx);
    return `translate(${spot.x} ${spot.y}) scale(${spot.k})`;
  };

  const wiggle = useRef<SVGGElement>(null);
  const tail = useRef<SVGPathElement>(null);
  useTicker((t) => {
    set(home.current, "transform", place(Math.floor(t / dur + offset)));
    const u = mod(t / dur + offset, 1);
    // melesat lalu meluncur (tidak pernah mundur)
    const eased = u + 0.022 * Math.sin(TAU * u * 6);
    const sway = 7 * Math.sin(TAU * u * 2.5 + seed * 1.7) + 2.5 * Math.sin(TAU * u * 6.5 + seed);
    const swaySlope = 7 * TAU * 2.5 * Math.cos(TAU * u * 2.5 + seed * 1.7) + 2.5 * TAU * 6.5 * Math.cos(TAU * u * 6.5 + seed);
    const heading = (Math.atan2(swaySlope, Math.abs(dx)) * 180) / Math.PI;

    set(root.current, "opacity", Math.min(1, u * 8, (1 - u) * 8));
    set(tail.current, "transform", `rotate(${(17 * Math.sin(t * (4.6 + seed * 0.9) + seed * 2)).toFixed(1)} -26 9.5)`);
    set(wiggle.current, "transform", `skewY(${(2.6 * Math.sin(t * (4.6 + seed * 0.9) + seed * 2 + 1.4)).toFixed(2)})`);
    set(root.current, "transform", `translate(${dx * eased} ${sway}) scale(${dir * s} ${s}) rotate(${heading})`);
  });

  return (
    <g ref={home} transform={place(0)}>
      <g ref={root} opacity="0">
        {/* ikan di bawah permukaan: samar, tepinya lembut, meliuk */}
        <g ref={wiggle}>
          <ellipse cx="12" cy="34" rx="36" ry="5" fill="#04566e" opacity="0.18" />
          <g opacity="0.45" stroke="#0a6f86" strokeWidth="5" strokeOpacity="0.4" strokeLinejoin="round">
            <path d="M30 9 Q 20 4 4 5 Q -14 6 -27 8.8 L -27 10.2 Q -14 12.5 4 13 Q 21 13.5 30 9 Z" fill="#0a5a74" />
            <path ref={tail} d="M-25 9.5 L -41 2 L -36 9.5 L -41 17 Z" fill="#0a5a74" />
          </g>
        </g>
      </g>
    </g>
  );
};

/* ============================================================
   BURUNG CAMAR
   Sayap dihitung tiap frame: pangkal mengepak, ujung menyusul,
   bergantian antara mengepak dan melayang. Badan ikut naik-turun
   dan miring mengikuti arah terbang.
   ============================================================ */
type BirdSpec = {
  top: number; // ketinggian rata-rata
  size: number; // panjang satu sayap
  duration: number; // waktu menyeberang (detik)
  offset: number; // posisi awal (0 - 1)
  dir?: 1 | -1;
  beat?: number; // kepakan per detik
  seed: number;
  flock?: number; // burung satu rombongan terbang bersama
  base?: number; // ketinggian acuan rombongan
  wing?: string; // warna bulu (camar muda lebih kecokelatan)
  tern?: boolean; // dara laut: ramping, ekor bercabang, topi hitam
};

const BIRDS: BirdSpec[] = [
  // rombongan jauh, terbang longgar bersama
  { top: 470, size: 26, duration: 70, offset: 0.52, beat: 2.3, seed: 1, flock: 1, base: 482 },
  { top: 494, size: 20, duration: 70, offset: 0.5, beat: 2.5, seed: 2, wing: "#d3d7dc", flock: 1, base: 482 },
  { top: 452, size: 28, duration: 70, offset: 0.488, beat: 2.4, seed: 3, flock: 1, base: 482 },
  { top: 520, size: 18, duration: 70, offset: 0.476, beat: 2.2, seed: 4, wing: "#b9ad9c", flock: 1, base: 482 },
  { top: 482, size: 23, duration: 70, offset: 0.462, beat: 2.6, seed: 5, wing: "#e4e7ea", flock: 1, base: 482 },
  // dua camar di jarak sedang, saling susul
  { top: 540, size: 31, duration: 40, offset: 0.62, beat: 1.7, seed: 6, dir: -1, flock: 2, base: 558, tern: true },
  { top: 575, size: 22, duration: 40, offset: 0.585, beat: 1.9, seed: 7, wing: "#c9d2dc", dir: -1, flock: 2, base: 558, tern: true },
  // satu yang dekat
  { top: 610, size: 52.9, duration: 34, offset: 0.18, beat: 1.35, seed: 8 },
];

function birdShape(t: number, b: BirdSpec) {
  // tiap kali melintas: arah, ketinggian, dan kemiringan lintasannya berganti
  const trip = Math.floor(t / b.duration + b.offset);
  const group = b.flock ?? b.seed;
  const dir = (b.dir ?? 1) * (dice(trip, group) < 0.5 ? -1 : 1);
  const top = 180 + spread(trip, group) * 540 + (b.top - (b.base ?? b.top));
  const slope = (dice(trip, group + 9) - 0.5) * 320;
  const k = t + b.seed * 7.3;
  // 0 = melayang, 1 = mengepak (berganti dengan halus)
  const raw = Math.min(1, Math.max(0, Math.sin(k * 0.62) * 1.8 + 0.6));
  const power = raw * raw * (3 - 2 * raw);
  const base = k * TAU * (b.beat ?? 2);
  const phase = base + 0.45 * Math.sin(base); // kepakan turun dan naik tidak sama cepat
  // sesekali menukik: sayap dilipat, turun, lalu naik lagi
  const swoopAt = Math.sin(k * 0.41);
  const dive = Math.pow(Math.max(0, swoopAt), 8);
  const diveRate = swoopAt > 0 ? 8 * Math.pow(swoopAt, 7) * Math.cos(k * 0.41) * 0.41 : 0;
  const flap = power * (1 - dive);
  const inner = 0.14 + flap * 0.85 * Math.sin(phase) + (1 - flap) * 0.08 * Math.sin(k * 3.1); // sudut pangkal (+ = naik)
  const outer = -0.1 + inner * 0.55 + flap * 0.7 * Math.sin(phase - 1.25) - dive * 0.25; // ujung menyusul
  // saat mengayun ke atas sayap dilipat, saat menukik lebih rapat lagi
  const fold = 1 - 0.3 * flap * Math.max(0, Math.cos(phase)) - 0.45 * dive;
  const bank = Math.sin(k * 0.47) + 0.5 * Math.sin(k * 1.13);

  const u = mod(t / b.duration + b.offset, 1);
  const x = (dir === 1 ? -200 + (W + 400) * u : W + 200 - (W + 400) * u) + 22 * Math.sin(k * 0.4) + 9 * Math.sin(k * 1.7);
  const y = top + slope * (u - 0.5) + 24 * Math.sin(k * 0.33) + 9 * Math.sin(k * 0.87) + dive * b.size * 2.4 - flap * Math.sin(phase) * b.size * 0.14;
  const tilt = (24 * 0.33 * Math.cos(k * 0.33) + 9 * 0.87 * Math.cos(k * 0.87)) * 0.9 + diveRate * 26 + flap * 3.5 * Math.cos(phase) + (slope / (W + 400)) * 57.3;

  // Sudut pandang serong: kedua sayap tumbuh dari bahu dan menyapu ke belakang.
  const wing = (span: number, depth: number) => {
    const ex = -span * (0.12 + dive * 0.14); // siku
    const ey = -span * 0.55 * Math.sin(inner) + depth * span;
    const tx = -span * (0.46 + dive * 0.4 + 0.12 * (1 - fold)); // ujung tersapu ke belakang
    const ty = ey - span * fold * 0.72 * Math.sin(outer) + depth * span * 0.6 * fold;
    const n = (v: number) => v.toFixed(3);
    const mix = (a: number, b: number, k: number) => a + (b - a) * k;
    return {
      whole: `M0.17 -0.04 C 0.19 ${n(ey * 0.5 - 0.05)} ${n(ex + 0.17)} ${n(ey - 0.04)} ${n(ex + 0.07)} ${n(ey - 0.05)} Q ${n(ex - 0.14)} ${n(mix(ey, ty, 0.45) - 0.06)} ${n(tx)} ${n(ty)} Q ${n(ex - 0.22)} ${n(mix(ey, ty, 0.4) + 0.1)} ${n(ex - 0.17)} ${n(ey + 0.1)} Q -0.24 ${n(ey * 0.45 + 0.09)} -0.2 0.03 Z`,
      tip: `M${n(tx)} ${n(ty)} Q ${n(mix(tx, ex, 0.2) - 0.02)} ${n(mix(ty, ey, 0.2) - 0.04)} ${n(mix(tx, ex, 0.36))} ${n(mix(ty, ey, 0.36) - 0.05)} L ${n(mix(tx, ex - 0.17, 0.3))} ${n(mix(ty, ey + 0.1, 0.3))} Z`,
    };
  };

  // kepala menoleh, ekor mengembang dan mengimbangi kepakan
  const look = 9 * Math.sin(k * 1.3) * Math.sin(k * 0.37) - flap * 4 * Math.sin(phase) - tilt * 0.3;
  const fan = 1 + 0.7 * Math.max(0, Math.sin(k * 0.9)) * (1 - flap) + 0.9 * dive;
  const tailTilt = flap * 9 * Math.sin(phase - 1.8) + bank * 6;

  return {
    move: `translate(${x} ${y}) rotate(${tilt * dir}) scale(${dir * b.size} ${b.size})`,
    head: `rotate(${look} 0.26 -0.03)`,
    tail: `translate(-0.3 0.01) rotate(${tailTilt}) scale(1 ${fan}) translate(0.3 -0.01)`,
    far: wing(0.9, -0.17 - 0.05 * bank),
    near: wing(1.06, 0.13 - 0.05 * bank),
  };
}

const Bird: React.FC<BirdSpec> = (spec) => {
  const root = useRef<SVGGElement>(null);
  const farWing = useRef<SVGPathElement>(null);
  const farTip = useRef<SVGPathElement>(null);
  const nearWing = useRef<SVGPathElement>(null);
  const nearTip = useRef<SVGPathElement>(null);
  const head = useRef<SVGGElement>(null);
  const tail = useRef<SVGPathElement>(null);

  useTicker((t) => {
    const b = birdShape(t, spec);
    set(head.current, "transform", b.head);
    set(tail.current, "transform", b.tail);
    set(root.current, "transform", b.move);
    set(farWing.current, "d", b.far.whole);
    set(farTip.current, "d", b.far.tip);
    set(nearWing.current, "d", b.near.whole);
    set(nearTip.current, "d", b.near.tip);
  });

  const s = birdShape(0, spec);

  return (
    <g ref={root} transform={s.move}>
      <path ref={farWing} d={s.far.whole} fill="#d5dee8" />
      <path ref={farTip} d={s.far.tip} fill="#3b4656" />
      {/* ekor, badan, kaki terlipat */}
      <path ref={tail} transform={s.tail} d={spec.tern ? "M-0.28 -0.03 L-0.82 -0.13 L-0.5 0.01 L-0.8 0.15 L-0.28 0.05 Z" : "M-0.28 -0.03 L-0.57 -0.08 Q -0.53 0.01 -0.56 0.1 L-0.28 0.05 Z"} fill="#dfe6ee" />
      <path d="M-0.34 0 C -0.2 -0.13 0.08 -0.14 0.28 -0.08 L 0.32 0.04 C 0.18 0.15 -0.14 0.14 -0.34 0 Z" fill="#ffffff" />
      <path d="M-0.3 0.02 C -0.12 0.12 0.14 0.12 0.32 0.04 C 0.18 0.16 -0.14 0.15 -0.3 0.02 Z" fill="#c9d4e0" />
      <path d="M-0.18 0.09 l -0.14 0.05 l -0.06 -0.01 M-0.18 0.09 l -0.13 0.08" stroke="#e79a3c" strokeWidth="0.022" fill="none" />
      {/* kepala dan paruh */}
      <g ref={head} transform={s.head}>
        <path d="M0.22 -0.09 C 0.3 -0.17 0.45 -0.13 0.46 -0.04 C 0.45 0.01 0.37 0.05 0.28 0.05 Z" fill="#ffffff" />
        <path d="M0.45 -0.07 Q 0.53 -0.05 0.58 -0.005 L 0.56 0.025 Q 0.5 -0.005 0.45 -0.01 Z" fill={spec.tern ? "#c9362b" : "#f2a43a"} />
        {spec.tern && <path d="M0.23 -0.09 C 0.3 -0.17 0.44 -0.14 0.46 -0.06 Q 0.36 -0.08 0.23 -0.05 Z" fill="#1d2430" />}
        <circle cx="0.375" cy="-0.065" r="0.022" fill="#1d2430" />
      </g>
      <path ref={nearWing} d={s.near.whole} fill={spec.wing ?? "#f4f7fa"} stroke="#aab7c6" strokeWidth="0.018" />
      <path ref={nearTip} d={s.near.tip} fill="#2c3646" />
    </g>
  );
};

/* ============================================================
   PERAHU NELAYAN (jukung bercadik)
   Semua gerak dihitung dari waktu, jadi luwes dan tidak berulang
   persis: laju tidak rata, naik-turun dan miring mengikuti ombak,
   layar menggembung tertiup angin, joran dan tali pancing lentur.
   part="body"  : perahunya
   part="light" : lampu, digambar di atas lapisan malam
   ============================================================ */
type BoatSpec = {
  y: number; // garis air
  s: number;
  dir: 1 | -1;
  duration: number; // waktu menyeberang (detik)
  offset: number; // posisi awal (0 - 1)
  sail: string;
  sailK: number; // ukuran layar
  phase: number; // tahap memancing, supaya pose tiap nelayan berbeda
  shirt: string[]; // [utama, teduh, terang]
  stripe: string; // cat lambung
  patched: boolean;
  model: "jukung" | "lateen" | "lug"; // bentuk layar dan perlengkapan
};

// Makin bawah (y besar) = makin dekat = makin besar. Perahu berlayar utuh dari
// tepi ke tepi; tiap pelayaran jalur, ukuran, dan arahnya berganti.
const BOATS: BoatSpec[] = [
  { y: 1200, s: 0.76, dir: -1, duration: 84, offset: 0.8, sail: "#d9cdb4", sailK: 0.86, phase: 5.3, shirt: ["#55774a", "#3b5734", "#8fae7a"], stripe: "#2e8b6a", patched: false, model: "lateen" },
  { y: 1262, s: 1.24, dir: -1, duration: 84, offset: 0.3, sail: "#e8743b", sailK: 1, phase: 0, shirt: ["#2f6690", "#214b6c", "#6fa3c6"], stripe: "#d62828", patched: true, model: "jukung" },
  { y: 980, s: 0.27, dir: 1, duration: 190, offset: 0.58, sail: "#efe8d6", sailK: 1.1, phase: 9.4, shirt: ["#a4473a", "#7b3027", "#d08070"], stripe: "#1f5f99", patched: false, model: "lug" },
];

function boatMotion(t: number, b: BoatSpec) {
  const cycle = t / b.duration + b.offset;
  const trip = Math.floor(cycle);
  const u = cycle - trip;
  const near = b.y > 1230;
  const depth = dice(trip, b.y);
  // haluan berbelok pelan: perahu mendekat lalu menjauh selama melintas
  const glide = Math.sin(u * Math.PI * 1.6 + depth * 6);
  const horizon = b.y < 1050; // perahu di dekat cakrawala
  const y = horizon ? 970 + depth * 12 + glide * 5 : (near ? 1236 + depth * 44 : 1194 + depth * 10) + glide * (near ? 24 : 6);
  // di layar tegak (HP) perahu diperkecil supaya tidak mengalahkan pulau
  const s = b.s * (0.85 + depth * 0.3) * (1 + glide * 0.07) * (view.width < W * 0.92 ? 0.8 : 1);
  // dua perahu dekat searah, secepat, dan berselang setengah lintasan:
  // keduanya tidak pernah saling menimpa
  const dir = b.dir;
  const k = t + b.y * 0.01; // tiap perahu beda fase
  const span = view.width + 640;
  // Sesekali angin kencang: perahu dekat melaju cepat sebentar (dipacu dan direm
  // mulus), sisa pelayaran sedikit lebih pelan. Perahu jauh tidak ikut.
  const burst = !horizon && (near || mod(trip, 2) === 1);
  const u0 = 0.4 + 0.12 * dice(trip, b.y + 1);
  const WIDTH = 0.11, BOOST = 0.32;
  const progress = burst ? (u + BOOST * smooth(u0, u0 + WIDTH, u)) / (1 + BOOST) : u;
  const bump = (a: number, c: number, d: number, e: number) => smooth(a, c, u) * (1 - smooth(d, e, u));
  const rush = burst ? bump(u0 - 0.01, u0 + 0.045, u0 + WIDTH - 0.045, u0 + WIDTH + 0.02) : 0;
  // sentakan saat mulai dipacu (+) dan saat melambat (-)
  const kick = burst ? bump(u0 - 0.012, u0 + 0.008, u0 + 0.018, u0 + 0.05) - bump(u0 + WIDTH - 0.045, u0 + WIDTH - 0.015, u0 + WIDTH, u0 + WIDTH + 0.04) : 0;
  const x = view.left + (dir === 1 ? -320 + span * progress : view.width + 320 - span * progress) + (20 * Math.sin(k * 0.55) + 6 * Math.sin(k * 1.3 + 1)) * s; // didorong angin: kadang laju, kadang pelan
  // perahu duduk di atas ombak yang sama dengan yang terlihat di air
  const wave = WAVES[b.y > 1150 ? 4 : 2];
  const at = (dx: number) => waveHeight(wave, x + dx * s, t) * wave.amp;
  const stern = at(-90), mid = at(0), bow = at(90);
  const rise = (stern + mid + bow) / 3;
  return {
    x,
    y,
    s,
    dir,
    // satuan lokal perahu (positif = turun)
    heave: (-rise * 0.55) / s + 2.6 * Math.sin(k * 1.7) + 1.1 * Math.sin(k * 3.1) + rush * (2.2 * Math.sin(k * 7.3) - 2),
    pitch: ((-(bow - stern) * dir * 0.5) / (180 * s)) * 57.3 + 1.7 * Math.sin(k * 1.1) + 0.8 * Math.sin(k * 2.3 + 0.7) - rush * (3.6 + 1.1 * Math.sin(k * 5.2)), // haluan terangkat
    // selalu dari buritan (positif): layar tidak pernah menggembung terbalik
    wind: 0.62 + 0.2 * Math.sin(k * 0.6) + 0.1 * Math.sin(k * 1.4 + 2) + 0.05 * Math.sin(k * 3.7) + 0.45 * rush,
    rush,
    kick,
    k,
  };
}

// Garis air di lambung: apa pun di bawahnya tenggelam
const WATERLINE = 13;
function waterline(k: number) {
  let d = "";
  for (let x = -170; x <= 170; x += 20) d += `L${x} ${(WATERLINE + 2.2 * Math.sin(x * 0.055 - k * 2.6) + 1.2 * Math.sin(x * 0.13 + k * 3.4)).toFixed(1)}`;
  return { surface: `M${d.slice(1)}`, clip: `M-400 -500H400V${WATERLINE}H170${d.split("L").reverse().filter(Boolean).map((p) => `L${p}`).join("")}H-400Z` };
}

// Semua bagian layar memakai pelengkungan yang sama: menggembung mengikuti
// angin, ditambah riak yang menjalar di kain. Tepi dekat tiang tetap diam.
// serpihan buih pipih memanjang mengikuti arah arus
const streak = (x: number, y: number, l: number, h: number) =>
  `M${x.toFixed(1)} ${y.toFixed(1)}q${(l / 2).toFixed(1)} ${(-h).toFixed(1)} ${l.toFixed(1)} 0q${(-l / 2).toFixed(1)} ${h.toFixed(1)} ${(-l).toFixed(1)} 0z`;

// busa di sekeliling lambung: tebal di haluan, menipis ke buritan
const hullFoam = (() => {
  const rnd = rockRandom(733);
  let d = "";
  for (let i = 0; i < 90; i++) {
    const u = Math.pow(rnd(), 1.7); // lebih rapat di haluan (kiri)
    const x = -112 + u * 228;
    const y = 15 + 6 * Math.sin(Math.PI * u) + (rnd() - 0.5) * 6 - (u < 0.08 ? rnd() * 7 : 0);
    d += streak(x, y, 2 + rnd() * 13, 0.5 + rnd() * rnd() * 2.6 * (1 - u * 0.6));
  }
  return d;
})();

const wakeFoam = (() => {
  const rnd = rockRandom(911);
  let d = "";
  for (let i = 0; i < 110; i++) {
    const u = Math.pow(rnd(), 1.4);
    d += streak(-104 - u * 210 + (rnd() - 0.5) * 10, 18 + (rnd() - 0.5) * (8 + u * 36), 3 + rnd() * 17 * (1 - u * 0.5), 0.5 + rnd() * 1.8 * (1 - u));
  }
  return d;
})();

function sailShape(k: number, wind: number, model: BoatSpec["model"] = "jukung") {
  const gust = wind + 0.18 * Math.sin(k * 2.3) + 0.08 * Math.sin(k * 5.1);
  const slack = 1.3 - Math.min(1, Math.abs(gust)); // angin lemah: kain lebih banyak berkibar
  const warp = (x: number, y: number) => {
    const up = Math.min(1, Math.max(0, (-34 - y) / 134)); // 0 di bawah, 1 di puncak
    // 0 di tiang dan di kayu bawah (kain terikat), 1 di tepi bebas
    const free = Math.max(0, (x - 2) / 88) * Math.min(1, Math.max(0, (-40 - y) / 36));
    const belly = Math.sin(Math.PI * Math.min(1, up * 0.9 + 0.08));
    const ripple = Math.sin(k * 6.2 - x * 0.075 + y * 0.052) + 0.45 * Math.sin(k * 10.4 - x * 0.16 - y * 0.03);
    return [
      x + free * (gust * 30 * belly + ripple * 5 * slack),
      y + free * (ripple * 3.2 * slack - gust * 7 * (1 - up)),
    ];
  };
  const f = (p: number[]) => `${p[0].toFixed(1)} ${p[1].toFixed(1)}`;
  const at = (x: number, y: number) => f(warp(x, y));
  // lengkung dasar layar dibagi menjadi banyak titik lalu dilengkungkan
  const curve = (a: number[], b: number[], c: number[], d: number[], steps: number) =>
    Array.from({ length: steps }, (_, i) => {
      const u = (i + 1) / steps, q = 1 - u;
      const v = (j: number) => q * q * q * a[j] + 3 * q * q * u * b[j] + 3 * q * u * u * c[j] + u * u * u * d[j];
      return at(v(0), v(1));
    }).join("L");
  const line = (x0: number, y0: number, x1: number, y1: number) =>
    "M" + Array.from({ length: 8 }, (_, i) => at(x0 + ((x1 - x0) * i) / 7, y0 + ((y1 - y0) * i) / 7)).join("L");
  const patch = (pts: number[][]) => "M" + pts.map(([x, y]) => at(x, y)).join("L") + "Z";

  return {
    cloth:
      model === "lateen" // segitiga: tepi belakang melengkung ke dalam
        ? `M2 -174L${curve([2, -174], [20, -120], [52, -74], [104, -52], 18)}L${curve([104, -52], [72, -40], [36, -38], [2, -38], 12)}Z`
        : model === "lug" // tanja: lebar di atas dengan kayu miring
          ? `M2 -146L${curve([2, -146], [28, -156], [52, -162], [78, -168], 8)}L${curve([78, -168], [90, -128], [94, -82], [88, -34], 14)}L${curve([88, -34], [60, -44], [30, -40], [2, -38], 12)}Z`
          : `M2 -168L${curve([2, -168], [44, -142], [84, -96], [90, -34], 18)}L${curve([90, -34], [62, -46], [32, -40], [2, -38], 12)}Z`,
    seams: [[-136, 30], [-104, 52], [-72, 72]].map(([y, x]) => line(2, y, x, y + 13)).join(" "),
    stitch: line(5, -162, 5, -42),
    patches: patch([[20, -92], [38, -89], [35, -72], [18, -74]]) + patch([[46, -62], [59, -61], [58, -49], [45, -50]]),
  };
}

// Pantulan lentera di air: banyak kilatan pendek yang bergoyang mengikuti
// riak, makin jauh dari perahu makin lebar, renggang, dan redup.
function lampReflection(k: number) {
  let core = "", warm = "", faint = "";
  for (let i = 0; i < 30; i++) {
    const depth = i / 29;
    const y = 21 + i * 2.6 + i * i * 0.075;
    for (let j = 0; j < (i < 6 ? 1 : 2); j++) {
      const phase = i * 1.93 + j * 3.7;
      const beat = Math.sin(k * (2.2 + (i % 4) * 0.45) + phase) + 0.5 * Math.sin(k * 4.3 - phase * 1.7);
      if (beat < -0.45 + depth * 0.5) continue; // kilatan padam sesaat
      const len = (5 + depth * 17) * (0.45 + 0.35 * Math.abs(beat));
      const x = 114 + Math.sin(k * 1.7 - i * 0.55 + j * 2) * (1.5 + depth * 9) + (j ? (i % 2 ? 1 : -1) * (6 + depth * 16) : 0);
      const dash = `M${(x - len / 2).toFixed(1)} ${y.toFixed(1)}q${(len / 2).toFixed(1)} ${(beat * 0.9).toFixed(1)} ${len.toFixed(1)} 0`;
      if (i < 9 && j === 0) core += dash;
      else if (i < 20) warm += dash;
      else faint += dash;
    }
  }
  return [core, warm, faint];
}

const HULL = "M-112 -30 Q -92 -8 -62 -8 L 66 -8 Q 98 -12 130 -46 Q 118 4 80 20 L -66 20 Q -96 12 -112 -30 Z";

// Siklus memancing (detik): lempar -> menunggu -> disambar -> tarik -> masuk keranjang
const FISHING_CYCLE = 14;

// Nilai antar-kunci yang mulus (Catmull-Rom berulang), tidak patah di tiap pose
function keyed(keys: number[][], c: number) {
  const n = keys.length;
  let i = n - 1;
  while (i > 0 && keys[i][0] > c) i--;
  const key = (j: number) => {
    const wrap = Math.floor(j / n);
    const k = keys[mod(j, n)];
    return [k[0] + wrap * FISHING_CYCLE, ...k.slice(1)];
  };
  const p0 = key(i - 1), p1 = key(i), p2 = key(i + 1), p3 = key(i + 2);
  const h = p2[0] - p1[0];
  const u = (c - p1[0]) / h;
  return p1.slice(1).map((_, j) => {
    const v = j + 1;
    const m1 = ((p2[v] - p0[v]) / (p2[0] - p0[0])) * h;
    const m2 = ((p3[v] - p1[v]) / (p3[0] - p1[0])) * h;
    const u2 = u * u, u3 = u2 * u;
    return (2 * u3 - 3 * u2 + 1) * p1[v] + (u3 - 2 * u2 + u) * m1 + (-2 * u3 + 3 * u2) * p2[v] + (u3 - u2) * m2;
  });
}

// pose: [detik, condong badan, kepala, tangan x, tangan y, sudut joran]
const POSES = [
  [0, 3, 0, -66, -34, 214],
  [0.35, 8, 3, -59, -41, 250], // ancang-ancang
  [0.75, 15, 6, -51, -52, 298], // joran diayun ke belakang
  [1.2, -12, -4, -74, -37, 196], // dilempar
  [1.6, -9, -6, -73, -33, 188], // ayunan lanjutan
  [2.5, -2, -2, -68, -32, 214],
  [3.6, -5, 2, -68, -30, 218], // menunggu
  [4.6, -1, 8, -66, -31, 213], // bersandar santai
  [5.6, -4, -3, -69, -32, 214],
  [6.7, -8, -8, -71, -30, 205], // umpan disambar
  [7.6, -10, -9, -71, -30, 203],
  [8.6, 14, 3, -60, -43, 248], // disentak
  [9.3, 6, -3, -65, -37, 224], // menggulung
  [10, 8, 4, -62, -40, 212], // diangkat lagi
  [10.8, 4, 6, -64, -36, 200],
  [11.6, 6, 12, -63, -35, 196], // menoleh, ikan didaratkan di sisi perahu
  [12.8, -1, 8, -61, -37, 234],
];

const rotate = (px: number, py: number, cx: number, cy: number, deg: number) => {
  const a = (deg * Math.PI) / 180;
  return [cx + (px - cx) * Math.cos(a) - (py - cy) * Math.sin(a), cy + (px - cx) * Math.sin(a) + (py - cy) * Math.cos(a)];
};

// Lengan dua ruas: siku dihitung dari posisi bahu dan tangan
function arm(shoulder: number[], hand: number[], upper: number, fore: number) {
  const dx = hand[0] - shoulder[0], dy = hand[1] - shoulder[1];
  const dist = Math.min(upper + fore - 0.1, Math.max(Math.abs(upper - fore) + 0.1, Math.hypot(dx, dy)));
  const base = Math.atan2(dy, dx);
  const bend = Math.acos(clamp01((upper * upper + dist * dist - fore * fore) / (2 * upper * dist)));
  const elbow = [shoulder[0] + Math.cos(base - bend) * upper, shoulder[1] + Math.sin(base - bend) * upper];
  const f = (p: number[]) => `${p[0].toFixed(1)} ${p[1].toFixed(1)}`;
  return { upper: `M${f(shoulder)}L${f(elbow)}`, fore: `M${f(elbow)}L${f(hand)}` };
}

/* ------------------------------------------------------------
   FISIKA PANCINGAN
   Pose hanya menjadi target. Badan, tangan, dan joran mengejarnya
   lewat pegas (ada ancang-ancang dan ayunan susulan), sedangkan
   tali disimulasikan per ruas: punya berat, melendut, berayun.
   ------------------------------------------------------------ */
type Spring = { x: number; v: number };
type Rig = {
  k: number | null;
  springs: Record<string, Spring>;
  pts: { x: number; y: number; px: number; py: number }[];
};

const newRig = (): Rig => ({ k: null, springs: {}, pts: [] });
const SEGMENTS = 14;

function follow(rig: Rig, name: string, target: number, dt: number, speed: number, damping: number) {
  const sp = rig.springs[name] ?? (rig.springs[name] = { x: target, v: 0 });
  for (let h = dt; h > 0; h -= 1 / 120) {
    const step = Math.min(h, 1 / 120);
    sp.v += (speed * speed * (target - sp.x) - 2 * damping * speed * sp.v) * step;
    sp.x += sp.v * step;
  }
  return sp.x;
}

function stepRig(rig: Rig, k: number, rush = 0, kick = 0) {
  const dt = rig.k === null ? 0 : Math.min(0.05, Math.max(0, k - rig.k));
  rig.k = k;
  const c = mod(k, FISHING_CYCLE);
  const ease = (a: number, b: number) => smooth(a, b, c);
  const fight = ease(8.1, 8.6) * (1 - ease(10.6, 11.2));
  const bite = ease(6.4, 6.9) * (1 - ease(8, 8.4));
  const tug = bite * Math.max(0, Math.sin(c * 11)) ** 2;
  const breath = Math.sin(k * 1.9);
  const idle = Math.sin(k * 0.9) + 0.6 * Math.sin(k * 2.3 + 1); // gerak kecil tak beraturan

  const [lean0, head0, hx0, hy0, angle0] = keyed(POSES, c);
  const trip = Math.floor(k / FISHING_CYCLE);
  const vary = 0.85 + 0.3 * dice(trip, 3); // tiap lemparan sedikit berbeda
  // tarikan ikan tidak beraturan: badan dan joran ikut terseret
  const pull = fight * (0.65 * Math.sin(c * 4.6) + 0.35 * Math.sin(c * 7.9 + 1));
  const sway = 1.6 * Math.sin(k * 0.62) + 0.8 * Math.sin(k * 1.37 + 2); // pindah tumpuan badan
  // saat melaju cepat: pancingan ditahan, badan tersentak lalu menahan diri
  const calm = 1 - rush;
  const lean = follow(rig, "lean", (lean0 * 1.3 * vary + pull * 6) * calm + breath * 1.1 + sway - 5 * rush - 11 * kick, dt, 5.5, 0.55);
  const gaze = 5 * Math.sin(k * 0.73) * Math.sin(k * 0.29 + 1); // sesekali menoleh
  const head = follow(rig, "head", head0 * 1.3 + gaze - lean * 0.4, dt, 4.5, 0.6);
  const reel = fight * ease(8.8, 9.2); // tangan jauh memutar gulungan
  const hx = follow(rig, "hx", hx0 + idle * 1.2 + lean * 0.25 + pull * 3, dt, 7.5, 0.62);
  const hy = follow(rig, "hy", hy0 + breath * 1.1 + idle * 0.8 - tug * 4 - pull * 2, dt, 7.5, 0.62);
  const angle = follow(rig, "angle", (c >= 8.4 && c < 12.1 ? angle0 : angle0 * calm + 252 * rush) + idle * 2.2 + (tug * 7 + pull * 11) * calm, dt, 7, 0.5);
  const hand = [hx, hy];
  const hatHold = smooth(0.2, 0.85, rush); // tangan jauh memegangi caping

  // kaki menumpu: lutut mengikuti condong badan, kaki maju saat perahu dipacu
  const shift = Math.pow(Math.max(0, Math.sin(k * 0.27)), 6); // sesekali membetulkan duduk
  const kneeX = lean * 0.16 + pull * 2, brace = rush * 7;
  const legs = [
    `M-49 -17L${(-70 + kneeX - brace * 0.4).toFixed(1)} ${(-26 + brace * 0.5 - shift * 2.5).toFixed(1)}L${(-73 - brace).toFixed(1)} -10`,
    `M-46 -14L${(-65 + kneeX * 0.7 - shift * 3).toFixed(1)} ${(-21 - shift * 2 + brace * 0.25).toFixed(1)}L${(-66 - shift * 5 - brace * 0.6).toFixed(1)} -8`,
  ];
  const foot = `translate(${(-shift * 5 - brace * 0.6).toFixed(1)} 0)`;

  // joran: meruncing, melengkung paling banyak di dekat ujung
  const a = (angle * Math.PI) / 180;
  const dir = [Math.cos(a), Math.sin(a)];
  const load = (tug * 14 + fight * (22 + 6 * pull)) * calm + rush * 9;
  const butt = [hx - dir[0] * 13, hy - dir[1] * 13];
  const straight = [hx + dir[0] * 84, hy + dir[1] * 84];
  const tipX = follow(rig, "tx", straight[0], dt, 14, 0.22);
  const tipY = follow(rig, "ty", straight[1] + load + 3, dt, 14, 0.22);
  const tip = [tipX, tipY];
  const along = (u: number) => {
    const bend = Math.pow(u, 2.4);
    return [
      butt[0] + (straight[0] - butt[0]) * u + (tipX - straight[0]) * bend,
      butt[1] + (straight[1] - butt[1]) * u + (tipY - straight[1]) * bend,
    ];
  };
  // titik di bawah joran (sisi gulungan dan cincin tali)
  const under = (u: number, gap: number) => {
    const p = along(u);
    return [p[0] + dir[1] * gap, p[1] - dir[0] * gap];
  };
  const reelAt = under(0.2, 5);
  const spin = (follow(rig, "spin", reel > 0.2 ? 1 : 0, dt, 6, 1) * c * 720) % 360;
  const knob = [reelAt[0] + Math.cos((spin * Math.PI) / 180) * 4.5, reelAt[1] + Math.sin((spin * Math.PI) / 180) * 4.5];
  const held = [hx + dir[0] * 9 + (knob[0] - hx - dir[0] * 9) * reel, hy + dir[1] * 9 + (knob[1] - hy - dir[1] * 9) * reel];
  const grip = [held[0] + (hx - held[0]) * hatHold, held[1] + (hy - held[1]) * hatHold];
  const brim = rotate(-68, -61, -46, -16, lean);
  const front = [hx + (brim[0] - hx) * hatHold, hy + (brim[1] - hy) * hatHold];

  // ujung tali: target, seberapa kuat diikat ke target, dan panjang tali
  const water = [-160 + Math.sin(k * 0.8) * 4, 16 + Math.sin(k * 2.2) * 1.5 + tug * 10];
  const to = (p: number[]) => Math.hypot(p[0] - tipX, p[1] - tipY);
  let target = water;
  let pin = 0;
  let length = 30;
  let caught = false;
  if (c >= 0.6 && c < 1.7) {
    const u = ease(0.6, 1.7);
    target = [tipX + (water[0] - tipX) * u, tipY + (water[1] - tipY) * u * u - Math.sin(Math.PI * u) * 40];
    pin = 1;
    length = to(target) + 8;
  } else if (c >= 1.7 && c < 8.4) {
    pin = 1;
    length = to(water) + (c < 6.4 ? 9 : 1.5);
  } else if (c >= 8.4 && c < 10.4) {
    const u = ease(8.4, 10.4);
    length = to(water) * (1 - u) + 30 * u; // digulung naik
    pin = 0.12 * (1 - ease(8.4, 9.1));
    caught = true;
  } else if (c >= 10.4 && c < 12.1) {
    const u = ease(10.4, 12.1);
    target = [-108, -6];
    pin = u * u * 0.5;
    length = 30 + u * u * 40;
    caught = true;
  } else if (c >= 12.1) {
    length = 24;
  }

  // perahu dipacu: tali digulung naik, pelampung menggantung di ujung joran
  if (rush > 0 && !caught) {
    pin *= 1 - Math.min(1, rush * 1.6);
    length += (30 - length) * rush;
  }

  // simulasi tali (verlet)
  if (!rig.pts.length) {
    rig.pts = Array.from({ length: SEGMENTS + 1 }, (_, i) => {
      const u = i / SEGMENTS;
      const x = tipX + (target[0] - tipX) * u, y = tipY + (target[1] - tipY) * u;
      return { x, y, px: x, py: y };
    });
  }
  const pts = rig.pts;
  const end = pts[SEGMENTS];
  if (dt > 0) {
    pts.forEach((q, i) => {
      const vx = (q.x - q.px) * 0.975, vy = (q.y - q.py) * 0.975;
      q.px = q.x;
      q.py = q.y;
      q.x += vx + Math.sin(k * 1.6 + i * 0.5) * 4 * dt * dt * 10; // tiupan angin
      q.y += vy + 420 * dt * dt;
    });
    if (pin < 1) {
      end.x += (target[0] - end.x) * pin;
      end.y += (target[1] - end.y) * pin;
    }
    const rest = length / SEGMENTS;
    for (let it = 0; it < 24; it++) {
      pts[0].x = tipX;
      pts[0].y = tipY;
      if (pin === 1) {
        end.x = target[0];
        end.y = target[1];
      }
      for (let i = 0; i < SEGMENTS; i++) {
        const p = pts[i], q = pts[i + 1];
        const dx = q.x - p.x, dy = q.y - p.y;
        const d = Math.hypot(dx, dy) || 1;
        const f = (d - rest) / d;
        const wp = i === 0 ? 0 : 1;
        const wq = i === SEGMENTS - 1 ? (pin === 1 ? 0 : 0.25) : 1; // ujung lebih berat
        const sum = wp + wq || 1;
        p.x += (dx * f * wp) / sum;
        p.y += (dy * f * wp) / sum;
        q.x -= (dx * f * wq) / sum;
        q.y -= (dy * f * wq) / sum;
      }
    }
  }

  const splashAt = rush > 0.2 ? -1 : c >= 1.7 && c < 2.6 ? (c - 1.7) / 0.9 : c >= 8.5 && c < 9.5 ? c - 8.5 : -1;

  // ikan menggelepar mengikuti arah tali
  const vigor = 1 - 0.6 * ease(9.8, 11.8);
  const wriggle = c * 15 + 1.4 * Math.sin(c * 4.3);
  const before = pts[SEGMENTS - 3];
  const hang = (Math.atan2(end.y - before.y, end.x - before.x) * 180) / Math.PI;
  const swing = follow(rig, "fish", caught ? Math.min(150, Math.max(30, hang)) - 180 : -90, dt, 9, 0.35) + vigor * (20 * Math.sin(c * 6.3) + 9 * Math.sin(c * 12.7));
  const fish = fishPaths("tuna", wriggle, 1.6 * vigor, 0.9 * vigor * Math.sin(wriggle * 0.5));

  const n = (v: number) => v.toFixed(1);
  let path = `M${n(tip[0])} ${n(tip[1])}`;
  for (let i = 1; i < SEGMENTS; i++) path += `Q${n(pts[i].x)} ${n(pts[i].y)} ${n((pts[i].x + pts[i + 1].x) / 2)} ${n((pts[i].y + pts[i + 1].y) / 2)}`;
  path += `L${n(end.x)} ${n(end.y)}`;

  const spine = Array.from({ length: 13 }, (_, i) => ({ u: i / 12, p: along(i / 12) }));
  const edge = (side: number) =>
    spine.map(({ u, p }) => {
      const half = (2 * (1 - u) + 0.35) * side;
      return `${n(p[0] - dir[1] * half)} ${n(p[1] + dir[0] * half)}`;
    });
  const rings = [0.38, 0.55, 0.7, 0.83, 0.93].map((u) => under(u, 2.4 - u * 1.2));
  const dot = ([x, y]: number[], r: number) => `M${n(x - r)} ${n(y)}a${r} ${r} 0 1 0 ${2 * r} 0a${r} ${r} 0 1 0 ${-2 * r} 0`;

  const shoulder = rotate(-50, -43, -46, -16, lean);
  const farShoulder = rotate(-53, -44, -46, -16, lean);

  return {
    legs,
    foot,
    lean: `rotate(${lean} -46 -16)`,
    head: `rotate(${head} -52 -48)`,
    far: arm(farShoulder, grip, 13, 15),
    near: arm(shoulder, front, 13, 14),
    hand: front,
    grip,
    rod: `M${edge(1).join("L")}L${edge(-1).reverse().join("L")}Z`,
    shine: "M" + spine.map(({ p }) => `${n(p[0])} ${n(p[1])}`).join("L"),
    guides: rings.map((r, i) => dot(r, 1.6 - i * 0.2)).join(""),
    handle: `M${n(butt[0])} ${n(butt[1])}L${n(hx + dir[0] * 7)} ${n(hy + dir[1] * 7)}`,
    reel: `translate(${reelAt[0]} ${reelAt[1]}) rotate(${spin})`,
    lead: `M${n(reelAt[0])} ${n(reelAt[1])}L${rings.map((r) => `${n(r[0])} ${n(r[1])}`).join("L")}L${n(tipX)} ${n(tipY)}`,
    line: path,
    hook: `translate(${end.x} ${end.y})`,
    fish,
    fishMove: `rotate(${swing}) scale(0.3) translate(-62 0)`,
    caught,
    drip: caught ? mod(c * 1.8, 1) : -1,
    bobber: c >= 1.7 && c < 8.4,
    splash: splashAt,
  };
}

const Boat: React.FC<BoatSpec & { part: "body" | "light" }> = ({ part, ...spec }) => {
  const root = useRef<SVGGElement>(null);
  const hull = useRef<SVGGElement>(null);
  const sail = useRef<SVGGElement>(null);
  const shine = useRef<SVGPathElement>(null);
  const guides = useRef<SVGPathElement>(null);
  const handle = useRef<SVGPathElement>(null);
  const reelSpin = useRef<SVGGElement>(null);
  const lead = useRef<SVGPathElement>(null);
  const flag = useRef<SVGPathElement>(null);
  const rod = useRef<SVGPathElement>(null);
  const line = useRef<SVGPathElement>(null);
  const wake = useRef<SVGGElement>(null);
  const wakeBoost = useRef<SVGGElement>(null);
  const spray = useRef<SVGGElement>(null);
  const legFar = useRef<SVGPathElement>(null);
  const legNear = useRef<SVGPathElement>(null);
  const foot = useRef<SVGPathElement>(null);
  const lantern = useRef<SVGGElement>(null);
  const mirror = useRef<SVGGElement>(null);
  const glint = useRef<SVGGElement>(null);
  const flame = useRef<SVGCircleElement>(null);
  const angler = useRef<SVGGElement>(null);
  const face = useRef<SVGGElement>(null);
  const sway = useRef<SVGGElement>(null);
  const gaze = useRef<SVGGElement>(null);
  const farArm = useRef<SVGGElement>(null);
  const nearArm = useRef<SVGGElement>(null);
  const surface = useRef<SVGPathElement>(null);
  const clip = useRef<SVGPathElement>(null);
  const drips = useRef<SVGGElement>(null);
  const rig = useRef<Rig>(newRig());
  const litSail = useRef<SVGPathElement>(null);
  const sailScale = `translate(-3 -38) scale(${spec.sailK}) translate(3 38)`;
  const bobber = useRef<SVGGElement>(null);
  const fish = useRef<SVGGElement>(null);
  const fishBody = useRef<SVGGElement>(null);
  const ripple = useRef<SVGEllipseElement>(null);

  const place = (m: { x: number; y: number; s: number; dir: number }) => `translate(${m.x} ${m.y}) scale(${m.dir * m.s} ${m.s})`;

  useTicker((t) => {
    const m = boatMotion(t, spec);
    set(root.current, "transform", place(m));
    set(hull.current, "transform", `translate(0 ${m.heave}) rotate(${m.pitch} 0 10)`);
    const cloth = sailShape(m.k, m.wind, spec.model);
    const parts = [cloth.cloth, cloth.cloth, cloth.cloth, cloth.patches, cloth.stitch, cloth.seams];
    Array.from(sail.current?.children ?? []).forEach((el, i) => set(el, "d", parts[i]));
    const wave = (x: number) => (Math.sin(m.k * 8 - x * 0.2) * 4 * (x + 4)) / 32;
    set(flag.current, "d", `M-4 -184 Q 5 ${-183 + wave(6)} 13 ${-181 + wave(14)} T 30 ${-178 + wave(30)} Q 13 ${-175 + wave(14)} -4 -172 Z`);
    if (glint.current) {
      const water = lampReflection(m.k);
      Array.from(glint.current.children).forEach((el, i) => set(el, "d", water[i]));
      // nyala lentera berkedip halus
      set(flame.current, "opacity", 0.86 + 0.09 * Math.sin(m.k * 9.3) + 0.05 * Math.sin(m.k * 23));
    }
    set(litSail.current, "d", cloth.cloth);
    const f2 = stepRig(rig.current, m.k + spec.phase, m.rush, m.kick);
    set(angler.current, "transform", f2.lean);
    set(face.current, "transform", f2.head);
    // badan menyeimbangkan diri melawan oleng, bernapas, dan sesekali menoleh
    const stretch = Math.pow(Math.max(0, Math.sin(m.k * 0.36)), 10); // sesekali bersandar
    set(sway.current, "transform", `rotate(${(-m.pitch * 0.9 + 1.4 * Math.sin(m.k * 1.45) - 8 * stretch).toFixed(2)} -46 -14)`);
    const look = Math.sin(m.k * 0.43) + 0.6 * Math.sin(m.k * 0.97 + 2);
    set(gaze.current, "transform", `translate(0 ${(0.7 * Math.sin(m.k * 1.9)).toFixed(2)}) rotate(${(look * 6 - m.pitch * 0.6).toFixed(2)} -52 -48)`);
    if (!rod.current) return; // lapisan lampu hanya butuh gerak badan
    [
      [farArm.current, f2.far, f2.grip],
      [nearArm.current, f2.near, f2.hand],
    ].forEach(([group, pose, at]) => {
      const el = group as SVGGElement | null;
      const a = pose as { upper: string; fore: string };
      const [x, y] = at as number[];
      set(el?.children[0], "d", a.upper);
      set(el?.children[1], "d", a.fore);
      set(el?.children[2], "cx", x);
      set(el?.children[2], "cy", y);
    });
    set(legFar.current, "d", f2.legs[0]);
    set(legNear.current, "d", f2.legs[1]);
    set(foot.current, "transform", f2.foot);
    set(rod.current, "d", f2.rod);
    set(shine.current, "d", f2.shine);
    set(guides.current, "d", f2.guides);
    set(handle.current, "d", f2.handle);
    set(reelSpin.current, "transform", f2.reel);
    set(lead.current, "d", f2.lead);
    set(line.current, "d", f2.line);
    set(bobber.current, "transform", f2.hook);
    set(bobber.current, "opacity", f2.bobber ? 1 : 0);
    set(fish.current, "transform", f2.hook);
    set(fish.current, "opacity", f2.caught ? 1 : 0);
    set(fishBody.current, "transform", f2.fishMove);
    Array.from(fishBody.current?.children ?? []).forEach((el, i) => set(el, "d", f2.fish[i]));
    Array.from(drips.current?.children ?? []).forEach((el, i) => {
      const u = mod(f2.drip + i / 3, 1);
      set(el, "cx", (i - 1) * 4);
      set(el, "cy", 18 + u * u * 46);
      set(el, "opacity", f2.drip < 0 ? 0 : 1 - u);
    });
    set(ripple.current, "rx", 5 + 30 * Math.max(0, f2.splash));
    set(ripple.current, "ry", 1.5 + 7 * Math.max(0, f2.splash));
    set(ripple.current, "opacity", f2.splash < 0 ? 0 : 1 - f2.splash);
    const wl = waterline(m.k);
    set(surface.current, "d", wl.surface);
    set(clip.current, "d", wl.clip);
    Array.from(wake.current?.children ?? []).forEach((p, i) => set(p, "transform", `translate(${Math.sin(t * 2 + i) * 3} ${Math.sin(t * 2.7 + i * 2) * 1.5})`));
    set(wakeBoost.current, "transform", `translate(-96 18) scale(${(1 + 0.9 * m.rush).toFixed(3)} ${(1 + 0.35 * m.rush).toFixed(3)}) translate(96 -18)`);
    set(spray.current, "opacity", m.rush);
    if (m.rush > 0) {
      // percikan terlempar dari haluan lalu jatuh kembali
      Array.from(spray.current?.children ?? []).forEach((el, i) => {
        if (i === 0) return; // gulungan ombak haluan, bentuknya tetap
        const a = mod(m.k * 1.7 + i * 0.137, 1);
        set(el, "cx", 112 - a * (44 + (i % 5) * 20));
        set(el, "cy", 15 - Math.sin(Math.PI * a) * (14 + (i % 4) * 11) + a * 7);
        set(el, "opacity", 1 - a * 0.75);
      });
    }
    // lentera gantung berayun melawan oleng dan tertinggal saat dipacu
    const swing = 4.5 * Math.sin(m.k * 2.1) + 2 * Math.sin(m.k * 3.4 + 1) - m.pitch * 1.2 + 14 * m.kick + 6 * m.rush;
    set(lantern.current, "transform", `rotate(${swing.toFixed(2)} 114 -70)`);
    set(mirror.current, "transform", `translate(${Math.sin(m.k * 1.7) * 4} ${WATERLINE * 1.48}) scale(1 ${(-0.48 - 0.035 * Math.sin(m.k * 2.2)).toFixed(3)})`);
  });

  const start = boatMotion(0, spec);
  const first = stepRig(newRig(), start.k + spec.phase);
  const firstWater = waterline(start.k);
  const firstSail = sailShape(start.k, start.wind, spec.model);
  const clipId = `bb-water-${spec.y}-${part}`;

  return (
    <g ref={root} transform={place(start)}>
      {part === "body" && (
        <>
          {/* bayangan kontak dan pantulan, menempel di garis air */}
          <ellipse cx="4" cy={WATERLINE + 4} rx="128" ry="9" fill="#043f58" opacity="0.38" />
          <g mask="url(#bb-boatripple)">
            <g ref={mirror} transform={`translate(0 ${WATERLINE * 1.48}) scale(1 -0.48)`} opacity="0.36">
              <use href={`#bb-hull-${spec.y}`} />
            </g>
          </g>
          {/* jejak air di buritan: riak lembut, bukan garis putih */}
          {/* air terbelah di haluan dan garis basah di lambung */}
          <path d={hullFoam} fill="#f4ffff" opacity="0.72" />
          <g ref={wakeBoost}>
          <g ref={wake}>
            {/* air terbelah di belakang buritan: dua lengan buih melebar */}
            <path d="M-96 12 Q -190 4 -340 -6 Q -230 10 -150 15 Q -120 17 -96 18 Z" fill="#e9ffff" opacity="0.32" />
            <path d="M-96 20 Q -170 30 -320 52 Q -220 34 -150 27 Q -120 24 -96 24 Z" fill="#e9ffff" opacity="0.24" />
            <path d={wakeFoam} fill="#f4ffff" opacity="0.62" />
          </g>
          </g>
          {/* cadik sisi jauh */}
          <path d="M-58 -4 Q -50 -24 -40 6 M52 -4 Q 62 -24 72 4" stroke="#6b4626" strokeWidth="3" fill="none" />
          <path d="M-88 6 Q 0 12 96 2" stroke="#8d6538" strokeWidth="4" fill="none" strokeLinecap="round" />
        </>
      )}

      {part === "light" && (
        <g>
          {/* pendar lembut di permukaan air */}
          <ellipse cx="112" cy="34" rx="110" ry="15" fill="url(#bb-lampglow)" opacity="0.34" />
          <ellipse cx="114" cy="70" rx="24" ry="66" fill="url(#bb-lampglow)" opacity="0.3" />
          <g ref={glint} fill="none" strokeLinecap="round">
            {lampReflection(0).map((d, i) => (
              <path key={i} d={d} stroke={["#ffe7ad", "#ffb95a", "#e8893a"][i]} strokeWidth={[2.6, 1.9, 1.3][i]} opacity={[0.95, 0.7, 0.4][i]} />
            ))}
          </g>
        </g>
      )}

      <clipPath id={clipId}>
        <path ref={clip} d={firstWater.clip} />
      </clipPath>
      <g clipPath={part === "body" ? `url(#${clipId})` : undefined}>
      <g ref={hull} id={part === "body" ? `bb-hull-${spec.y}` : undefined}>
        {part === "body" ? (
          <>
            {/* tiang, tali temali, layar */}
            <path d="M-3 -6 L-3 -184" stroke="#6b4626" strokeWidth="5" strokeLinecap="round" />
            <path d="M-3 -180 L-100 -18 M-3 -180 L112 -34" stroke="#3b2c22" strokeWidth="1" opacity="0.6" fill="none" />
            <g ref={sail} transform={sailScale}>
              <path d={firstSail.cloth} fill={spec.sail} />
              <path d={firstSail.cloth} fill="url(#bb-sailshade)" />
              <path d={firstSail.cloth} fill="url(#bb-weave)" />
              {/* tambalan berjahit */}
              <path d={firstSail.patches} fill="#b8552c" stroke="#f3dcae" strokeWidth="0.8" strokeDasharray="2 2" opacity={spec.patched ? 1 : 0} />
              <path d={firstSail.stitch} fill="none" stroke="#f3dcae" strokeWidth="1" strokeDasharray="3 3" opacity="0.75" />
              <path d={firstSail.seams} stroke="#5a3418" strokeWidth="1.6" opacity="0.4" fill="none" />
            </g>
            {/* kayu penopang bawah layar: diam, dengan serat dan ikatan tali */}
            <path d="M-4 -38 L94 -34" stroke="#5a3a1f" strokeWidth="4.6" strokeLinecap="round" />
            <path d="M-2 -39.4 L92 -35.4" stroke="#c99a63" strokeWidth="1.2" strokeLinecap="round" />
            <path d="M14 -40.5 v 6 M40 -39.5 v 6 M66 -38.5 v 6 M90 -37.5 v 6" stroke="#e8d3a4" strokeWidth="1.6" />
            {/* tiang: sisi terang, lilitan tali, dan katrol puncak */}
            <path d="M-4.4 -8 V -180" stroke="#c99a63" strokeWidth="1.3" />
            <path d="M-6 -42 h 7 M-6 -39 h 7 M-6 -36 h 7 M-6 -166 h 7 M-6 -169 h 7 M-6 -14 h 7 M-6 -11 h 7" stroke="#e8d3a4" strokeWidth="1.4" />
            <circle cx="-3" cy="-181" r="3" fill="#3b2c22" stroke="#c99a63" strokeWidth="1" />
            <path ref={flag} d="M-4 -184 Q 10 -184 28 -178 Q 10 -172 -4 -172 Z" fill="#d62828" />

            {/* nelayan duduk menghadap buritan, bercaping, memegang joran */}
            {/* kaki tertekuk: paha, betis, telapak */}
            <path ref={legFar} d={first.legs[0]} stroke="#23253a" strokeWidth="7.5" fill="none" strokeLinecap="round" strokeLinejoin="round" />
            <path ref={legNear} d={first.legs[1]} stroke="#34374f" strokeWidth="8" fill="none" strokeLinecap="round" strokeLinejoin="round" />
            <path ref={foot} transform={first.foot} d="M-66 -9 q -8 0 -10 3 h 11 Z" fill="#a9683f" />
            {/* bangku dan pinggul */}
            <path d="M-56 -10 H -30" stroke="#6b4626" strokeWidth="4" strokeLinecap="round" />
            <path d="M-53 -20 Q -38 -22 -38 -11 L -52 -10 Z" fill="#2b2d42" />
            {/* lengan sisi jauh */}
            <g ref={farArm} fill="none" strokeLinecap="round">
              <path d={first.far.upper} stroke={spec.shirt[1]} strokeWidth="5.6" />
              <path d={first.far.fore} stroke="#8e5836" strokeWidth="3.8" />
              <circle cx={first.grip[0]} cy={first.grip[1]} r="2.8" fill="#8e5836" />
            </g>
            <g ref={sway}>
            <g ref={angler} transform={first.lean}>
            {/* badan condong ke depan, sisi belakang teduh */}
            <path d="M-52 -15 C -58 -28 -62 -40 -57 -47 Q -50 -52 -43 -46 C -37 -36 -37 -24 -39 -15 Z" fill={spec.shirt[0]} />
            <path d="M-45 -47 C -37 -38 -36 -26 -39 -15 L -45 -15 C -43 -27 -43 -38 -49 -49 Z" fill={spec.shirt[1]} />
            <path d="M-55 -42 Q -52 -30 -49 -18" stroke={spec.shirt[2]} strokeWidth="1.2" fill="none" opacity="0.8" />
            {/* sarung di pinggang */}
            <path d="M-53 -20 L -38 -20 L -38 -13 L -52 -13 Z" fill="#8c3b32" />
            <path d="M-48 -20 V -13 M-43 -20 V -13 M-53 -17 H -38" stroke="#e8c9a0" strokeWidth="0.7" opacity="0.7" />
            <g ref={face} transform={first.head}>
            <g ref={gaze}>
            <g transform="translate(-51 -47) scale(0.8) translate(51 47)">
            {/* leher dan wajah menyamping */}
            <path d="M-55 -52 L -53 -45 L -48 -47 L -49 -54 Z" fill="#9c623c" />
            <path d="M-60 -62 C -61 -59 -61 -58 -63.5 -55.5 L -61 -54 C -61 -49 -57 -47.5 -52 -49 C -46 -52 -46 -59 -50 -63 Z" fill="#b9784a" />
            <path d="M-50 -62 C -45 -59 -46 -52 -52 -49 C -50 -53 -51 -55 -49 -58 Z" fill="#3a2a20" />
            <circle cx="-58" cy="-57.5" r="1" fill="#1d1410" />
            <path d="M-60.5 -59.6 q 2.6 -1.4 4.6 0.2" stroke="#3a2417" strokeWidth="0.9" fill="none" />
            <path d="M-51 -57 q 2.6 -0.6 2.4 2.2 q -0.4 2.2 -2.6 1.6" stroke="#7d4a2b" strokeWidth="0.9" fill="#a96c42" />
            <path d="M-60.5 -52 q 2 1 4 0" stroke="#5f3420" strokeWidth="0.8" fill="none" />
            {/* caping anyaman */}
            <path d="M-77 -59 Q -62 -68 -55 -76 Q -48 -68 -33 -60 Q -55 -55 -77 -59 Z" fill="#c9973f" />
            <path d="M-55 -76 Q -48 -68 -33 -60 Q -44 -58 -53 -58 Z" fill="#a2752c" />
            <path d="M-55 -76 L -69 -59 M-55 -76 L -62 -57.5 M-55 -76 L -53 -57 M-55 -76 L -44 -58.5 M-68 -63 Q -55 -59 -41 -63.5 M-62 -69 Q -55 -67 -48 -69" stroke="#7d561c" strokeWidth="0.8" fill="none" />
            <path d="M-77 -59 Q -55 -55 -33 -60" stroke="#f0cd7c" strokeWidth="1.2" fill="none" />
            </g>
            </g>
            </g>
            </g>
            </g>
            {/* joran: batang meruncing, gagang gabus, gulungan, dan cincin tali */}
            <path ref={rod} d={first.rod} fill="#3b2a1c" />
            <path ref={shine} d={first.shine} fill="none" stroke="#c9a06a" strokeWidth="0.6" opacity="0.8" />
            <path ref={handle} d={first.handle} fill="none" stroke="#b98d5c" strokeWidth="4.6" strokeLinecap="round" />
            <path ref={guides} d={first.guides} fill="none" stroke="#2a2f36" strokeWidth="0.8" />
            <path ref={lead} d={first.lead} fill="none" stroke="#ffffff" strokeWidth="0.5" opacity="0.7" />
            <g ref={reelSpin} transform={first.reel}>
              <circle r="3.6" fill="#6e7781" stroke="#2a2f36" strokeWidth="1" />
              <circle r="1.7" fill="#c3cbd3" />
              <path d="M0 0 H 4.5" stroke="#2a2f36" strokeWidth="1.3" />
              <circle cx="4.5" r="1.3" fill="#1d1f23" />
            </g>
            {/* lengan depan */}
            <g ref={nearArm} fill="none" strokeLinecap="round">
              <path d={first.near.upper} stroke={spec.shirt[0]} strokeWidth="7" />
              <path d={first.near.fore} stroke="#b9784a" strokeWidth="4.6" />
              <circle cx={first.hand[0]} cy={first.hand[1]} r="3.3" fill="#b9784a" />
            </g>
            <path ref={line} d={first.line} stroke="#ffffff" strokeWidth="0.7" fill="none" opacity="0.85" />
            <ellipse ref={ripple} cx="-160" cy="20" fill="none" stroke="#e8fbff" strokeWidth="1.6" opacity="0" />
            <g ref={bobber} transform={first.hook}>
              <path d="M-4 0 A 4 4 0 0 1 4 0 Z" fill="#d62828" />
              <path d="M-4 0 A 4 4 0 0 0 4 0 Z" fill="#ffffff" />
            </g>
            {/* jaring, keranjang ikan, pelampung */}
            <path d="M20 -8 Q 22 -26 36 -24 Q 50 -26 50 -8 Z" fill="#a9743c" />
            <path d="M24 -18 H 47 M23 -12 H 49 M30 -23 V -8 M40 -23 V -8" stroke="#6b4626" strokeWidth="1.2" />
            <path d="M54 -8 q 12 -16 30 -4 l -2 6 Z" fill="#4f7d72" />
            <path d="M58 -10 l 16 -6 M64 -8 l 14 -5 M62 -15 l 12 8" stroke="#b7d3c4" strokeWidth="0.8" />
            <circle cx="72" cy="-13" r="4" fill="#f4a261" />

            {spec.model === "lateen" && (
              <g>
                {/* atap anyaman di tengah perahu dan haluan berukir tinggi */}
                <path d="M10 -8 V -24 M62 -8 V -24" stroke="#6b4626" strokeWidth="2.6" />
                <path d="M4 -22 Q 36 -40 68 -22 Q 36 -28 4 -22 Z" fill="#c9a865" stroke="#6b4626" strokeWidth="1.2" />
                <path d="M14 -26 l 8 -7 M30 -27 l 8 -7 M46 -27 l 8 -5" stroke="#8a6436" strokeWidth="1" />
                <path d="M122 -38 Q 140 -50 136 -70 Q 150 -52 128 -36 Z" fill={spec.stripe} stroke="#3f2611" strokeWidth="1" />
              </g>
            )}
            {spec.model === "lug" && (
              <g>
                {/* layar depan kecil dan tumpukan jaring */}
                <path d="M-3 -150 L 62 -36 L 104 -44 Z" fill={spec.sail} opacity="0.85" />
                <path d="M18 -8 Q 34 -26 60 -8 Z" fill="#4f7d72" />
              </g>
            )}
            {/* tiang bambu dan lentera tergantung */}
            <path d="M100 -12 L100 -68 Q 102 -73 114 -70" stroke="#6b4626" strokeWidth="3.5" fill="none" strokeLinecap="round" />
            <path d="M100 -52 L 110 -70" stroke="#6b4626" strokeWidth="1.8" />
            <g ref={lantern}>
            <path d="M114 -70 V -62" stroke="#2b2a2a" strokeWidth="1.4" />
            <path d="M107 -58 Q 114 -67 121 -58 Z" fill="#37414a" />
            <rect x="109" y="-58" width="10" height="13" rx="3" fill="#cfd8d6" stroke="#37414a" strokeWidth="1.4" />
            <rect x="107.5" y="-46" width="13" height="4" rx="1.5" fill="#37414a" />
            </g>

            {/* lambung kayu */}
            <path d="M-112 -30 Q -92 -8 -62 -8 L 66 -8 Q 98 -12 130 -46 Q 118 4 80 20 L -66 20 Q -96 12 -112 -30 Z" fill="#f1ece0" />
            <path d="M-98 -2 Q 0 8 108 -10 Q 96 14 80 20 L -66 20 Q -86 16 -98 -2 Z" fill="#1f5f99" />
            <path d="M-84 12 Q 0 18 92 9 Q 86 18 80 20 L -66 20 Q -76 18 -84 12 Z" fill="#7a2e22" />
            <path d="M-106 -20 Q -80 -2 0 -1 Q 80 -1 123 -32" stroke={spec.stripe} strokeWidth="5" fill="none" />
            <path d="M-102 -10 Q -60 4 20 3 Q 80 2 114 -18" stroke="#f4b942" strokeWidth="2" fill="none" />
            {/* sambungan papan dan bibir perahu */}
            <path d="M-90 4 Q 0 12 100 0 M-56 -8 L-52 19 M-12 -8 L-12 20 M34 -8 L32 20 M76 -10 L68 19" stroke="#1d2b36" strokeWidth="0.9" opacity="0.3" fill="none" />
            <path d="M-112 -30 Q -92 -8 -62 -8 L 66 -8 Q 98 -12 130 -46" stroke="#8a5a32" strokeWidth="4" fill="none" strokeLinecap="round" />
            {/* serat kayu, cat terkelupas, paku, dan lengkung lambung */}
            <path d={HULL} fill="url(#bb-wood)" />
            <path d={HULL} fill="url(#bb-rocktex)" opacity="0.35" />
            <path d={HULL} fill="url(#bb-hullshade)" />
            <path d="M-78 9 l 9 -2 l 3 4 l -8 2 Z M22 12 l 14 -1 l -3 4 l -9 0 Z M70 -2 l 8 -3 l 1 4 l -7 2 Z M-40 -3 l 6 0 l -2 3 Z" fill="#a9743c" opacity="0.85" />
            {[-80, -58, -34, -10, 14, 38, 62, 84].map((x) => (
              <g key={x}>
                <circle cx={x} cy="-3.5" r="1.1" fill="#2b2118" />
                <circle cx={x - 0.4} cy="-4" r="0.45" fill="#e8d9bd" />
              </g>
            ))}
            <path d="M-110 -30 Q -92 -10 -62 -10 L 66 -10 Q 97 -14 128 -45" stroke="#e3b878" strokeWidth="1.1" fill="none" opacity="0.9" />
            {/* susunan papan: celah gelap dengan bibir terang */}
            <g fill="none" strokeLinecap="round">
              <path d="M-101 -13 Q -66 2 0 3 Q 76 3 117 -23 M-94 3 Q -40 14 20 13 Q 74 12 104 -1 M-84 15 Q 0 20 88 14" stroke="#1b120b" strokeWidth="1" opacity="0.45" />
              <path d="M-101 -11.6 Q -66 3.4 0 4.4 Q 76 4.4 117 -21.6 M-94 4.4 Q -40 15.4 20 14.4 Q 74 13.4 104 0.4" stroke="#fff4dd" strokeWidth="0.6" opacity="0.5" />
              {/* noda air dan cat memudar */}
              <path d="M-72 -5 v 11 M-47 0 v 9 M-19 2 v 13 M9 3 v 8 M51 1 v 12 M88 -8 v 14 M104 -18 v 9" stroke="#4a3524" strokeWidth="1.6" opacity="0.22" />
              {/* lumut dan kulit kerang di garis air */}
              <path d="M-92 11 Q 0 17 100 8" stroke="#3f5a2c" strokeWidth="3.2" strokeDasharray="7 3 2 4 11 5" opacity="0.7" />
              <path d={hullFoam} transform="translate(0 -5) scale(0.82 1)" fill="#e4eee8" opacity="0.4" />
              {/* bibir perahu yang tebal */}
              <path d="M-110 -29 Q -92 -7 -62 -7 L 66 -7 Q 97 -11 128 -43" stroke="#3f2611" strokeWidth="1.6" opacity="0.6" />
            </g>
            {/* kemudi di buritan */}
            <path d="M-100 -20 L -121 -34" stroke="#6b4626" strokeWidth="3.4" strokeLinecap="round" />
            <path d="M-103 -18 L -96 -4 L -104 24 Q -112 27 -115 20 L -108 -12 Z" fill="#8a5a32" stroke="#3f2611" strokeWidth="1" />
            {/* dayung tersandar */}
            <path d="M6 -10 L 74 -27" stroke="#a9743c" strokeWidth="2.4" strokeLinecap="round" />
            <path d="M70 -28.5 Q 86 -34 92 -30 Q 86 -24 72 -24 Z" fill="#b98d5c" stroke="#6b4626" strokeWidth="0.8" />
            {/* gulungan tali tambang */}
            <g fill="none" stroke="#d9bd85" strokeWidth="1.5">
              <ellipse cx="-86" cy="-12" rx="10" ry="4" />
              <ellipse cx="-86" cy="-14" rx="8" ry="3.2" />
              <ellipse cx="-86" cy="-15.6" rx="5.5" ry="2.2" />
              <path d="M-77 -12 q 7 6 4 14" />
            </g>
            {/* jaring basah menggantung di sisi lambung */}
            <path d="M30 -8 Q 36 10 46 12 Q 58 9 62 -8 M34 -8 L 50 11 M42 -8 L 57 6 M52 -8 L 61 -1 M58 -8 L 40 11 M50 -8 L 35 6 M40 -8 L 31 -1" fill="none" stroke="#2f4f46" strokeWidth="0.8" opacity="0.85" />
            <circle cx="36" cy="8" r="2.4" fill="#e76f51" />
            <circle cx="55" cy="9" r="2.4" fill="#f4a261" />
            {/* mata perahu khas jukung */}
            <circle cx="96" cy="-12" r="5" fill="#ffffff" />
            <circle cx="97.5" cy="-12" r="2.4" fill="#14202b" />

            {/* ikan hasil pancingan, menggelepar di ujung tali */}
            <g ref={fish} transform={first.hook} opacity="0">
              <g ref={fishBody} transform={first.fishMove}>
                {fishStyles("tuna").map((style, i) => (
                  <path key={i} d={first.fish[i]} {...style} />
                ))}
              </g>
              <g ref={drips} fill="#e4fbff">
                <circle r="1.8" />
                <circle r="1.4" />
                <circle r="1.6" />
              </g>
            </g>

            {/* cadik sisi dekat (bambu), setengah terendam */}
            <g transform="translate(0 -18)">
            <path d="M-52 2 Q -68 -16 -74 30 M46 2 Q 66 -18 76 29" stroke="#7a5230" strokeWidth="4.5" fill="none" strokeLinecap="round" />
            <path d="M-116 30 Q 0 40 120 24" stroke="#c49a5c" strokeWidth="7" fill="none" strokeLinecap="round" />
            <path d="M-74 26 v 10 M-20 30 v 10 M34 30 v 9 M76 26 v 10" stroke="#8a6436" strokeWidth="2" />
            {/* ruas bambu dan ikatan cadik */}
            <path d="M-116 28.5 Q 0 38.5 120 22.5" stroke="#ffe3ad" strokeWidth="1.2" fill="none" opacity="0.8" />
            <path d="M-94 29 v 7 M-46 32 v 7 M8 32.5 v 7 M56 30.5 v 7 M100 27 v 7" stroke="#7a5a2c" strokeWidth="1.4" />
            <path d="M-78 24 l 8 9 M-70 24 l -8 9 M72 22 l 8 9 M80 22 l -8 9" stroke="#2f2418" strokeWidth="1.2" />
            </g>
          </>
        ) : (
          <g className="bb-lamp">
            {/* cahaya mengenai layar dan lambung, bukan menggantung di udara */}
            <clipPath id={`bb-lit-${spec.y}`}>
              <path ref={litSail} d={firstSail.cloth} transform={sailScale} />
              <path d="M-112 -30 Q -92 -8 -62 -8 L 66 -8 Q 98 -12 130 -46 Q 118 4 80 20 L -66 20 Q -96 12 -112 -30 Z" />
            </clipPath>
            <g clipPath={`url(#bb-lit-${spec.y})`}>
              <circle cx="114" cy="-52" r="150" fill="url(#bb-lamplit)" />
            </g>
            {/* tepi nelayan yang menghadap lentera */}
            <g ref={sway}>
              <g ref={angler} transform={first.lean}>
                <g ref={face} transform={first.head}>
                  <g ref={gaze}>
                    <path transform="translate(-51 -47) scale(0.8) translate(51 47)" d="M-33 -60 Q -44 -68 -55 -76 M-33 -60 Q -46 -56 -58 -57 M-47 -55 Q -46 -51 -52 -49" stroke="#ffbe63" strokeWidth="1.6" fill="none" opacity="0.6" />
                  </g>
                </g>
                <path d="M-43 -46 C -37 -36 -37 -24 -39 -15" stroke="#ffb255" strokeWidth="2.2" fill="none" opacity="0.55" />
              </g>
            </g>
            <g ref={lantern}>
            <circle ref={flame} cx="114" cy="-52" r="46" fill="url(#bb-lampglow)" />
            <circle cx="114" cy="-52" r="17" fill="url(#bb-lampglow)" />
            <rect x="110" y="-57" width="8" height="11" rx="2.5" fill="#ffd978" />
            <ellipse cx="114" cy="-51" rx="2.4" ry="4" fill="#fffbe6" />
            </g>
          </g>
        )}
      </g>
      </g>
      {part === "body" && (
        <>
          <path ref={surface} d={firstWater.surface} fill="none" stroke="#c4fbf7" strokeWidth="2.4" opacity="0.55" strokeLinecap="round" />
          <g ref={spray} fill="#f6ffff" opacity="0">
            <path d="M124 14 Q 112 -10 92 0 Q 104 2 98 10 Q 80 6 62 18 Q 96 26 124 14 Z" opacity="0.62" />
            {Array.from({ length: 26 }, (_, i) => (
              <circle key={i} cx="112" cy="15" r={1.5 + (i % 3) * 0.9} />
            ))}
          </g>
        </>
      )}
    </g>
  );
};

// Siluet hitam sebuah perahu untuk topeng: cahaya dari belakang tertutup
const BoatShade: React.FC<{ spec: BoatSpec }> = ({ spec }) => {
  const root = useRef<SVGGElement>(null);
  const hull = useRef<SVGGElement>(null);
  const cloth = useRef<SVGPathElement>(null);
  const place = (m: { x: number; y: number; s: number; dir: number }) => `translate(${m.x} ${m.y}) scale(${m.dir * m.s} ${m.s})`;
  useTicker((t) => {
    const m = boatMotion(t, spec);
    set(root.current, "transform", place(m));
    set(hull.current, "transform", `translate(0 ${m.heave}) rotate(${m.pitch} 0 10)`);
    set(cloth.current, "d", sailShape(m.k, m.wind, spec.model).cloth);
  });
  const start = boatMotion(0, spec);
  return (
    <g ref={root} transform={place(start)} fill="#000">
      <g ref={hull}>
        <path ref={cloth} d={sailShape(start.k, start.wind, spec.model).cloth} transform={`translate(-3 -38) scale(${spec.sailK}) translate(3 38)`} />
        <path d={HULL} />
        <path d="M-3 -6 V -184" stroke="#000" strokeWidth="6" />
      </g>
    </g>
  );
};

/* ============================================================
   OMBAK PANTAI
   Lembar air tipis yang naik cepat dan surut pelan, jangkauannya
   berbeda-beda dan datang sedikit miring. Tanpa buih.
   ============================================================ */
const SURF_PERIOD = 8.5;

function surfState(t: number, x: number, shift: number) {
  const time = t / SURF_PERIOD + shift - x * 0.000045; // datang miring
  const cycle = Math.floor(time);
  const u = time - cycle;
  const reach = 27 + 13 * Math.sin(cycle * 12.9 + shift * 7); // tiap ombak beda jauhnya
  const up = u < 0.36;
  const k = up ? 1 - Math.pow(1 - u / 0.36, 2.4) : 1 - Math.pow((u - 0.36) / 0.64, 1.7);
  // ombak maju = ke arah pasir (y bertambah)
  const wobble = 8 * Math.sin(x * 0.0093 + cycle * 2.1) + 5 * Math.sin(x * 0.027 - t * 0.6) + 2.5 * Math.sin(x * 0.081 + t * 1.3);
  return { u, y: 1356 + reach * 1.9 * k + wobble * (0.4 + 0.6 * k) };
}

const SurfWave: React.FC<{ shift: number }> = ({ shift }) => {
  const group = useRef<SVGGElement>(null);

  const build = (t: number) => {
    let edge = "";
    for (let x = -20; x <= W + 40; x += 28) edge += `${edge ? " L" : "M"}${x} ${surfState(t, x, shift).y.toFixed(1)}`;
    const { u } = surfState(t, W / 2, shift);
    const retreat = Math.max(0, (u - 0.36) / 0.64);
    const fade = Math.min(1, u * 9) * (1 - Math.pow(retreat, 2.2));
    return { sheet: `${edge} L ${W + 40} 1330 L -20 1330 Z`, fade };
  };

  useTicker((t) => {
    const s = build(t);
    set(group.current, "opacity", s.fade);
    set(group.current?.children[0], "d", s.sheet);
  });

  const s = build(2);
  return (
    <g ref={group} opacity={s.fade}>
      <path d={s.sheet} fill="url(#bb-sheet)" />
    </g>
  );
};

/* ============================================================
   GUNUNG
   Punggung gunung dipecah berulang (fraktal) supaya bergerigi,
   sisi kiri diterangi matahari, sisi kanan teduh, ada alur lahar,
   hutan di lereng bawah, tekstur batuan, dan kabut di kakinya.
   Digambar sekali saja (statis).
   ============================================================ */
function ridge(points: number[][], rough: number, seed: number) {
  const rnd = rockRandom(seed);
  let pts = points;
  let amp = rough;
  for (let level = 0; level < 6; level++) {
    const next: number[][] = [pts[0]];
    for (let i = 1; i < pts.length; i++) {
      const [ax, ay] = pts[i - 1];
      const [bx, by] = pts[i];
      next.push([(ax + bx) / 2 + (rnd() - 0.5) * amp * 0.5, (ay + by) / 2 + (rnd() - 0.5) * amp], pts[i]);
    }
    pts = next;
    amp *= 0.55;
  }
  return pts;
}

const linePath = (pts: number[][]) => pts.map(([x, y], i) => `${i ? "L" : "M"}${x.toFixed(1)} ${y.toFixed(1)}`).join("");

// alur / punggungan yang turun dari satu puncak
function slopes(px: number, py: number, spread: number, count: number, seed: number) {
  const rnd = rockRandom(seed);
  return Array.from({ length: count }, (_, i) => {
    const side = (i + 0.5) / count - 0.5; // -0.5 kiri, 0.5 kanan
    const sx = px + side * 130 + (rnd() - 0.5) * 30;
    const sy = py + 20 + Math.abs(side) * 120 + rnd() * 60;
    const ex = px + side * spread + (rnd() - 0.5) * 90;
    const ey = HORIZON - rnd() * 90;
    const spine = ridge([[sx, sy], [(sx + ex) / 2 - side * 60, (sy + ey) / 2 + 25], [ex, ey]], 34, seed + i * 71 + 5);
    const width = 26 + rnd() * 52;
    // tepi kedua bergerigi dan melebar ke bawah, jadi bidangnya tidak sejajar
    const other = ridge([[sx + 3, sy + 4], [(sx + ex) / 2 - side * 30 + width * 0.6, (sy + ey) / 2], [ex + width * 1.7, ey]], 30, seed + i * 53 + 11);
    return { side, face: `${linePath(spine)}L${linePath([...other].reverse()).slice(1)}Z` };
  });
}

type PeakSpec = { x: number; y: number; spread: number; count: number; seed: number };

const Range: React.FC<{
  id: string;
  points: number[][];
  peaks: PeakSpec[];
  top: string;
  bottom: string;
  detail: number; // 0 = samar (jauh), 1 = tajam (dekat)
  forest: number;
  seed: number;
}> = React.memo(({ id, points, peaks, top, bottom, detail, forest, seed }) => {
  const crest = ridge(points, 46, seed);
  const d = `${linePath(crest)}L${W + 60} ${HORIZON + 6}L-60 ${HORIZON + 6}Z`;
  const minY = Math.min(...points.map((p) => p[1]));
  // tinggi punggung gunung pada posisi x
  const crestAt = (x: number) => {
    const i = crest.findIndex((p) => p[0] >= x);
    return i < 0 ? HORIZON : crest[i][1];
  };
  const rnd = rockRandom(seed + 999);
  const trees = ["", "", ""];
  for (let i = 0; i < forest; i++) {
    const x = rnd() * (W + 40) - 20;
    const base = crestAt(x);
    const depth = 1 - Math.pow(rnd(), 1.8); // makin rapat di bawah
    const y = base + (HORIZON - base) * (0.3 + 0.7 * depth);
    if (y > HORIZON - 4 || y < base + 14) continue;
    // tiap pohon: bayangan di kanan bawah, tajuk bergerigi, pucuk tersinari
    const near = (y - base) / (HORIZON - base + 1);
    const r = 1.8 + rnd() * rnd() * 4 + near * 2.2;
    const crown = (cx: number, cy: number, rr: number) =>
      `M${(cx - rr).toFixed(1)} ${cy.toFixed(1)}q${(rr * 0.05).toFixed(1)} ${(-rr * 0.9).toFixed(1)} ${(rr * 0.65).toFixed(1)} ${(-rr * 0.75).toFixed(1)}q${(rr * 0.4).toFixed(1)} ${(-rr * 0.55).toFixed(1)} ${(rr * 0.85).toFixed(1)} ${(-rr * 0.05).toFixed(1)}q${(rr * 0.65).toFixed(1)} ${(rr * 0.15).toFixed(1)} ${(rr * 0.5).toFixed(1)} ${(rr * 0.8).toFixed(1)}q${(-rr).toFixed(1)} ${(rr * 0.5).toFixed(1)} ${(-rr * 2).toFixed(1)} 0z`;
    trees[0] += crown(x + r * 0.5, y + r * 0.35, r);
    trees[1] += crown(x, y, r);
    if (i % 2 === 0) trees[2] += crown(x - r * 0.28, y - r * 0.3, r * 0.5);
  }

  // lembah erosi: bidang meruncing yang turun searah lereng, teduh di satu sisi
  let gullies = "", lips = "";
  for (let i = 0; i < 90; i++) {
    const x = rnd() * W;
    const y = crestAt(x) + 2;
    if (y > HORIZON - 130) continue;
    const downhill = Math.max(-1, Math.min(1, (crestAt(x + 40) - crestAt(x - 40)) / 50)); // + = turun ke kanan
    const len = 45 + rnd() * 95, wide = 5 + rnd() * 11;
    const ex = x + downhill * len * 0.8 + (rnd() - 0.5) * 16, ey = Math.min(HORIZON - 30, y + len);
    const mx = (x + ex) / 2 + (rnd() - 0.5) * 18, my = (y + ey) / 2;
    gullies += `M${x.toFixed(1)} ${y.toFixed(1)}Q${(mx + wide).toFixed(1)} ${my.toFixed(1)} ${ex.toFixed(1)} ${ey.toFixed(1)}Q${mx.toFixed(1)} ${(my + 4).toFixed(1)} ${x.toFixed(1)} ${y.toFixed(1)}Z`;
    lips += `M${x.toFixed(1)} ${y.toFixed(1)}Q${(mx - wide * 0.7).toFixed(1)} ${my.toFixed(1)} ${ex.toFixed(1)} ${ey.toFixed(1)}Q${mx.toFixed(1)} ${(my - 4).toFixed(1)} ${x.toFixed(1)} ${y.toFixed(1)}Z`;
  }

  return (
    <g>
      <linearGradient id={`${id}-g`} x1="0" y1={minY} x2="0" y2={HORIZON} gradientUnits="userSpaceOnUse">
        <stop offset="0" stopColor={top} />
        <stop offset="1" stopColor={bottom} />
      </linearGradient>
      <clipPath id={`${id}-c`}>
        <path d={d} />
      </clipPath>
      <path d={d} fill={`url(#${id}-g)`} />
      <g clipPath={`url(#${id}-c)`}>
        {peaks.map((peak) => (
          <g key={peak.seed}>
            {slopes(peak.x, peak.y, peak.spread, peak.count, peak.seed).map((slope, i) => (
              <g key={i}>
                <path d={slope.face} fill={slope.side < 0.05 ? "url(#bb-face-lit)" : "url(#bb-face-dark)"} opacity={detail * detail * 0.45} />
              </g>
            ))}
          </g>
        ))}
        <path d={gullies} fill="#0f2f45" opacity={0.07 + 0.13 * detail} />
        <path d={lips} fill="#d9ecdf" opacity={0.04 + 0.08 * detail} />
        {/* hutan */}
        <path d={trees[0]} fill="#0e2f27" opacity={0.34 * detail} />
        <path d={trees[1]} fill="#2f6b47" opacity={0.36 * detail} />
        <path d={trees[2]} fill="#a3c47a" opacity={0.28 * detail} />
        {/* udara berkabut: punggung jauh kebiruan, sisi kiri disinari */}
        <rect y={minY - 60} width={W} height={HORIZON - minY + 70} fill="url(#bb-air)" opacity={1.1 - detail * 0.6} />
        {/* kabut di kaki gunung */}
        <rect y={HORIZON - 150} width={W} height="160" fill="url(#bb-mist)" />
        {/* semburat senja */}
        <rect data-dn="glow" opacity="0" y={minY - 60} width={W} height={HORIZON - minY + 70} fill="url(#bb-duskglow)" />
      </g>
      {/* rim light di punggung */}
      <path d={linePath(crest)} fill="none" stroke="#fff4d6" strokeWidth="1" opacity={0.14 * detail} />
    </g>
  );
});

const FAR_SEED = 1877;
const NEAR_SEED = 2953;

// gunung jauh (samar) lalu gunung dekat (dua gunung api)
const FAR_RANGE = {
  points: [[-60, 790], [190, 690], [420, 760], [640, 720], [860, 800], [1060, 690], [1270, 610], [1470, 700], [1760, 720], [2000, 590], [2170, 660], [W + 60, 600]],
  peaks: [{ x: 1270, y: 610, spread: 520, count: 7, seed: 4111 }, { x: 2000, y: 590, spread: 460, count: 7, seed: 5231 }],
};
const NEAR_RANGE = {
  points: [[-60, 850], [120, 770], [300, 665], [380, 690], [450, 678], [640, 800], [860, 880], [1090, 842], [1300, 720], [1500, 535], [1545, 560], [1590, 530], [1640, 552], [1830, 720], [2060, 830], [W + 60, 780]],
  peaks: [{ x: 370, y: 670, spread: 680, count: 10, seed: 6143 }, { x: 1565, y: 540, spread: 900, count: 15, seed: 7919 }],
};

/* ============================================================
   SIANG <-> MALAM
   Satu nilai n (0 = siang, 1 = malam) berubah halus, dan semua
   unsur (matahari, langit, laut, bulan, bintang, lampu) mengikutinya.
   Bisa dibalik di tengah jalan tanpa loncat.
   ============================================================ */
const clamp01 = (v: number) => Math.min(1, Math.max(0, v));
const smooth = (a: number, b: number, v: number) => {
  const k = clamp01((v - a) / (b - a));
  return k * k * (3 - 2 * k);
};
const DAY_NIGHT_SECONDS = 7;

// Potong area gunung dari lapisan bulan, mengikuti ukuran layar (sama dengan "slice")
// Posisi gambar di layar. Layar tegak: sisi kiri-kanan terpotong. Layar lebar:
// yang dipangkas terutama langit, supaya pantai dan batu di bawah tetap utuh.
function frameOf(cw: number, ch: number) {
  const unit = Math.max(cw / W, ch / H);
  const vh = ch / unit;
  const crop = Math.max(0, H - vh);
  // puncak gunung (y = 520) jangan sampai terpotong di layar yang sangat lebar
  const top = crop - Math.max(Math.min(crop * 0.12, 40), Math.min(90, crop - 505));
  return { unit, top, vh: Math.min(H, vh), ox: (cw - W * unit) / 2, oy: -top * unit };
}

function useSkyClip(root: React.RefObject<HTMLDivElement | null>, sky: React.RefObject<HTMLDivElement | null>) {
  useEffect(() => {
    const el = root.current;
    if (!el) return;
    const ridges = [ridge(FAR_RANGE.points, 46, FAR_SEED), ridge(NEAR_RANGE.points, 46, NEAR_SEED)];
    const top = (x: number) =>
      Math.min(HORIZON, ...ridges.map((pts) => pts.find((p) => p[0] >= x)?.[1] ?? HORIZON));
    const skyline = Array.from({ length: 241 }, (_, i) => {
      const x = (i / 240) * W;
      return [x, top(x)];
    });

    const update = () => {
      const w = el.clientWidth, h = el.clientHeight;
      const { unit: scale, ox, oy } = frameOf(w, h);
      const px = ([x, y]: number[]) => `${(ox + x * scale).toFixed(1)}px ${(oy + y * scale).toFixed(1)}px`;
      if (sky.current) sky.current.style.clipPath = `polygon(0px 0px, ${w}px 0px, ${[...skyline].reverse().map(px).join(", ")})`;
    };
    const observer = new ResizeObserver(update);
    observer.observe(el);
    update();
    return () => observer.disconnect();
  }, [root, sky]);
}

function useDayNight(ref: React.RefObject<HTMLDivElement | null>) {
  useEffect(() => {
    const root = ref.current;
    if (!root) return;
    const app = root.closest(".portfolio-app");
    const isNight = () => (app?.getAttribute("data-theme") === "night" ? 1 : 0);
    const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    let target = isNight();
    let linear = target;
    let n = target;
    let last = 0;

    const all = (name: string) => Array.from(root.querySelectorAll<HTMLElement | SVGElement>(`[data-dn="${name}"]`));
    const parts = {
      sun: all("sun"), disc: all("disc"), dusk: all("dusk"), glow: all("glow"), tint: all("tint"),
      lights: all("lights"), sky: all("sky"), moon: all("moon"),
      shadow: all("shadow"), bloom: all("bloom"), birds: all("birds"),
    };

    const apply = () => {
      const bell = Math.exp(-Math.pow((n - 0.42) / 0.2, 2)) * smooth(0, 0.08, n) * (1 - smooth(0.85, 1, n));
      const sink = smooth(0, 0.68, n);
      parts.sun.forEach((el) => {
        el.style.transform = `translate(${-90 * sink}px, ${660 * sink}px)`;
        el.style.opacity = String(1 - smooth(0.55, 0.72, n));
      });
      // matahari menghangat: putih -> kuning -> jingga
      const warm = smooth(0.08, 0.5, n);
      parts.disc.forEach((el) => (el.style.opacity = String(warm)));
      // lapisan yang tidak terlihat disembunyikan agar tidak ikut digambar
      const show = (list: (HTMLElement | SVGElement)[], on: boolean) => list.forEach((el) => (el.style.visibility = on ? "" : "hidden"));
      show(parts.sun, n < 0.73);
      show(parts.bloom, n < 0.56);
      show(parts.lights, n > 0.49);
      parts.shadow.forEach((el) => (el.style.opacity = String(1 - smooth(0.2, 0.7, n))));
      parts.birds.forEach((el) => {
        el.style.opacity = String(1 - smooth(0.25, 0.55, n));
        el.style.visibility = n > 0.55 ? "hidden" : "";
      });
      parts.bloom.forEach((el) => (el.style.opacity = String(1 - smooth(0.1, 0.55, n))));
      parts.dusk.forEach((el) => (el.style.opacity = String(0.96 * bell)));
      parts.glow.forEach((el) => (el.style.opacity = String(bell)));
      parts.tint.forEach((el) => (el.style.opacity = String(smooth(0.22, 0.95, n))));
      parts.lights.forEach((el) => (el.style.opacity = String(smooth(0.5, 0.8, n))));
      parts.sky.forEach((el) => (el.style.opacity = String(smooth(0.45, 0.7, n))));
      const rise = smooth(0.48, 1, n);
      parts.moon.forEach((el) => (el.style.transform = `translate(${(1 - rise) * -60}px, ${(1 - rise) * 42}vh) rotate(${(1 - rise) * -35}deg)`));
      root.style.setProperty("--n", n.toFixed(4)); // bintang muncul satu per satu
    };

    const tick: Tick = (t) => {
      const dt = last ? Math.min(t - last, 0.05) : 0;
      last = t;
      if (linear === target && Math.abs(n - target) < 0.0005) {
        if (n !== target) {
          n = target;
          apply();
        }
        return;
      }
      const step = dt / DAY_NIGHT_SECONDS;
      linear = target > linear ? Math.min(target, linear + step) : Math.max(target, linear - step);
      // dikejar dengan lembut supaya awal, akhir, dan balik arah tidak menyentak
      n += (linear - n) * (1 - Math.exp(-dt * 3));
      apply();
    };

    const observer = new MutationObserver(() => {
      target = isNight();
      if (reduceMotion) {
        linear = n = target;
        apply();
      }
    });
    if (app) observer.observe(app, { attributes: true, attributeFilter: ["data-theme"] });
    tickers.add(tick);
    apply();

    return () => {
      tickers.delete(tick);
      observer.disconnect();
    };
  }, [ref]);
}

// Bintang laut: lengan meruncing tidak sama persis, berbintil, beralur tengah
const STAR_ARMS = [
  [-92, 40, -5], [-18, 36, 6], [52, 39, -4], [128, 34, 5], [196, 38, -6],
]; // [arah, panjang, lengkung]

const starPoint = (deg: number, r: number) => {
  const a = (deg * Math.PI) / 180;
  return `${(Math.cos(a) * r).toFixed(1)} ${(Math.sin(a) * r).toFixed(1)}`;
};

const STAR_BODY =
  STAR_ARMS.map(([a, len, bend], i) => {
    const prev = STAR_ARMS[(i + 4) % 5];
    const valley = a - ((a - prev[0] + 360) % 360) / 2;
    return `${i ? "L" : "M"}${starPoint(valley, 11)} Q ${starPoint(a - 17, len * 0.52)} ${starPoint(a + bend - 4, len)} Q ${starPoint(a + bend, len + 5)} ${starPoint(a + bend + 4, len)} Q ${starPoint(a + 17, len * 0.52)} ${starPoint(a + ((STAR_ARMS[(i + 1) % 5][0] - a + 360) % 360) / 2, 11)}`;
  }).join(" ") + "Z";

const Starfish: React.FC<{ x: number; y: number }> = ({ x, y }) => (
  <g transform={`translate(${x} ${y}) rotate(8) scale(0.44 0.28)`}>
    <radialGradient id="bb-star-skin" cx="-8" cy="-10" r="48" gradientUnits="userSpaceOnUse">
      <stop offset="0" stopColor="#ffa24a" />
      <stop offset="0.55" stopColor="#e4602a" />
      <stop offset="1" stopColor="#a8361a" />
    </radialGradient>
    <clipPath id="bb-star-clip">
      <path d={STAR_BODY} />
    </clipPath>
    {/* bayangan menempel dan pasir yang tertekan */}
    <path d={STAR_BODY} transform="translate(5 8) scale(1.04)" fill="#6e4a22" opacity="0.38" />
    <path d={STAR_BODY} transform="translate(0 3)" fill="#8e2f16" />
    <path d={STAR_BODY} fill="url(#bb-star-skin)" />
    <g clipPath="url(#bb-star-clip)">
      <rect x="-50" y="-50" width="100" height="100" fill="url(#bb-rocktex)" opacity="0.5" />
    </g>
    {STAR_ARMS.map(([a, len, bend]) => (
      <g key={a}>
        <path d={`M0 0 Q ${starPoint(a, len * 0.55)} ${starPoint(a + bend, len - 3)}`} fill="none" stroke="#ffc27a" strokeWidth="2.6" strokeLinecap="round" opacity="0.6" />
        {[0.24, 0.38, 0.52, 0.66, 0.8].map((u) =>
          [-1, 0, 1].map((side) => {
            const cx = starPoint(a + bend * u * u + side * 11 * (1 - u * 0.7), len * u).split(" ");
            const r = (side ? 1.5 : 2.3) * (1 - u * 0.45);
            return (
              <g key={`${u}-${side}`}>
                <circle cx={Number(cx[0]) + 0.7} cy={Number(cx[1]) + 0.9} r={r} fill="#8a2a12" opacity="0.6" />
                <circle cx={cx[0]} cy={cx[1]} r={r} fill="#ffd9a0" />
              </g>
            );
          })
        )}
      </g>
    ))}
    <circle r="5" fill="#f58a3c" stroke="#ffd9a0" strokeWidth="1.2" strokeDasharray="1.5 2.5" />
    {/* butiran pasir yang menempel */}
    <path d="M-30 6h2 M22 14h2.5 M30 -9h2 M-8 27h2 M-16 -20h1.5 M9 -30h2" stroke="#f8dcae" strokeWidth="2" strokeLinecap="round" />
  </g>
);

// tulang daun besar: [pangkal x, y, lengkung x, y, ujung x, y]
const BIG_LEAF_VEINS = [
  [0, -90, 5, -330, -55, -515],
  [30, -95, -110, -235, -305, -232],
  [-30, -4, -80, -100, -182, -145],
  [-322, -4, -318, -75, -292, -140],
  [-230, -4, -262, -90, -194, -164],
];

const SUN_SCALE = 0.45;

// Jalur cahaya bulan di laut: kilatan-kilatan kecil yang berkelip, sempit di
// cakrawala dan melebar ke arah pantai. Posisinya mengikuti letak bulan.
function moonGlade(t: number) {
  let bright = "", soft = "", faint = "";
  for (let i = 0; i < 90; i++) {
    const depth = i / 89;
    const y = HORIZON + 2 + i * 2.1 + i * i * 0.027;
    const spread = 7 + depth * depth * 70 + depth * 50;
    for (let j = 0; j < 3; j++) {
      const seed = i * 13.7 + j * 5.3;
      const beat = Math.sin(t * (0.9 + (seed % 1.7)) + seed) + 0.45 * Math.sin(t * 2.6 - seed * 2.1);
      if (beat < -0.1) continue;
      const off = Math.sin(seed * 7.1) * Math.abs(Math.sin(seed * 3.3)); // lebih rapat di tengah
      const x = off * spread + Math.sin(t * 0.8 - i * 0.22) * (1 + depth * 6);
      const len = (3 + depth * 22) * Math.min(1, beat + 0.25);
      const dash = `M${(x - len / 2).toFixed(1)} ${y.toFixed(1)}q${(len / 2).toFixed(1)} ${(0.6 + depth * 1.6).toFixed(1)} ${len.toFixed(1)} 0`;
      if (y < HORIZON + 55) faint += dash;
      else if (Math.abs(off) < 0.35 && beat > 0.6) bright += dash;
      else soft += dash;
    }
  }
  return [bright, soft, faint];
}

const SunGlitter: React.FC = () => {
  const root = useRef<SVGGElement>(null);
  useTicker((t) => {
    moonGlade(t * 1.35).forEach((d, i) => set(root.current?.children[i], "d", d));
  });
  return (
    <g ref={root} transform="translate(683 0)" fill="none" strokeLinecap="round">
      {moonGlade(0).map((d, i) => (
        <path key={i} d={d} stroke={i ? "#fff0c4" : "#fffdf0"} strokeWidth={[1.9, 1.3, 1][i]} opacity={[0.85, 0.55, 0.35][i]} />
      ))}
    </g>
  );
};

const MoonGlade: React.FC<{ svg: React.RefObject<SVGSVGElement | null> }> = ({ svg }) => {
  const root = useRef<SVGGElement>(null);
  const glints = useRef<SVGGElement>(null);
  const moon = useRef<Element | null>(null);
  useTicker((t) => {
    const frame = svg.current?.getScreenCTM();
    moon.current ??= svg.current?.parentElement?.querySelector(".bb-moon") ?? null;
    if (!frame || !moon.current) return;
    const box = moon.current.getBoundingClientRect();
    set(root.current, "transform", `translate(${(box.left + box.width / 2 - frame.e) / frame.a} 0)`);
    const paths = moonGlade(t);
    Array.from(glints.current?.children ?? []).forEach((el, i) => set(el, "d", paths[i]));
  });

  return (
    <g ref={root} transform={`translate(${W * 0.85} 0)`}>
      <ellipse cy={HORIZON + 170} rx="120" ry="250" fill="url(#bb-moonpool)" />
      <ellipse cy={HORIZON + 12} rx="95" ry="14" fill="url(#bb-moonpool)" opacity="0.3" />
      <g ref={glints} fill="none" strokeLinecap="round">
        {moonGlade(0).map((d, i) => (
          <path key={i} d={d} stroke={i ? "#a9c4ee" : "#e4eeff"} strokeWidth={[1.7, 1.1, 0.8][i]} opacity={[0.6, 0.3, 0.1][i]} />
        ))}
      </g>
    </g>
  );
};

const Pandan: React.FC<{ x: number; y: number }> = ({ x, y }) => {
  const leaves = useMemo(() => {
    const rnd = rockRandom(4242);
    return Array.from({ length: 34 }, (_, i) => {
      const depth = i / 33;
      const a = (-168 + rnd() * 156) * (Math.PI / 180);
      const len = 130 + rnd() * 190;
      const wide = 7 + rnd() * 9;
      const bx = (rnd() - 0.5) * 70, by = -rnd() * 26;
      const mx = bx + Math.cos(a) * len * 0.55, my = by + Math.sin(a) * len * 0.62 - 20;
      const tx = bx + Math.cos(a) * len, ty = by + Math.sin(a) * len * 0.52 + rnd() * 62;
      const px = -Math.sin(a) * wide, py = Math.cos(a) * wide;
      const f = (vx: number, vy: number) => `${vx.toFixed(1)} ${vy.toFixed(1)}`;
      return {
        tone: Math.min(3, Math.floor(depth * 4)),
        blade: `M${f(bx - px * 0.7, by - py * 0.7)}Q${f(mx - px, my - py)} ${f(tx, ty)}Q${f(mx + px, my + py)} ${f(bx + px * 0.7, by + py * 0.7)}Z`,
        half: `M${f(bx, by)}Q${f(mx, my)} ${f(tx, ty)}Q${f(mx + px, my + py)} ${f(bx + px * 0.7, by + py * 0.7)}Z`,
        rib: `M${f(bx, by)}Q${f(mx, my)} ${f(tx, ty)}`,
      };
    });
  }, []);
  const root = useRef<SVGGElement>(null);
  return (
    <g transform={`translate(${x} ${y}) scale(0.72)`}>
      <ellipse cx="20" cy="2" rx="190" ry="34" fill="url(#bb-ao)" />
      <ellipse cx="30" cy="6" rx="130" ry="17" fill="#3d2a12" opacity="0.38" />
      <g ref={root}>
        {leaves.map((leaf, i) => (
          <g key={i}>
            <path d={leaf.blade} fill={["#1c3d1f", "#2b5427", "#3d6b2c", "#547f35"][leaf.tone]} />
            <path d={leaf.half} fill="#0c200f" opacity="0.32" />
            <path d={leaf.rib} fill="none" stroke={["#4a6a34", "#678a3f", "#86a64c", "#a9c062"][leaf.tone]} strokeWidth="1.5" />
          </g>
        ))}
      </g>
      <SandFoot w={2.4} />
    </g>
  );
};

// Di layar tegak (HP) sisi kiri-kanan gambar terpotong. Pulau, batu, dan
// matahari digeser ke dalam dan dikecilkan supaya tetap terlihat.
function useResponsiveScene(root: React.RefObject<HTMLDivElement | null>) {
  useEffect(() => {
    const el = root.current;
    if (!el) return;
    const place = () => {
      const cw = el.clientWidth, ch = el.clientHeight;
      if (!cw || !ch) return;
      view.width = Math.min(W, (cw / ch) * H);
      view.left = (W - view.width) / 2;
      const k = clamp01((view.width / W) * 1.15 + 0.12);
      const narrow = view.width < W * 0.92;
      const set_ = (side: string, value: string) =>
        el.querySelectorAll(`[data-side="${side}"]`).forEach((node) => node.setAttribute("transform", narrow ? value : ""));
      set_("l", `translate(${view.left} 1150) scale(${k}) translate(0 -1150)`);
      set_("r", `translate(${view.left + view.width} 1040) scale(${k}) translate(${-W} -1040)`);
      set_("rb", `translate(${view.left + view.width} 1480) scale(${Math.max(0.55, k)}) translate(${-W} -1480)`);
      const frame = frameOf(cw, ch);
      el.querySelectorAll(".bb-layer").forEach((node) =>
        node.setAttribute("viewBox", frame.top > 0 ? `0 ${frame.top} ${W} ${frame.vh}` : `0 0 ${W} ${H}`)
      );
      // matahari dan awan turun mengikuti langit yang terpangkas
      // di layar lebar matahari digeser ke lembah agar tidak tertutup puncak gunung
      const sunX = narrow ? view.left + view.width * 0.26 - 683 : frame.top > 300 ? 200 : 0;
      el.querySelectorAll('[data-side="sun"]').forEach((node) => node.setAttribute("transform", `translate(${sunX} 0)`));
      el.querySelectorAll('[data-side="sunsky"]').forEach((node) =>
        node.setAttribute("transform", `translate(${sunX} ${Math.max(0, frame.top + 100 - 461)})`)
      );
      el.querySelectorAll('[data-side="clouds"]').forEach((node) => node.setAttribute("transform", `translate(0 ${frame.top * 0.65})`));
      // pusat ayunan = pangkal batang, dalam piksel layar
      const { unit, ox, oy } = frame;
      const kk = narrow ? k : 1;
      el.querySelectorAll<SVGElement>("[data-sway]").forEach((node) => {
        const left = node.dataset.sway === "l";
        const x = Number(node.dataset.px), y = Number(node.dataset.py);
        const sx = narrow ? view.left + (left ? kk * x : view.width + kk * (x - W)) : x;
        const base = left ? 1150 : 1040;
        node.style.transformOrigin = `${ox + sx * unit}px ${oy + (base + kk * (y - base)) * unit}px`;
      });
    };
    const observer = new ResizeObserver(place);
    observer.observe(el);
    place();
    return () => observer.disconnect();
  }, [root]);
}

// Pantulan pepohonan: bayangan hijau tua yang pecah oleh riak, mulai tepat
// dari garis pantai lalu memudar.
const ShoreReflection: React.FC<{ spots: number[][]; seed: number }> = React.memo(({ spots, seed }) => {
  const rnd = rockRandom(seed);
  const bands = ["", "", ""];
  spots.forEach(([cx, shore, wide, deep]) => {
    for (let y = shore + 4; y < shore + deep; y += 4 + rnd() * 3) {
      const u = (y - shore) / deep;
      for (let k = 0; k < 4; k++) {
        const l = wide * (0.15 + rnd() * 0.55) * (1 - u * 0.5);
        const x = cx + (rnd() - 0.5) * wide * (1 + u * 0.5) - l / 2;
        const h = 1.2 + rnd() * 2.4;
        bands[Math.min(2, Math.floor(u * 3))] += `M${x.toFixed(0)} ${y.toFixed(1)}q${(l / 2).toFixed(0)} ${(-h).toFixed(1)} ${l.toFixed(0)} 0q${(-l / 2).toFixed(0)} ${h.toFixed(1)} ${(-l).toFixed(0)} 0z`;
      }
    }
  });
  return (
    <g fill="#0b4a48">
      {bands.map((d, i) => (
        <path key={i} d={d} opacity={[0.38, 0.25, 0.12][i]} />
      ))}
    </g>
  );
});

// Kerikil dan lekuk pasir: ukurannya membesar mendekati penonton
// kerikil dasar yang terlihat menembus air dangkal
const ShallowBed: React.FC = React.memo(() => {
  const rnd = rockRandom(3301);
  const stones = ["", "", ""];
  for (let i = 0; i < 260; i++) {
    const near = Math.pow(rnd(), 0.6); // makin ke pantai makin jelas
    const x = rnd() * W, y = 1292 + near * 112;
    const r = 1.5 + near * 6 * (0.3 + rnd() * 0.7);
    stones[Math.min(2, Math.floor(near * 3))] += `M${(x - r).toFixed(1)} ${y.toFixed(1)}a${r.toFixed(1)} ${(r * 0.45).toFixed(1)} 0 1 0 ${(2 * r).toFixed(1)} 0a${r.toFixed(1)} ${(r * 0.45).toFixed(1)} 0 1 0 ${(-2 * r).toFixed(1)} 0`;
  }
  return (
    <g>
      {stones.map((d, i) => (
        <path key={i} d={d} fill="#6d6a48" opacity={0.14 + i * 0.1} />
      ))}
    </g>
  );
});

// kerikil, pecahan kerang, dan ranting kecil di pasir kering
const BeachPebbles: React.FC = React.memo(() => {
  const rnd = rockRandom(5519);
  let shade = "", shells = "", twigs = "";
  const stones = ["", "", ""];
  const oval = (x: number, y: number, rx: number, ry: number) =>
    `M${(x - rx).toFixed(1)} ${y.toFixed(1)}a${rx.toFixed(1)} ${ry.toFixed(1)} 0 1 0 ${(2 * rx).toFixed(1)} 0a${rx.toFixed(1)} ${ry.toFixed(1)} 0 1 0 ${(-2 * rx).toFixed(1)} 0`;
  for (let i = 0; i < 230; i++) {
    const near = rnd();
    const x = rnd() * W, y = 1396 + near * 145;
    const r = 1.2 + near * 3.6 * rnd();
    shade += oval(x + r * 0.5, y + r * 0.45, r * 1.15, r * 0.55);
    stones[i % 3] += oval(x, y, r, r * 0.62);
    if (i % 4 === 0) shells += `M${(x + 14).toFixed(1)} ${(y + 3).toFixed(1)}q${(r * 1.2).toFixed(1)} ${(-r * 1.5).toFixed(1)} ${(r * 2.6).toFixed(1)} 0l${(-r * 1.1).toFixed(1)} ${(r * 0.4).toFixed(1)}z`;
    if (i % 17 === 0) twigs += `M${(x - 20).toFixed(1)} ${(y + 6).toFixed(1)}l${(9 + rnd() * 12).toFixed(1)} ${((rnd() - 0.5) * 6).toFixed(1)}l${(5 + rnd() * 8).toFixed(1)} ${((rnd() - 0.5) * 5).toFixed(1)}m-8 0l5 -5`;
  }
  return (
    <g>
      <path d={shade} fill="#7d5528" opacity="0.28" />
      <path d={stones[0]} fill="#a89a86" />
      <path d={stones[1]} fill="#d8c7a6" />
      <path d={stones[2]} fill="#8f7a62" opacity="0.8" />
      <path d={shells} fill="#fff4e2" opacity="0.9" />
      <path d={twigs} fill="none" stroke="#7a5a35" strokeWidth="1.6" strokeLinecap="round" opacity="0.6" />
    </g>
  );
});

const BeachGrit: React.FC = React.memo(() => {
  const rnd = rockRandom(2027);
  let dark = "", light = "", hollows = "";
  for (let i = 0; i < 520; i++) {
    const near = Math.pow(rnd(), 0.8);
    const x = rnd() * W, y = 1388 + near * 150;
    const r = 0.8 + near * near * 7 * (0.3 + rnd() * 0.7);
    dark += bubble(x + r * 0.5, y + r * 0.4, r);
    light += bubble(x, y, r * 0.75);
    if (i % 9 === 0) {
      const l = 24 + near * 90;
      hollows += `M${x.toFixed(0)} ${y.toFixed(0)}q${(l / 2).toFixed(0)} ${(-3 - near * 9).toFixed(0)} ${l.toFixed(0)} 0q${(-l / 2).toFixed(0)} ${(-1 - near * 3).toFixed(0)} ${(-l).toFixed(0)} 0z`;
    }
  }
  return (
    <g>
      <path d={hollows} fill="#a8743c" opacity="0.28" />
      <path d={dark} fill="#7a5530" opacity="0.65" />
      <path d={light} fill="#f6ddb0" opacity="0.8" />
    </g>
  );
});

// Buih tipis di tepi pantai depan, mengikuti lekuk SAND_EDGE
const SAND_CURVE = [
  [0, 1372, 260, 1340, 470, 1400, 760, 1384],
  [760, 1384, 1040, 1368, 1210, 1420, 1520, 1392],
  [1520, 1392, 1820, 1366, 2060, 1340, W, 1362],
]
  .flatMap(([x0, y0, x1, y1, x2, y2, x3, y3]) =>
    Array.from({ length: 16 }, (_, i) => {
      const u = i / 16, q = 1 - u;
      return [q * q * q * x0 + 3 * q * q * u * x1 + 3 * q * u * u * x2 + u * u * u * x3, q * q * q * y0 + 3 * q * q * u * y1 + 3 * q * u * u * y2 + u * u * u * y3];
    })
  )
  .concat([[W, 1362]]);

const BeachFoam: React.FC = () => {
  const root = useRef<SVGGElement>(null);
  const art = useMemo(() => [shoreFoam(SAND_CURVE, 71, 2), shoreFoam(SAND_CURVE, 29, 12)], []);
  useTicker((t) => {
    Array.from(root.current?.children ?? []).forEach((el, i) => {
      const wave = Math.sin(t * 0.9 + i * 2.6);
      set(el, "transform", `translate(${Math.sin(t * 0.4 + i * 2) * 8} ${wave * 5})`);
      set(el, "opacity", (i ? 0.3 : 0.6) + 0.2 * wave);
    });
  });
  return (
    <g ref={root} fill="#f6ffff">
      <path d={art[0]} opacity="0.6" />
      <path d={art[1]} opacity="0.3" />
    </g>
  );
};

const BeachBackground: React.FC<{ className?: string }> = ({ className }) => {
  const rootRef = useRef<HTMLDivElement>(null);
  useFishClock(rootRef);
  useDayNight(rootRef);
  useResponsiveScene(rootRef);
  const moonSkyRef = useRef<HTMLDivElement>(null);
  useSkyClip(rootRef, moonSkyRef);
  const svgRef = useRef<SVGSVGElement>(null);
  const hazeTex = useMemo(() => cloudTexture(211), []);
  useToneMapping(rootRef);
  const sandTex = useMemo(() => surfaceTexture(311, 9, 0.5), []);
  const rockTex = useMemo(() => surfaceTexture(523, 16, 0.9), []);
  const waterTex = useMemo(() => waterTexture(719), []);
  const sunTex = useMemo(() => sunTexture(), []);

  // sifat bersama semua lapisan SVG
  const layer = {
    className: "bb-layer",
    viewBox: `0 0 ${W} ${H}`,
    preserveAspectRatio: "xMidYMid slice",
    "aria-hidden": true,
  } as const;

  return (
    <div
      ref={rootRef}
      className={className}
      style={{
        position: "absolute",
        inset: 0,
        zIndex: 0,
        overflow: "hidden",
        pointerEvents: "none",
      }}
      aria-hidden="true"
    >
      <style>{`
        /* ---------- COLOR GRADING ---------- */
        /* tiap lapisan disimpan sendiri oleh browser; yang diam tidak digambar ulang */
        .bb-layer { position: absolute; inset: 0; width: 100%; height: 100%; display: block; will-change: transform; }
        .bb-sway { overflow: visible; animation: bb-sway 9s ease-in-out infinite; }
        .bb-rustle { overflow: visible; animation: bb-rustle 4.6s ease-in-out infinite; }
        @keyframes bb-rustle {
          0%, 100% { transform: skewX(0deg); }
          27% { transform: skewX(-0.9deg) scale(1.002, 0.996); }
          52% { transform: skewX(0.3deg); }
          74% { transform: skewX(-0.5deg) scale(0.999, 1.003); }
        }
        @keyframes bb-sway {
          0%, 100% { transform: rotate(-0.5deg); }
          23% { transform: rotate(0.45deg); }
          41% { transform: rotate(-0.1deg); }
          68% { transform: rotate(0.75deg); }
          84% { transform: rotate(0.1deg); }
        }
        .bb-grade { position: absolute; inset: 0; z-index: 2; pointer-events: none; }
        .bb-grade-day {
          mix-blend-mode: soft-light;
          background:
            radial-gradient(70% 55% at 27% 30%, rgba(255,205,130,.75), transparent 70%),
            linear-gradient(to bottom, rgba(22,70,150,.7) 0%, rgba(90,140,200,.15) 40%, rgba(255,190,120,.45) 62%, rgba(20,90,120,.4) 76%, rgba(255,170,90,.55) 100%);
        }
        .bb-grade-night {
          mix-blend-mode: soft-light;
          background: linear-gradient(to bottom, rgba(10,20,70,.85), rgba(60,100,180,.45) 55%, rgba(12,24,60,.8));
        }
        .bb-grade-vignette {
          background: radial-gradient(125% 100% at 50% 44%, transparent 55%, rgba(8,28,52,.14) 78%, rgba(6,18,36,.38) 100%);
        }
        .bb-grade-grain {
          opacity: .09;
          mix-blend-mode: overlay;
          background-image: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='160' height='160'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.85' numOctaves='2' stitchTiles='stitch'/%3E%3CfeColorMatrix type='saturate' values='0'/%3E%3C/filter%3E%3Crect width='160' height='160' filter='url(%23n)'/%3E%3C/svg%3E");
        }

        /* rumput & daun besar: hembusan tidak beraturan */
        .bb-frond { transform-origin: 0 0; }
        .bb-leaf { }
        /* ---------- OMBAK ---------- */
        /* buih kaki batu */
        /* ---------- PERAHU ---------- */
        .bb-lamp { opacity: .92; }

        /* ---------- TRANSISI SIANG <-> MALAM ---------- */

        /* semua nilai transisi diatur oleh useDayNight */
        .bb-night-sky {
          position: absolute;
          inset: 0;
          z-index: 2;
          overflow: hidden;
          pointer-events: none;
          opacity: 0;
        }
        /* di layar lebar bulan digeser ke kiri agar tidak tertutup pohon kelapa */
        .bb-moon, .bb-moonlight, .bb-mooncloud { --moonr: clamp(24px, 9vw, 140px); --moont: clamp(110px, 16vh, 210px); }
        @media (min-aspect-ratio: 13/10) {
          .bb-moon, .bb-moonlight, .bb-mooncloud { --moonr: 19vw; --moont: clamp(88px, 10vh, 130px); }
        }
        .bb-moonlight {
          position: absolute;
          inset: 0;
          --mx: calc(100% - var(--moonr) - clamp(24px, 3vw, 46px));
          --my: calc(var(--moont) + clamp(24px, 3vw, 46px));
          background:
            radial-gradient(circle clamp(70px, 9vw, 150px) at var(--mx) var(--my), rgba(232,240,255,.30), rgba(205,220,250,.13) 45%, rgba(190,210,250,.04) 75%, transparent),
            radial-gradient(circle 52vmax at var(--mx) var(--my), rgba(170,198,250,.17), rgba(150,180,240,.09) 22%, rgba(135,165,230,.04) 48%, rgba(120,150,220,.012) 72%, transparent);
          animation: bb-moonbreathe 7s ease-in-out infinite alternate;
        }
        @keyframes bb-moonbreathe { from { filter: brightness(.9); } to { filter: brightness(1.08); } }
        /* awan tipis yang melintas perlahan di dekat bulan */
        .bb-mooncloud {
          position: absolute;
          top: calc(var(--moont) + clamp(20px, 3vw, 50px));
          right: calc(var(--moonr) - clamp(24px, 9vw, 140px));
          width: clamp(220px, 34vw, 520px);
          height: clamp(60px, 8vw, 130px);
          margin-top: calc(clamp(30px, 4vw, 65px) * -1);
          background: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='520' height='130' preserveAspectRatio='none'%3E%3Cfilter id='f' x='0' y='0' width='100%25' height='100%25'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.009 0.045' numOctaves='5' seed='11'/%3E%3CfeColorMatrix values='0 0 0 0 0.72 0 0 0 0 0.78 0 0 0 0 0.9 2.6 0 0 0 -1.15'/%3E%3C/filter%3E%3CradialGradient id='g'%3E%3Cstop offset='0.2' stop-color='white'/%3E%3Cstop offset='1' stop-color='black'/%3E%3C/radialGradient%3E%3Cmask id='m'%3E%3Crect width='520' height='130' fill='url(%23g)'/%3E%3C/mask%3E%3Crect width='520' height='130' filter='url(%23f)' mask='url(%23m)' opacity='0.55'/%3E%3C/svg%3E") center / 100% 100% no-repeat;
          animation: bb-mooncloud 38s ease-in-out infinite alternate;
        }
        @keyframes bb-mooncloud { from { transform: translateX(8%); } to { transform: translateX(-38%); } }
        .bb-meteor {
          position: absolute;
          top: 14%;
          left: 62%;
          width: 110px;
          height: 2px;
          border-radius: 2px;
          background: linear-gradient(to left, transparent, #fff);
          opacity: 0;
          animation: bb-meteor 9s ease-in 3s infinite;
        }
        @keyframes bb-meteor {
          0% { transform: translate(0, 0) rotate(-24deg); opacity: 0; }
          3% { opacity: 1; }
          11%, 100% { transform: translate(-260px, 116px) rotate(-24deg); opacity: 0; }
        }
        .bb-star {
          position: absolute;
          border-radius: 50%;
          background: #fff5d6;
          box-shadow: 0 0 9px 2px rgba(224, 236, 255, 0.75);
          animation: bb-star-twinkle 3.8s ease-in-out infinite alternate;
        }
        .bb-moon {
          position: absolute;
          top: var(--moont);
          right: var(--moonr);
          width: clamp(48px, 6vw, 92px);
          height: auto;
          overflow: visible;
          filter: drop-shadow(0 0 3px rgba(244, 247, 255, 0.55)) drop-shadow(0 0 14px rgba(206, 220, 250, 0.38)) drop-shadow(0 0 42px rgba(165, 192, 242, 0.28));
        }
        @keyframes bb-star-twinkle {
          from { opacity: 0.35; transform: scale(0.8); }
          to { opacity: 1; transform: scale(1.2); }
        }
        .bb-sun-core {
          transform-box: fill-box;
          transform-origin: center;
        }
        .bb-sun-corona {
          transform-box: fill-box;
          transform-origin: center;
        }
        .bb-sun-ambient {
          transform-box: fill-box;
          transform-origin: center;
        }
        .bb-rays { animation: bb-spin 220s linear infinite; }
        @keyframes bb-spin { to { transform: rotate(360deg); } }
        .bb-haze > g { animation: bb-drift 34s ease-in-out infinite alternate; }
        .bb-haze > g:nth-child(2) { animation-duration: 47s; animation-delay: -21s; }
        .bb-haze > g:nth-child(3) { animation-duration: 41s; animation-delay: -9s; }
        @keyframes bb-drift { from { transform: translateX(-70px); } to { transform: translateX(80px); } }

        @media (prefers-reduced-motion: reduce) {
          .bb-frond,.bb-leaf,
          .bb-lamp,.bb-meteor,.bb-sun-core,.bb-sun-corona,.bb-sun-ambient,.bb-haze,.bb-haze > g,.bb-rays,.bb-moonlight,.bb-mooncloud,.bb-sway,.bb-rustle { animation: none !important; }
          .bb-star { animation: none !important; }
          .bb-fishwrap { display: none; }
        }
      `}</style>

      <svg {...layer} ref={svgRef}>
        <defs>
          <linearGradient id="bb-sky" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#269eff" />
            <stop offset="0.45" stopColor="#5fd0ff" />
            <stop offset="0.78" stopColor="#b9f0ff" />
            <stop offset="1" stopColor="#e4faff" />
          </linearGradient>
          <radialGradient id="bb-sunglow-inner" cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="#ffffff" stopOpacity="0.95" />
            <stop offset="40%" stopColor="#ffffff" stopOpacity="0.55" />
            <stop offset="70%" stopColor="#ffffff" stopOpacity="0.18" />
            <stop offset="100%" stopColor="#ffffff" stopOpacity="0" />
          </radialGradient>
          <radialGradient id="bb-sunglow-outer" cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="#ffffff" stopOpacity="0.45" />
            <stop offset="35%" stopColor="#ffffff" stopOpacity="0.22" />
            <stop offset="70%" stopColor="#ffffff" stopOpacity="0.06" />
            <stop offset="100%" stopColor="#ffffff" stopOpacity="0" />
          </radialGradient>
          <linearGradient id="bb-sea" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#2ccfe6" />
            <stop offset="0.45" stopColor="#4fe8f5" />
            <stop offset="0.8" stopColor="#7cf3f4" />
            <stop offset="1" stopColor="#b9e8cf" />
          </linearGradient>
          <linearGradient id="bb-sand" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#f6b865" />
            <stop offset="1" stopColor="#fbd9a4" />
          </linearGradient>
          <linearGradient id="bb-leafg" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" stopColor="#a8d842" />
            <stop offset="1" stopColor="#3d9a1f" />
          </linearGradient>
          <linearGradient id="bb-sheet" x1="0" y1="1330" x2="0" y2="1430" gradientUnits="userSpaceOnUse">
            <stop offset="0" stopColor="#8fe9ee" stopOpacity="0" />
            <stop offset="0.55" stopColor="#bdf6f4" stopOpacity="0.45" />
            <stop offset="1" stopColor="#e8fdf8" stopOpacity="0.55" />
          </linearGradient>
          <linearGradient id="bb-duskglow" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#ff9a4d" stopOpacity="0.6" />
            <stop offset="0.5" stopColor="#e0567a" stopOpacity="0.28" />
            <stop offset="1" stopColor="#7a3b78" stopOpacity="0.18" />
          </linearGradient>
          <linearGradient id="bb-dusksky" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#3b2a78" />
            <stop offset="0.55" stopColor="#e0567a" />
            <stop offset="1" stopColor="#ffb457" />
          </linearGradient>
          <linearGradient id="bb-nighttint" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#050c22" stopOpacity="0.82" />
            <stop offset="0.55" stopColor="#081630" stopOpacity="0.68" />
            <stop offset="1" stopColor="#051525" stopOpacity="0.66" />
          </linearGradient>
          <radialGradient id="bb-lampglow">
            <stop offset="0" stopColor="#ffd166" stopOpacity="0.85" />
            <stop offset="1" stopColor="#ffd166" stopOpacity="0" />
          </radialGradient>
          <linearGradient id="bb-rockg" x1="0" y1="0" x2="0.7" y2="1">
            <stop offset="0" stopColor="#c4b9ab" />
            <stop offset="0.45" stopColor="#948b8c" />
            <stop offset="1" stopColor="#5a5465" />
          </linearGradient>
          <linearGradient id="bb-drysand" x1="0" y1="1350" x2="0" y2="1568" gradientUnits="userSpaceOnUse">
            <stop offset="0" stopColor="#d9a866" />
            <stop offset="0.3" stopColor="#f0c787" />
            <stop offset="1" stopColor="#f8dcae" />
          </linearGradient>
          <pattern id="bb-grain" width="47" height="41" patternUnits="userSpaceOnUse">
            {[[3, 5], [19, 2], [33, 11], [44, 24], [9, 19], [26, 23], [15, 33], [38, 36], [2, 29]].map(([x, y], i) => (
              <circle key={i} cx={x} cy={y} r={i % 3 ? 1.5 : 2.3} fill={i % 2 ? "#a9743c" : "#fff6de"} opacity="0.55" />
            ))}
          </pattern>
          <linearGradient id="bb-sailshade" x1="0" y1="0" x2="1" y2="0">
            <stop offset="0" stopColor="#3a1c08" stopOpacity="0.3" />
            <stop offset="0.5" stopColor="#ffffff" stopOpacity="0.22" />
            <stop offset="1" stopColor="#3a1c08" stopOpacity="0.14" />
          </linearGradient>
          <clipPath id="bb-seaclip">
            <rect x="0" y={HORIZON} width={W} height={H - HORIZON} />
          </clipPath>

          {/* kulit ikan: sisik berlapis (bayangan dan kilap) serta kilau pelangi */}
          <pattern id="bb-scaleskin" width="5.2" height="5.6" patternUnits="userSpaceOnUse">
            <path d="M0 0 Q 3.4 1.4 0 2.8 M2.6 2.8 Q 6 4.2 2.6 5.6" fill="none" stroke="#04182c" strokeWidth="0.75" opacity="0.5" />
            <path d="M0.9 0.3 Q 4 1.4 0.9 2.5 M3.5 3.1 Q 6.6 4.2 3.5 5.3" fill="none" stroke="#ffffff" strokeWidth="0.55" opacity="0.6" />
          </pattern>
          <linearGradient id="bb-fishsheen" x1="0" y1="0" x2="1" y2="0.25">
            <stop offset="0" stopColor="#8ff5d8" stopOpacity="0.05" />
            <stop offset="0.3" stopColor="#8fb8ff" stopOpacity="0.28" />
            <stop offset="0.55" stopColor="#f3a6d8" stopOpacity="0.22" />
            <stop offset="0.8" stopColor="#ffe08a" stopOpacity="0.2" />
            <stop offset="1" stopColor="#8ff5d8" stopOpacity="0.08" />
          </linearGradient>
          {/* Gradien ikan (userSpaceOnUse agar warna konsisten antar segmen) */}
          <linearGradient id="bb-fish-tuna" gradientUnits="userSpaceOnUse" x1="0" y1="-20" x2="0" y2="18">
            <stop offset="0" stopColor="#0a1d38" />
            <stop offset="0.28" stopColor="#1c4a72" />
            <stop offset="0.5" stopColor="#6f9db4" />
            <stop offset="0.7" stopColor="#dfe6e4" />
            <stop offset="1" stopColor="#b9c3c4" />
          </linearGradient>
          <linearGradient id="bb-fish-flying" gradientUnits="userSpaceOnUse" x1="0" y1="-12" x2="0" y2="10">
            <stop offset="0" stopColor="#12335c" />
            <stop offset="0.28" stopColor="#2f6f9f" />
            <stop offset="0.5" stopColor="#8fc3d4" />
            <stop offset="0.7" stopColor="#eef4f4" />
            <stop offset="1" stopColor="#c3d0d4" />
          </linearGradient>
          <linearGradient id="bb-fish-marlin" gradientUnits="userSpaceOnUse" x1="0" y1="-24" x2="0" y2="20">
            <stop offset="0" stopColor="#071636" />
            <stop offset="0.28" stopColor="#163f7a" />
            <stop offset="0.5" stopColor="#4f8fb8" />
            <stop offset="0.7" stopColor="#e1e8e8" />
            <stop offset="1" stopColor="#aebbc2" />
          </linearGradient>
          <linearGradient id="bb-fish-sardine" gradientUnits="userSpaceOnUse" x1="0" y1="-8" x2="0" y2="7">
            <stop offset="0" stopColor="#1d4248" />
            <stop offset="0.28" stopColor="#3f7f80" />
            <stop offset="0.5" stopColor="#a9cfc8" />
            <stop offset="0.7" stopColor="#f1f4ef" />
            <stop offset="1" stopColor="#c2ccc8" />
          </linearGradient>
          <clipPath id="bb-fishclip">
            <rect x="-700" y="-700" width="2600" height="700" />
          </clipPath>
          {/* tekstur bump + roughness */}
          <pattern id="bb-sandtex" width="190" height="120" patternUnits="userSpaceOnUse">
            <image href={sandTex} width="190" height="120" preserveAspectRatio="none" />
          </pattern>
          <pattern id="bb-rocktex" width="170" height="170" patternUnits="userSpaceOnUse">
            <image href={rockTex} width="170" height="170" />
          </pattern>
          {/* kulit buah kelapa: muda (hijau kekuningan) dan tua (cokelat) */}
          {[["young", "#dbe26a", "#8fa329", "#3f4d10"], ["ripe", "#d3a45c", "#8d5f28", "#3f2710"]].map(([name, lit, mid, dark]) => (
            <radialGradient key={name} id={`bb-coco-${name}`} cx="0.34" cy="0.3" r="0.8">
              <stop offset="0" stopColor={lit} />
              <stop offset="0.55" stopColor={mid} />
              <stop offset="1" stopColor={dark} />
            </radialGradient>
          ))}
          {/* pasir penimbun pangkal tanaman, tepinya memudar */}
          <linearGradient id="bb-mound" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#f2bb70" />
            <stop offset="0.6" stopColor="#f8c882" />
            <stop offset="1" stopColor="#f9cd8b" stopOpacity="0" />
          </linearGradient>
          {/* ambient occlusion */}
          <radialGradient id="bb-ao">
            <stop offset="0" stopColor="#1c120c" stopOpacity="0.55" />
            <stop offset="0.6" stopColor="#1c120c" stopOpacity="0.25" />
            <stop offset="1" stopColor="#1c120c" stopOpacity="0" />
          </radialGradient>
          <linearGradient id="bb-aofade" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#140f1c" stopOpacity="0" />
            <stop offset="1" stopColor="#140f1c" stopOpacity="0.45" />
          </linearGradient>
          {/* rim light */}
          <linearGradient id="bb-rim" x1="0" y1="0" x2="0.7" y2="0.9">
            <stop offset="0" stopColor="#fff1c9" stopOpacity="0.9" />
            <stop offset="0.45" stopColor="#fff1c9" stopOpacity="0.15" />
            <stop offset="1" stopColor="#fff1c9" stopOpacity="0" />
          </linearGradient>
          {/* subsurface daun: terang tembus di dekat pusat tajuk */}
          {[["#b9d944", "#25701f"], ["#cde655", "#35892a"], ["#dcee66", "#4c9d30"]].map(([inner, outer], i) => (
            <radialGradient key={i} id={`bb-sss-${i}`} cx="-20" cy="-10" r="130" gradientUnits="userSpaceOnUse">
              <stop offset="0" stopColor={inner} />
              <stop offset="0.75" stopColor={outer} />
              <stop offset="1" stopColor={outer} />
            </radialGradient>
          ))}
          {/* fresnel air: makin landai sudut pandang, makin memantul */}
          <linearGradient id="bb-fresnel" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#e4faff" stopOpacity="0.9" />
            <stop offset="0.12" stopColor="#b9f0ff" stopOpacity="0.45" />
            <stop offset="0.35" stopColor="#5fd0ff" stopOpacity="0.12" />
            <stop offset="1" stopColor="#0a6f9c" stopOpacity="0" />
          </linearGradient>
          {/* kabut jarak */}
          <linearGradient id="bb-fog" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#eafaff" stopOpacity="0" />
            <stop offset="0.42" stopColor="#eafaff" stopOpacity="0.17" />
            <stop offset="1" stopColor="#eafaff" stopOpacity="0" />
          </linearGradient>
          {/* kabut gunung */}
          <linearGradient id="bb-mist" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#d4eef8" stopOpacity="0" />
            <stop offset="1" stopColor="#d4eef8" stopOpacity="0.45" />
          </linearGradient>
          <radialGradient id="bb-cloud">
            <stop offset="0" stopColor="#ffffff" stopOpacity="0.75" />
            <stop offset="0.6" stopColor="#ffffff" stopOpacity="0.35" />
            <stop offset="1" stopColor="#ffffff" stopOpacity="0" />
          </radialGradient>
          {/* cahaya lentera pada benda di sekitarnya */}
          <radialGradient id="bb-lamplit" gradientUnits="userSpaceOnUse" cx="114" cy="-52" r="150">
            <stop offset="0" stopColor="#ffd27a" stopOpacity="0.8" />
            <stop offset="0.3" stopColor="#ff9f3f" stopOpacity="0.26" />
            <stop offset="0.65" stopColor="#ff9f3f" stopOpacity="0.07" />
            <stop offset="1" stopColor="#ff8a30" stopOpacity="0" />
          </radialGradient>
          {/* lampu tertutup batu karang di depannya */}
          <mask id="bb-lampmask" maskUnits="userSpaceOnUse" x="0" y="0" width={W} height={H}>
            <rect width={W} height={H} fill="#fff" />
            {/* pantulan lentera berhenti di tepi pasir dan pulau */}
            <path data-side="r" d={ISLAND_RIGHT} fill="#000" stroke="#000" strokeWidth="30" />
            <path data-side="l" d={ISLAND_LEFT} fill="#000" stroke="#000" strokeWidth="30" />
            <path d={`${SAND_EDGE} L ${W} ${H} L 0 ${H} Z`} fill="#000" />
            <ellipse data-side="rb" cx="2317" cy="1415" rx="114" ry="124" fill="#000" />
            <ellipse data-side="rb" cx="2147" cy="1429" rx="103" ry="83" fill="#000" />
          </mask>
          {/* perahu tengah dan dekat berada di depan kedua pulau */}
          <mask id="bb-lampmask-near" maskUnits="userSpaceOnUse" x="0" y="0" width={W} height={H}>
            <rect width={W} height={H} fill="#fff" />
            {/* pantulan lentera berhenti di tepi pasir dan pulau */}
            <path d={`${SAND_EDGE} L ${W} ${H} L 0 ${H} Z`} fill="#000" />
            <ellipse data-side="rb" cx="2317" cy="1415" rx="114" ry="124" fill="#000" />
            <ellipse data-side="rb" cx="2147" cy="1429" rx="103" ry="83" fill="#000" />
          </mask>
          <linearGradient id="bb-seamist" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#cfe9ee" stopOpacity="0" />
            <stop offset="0.5" stopColor="#cfe9ee" stopOpacity="0.36" />
            <stop offset="1" stopColor="#cfe9ee" stopOpacity="0" />
          </linearGradient>
          <linearGradient id="bb-horizon" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#d5f4fb" stopOpacity="0" />
            <stop offset="0.3" stopColor="#d5f4fb" stopOpacity="0.22" />
            <stop offset="1" stopColor="#d5f4fb" stopOpacity="0" />
          </linearGradient>
          <linearGradient id="bb-air" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" stopColor="#ffe9c4" stopOpacity="0.2" />
            <stop offset="0.45" stopColor="#8fbfe6" stopOpacity="0.1" />
            <stop offset="1" stopColor="#123a63" stopOpacity="0.26" />
          </linearGradient>
          <linearGradient id="bb-dune" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#fff2d2" stopOpacity="0.45" />
            <stop offset="0.45" stopColor="#fff2d2" stopOpacity="0" />
            <stop offset="1" stopColor="#6b451f" stopOpacity="0.34" />
          </linearGradient>
          <radialGradient id="bb-rock3d" cx="0.3" cy="0.2" r="0.95">
            <stop offset="0" stopColor="#fff6e6" stopOpacity="0.55" />
            <stop offset="0.35" stopColor="#fff6e6" stopOpacity="0.06" />
            <stop offset="0.68" stopColor="#1c1822" stopOpacity="0.28" />
            <stop offset="1" stopColor="#14101a" stopOpacity="0.68" />
          </radialGradient>
          <radialGradient id="bb-rockshine">
            <stop offset="0" stopColor="#dcefff" stopOpacity="0.38" />
            <stop offset="1" stopColor="#dcefff" stopOpacity="0" />
          </radialGradient>
          <radialGradient id="bb-patchdark">
            <stop offset="0" stopColor="#5a3814" stopOpacity="0.32" />
            <stop offset="1" stopColor="#5a3814" stopOpacity="0" />
          </radialGradient>
          <radialGradient id="bb-patchlit">
            <stop offset="0" stopColor="#fff3d6" stopOpacity="0.55" />
            <stop offset="1" stopColor="#fff3d6" stopOpacity="0" />
          </radialGradient>
          <linearGradient id="bb-islevol" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#fff1cf" stopOpacity="0.45" />
            <stop offset="0.45" stopColor="#fff1cf" stopOpacity="0" />
            <stop offset="1" stopColor="#5c3a14" stopOpacity="0.34" />
          </linearGradient>
          <linearGradient id="bb-face-lit" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#ffeecb" stopOpacity="0.13" />
            <stop offset="0.75" stopColor="#ffeecb" stopOpacity="0" />
          </linearGradient>
          <linearGradient id="bb-face-dark" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#0b2442" stopOpacity="0.36" />
            <stop offset="0.8" stopColor="#0b2442" stopOpacity="0" />
          </linearGradient>
          <linearGradient id="bb-sandfar" gradientUnits="userSpaceOnUse" x1="0" y1="1370" x2="0" y2="1470">
            <stop offset="0" stopColor="#e9c88f" stopOpacity="0.85" />
            <stop offset="1" stopColor="#e9c88f" stopOpacity="0" />
          </linearGradient>
          <pattern id="bb-sandcoarse" width="190" height="120" patternUnits="userSpaceOnUse" patternTransform="scale(2.4 1.7)">
            <image href={sandTex} width="190" height="120" />
          </pattern>
          <linearGradient id="bb-mound3d" x1="0" y1="0" x2="1" y2="0.6">
            <stop offset="0" stopColor="#fff3d4" stopOpacity="0.6" />
            <stop offset="0.5" stopColor="#fff3d4" stopOpacity="0" />
            <stop offset="1" stopColor="#6e4620" stopOpacity="0.45" />
          </linearGradient>
          <radialGradient id="bb-leafglow">
            <stop offset="0" stopColor="#f3ffb0" stopOpacity="0.3" />
            <stop offset="1" stopColor="#f3ffb0" stopOpacity="0" />
          </radialGradient>
          <linearGradient id="bb-nightsea" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#06132e" stopOpacity="0" />
            <stop offset="0.1" stopColor="#06132e" stopOpacity="0.4" />
            <stop offset="1" stopColor="#040b1f" stopOpacity="0.46" />
          </linearGradient>
          {/* riak memotong pantulan gunung dan kapal */}
          <pattern id="bb-stripes" width="173" height="43" patternUnits="userSpaceOnUse">
            {/* celah riak acak, bukan garis berjarak sama */}
            <rect width="173" height="43" fill="#fff" />
            {(() => {
              const rnd = rockRandom(57);
              return Array.from({ length: 34 }, (_, i) => {
                const x = rnd() * 150, y = 2 + rnd() * 39, l = 10 + rnd() * 48, h = 0.8 + rnd() * 2.6;
                return <path key={i} d={`M${x} ${y}q${l / 2} ${-h} ${l} 0q${-l / 2} ${h} ${-l} 0z`} fill="#000" />;
              });
            })()}
          </pattern>
          <linearGradient id="bb-mirrorfade" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#000" stopOpacity="0" />
            <stop offset="1" stopColor="#000" />
          </linearGradient>
          {/* tepi pantulan dibaurkan, terutama ke arah vertikal (statis, ringan) */}
          <filter id="bb-mirrorblur" filterUnits="userSpaceOnUse" x="-80" y={HORIZON - 20} width={W + 160} height="200">
            <feGaussianBlur stdDeviation="3 11" />
          </filter>
          <mask id="bb-mirrormask" maskUnits="userSpaceOnUse" x="0" y={HORIZON} width={W} height="160">
            <rect y={HORIZON} width={W} height="160" fill="#fff" />
            <rect y={HORIZON} width={W} height="160" fill="url(#bb-mirrorfade)" />
          </mask>
          <mask id="bb-boatripple" maskUnits="userSpaceOnUse" x="-180" y="-10" width="360" height="130">
            <rect x="-180" y="-10" width="360" height="130" fill="url(#bb-stripes)" />
          </mask>
          <radialGradient id="bb-moonpool">
            <stop offset="0" stopColor="#c6daff" stopOpacity="0.24" />
            <stop offset="0.55" stopColor="#a8c4f5" stopOpacity="0.09" />
            <stop offset="1" stopColor="#a8c4f5" stopOpacity="0" />
          </radialGradient>
          {/* cahaya bulan hanya jatuh di air: pulau, pohon, pasir, dan batu dikecualikan */}
          <mask id="bb-moonmask" maskUnits="userSpaceOnUse" x="0" y="0" width={W} height={H}>
            <rect width={W} height={H} fill="#fff" />
            <path data-side="r" d={ISLAND_RIGHT} fill="#000" stroke="#000" strokeWidth="30" />
            <path data-side="l" d={ISLAND_LEFT} fill="#000" stroke="#000" strokeWidth="30" />
            <path d={`${SAND_EDGE} L ${W} ${H} L 0 ${H} Z`} fill="#000" />
            <ellipse data-side="rb" cx="2317" cy="1415" rx="114" ry="124" fill="#000" />
            <ellipse data-side="rb" cx="2147" cy="1429" rx="103" ry="83" fill="#000" />
          </mask>
          <radialGradient id="bb-sunhalo">
            <stop offset="0.6" stopColor="#ffe9a6" stopOpacity="0.85" />
            <stop offset="0.8" stopColor="#ffeeb8" stopOpacity="0.35" />
            <stop offset="1" stopColor="#ffffff" stopOpacity="0" />
          </radialGradient>
          <radialGradient id="bb-sunset">
            <stop offset="0" stopColor="#ffd27a" />
            <stop offset="0.6" stopColor="#ff9a3c" />
            <stop offset="0.93" stopColor="#f0602c" />
            <stop offset="1" stopColor="#f0602c" stopOpacity="0" />
          </radialGradient>
          <radialGradient id="bb-ray" gradientUnits="userSpaceOnUse" cx="0" cy="0" r="380">
            <stop offset="0.25" stopColor="#fff3c4" stopOpacity="0.55" />
            <stop offset="1" stopColor="#fff3c4" stopOpacity="0" />
          </radialGradient>
          {/* serat kayu perahu */}
          <pattern id="bb-wood" width="96" height="14" patternUnits="userSpaceOnUse">
            <path d="M0 3 Q 24 1 48 3 T 96 3 M0 7.5 Q 30 10 60 7.5 T 96 7.5 M0 11.5 Q 20 10 44 12 T 96 11.5" fill="none" stroke="#2a1608" strokeWidth="0.7" opacity="0.4" />
            <path d="M0 5 Q 24 3 48 5 T 96 5" fill="none" stroke="#fff3d8" strokeWidth="0.6" opacity="0.35" />
            <ellipse cx="66" cy="7.5" rx="3.5" ry="1.3" fill="#2a1608" opacity="0.35" />
          </pattern>
          {/* anyaman kain layar */}
          <pattern id="bb-weave" width="61" height="47" patternUnits="userSpaceOnUse">
            {/* noda dan serat kain kanvas: acak, bukan kotak-kotak */}
            {(() => {
              const rnd = rockRandom(88);
              return Array.from({ length: 70 }, (_, i) => (
                <path
                  key={i}
                  d={`M${(rnd() * 56).toFixed(1)} ${(rnd() * 46).toFixed(1)}q${(1 + rnd() * 3).toFixed(1)} ${(rnd() - 0.5).toFixed(1)} ${(2 + rnd() * 6).toFixed(1)} ${(rnd() - 0.5).toFixed(1)}`}
                  fill="none"
                  stroke={i % 3 ? "#5a2a0c" : "#fff0d0"}
                  strokeWidth={0.5 + rnd() * 1.1}
                  opacity={0.1 + rnd() * 0.2}
                />
              ));
            })()}
          </pattern>
          {/* lengkung lambung: terang di atas, gelap di bawah */}
          <linearGradient id="bb-hullshade" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#ffffff" stopOpacity="0.28" />
            <stop offset="0.45" stopColor="#ffffff" stopOpacity="0" />
            <stop offset="1" stopColor="#0b0705" stopOpacity="0.5" />
          </linearGradient>
          {/* bloom matahari */}
          <radialGradient id="bb-bloom">
            <stop offset="0" stopColor="#fff6da" stopOpacity="0.55" />
            <stop offset="0.45" stopColor="#ffe9b0" stopOpacity="0.2" />
            <stop offset="1" stopColor="#ffe9b0" stopOpacity="0" />
          </radialGradient>
        </defs>

        {/* Langit */}
        <rect width={W} height={HORIZON + 4} fill="url(#bb-sky)" />

        {/* Langit senja (hanya tampak saat ganti mode) */}
        <rect data-dn="dusk" opacity="0" width={W} height={HORIZON + 4} fill="url(#bb-dusksky)" />

      </svg>
      {/* matahari dan awan */}
      <svg {...layer}>
        <g data-side="sunsky">
        {/* Matahari: Sistem Pendaran Alami Multi-Layer */}
        <g id="bb-sun-system" data-dn="sun">
          {/* ukuran matahari: ubah SUN_SCALE (1 = besar semula) */}
          <g transform={`translate(683 461) scale(${SUN_SCALE}) translate(-683 -461)`}>
          {/* Pendaran Atmosfer Luas (Ambient Bloom, r=480) */}
          <circle
            cx="683"
            cy="461"
            r="480"
            fill="url(#bb-sunglow-outer)"
            className="bb-sun-ambient"
          />

          {/* Pendaran Korona Lembut (Corona Halo, r=260) */}
          <circle
            cx="683"
            cy="461"
            r="260"
            fill="url(#bb-sunglow-inner)"
            className="bb-sun-corona"
          />

          {/* berkas sinar tipis yang berputar sangat pelan */}
          <g transform="translate(683 461)">
            <g className="bb-rays" fill="url(#bb-ray)">
              {Array.from({ length: 16 }, (_, i) => {
                const len = 230 + ((i * 73) % 150);
                return <path key={i} d={`M0 -7 L ${len} 0 L 0 7Z`} transform={`rotate(${i * 22.5 + ((i * 41) % 13)})`} opacity={0.35 + (i % 3) * 0.15} />;
              })}
            </g>
          </g>
          {/* piringan: tengah putih panas, tepi keemasan dan lembut */}
          <circle cx="683" cy="461" r="150" fill="url(#bb-sunhalo)" className="bb-sun-corona" />
          <image href={sunTex} x="565" y="343" width="236" height="236" className="bb-sun-core" />
          {/* warna senja, muncul saat matahari turun */}
          <circle data-dn="disc" cx="683" cy="461" r="112" fill="url(#bb-sunset)" opacity="0" />
          </g>
        </g>

        </g>
        {/* awan: hanya tampak siang hari */}
        <g data-dn="bloom">
          <g data-side="clouds">
            <Clouds />
          </g>
        </g>

      </svg>
      {/* gunung dan dasar laut: diam */}
      <svg {...layer}>
        {/* Gunung: matahari terbenam di belakangnya */}
        <Range id="bb-mt-far" {...FAR_RANGE} top="#5f8fbe" bottom="#a9d3e8" detail={0.6} forest={0} seed={FAR_SEED} />
        <Range id="bb-mt-near" {...NEAR_RANGE} top="#3f6585" bottom="#4f8a6c" detail={1} forest={11000} seed={NEAR_SEED} />
        {/* gumpalan kabut melayang di lereng */}
        <g>
          {[[1180, 700, 620, 110], [1620, 770, 700, 96], [40, 780, 560, 90]].map(([x, y, w, h], c) => (
            <g key={c} opacity="0.34">
              <image href={hazeTex} x={x} y={y} width={w} height={h} preserveAspectRatio="none" />
            </g>
          ))}
        </g>

        {/* Laut */}
        <rect y={HORIZON} width={W} height={H - HORIZON} fill="url(#bb-sea)" />
        <rect y={HORIZON - 3} width={W} height="14" fill="url(#bb-horizon)" />
        <rect y={HORIZON} width={W} height={H - HORIZON} fill="url(#bb-fresnel)" />

      </svg>
      {/* laut jauh */}
      <svg {...layer}>
        <g clipPath="url(#bb-seaclip)">
          {/* Gelombang jauh */}
          <Sea id={0} {...WAVES[0]} />
          <Sea id={1} {...WAVES[1]} />
          <WaveDetail from={HORIZON} to={1060} />
          <Ripples href={waterTex} id="bb-ripple-far" top={HORIZON + 6} />
        </g>

        {/* pantulan matahari di air */}
        <g data-dn="bloom">
          <g data-side="sun">
            <ellipse cx="683" cy={HORIZON + 110} rx="90" ry="230" fill="url(#bb-bloom)" opacity="0.35" />
            <SunGlitter />
          </g>
        </g>

        {/* kabut jarak di cakrawala + bloom matahari */}
        <rect y={HORIZON - 110} width={W} height="260" fill="url(#bb-fog)" />
        <MountainReflection />
        {/* uap tipis yang melebur batas laut dan langit */}
        <rect y={HORIZON - 40} width={W} height="80" fill="url(#bb-seamist)" />
        <g data-dn="bloom">
          <circle data-side="sunsky" cx="683" cy="461" r={330 * SUN_SCALE} fill="url(#bb-bloom)" />
        </g>

        <Boat part="body" {...BOATS[2]} />

      </svg>
      {/* pulau kanan: pasir, lalu palem yang berayun, lalu semak depan */}
      <svg {...layer}>
        {/* Pulau kanan (tidak dipotong, agar pohon terlihat penuh) */}
        <g data-side="r">
          <Island id="bb-island-r" d={ISLAND_RIGHT} ripples={[[1330, 1034, 150], [1620, 1024, 190], [1900, 1022, 170], [2120, 1010, 150], [2180, 958, 110]]} />
          <Grass x={1860} y={1016} s={0.36} />
          <Grass x={1640} y={1022} s={0.26} />
          <Rock x={1985} y={1018} w={78} h={30} seed={11} />
          <Rock x={2070} y={1012} w={46} h={20} seed={23} />
          <Bush x={2128} y={992} s={0.85} seed={5} />
          {/* tiga pohon: tinggi dan arah condong berbeda */}
        </g>
      </svg>
      <svg {...layer} className="bb-layer bb-sway" data-sway="r" data-px="2225" data-py="984" style={{ animationDelay: "-1.3s", animationDuration: "8.2s" }}>
        <g data-side="r">
          <Palm x={2225} y={984} height={232} ground="bb-island-r" lean={34} scale={0.9} delay={1.9} />
        </g>
      </svg>
      <svg {...layer} className="bb-layer bb-sway" data-sway="r" data-px="2190" data-py="996" style={{ animationDelay: "-4.6s", animationDuration: "10.4s" }}>
        <g data-side="r">
          <Palm x={2190} y={996} height={335} ground="bb-island-r" nuts={4} lean={-88} scale={1} delay={0.6} />
        </g>
      </svg>
      <svg {...layer} className="bb-layer bb-sway" data-sway="r" data-px="2160" data-py="1006" style={{ animationDelay: "-7.1s", animationDuration: "7.3s" }}>
        <g data-side="r">
          <Palm x={2160} y={1006} height={158} ground="bb-island-r" lean={-118} scale={0.82} delay={1.2} />
        </g>
      </svg>
      <svg {...layer} className="bb-layer bb-rustle" data-sway="r" data-px="2235" data-py="1004">
        <g data-side="r">
          <Bush x={2235} y={1004} s={1.1} seed={9} />
          <Grass x={2150} y={1012} s={0.7} />
        </g>
      </svg>
      {/* laut tengah */}
      <svg {...layer}>
        <g data-side="r">
          <IslandFoam id="bb-island-r" />
        </g>
        <g clipPath="url(#bb-seaclip)">
          {/* Gelombang tengah */}
          <Sea id={2} {...WAVES[2]} />
          <Sea id={3} {...WAVES[3]} />
          <g data-side="r">
            <ShoreReflection seed={5} spots={[[2225, 1042, 150, 95], [2090, 1046, 90, 60], [2000, 1048, 70, 40]]} />
          </g>
          <WaveDetail from={1060} to={1190} />
        </g>

        {/* Perahu nelayan jauh: di depan pulau kanan, di belakang pulau kiri */}

      </svg>
      {/* pulau kiri */}
      <svg {...layer}>
        {/* Pulau kiri (tidak dipotong, agar pohon terlihat penuh) */}
        <g data-side="l">
          <Island id="bb-island-l" d={ISLAND_LEFT} ripples={[[60, 1140, 170], [250, 1128, 140], [400, 1146, 180], [170, 1112, 90]]} />
          <Bush x={48} y={1108} s={1.15} seed={13} />
        </g>
      </svg>
      <svg {...layer} className="bb-layer bb-sway" data-sway="l" data-px="62" data-py="1112" style={{ animationDelay: "-3.7s", animationDuration: "9.1s" }}>
        <g data-side="l">
          <Palm x={62} y={1112} height={305} ground="bb-island-l" lean={-18} scale={0.95} delay={1.4} />
        </g>
      </svg>
      <svg {...layer} className="bb-layer bb-sway" data-sway="l" data-px="96" data-py="1120" style={{ animationDelay: "-0.4s", animationDuration: "11.2s" }}>
        <g data-side="l">
          <Palm x={96} y={1120} height={425} ground="bb-island-l" nuts={5} lean={118} scale={1} delay={0} />
        </g>
      </svg>
      <svg {...layer} className="bb-layer bb-sway" data-sway="l" data-px="150" data-py="1128" style={{ animationDelay: "-6.2s", animationDuration: "7.8s" }}>
        <g data-side="l">
          <Palm x={150} y={1128} height={188} ground="bb-island-l" lean={104} scale={0.85} delay={2.3} />
        </g>
      </svg>
      <svg {...layer} className="bb-layer bb-rustle" data-sway="l" data-px="128" data-py="1130">
        <g data-side="l">
          <Bush x={128} y={1130} s={0.9} seed={21} />
          <Grass x={200} y={1126} s={0.9} />
        </g>
      </svg>
      <svg {...layer}>
        <g data-side="l">
          <Grass x={420} y={1134} s={0.34} />
          <Grass x={530} y={1142} s={0.24} />
          <Rock x={268} y={1134} w={132} h={34} seed={41} />
          <Rock x={348} y={1140} w={52} h={20} seed={53} />
        </g>
      </svg>
      {/* laut dekat, ikan, perahu */}
      <svg {...layer}>
        <g data-side="l">
          <IslandFoam id="bb-island-l" />
        </g>
        <g clipPath="url(#bb-seaclip)">
          {/* Gelombang depan */}
          <Sea id={4} {...WAVES[4]} />
          <Sea id={5} {...WAVES[5]} />
          {/* riak air dekat (mulai di bawah pulau kiri) */}
          <Ripples href={waterTex} id="bb-ripple-near" top={1185} />
          <g data-side="l">
            <ShoreReflection seed={9} spots={[[80, 1168, 150, 105], [200, 1168, 100, 70], [310, 1164, 70, 38]]} />
          </g>
          <WaveDetail from={1190} to={1390} />
        </g>

        {/* Ikan (di atas air, di bawah tepi pantai) */}
        <g className="bb-fishwrap">
          {/* Ukuran ikan mengikuti kedalaman dan jauh lebih kecil dari perahu */}
          <Swimmer seed={1} s={0.42} dx={260} dur={16} offset={0.2} />
          <Swimmer seed={2} s={0.5} dx={-300} dur={19} offset={0.55} />
          <Swimmer seed={3} s={0.56} dx={340} dur={22} offset={0.7} />
          <Swimmer seed={4} s={0.44} dx={-240} dur={17} offset={0.05} />
          <Swimmer seed={5} s={0.47} dx={280} dur={21} offset={0.4} />

          {/* Ikan melompat, digilir satu per satu (lihat SLOT di atas) */}
          {/* tuna: ikan terdekat */}
          <Fish kind="tuna" group={11} s={0.60} dx={170} h={62} slot={SLOT.tunaMain} air={1.15} beat={4} />

          {/* kawanan sarden: kecil, lompatan pendek berurutan */}
          {[0, 1, 2, 3, 4].map((i) => (
            <Fish key={`sar-${i}`} kind="sardine" group={12} ox={i * 22} oy={(i % 3) * 6} s={0.40} dx={66 + (i % 2) * 12} h={24 - (i % 3) * 4} slot={SLOT.sardines + i * 0.13} air={0.7} beat={7} />
          ))}

          {/* marlin: jauh di tengah laut */}
          <Fish kind="marlin" group={13} s={0.36} dx={-170} h={62} slot={SLOT.marlin} air={1.35} beat={3} />

          {/* ikan terbang: meluncur rendah berkelompok */}
          {[0, 1, 2].map((i) => (
            <Fish key={`fly-${i}`} kind="flying" group={14} ox={i * 34} oy={i * 9} s={0.38} dx={250 + i * 18} h={24 + i * 3} slot={SLOT.flying + i * 0.18} air={1.5} beat={5} />
          ))}

          {/* tuna kecil di kejauhan */}
          <Fish kind="tuna" group={15} s={0.35} dx={-100} h={34} slot={SLOT.tunaFar} air={0.95} beat={5} />
        </g>

        {/* Perahu nelayan yang lebih dekat */}
        {/* perahu tengah: di depan kedua pulau, di belakang perahu terdekat */}
        <Boat part="body" {...BOATS[0]} />
        <Boat part="body" {...BOATS[1]} />

      </svg>
      {/* pasir: diam */}
      <svg {...layer}>
        <ShallowBed />
        {/* ---------- Pasir pantai ---------- */}
        <path d={`${SAND_EDGE} L ${W} ${H} L 0 ${H} Z`} fill="url(#bb-drysand)" />
        {/* butiran pasir */}
        <path d={`${SAND_EDGE} L ${W} ${H} L 0 ${H} Z`} fill="url(#bb-grain)" />
        <path d={`${SAND_EDGE} L ${W} ${H} L 0 ${H} Z`} fill="url(#bb-sandtex)" opacity="0.6" />
        {/* jauh: halus; dekat: butiran dan kerikil makin besar */}
        <path d={`${SAND_EDGE} L ${W} ${H} L 0 ${H} Z`} fill="url(#bb-sandfar)" />
        <rect y="1448" width={W} height={H - 1448} fill="url(#bb-sandcoarse)" opacity="0.5" />
        <BeachGrit />
        <BeachPebbles />
        {/* pasir basah di dekat air, memantulkan langit */}
        <path d={SAND_EDGE} fill="none" stroke="#b98a55" strokeWidth="44" opacity="0.18" transform="translate(0 20)" />
        {[[34, 0.07], [20, 0.1], [9, 0.16]].map(([wide, opacity]) => (
          <path key={wide} d={SAND_EDGE} fill="none" stroke="#c9f3f4" strokeWidth={wide} opacity={opacity} transform="translate(0 7)" />
        ))}
        {/* alur pasir bekas ombak dan angin */}
        <g fill="none" strokeLinecap="round">
          {SAND_RIPPLES.map(([x, y, len], i) => (
            <g key={i}>
              <path d={`M${x} ${y} q ${len / 4} -7 ${len / 2} 0 t ${len / 2} 0`} stroke="#c08f56" strokeWidth="3.5" opacity="0.45" />
              <path d={`M${x + 6} ${y + 5} q ${len / 4} -7 ${len / 2} 0 t ${len / 2} 0`} stroke="#fff1d2" strokeWidth="2.5" opacity="0.7" />
            </g>
          ))}
        </g>
        {/* jejak kaki */}
        {Array.from({ length: 9 }, (_, i) => (
          <g key={i} transform={`translate(${430 + i * 54} ${1462 - i * 6 + (i % 2) * 17}) rotate(${-8 + (i % 2) * 6})`}>
            {/* telapak, tumit, dan jari: cekungan dangkal */}
            <g transform="scale(0.8)" opacity="0.42">
              <path d="M-12 0 C -12 -5 -6 -6 -1 -3.5 C 3 -3 6 -7 12 -6 C 17 -5 17 5 11 6 C 5 7 2 2 -2 3 C -7 5 -12 4 -12 0Z" fill="#a5743f" />
              <path d="M-11 4 C -6 7 -2 4 2 4 C 6 7 11 9 15 4" fill="none" stroke="#fff1d2" strokeWidth="1.6" />
              {[[18.5, -4.5, 2.3], [20, -1, 1.8], [20, 2, 1.5], [19, 4.5, 1.2]].map(([cx, cy, r]) => (
                <circle key={cy} cx={cx} cy={cy} r={r} fill="#a5743f" />
              ))}
            </g>
          </g>
        ))}
        {/* bintang laut */}
        <Starfish x={1010} y={1450} />
        {/* kerang dan kerikil */}
        {SHELLS.map(([x, y, r, turn], i) => (
          <g key={i} transform={`translate(${x} ${y}) rotate(${turn}) scale(0.95)`}>
            <ellipse cx="4" cy="4" rx={r} ry={r * 0.4} fill="#8a6134" opacity="0.3" />
            {i % 3 === 2 ? (
              <ellipse rx={r * 0.8} ry={r * 0.5} fill="#a39588" />
            ) : (
              <>
                <path d={`M0 ${r * 0.5} L ${-r} ${-r * 0.1} Q ${-r * 0.6} ${-r} 0 ${-r} Q ${r * 0.6} ${-r} ${r} ${-r * 0.1} Z`} fill={i % 2 ? "#fff3e2" : "#f4c4a8"} />
                <path d={`M0 ${r * 0.5} L ${-r * 0.6} ${-r * 0.7} M0 ${r * 0.5} V ${-r} M0 ${r * 0.5} L ${r * 0.6} ${-r * 0.7}`} stroke="#c78f6d" strokeWidth="1.3" />
              </>
            )}
          </g>
        ))}

      </svg>
      {/* air menyapu pasir */}
      <svg {...layer}>
        <BeachFoam />
        {/* air menyapu pasir: lembar air tipis */}
        <SurfWave shift={0} />
        <SurfWave shift={0.47} />

      </svg>
      {/* batu, tanaman, sambungan halaman, lapisan malam */}
      <svg {...layer}>
        {/* Batu kanan bawah: digambar dari yang belakang ke depan */}
        <g data-side="rb">
        <g transform="translate(2353 1500) scale(0.68) translate(-2353 -1500)">
          <ellipse cx="2250" cy="1495" rx="330" ry="48" fill="url(#bb-ao)" />
          <Rock x={2300} y={1375} w={330} h={185} seed={101} moss />
          <Rock x={2050} y={1395} w={300} h={125} seed={203} moss />
          <Rock x={1700} y={1410} w={340} h={105} seed={307} />
          <Rock x={2210} y={1455} w={360} h={120} seed={409} />
          <Rock x={1910} y={1460} w={250} h={82} seed={503} />
          <Rock x={1500} y={1440} w={170} h={58} seed={601} />
          <Rock x={1385} y={1455} w={76} h={32} seed={701} />
          <Rock x={2090} y={1490} w={130} h={50} seed={809} />
        </g>
        </g>

        {/* Pandan pantai kanan bawah: berumpun dari satu pangkal di pasir */}
        <g data-side="rb">
          <Pandan x={2262} y={1532} />
        </g>

        {/* Transisi pantai menyatu ke halaman berikutnya (#F4F7FC) */}
        <path
          data-raw=""
          d={`M0 ${H} L0 1525 Q 400 1500 900 1530 Q 1400 1555 1900 1520 Q 2150 1500 ${W} 1510 L${W} ${H} Z`}
          fill="#F4F7FC"
          opacity="0.8"
        />
        <path
          data-raw=""
          d={`M0 ${H} L0 1548 Q 500 1525 1100 1548 Q 1650 1566 2050 1540 L${W} 1545 L${W} ${H} Z`}
          fill="#F4F7FC"
        />

        {/* Lapisan malam, lalu lampu-lampu di atasnya */}
        {/* semburat jingga di laut saat matahari terbenam */}
        <rect data-dn="glow" opacity="0" y={HORIZON} width={W} height={H - HORIZON} fill="url(#bb-duskglow)" />
        <rect data-dn="tint" opacity="0" width={W} height={H} fill="url(#bb-nighttint)" />
        <rect data-dn="tint" opacity="0" y={HORIZON - 20} width={W} height={H - HORIZON + 20} fill="url(#bb-nightsea)" />
      </svg>
      {/* burung */}
      <svg {...layer}>
        {/* Burung camar: hanya terbang saat siang dan senja */}
        <g data-dn="birds">
          {BIRDS.map((bird) => (
            <Bird key={bird.seed} {...bird} />
          ))}
        </g>

      </svg>
      {/* lampu malam dan pantulan bulan */}
      <svg {...layer}>
        {[["bb-occ-far", [BOATS[0], BOATS[1]]], ["bb-occ-mid", [BOATS[1]]], ["bb-occ-all", BOATS]].map(([id, boats]) => (
          <mask key={id as string} id={id as string} maskUnits="userSpaceOnUse" x="0" y="0" width={W} height={H}>
            <rect width={W} height={H} fill="#fff" />
            {(boats as BoatSpec[]).map((boat) => (
              <BoatShade key={boat.y} spec={boat} />
            ))}
          </mask>
        ))}
        <g data-dn="lights" opacity="0" mask="url(#bb-moonmask)">
          <g mask="url(#bb-occ-all)">
            <MoonGlade svg={svgRef} />
          </g>
        </g>
        <g data-dn="lights" opacity="0">
          {/* urut dari yang jauh; tiap lampu tertutup perahu yang lebih dekat */}
          <g mask="url(#bb-lampmask)">
            <g mask="url(#bb-occ-far)">
              <Boat part="light" {...BOATS[2]} />
            </g>
          </g>
          <g mask="url(#bb-lampmask-near)">
            <g mask="url(#bb-occ-mid)">
              <Boat part="light" {...BOATS[0]} />
            </g>
          </g>
          <g mask="url(#bb-lampmask-near)">
            <Boat part="light" {...BOATS[1]} />
          </g>
        </g>
      </svg>

      <div className="bb-night-sky" data-dn="sky">
        {/* cahaya bulan: pendar di langit dan pantulan lembut di air */}
        <div className="bb-moonlight" style={{ opacity: "clamp(0, calc((var(--n, 0) - 0.75) * 4), 1)" }} />
        <div className="bb-mooncloud" style={{ opacity: "clamp(0, calc((var(--n, 0) - 0.8) * 5), 1)" }} />
        <div ref={moonSkyRef} style={{ position: "absolute", inset: 0 }}>
        {/* bintang ikut dipotong garis gunung, seperti bulan */}
        <span className="bb-meteor" />
        {NIGHT_STARS.map((star, index) => (
          <span key={index} style={{ opacity: `clamp(0, calc((var(--n, 0) - ${0.55 + (index % 9) * 0.04}) * 9), 1)` }}>
          <span
            className="bb-star"
            style={{
              left: star.x,
              top: star.y,
              width: `${star.size}px`,
              height: `${star.size}px`,
              animationDelay: `${star.delay}s`,
            }}
          />
          </span>
        ))}
        <svg data-dn="moon" className="bb-moon" viewBox="0 0 100 100" aria-hidden="true">
          <defs>
            <radialGradient id="bb-moonface" cx="36%" cy="58%" r="68%">
              <stop offset="0" stopColor="#fffdf3" />
              <stop offset="0.6" stopColor="#e9e4d2" />
              <stop offset="1" stopColor="#b4b2a8" />
            </radialGradient>
            <filter id="bb-moonsoft" x="-30%" y="-30%" width="160%" height="160%">
              <feGaussianBlur stdDeviation="2.8" />
            </filter>
            {/* butiran permukaan */}
            <filter id="bb-moongrain" x="0" y="0" width="100%" height="100%">
              <feTurbulence type="fractalNoise" baseFrequency="0.11" numOctaves="4" seed="8" />
              <feColorMatrix values="0 0 0 0 0.2  0 0 0 0 0.19  0 0 0 0 0.18  2.2 0 0 0 -0.85" />
            </filter>
            <clipPath id="bb-moondisc">
              <circle cx="50" cy="50" r="44" />
            </clipPath>
            {/* fase bulan dengan batas terang-gelap yang lembut */}
            <mask id="bb-moonphase">
              {/* cembung: tepi terang bundar, garis batas gelap berupa setengah elips */}
              <path d="M50 5.5 A 44.5 44.5 0 0 0 50 94.5 A 15 44.5 0 0 0 50 5.5 Z" transform="rotate(-28 50 50)" fill="#fff" filter="url(#bb-moonsoft)" />
            </mask>
          </defs>
          {/* sisi gelap yang samar */}
          <circle cx="50" cy="50" r="43.6" fill="#243d66" opacity="0.72" />
          <g mask="url(#bb-moonphase)">
            <g clipPath="url(#bb-moondisc)">
              <circle cx="50" cy="50" r="44" fill="url(#bb-moonface)" />
              {/* laut bulan (dataran gelap) */}
              <g fill="#77776f" opacity="0.5" filter="url(#bb-moonsoft)">
                <ellipse cx="33" cy="34" rx="14" ry="11" />
                <ellipse cx="47" cy="29" rx="10" ry="7" />
                <ellipse cx="27" cy="52" rx="10" ry="15" />
                <ellipse cx="46" cy="55" rx="9" ry="7" />
                <ellipse cx="60" cy="68" rx="8" ry="6" />
                <ellipse cx="62" cy="44" rx="7" ry="9" />
              </g>
              <rect width="100" height="100" filter="url(#bb-moongrain)" opacity="0.55" />
              {/* kawah: bercak samar tanpa garis tepi */}
              <g fill="#7f7d72" opacity="0.28">
                {[[38, 78, 4], [22, 40, 2.4], [52, 82, 2.6], [18, 62, 2], [44, 44, 1.6], [30, 68, 1.7], [24, 27, 1.5]].map(([x, y, r]) => (
                  <circle key={`${x}-${y}`} cx={x} cy={y} r={r} />
                ))}
              </g>
            </g>
          </g>
        </svg>
        </div>
      </div>

      {/* Color grading: langit dingin, cakrawala dan pasir hangat, tepi
          sedikit gelap, dan butiran film halus. Malam berganti ke biru. */}
      <div className="bb-grade bb-grade-day" style={{ opacity: "calc(1 - var(--n, 0))" }} />
      <div className="bb-grade bb-grade-night" style={{ opacity: "var(--n, 0)" }} />
      <div className="bb-grade bb-grade-vignette" />
      <div className="bb-grade bb-grade-grain" />

      {/* Gradien CSS responsif: menjamin transisi mulus di semua rasio layar */}
      <div
        className="bb-bottom-fade"
        style={{
          position: "absolute",
          left: 0,
          right: 0,
          bottom: 0,
          zIndex: 3,
          height: "clamp(70px, 9vh, 120px)",
          background:
            "linear-gradient(to bottom, transparent 0%, color-mix(in srgb, var(--color-background) 20%, transparent) 30%, color-mix(in srgb, var(--color-background) 65%, transparent) 65%, color-mix(in srgb, var(--color-background) 95%, transparent) 88%, var(--color-background) 100%)",
          pointerEvents: "none",
        containerType: "size",
        }}
      />
    </div>
  );
};

export default BeachBackground;