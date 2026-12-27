import { useEffect, useId, useMemo, useRef, type CSSProperties } from 'react';
import { mountPixelCat } from '../lib/pixel-cat.esm.js';

type Props = {
  /** Tinggi area tempat kucing berjalan (px). */
  height?: number | string;
  /** Teks bubble saat mengeong. */
  messages?: string[];
  className?: string;
  /** Warna di tepi atas area ini, samakan dengan bagian bawah section di atasnya. */
  topColor?: string;
};

type AnimVars = CSSProperties & { '--dur'?: string; '--delay'?: string; '--amp'?: string };

const anim = (dur: number, delay: number, amp = 1): AnimVars => ({
  '--dur': `${dur}s`,
  '--delay': `${delay}s`,
  '--amp': String(amp),
});

const SCENE_CSS = `
<<<<<<< HEAD
.pc-blade, .pc-bob, .pc-cloud {
=======
.pc-blade, .pc-cloud {
>>>>>>> 96820b4bd6cd494e0f8107f94a454347022fe305
  transform-box: fill-box;
  transform-origin: 50% 100%;
  animation: var(--dur, 6s) ease-in-out var(--delay, 0s) infinite;
}
.pc-blade { animation-name: pc-blade; }
@keyframes pc-blade {
  0%, 100% { transform: rotate(calc(-5deg * var(--amp, 1))) skewX(-3deg); }
  35% { transform: rotate(calc(7deg * var(--amp, 1))) skewX(5deg); }
  60% { transform: rotate(calc(1deg * var(--amp, 1))) skewX(1deg); }
  78% { transform: rotate(calc(4deg * var(--amp, 1))) skewX(3deg); }
<<<<<<< HEAD
}
.pc-bob { animation-name: pc-bob; }
@keyframes pc-bob {
  0%, 100% { transform: rotate(-5deg); }
  40% { transform: rotate(7deg); }
  70% { transform: rotate(1deg); }
=======
>>>>>>> 96820b4bd6cd494e0f8107f94a454347022fe305
}
.pc-cloud { animation-name: pc-cloud; animation-timing-function: linear; animation-direction: alternate; }
@keyframes pc-cloud { from { transform: translateX(-70px); } to { transform: translateX(90px); } }
@media (prefers-reduced-motion: reduce) {
<<<<<<< HEAD
  .pc-blade, .pc-bob, .pc-cloud { animation: none !important; }
=======
  .pc-blade, .pc-cloud { animation: none !important; }
>>>>>>> 96820b4bd6cd494e0f8107f94a454347022fe305
}
`;

/* ───────────── Semak ───────────── */

const BUSH_LUMPS: [number, number, number][] = [
  [42, -80, 45], [-34, -78, 50], [88, -30, 50], [-84, -26, 46],
  [0, -44, 62], [-128, -8, 32], [132, -6, 34], [4, -4, 70],
];

/** Angka acak yang konsisten (bentuk semak tidak berubah saat render ulang). */
const seeded = (seed: number) => () => {
  seed = (seed * 16807) % 2147483647;
  return seed / 2147483647;
};

const leafPath = (x: number, y: number, a: number, len: number) => {
  const tx = x + Math.cos(a) * len;
  const ty = y + Math.sin(a) * len;
  const mx = (x + tx) / 2;
  const my = (y + ty) / 2;
  const nx = -Math.sin(a) * len * 0.45;
  const ny = Math.cos(a) * len * 0.45;
  const f = (n: number) => n.toFixed(1);
  return `M${f(x)} ${f(y)}Q${f(mx + nx)} ${f(my + ny)} ${f(tx)} ${f(ty)}Q${f(mx - nx)} ${f(my - ny)} ${f(x)} ${f(y)}Z`;
};

function buildBush(seed: number) {
  const rnd = seeded(seed);
  const clusters = BUSH_LUMPS.map(([cx, cy, r]) => {
    const paths = ['', '', ''];
    const total = Math.round(r * 1.1);
    for (let i = 0; i < total; i++) {
      const ang = rnd() * Math.PI * 2;
      const dist = Math.sqrt(rnd()) * r;
      const x = cx + Math.cos(ang) * dist;
      const y = cy + Math.sin(ang) * dist;
      // Daun di sisi atas lebih sering terkena cahaya
      const light = (cy - y) / r + (rnd() - 0.5) * 0.9;
      const tone = light > 0.45 ? 2 : light > -0.25 ? 1 : 0;
      paths[tone] += leafPath(x, y, ang + (rnd() - 0.5) * 1.4, 10 + rnd() * 9);
    }
<<<<<<< HEAD
    return { cx, cy, r, paths, phase: rnd() * 6.28 };
=======
    let buds = '';
    for (let i = 0; i < 4; i++) {
      const bx = cx + (rnd() - 0.5) * r * 1.4;
      const by = cy - rnd() * r * 0.7;
      buds += `M${bx.toFixed(1)} ${by.toFixed(1)}h0.1m4 3h0.1m-7 2h0.1`;
    }
    return { cx, cy, r, paths, buds, phase: rnd() * 6.28 };
>>>>>>> 96820b4bd6cd494e0f8107f94a454347022fe305
  });
  // Ranting kecil yang mencuat, bergerak paling lentur
  const sprigs = [-100, -58, -16, 30, 70, 104].map((x) => {
    const y = -78 - rnd() * 22 + Math.abs(x) * 0.42;
    const tipX = x + (rnd() - 0.5) * 28;
    const tipY = y - 34 - rnd() * 16;
    let leaves = '';
    for (let i = 1; i <= 4; i++) {
      const t = i / 4;
      const px = x + (tipX - x) * t;
      const py = y + (tipY - y) * t;
      leaves += leafPath(px, py, -2.6 + rnd() * 0.5, 13 - i) + leafPath(px, py, -0.5 - rnd() * 0.5, 13 - i);
    }
    return { x, y, tipX, tipY, leaves, phase: rnd() * 6.28 };
  });
  return { clusters, sprigs };
}

type BushProps = {
  x: number; y: number; scale?: number; flip?: boolean;
  dark?: string; mid?: string; light?: string;
};

function Bush({ x, y, scale = 1, flip = false, dark = '#2b5a24', mid = '#4f8a2e', light = '#83c545' }: BushProps) {
  const { clusters, sprigs } = useMemo(() => buildBush(Math.round(x * 7 + y)), [x, y]);
  const dir = flip ? -1 : 1;
  return (
    <g transform={`translate(${x} ${y}) scale(${dir * scale} ${scale})`}>
<<<<<<< HEAD
      <g data-wind={`0 0 ${0.9 * dir} 0 ${x}`}>
=======
      <ellipse cy="30" rx="185" ry="30" fill="#1f3d10" opacity="0.3" />
      <g data-wind={`0 0 ${0.8 * dir} 0 ${x}`}>
>>>>>>> 96820b4bd6cd494e0f8107f94a454347022fe305
        {sprigs.map((s, i) => (
          <g key={i} data-wind={`${s.x} ${s.y} ${5 * dir} ${s.phase} ${x + s.x}`}>
            <path d={`M${s.x} ${s.y}Q${s.x} ${(s.y + s.tipY) / 2} ${s.tipX} ${s.tipY}`} fill="none" stroke={dark} strokeWidth="2.2" />
            <path d={s.leaves} fill={i % 2 ? mid : light} />
          </g>
        ))}
        {clusters.map((c, i) => (
          <g key={i}>
            <circle cx={c.cx} cy={c.cy} r={c.r * 0.86} fill={dark} />
            <g data-wind={`${c.cx} ${c.cy + c.r} ${2.2 * dir} ${c.phase} ${x + c.cx}`}>
              <path d={c.paths[0]} fill={dark} />
              <path d={c.paths[1]} fill={mid} />
              <path d={c.paths[2]} fill={light} />
<<<<<<< HEAD
=======
              <path d={c.buds} stroke="#fff6d8" strokeWidth="3.4" strokeLinecap="round" fill="none" />
>>>>>>> 96820b4bd6cd494e0f8107f94a454347022fe305
            </g>
          </g>
        ))}
      </g>
    </g>
  );
}

<<<<<<< HEAD
=======
/* ───────────── Bukit & tanah ───────────── */

type Pts = [number, number][];

/** Tinggi garis punggung bukit di posisi x (interpolasi halus). */
const yAt = (pts: Pts, x: number) => {
  const i = Math.max(1, pts.findIndex(([px]) => px >= x));
  const [x0, y0] = pts[i - 1];
  const [x1, y1] = pts[i];
  const k = (1 - Math.cos(Math.PI * Math.min(1, Math.max(0, (x - x0) / (x1 - x0))))) / 2;
  return y0 + (y1 - y0) * k;
};

const ridgeLine = (pts: Pts) => {
  let d = `M${pts[0][0]} ${pts[0][1]}`;
  for (let x = pts[0][0] + 12; x <= pts[pts.length - 1][0]; x += 12) d += `L${x} ${yAt(pts, x).toFixed(1)}`;
  return d;
};

/** Ribuan helai rumput digabung jadi 3 path (ringan untuk browser). */
function blades(pts: Pts, seed: number, count: number, len: number, depth: number) {
  const rnd = seeded(seed);
  const out = ['', '', ''];
  const first = pts[0][0];
  const span = pts[pts.length - 1][0] - first;
  for (let i = 0; i < count; i++) {
    const x = first + rnd() * span;
    const d = rnd() * rnd() * depth; // makin rapat di dekat punggung
    const y = yAt(pts, x) + d + 2;
    const l = len * (0.5 + rnd()) * (1 + d / (depth * 2 + 1));
    out[i % 3] += `M${x.toFixed(1)} ${y.toFixed(1)}q${(rnd() * 2).toFixed(1)} ${(-l * 0.6).toFixed(1)} ${(rnd() * l - l * 0.4).toFixed(1)} ${(-l).toFixed(1)}`;
  }
  return out;
}

const Blades = ({ paths, colors, width }: { paths: string[]; colors: string[]; width: number }) => (
  <g fill="none" strokeLinecap="round" strokeWidth={width}>
    {paths.map((d, i) => <path key={i} d={d} stroke={colors[i]} />)}
  </g>
);

function Hill({ pts, fill, colors, seed, count, len }: { pts: Pts; fill: string; colors: string[]; seed: number; count: number; len: number }) {
  const grass = useMemo(() => blades(pts, seed, count, len, 70), [pts, seed, count, len]);
  const line = ridgeLine(pts);
  return (
    <g>
      <path d={`${line}V440H0Z`} fill={fill} />
      <path d={line} fill="none" stroke="#ffe9a0" strokeWidth="3" opacity="0.55" />
      <Blades paths={grass} colors={colors} width={len / 6} />
    </g>
  );
}

const FAR: Pts = [[0, 262], [220, 222], [430, 260], [660, 232], [880, 264], [1120, 212], [1300, 246], [1440, 228]];
const BACK: Pts = [[0, 292], [210, 256], [470, 278], [740, 306], [960, 264], [1180, 240], [1440, 282]];
const MID: Pts = [[0, 330], [260, 308], [640, 336], [950, 330], [1240, 304], [1440, 322]];
const FRONT: Pts = [[0, 368], [210, 356], [460, 376], [700, 370], [1000, 362], [1220, 370], [1440, 348]];
const PATH_TOP: Pts = [[180, 374], [330, 346], [580, 328], [900, 326], [1240, 338], [1400, 376]];
const PATH_BOTTOM: Pts = [[180, 386], [240, 404], [420, 418], [760, 408], [1100, 412], [1400, 380]];

function DirtPath({ fill, shine }: { fill: string; shine: string }) {
  const { shape, dark, lit, top, bottom } = useMemo(() => {
    const rnd = seeded(91);
    let dark = '';
    let lit = '';
    for (let i = 0; i < 260; i++) {
      const x = 200 + rnd() * 1180;
      const a = yAt(PATH_TOP, x);
      const k = rnd();
      const y = a + 5 + k * Math.max(0, yAt(PATH_BOTTOM, x) - a - 9);
      const r = (0.6 + rnd() * rnd() * 4) * (0.6 + k * 0.6);
      const oval = (cy: number) => `M${(x - r).toFixed(1)} ${cy.toFixed(1)}a${r.toFixed(1)} ${(r * 0.5).toFixed(1)} 0 1 0 ${(r * 2).toFixed(1)} 0a${r.toFixed(1)} ${(r * 0.5).toFixed(1)} 0 1 0 ${(-r * 2).toFixed(1)} 0`;
      dark += oval(y + r * 0.35);
      lit += oval(y);
    }
    const back = ridgeLine([...PATH_BOTTOM]).slice(1).split('L').reverse().join('L');
    return {
      shape: `${ridgeLine(PATH_TOP)}L${back}Z`,
      dark, lit,
      top: blades(PATH_TOP, 17, 330, 7, 3),
      bottom: blades(PATH_BOTTOM, 23, 380, 11, 7),
    };
  }, []);
  const greens = ['#5f8f1f', '#86b52c', '#b9d65a'];
  return (
    <g>
      <path d={shape} fill={fill} stroke="#8a5a32" strokeWidth="5" strokeLinejoin="round" />
      <path d={shape} fill={shine} />
      <path d={ridgeLine(PATH_TOP)} fill="none" stroke="#5a3418" strokeWidth="7" opacity="0.35" />
      <path d={dark} fill="#7a4c28" opacity="0.55" />
      <path d={lit} fill="#e3bd92" opacity="0.8" />
      <Blades paths={top} colors={greens} width={1.6} />
      <Blades paths={bottom} colors={greens} width={2} />
    </g>
  );
}

>>>>>>> 96820b4bd6cd494e0f8107f94a454347022fe305
/* ───────────── Rumput, bunga, awan ───────────── */

function Tuft({ x, y, s = 1, delay = 0, color = '#5c9420' }: { x: number; y: number; s?: number; delay?: number; color?: string }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`} stroke={color} strokeWidth="2.4" strokeLinecap="round" fill="none">
      <path className="pc-blade" style={anim(3.4, delay, 1.2)} d="M-5 0 Q-9 -12 -15 -22" />
      <path className="pc-blade" style={anim(2.9, delay - 0.6)} d="M-1 0 Q-2 -16 -3 -29" />
      <path className="pc-blade" style={anim(3.8, delay - 1.1, 1.3)} d="M3 0 Q7 -14 13 -25" />
      <path className="pc-blade" style={anim(3.1, delay - 1.7, 0.9)} d="M7 0 Q12 -8 18 -14" />
    </g>
  );
}

const TUFTS: [number, number, number, number][] = [
  [78, 398, 1.2, 0], [236, 410, 1, -1], [452, 354, 0.8, -2], [744, 338, 0.9, -0.5], [990, 376, 0.8, -1.6],
  [1196, 412, 1.1, -2.2], [1378, 402, 1.25, -0.8], [34, 420, 1.1, -2.7], [1430, 424, 1, -1.3],
];

const FLOWERS: [number, number, number, number, string?][] = [
  [64, 414, 1.1, 0], [176, 398, 0.9, -1.4], [282, 428, 1, -0.7, '#fff3f7'], [520, 316, 0.7, -2.1],
  [1212, 316, 0.7, -1.1], [1300, 420, 1, -1.9], [1396, 412, 1.15, -0.4, '#fff3f7'],
  [826, 432, 1, -2.5], [1000, 430, 0.95, -0.9],
];

<<<<<<< HEAD
function Flower({ x, y, s, delay, petal = '#ffffff' }: { x: number; y: number; s: number; delay: number; petal?: string }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`}>
      <g className="pc-bob" style={anim(3.6 + (delay % 2), delay)}>
        <path d="M0 0 V-12" stroke="#5c9420" strokeWidth="1.8" strokeLinecap="round" />
        <g transform="translate(0 -14)" fill={petal}>
          {[[0, -4], [3.8, -1.2], [2.3, 3.3], [-2.3, 3.3], [-3.8, -1.2]].map(([cx, cy], i) => (
            <circle key={i} cx={cx} cy={cy} r="3.2" />
          ))}
          <circle r="2.4" fill="#ffc83d" />
=======
function Flower({ x, y, s, petal = '#ffffff' }: { x: number; y: number; s: number; petal?: string }) {
  const ring = (n: number, len: number, turn: number) =>
    Array.from({ length: n }, (_, i) => (
      <path key={i} transform={`rotate(${(360 / n) * i + turn})`} d={`M0 0C-3 -2 -3.4 ${-len} 0 ${-len}C3.4 ${-len} 3 -2 0 0Z`} />
    ));
  const bloom = (bx: number, by: number, k: number) => (
    <g transform={`translate(${bx} ${by}) scale(${k} ${k * 0.72})`}>
      <g fill={petal} stroke="#d9a7a0" strokeWidth="0.4">
        <g opacity="0.85">{ring(9, 9, 20)}</g>
        {ring(8, 7.5, 0)}
      </g>
      <circle r="3" fill="#e8920c" />
      <circle cx="-0.6" cy="-0.8" r="2" fill="#ffd23f" />
    </g>
  );
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`}>
      <ellipse rx="11" ry="2.5" fill="#24420f" opacity="0.28" />
      <g data-wind={`0 0 2.6 ${(x % 63) / 10} ${x}`}>
        <g fill="none" stroke="#4d7d1c" strokeWidth="1.5" strokeLinecap="round">
          <path d="M0 0Q-2 -12 0 -22M1 0Q6 -7 10 -13M-1 0Q-6 -6 -9 -9" />
>>>>>>> 96820b4bd6cd494e0f8107f94a454347022fe305
        </g>
        <path d="M0 -3Q-12 -5 -14 -13Q-4 -13 0 -3ZM1 -5Q11 -5 14 -9Q6 -14 1 -5Z" fill="#5f9426" />
        {bloom(0, -22, 1)}
        {bloom(10, -14, 0.65)}
        {bloom(-9, -10, 0.5)}
      </g>
    </g>
  );
}

function Cloud({ x, y, s = 1, dur, delay }: { x: number; y: number; s?: number; dur: number; delay: number }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`} opacity="0.85">
      <g className="pc-cloud" style={anim(dur, delay)} fill="#ffe4c6">
        <ellipse cx="0" cy="0" rx="46" ry="14" />
        <ellipse cx="-20" cy="-9" rx="24" ry="14" />
        <ellipse cx="14" cy="-13" rx="28" ry="16" />
      </g>
    </g>
  );
}

/* ───────────── Kupu-kupu ───────────── */

const BUTTERFLIES = [
<<<<<<< HEAD
  { x: 300, y: 270, c1: '#ffe08a', c2: '#ff7a1a', size: 1.25 },
  { x: 1060, y: 250, c1: '#bfe9ff', c2: '#2f7de1', size: 1.1 },
  { x: 700, y: 230, c1: '#ffd9ea', c2: '#e8528f', size: 0.9 },
];

function Butterfly({ x, y, c1, c2, size, gid }: (typeof BUTTERFLIES)[number] & { gid: string }) {
=======
  { x: 300, y: 270, c1: '#ffe08a', c2: '#ff7a1a', size: 0.62, speed: 46, fade: 1 },
  { x: 1060, y: 250, c1: '#bfe9ff', c2: '#2f7de1', size: 0.5, speed: 38, fade: 0.95 },
  { x: 700, y: 230, c1: '#ffd9ea', c2: '#e8528f', size: 0.4, speed: 30, fade: 0.85 },
];

function Butterfly({ x, y, c1, c2, size, fade, gid }: (typeof BUTTERFLIES)[number] & { gid: string }) {
>>>>>>> 96820b4bd6cd494e0f8107f94a454347022fe305
  const wing = (
    <>
      <path d="M1 -3C5 -15 17 -21 22 -16C26 -11 19 -2 11 0C6 1 2 0 1 -1Z" fill={`url(#${gid})`} stroke="#2b1a14" strokeWidth="1.7" />
      <path d="M1 1C8 0 17 3 16 10C15 17 8 18 5 14C2 11 1 6 1 3Z" fill={`url(#${gid})`} stroke="#2b1a14" strokeWidth="1.5" />
      <path d="M2 -3L18 -15M2 -2L20 -9M2 -2L13 -1M2 2L13 8M2 3L8 14" stroke="#2b1a14" strokeWidth="0.6" fill="none" opacity="0.7" />
      <g fill="#fff">
        <circle cx="19.5" cy="-15" r="1.1" />
        <circle cx="21" cy="-11.5" r="0.8" />
        <circle cx="13" cy="12.5" r="0.9" />
      </g>
    </>
  );
  return (
<<<<<<< HEAD
    <g data-pc-butterfly="true" transform={`translate(${x} ${y}) scale(${size})`}>
=======
    <g data-pc-butterfly="true" opacity={fade} transform={`translate(${x} ${y}) scale(${size})`}>
>>>>>>> 96820b4bd6cd494e0f8107f94a454347022fe305
      <defs>
        <radialGradient id={gid} gradientUnits="userSpaceOnUse" cx="1" cy="0" r="22">
          <stop offset="0%" stopColor={c1} />
          <stop offset="85%" stopColor={c2} />
        </radialGradient>
      </defs>
      <g data-wing="-1" transform="scale(-1 1)">{wing}</g>
      <g data-wing="1">{wing}</g>
      <ellipse cy="1" rx="1.5" ry="8" fill="#2b1a14" />
      <circle cy="-8" r="2" fill="#2b1a14" />
      <path d="M-1 -9Q-3 -16 -7 -18M1 -9Q3 -16 7 -18" fill="none" stroke="#2b1a14" strokeWidth="0.7" />
      <circle cx="-7" cy="-18" r="1" fill="#2b1a14" />
      <circle cx="7" cy="-18" r="1" fill="#2b1a14" />
    </g>
  );
}

/** Menggerakkan semak (angin) dan kupu-kupu (terbang, meluncur, hinggap). */
function animateNature(svg: SVGSVGElement) {
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return () => {};

  const winds = Array.from(svg.querySelectorAll<SVGGElement>('[data-wind]')).map((el) => {
    const [px, py, amp, phase, wx] = el.dataset.wind!.split(' ').map(Number);
<<<<<<< HEAD
    return { el, px, py, amp, phase, wx };
=======
    return { el, px, py, amp, phase, wx, angle: 0, vel: 0 };
>>>>>>> 96820b4bd6cd494e0f8107f94a454347022fe305
  });

  const rand = (a: number, b: number) => a + Math.random() * (b - a);
  let minX = 0;
  let maxX = 1440;

  const flies = Array.from(svg.querySelectorAll<SVGGElement>('[data-pc-butterfly]')).map((el, i) => ({
    el,
    wings: Array.from(el.querySelectorAll<SVGGElement>('[data-wing]')),
    size: BUTTERFLIES[i].size,
<<<<<<< HEAD
=======
    speed: BUTTERFLIES[i].speed,
    open: 0.8,
>>>>>>> 96820b4bd6cd494e0f8107f94a454347022fe305
    x: BUTTERFLIES[i].x, y: BUTTERFLIES[i].y,
    tx: BUTTERFLIES[i].x, ty: BUTTERFLIES[i].y,
    vx: 0, vy: 0,
    flap: i * 2, glide: 0, rest: 0, timer: 0, land: false, tilt: 0,
  }));
  type Fly = (typeof flies)[number];

  const newTarget = (b: Fly) => {
    const perches = FLOWERS.filter(([fx]) => fx > minX + 20 && fx < maxX - 20);
    b.land = perches.length > 0 && Math.random() < 0.25;
    if (b.land) {
      const [fx, fy, s] = perches[Math.floor(Math.random() * perches.length)];
      b.tx = fx;
<<<<<<< HEAD
      b.ty = fy - 16 * s;
=======
      b.ty = fy - 25 * s;
>>>>>>> 96820b4bd6cd494e0f8107f94a454347022fe305
    } else {
      b.tx = rand(minX + 40, maxX - 40);
      b.ty = rand(180, 340);
    }
<<<<<<< HEAD
    b.timer = b.land ? 9 : rand(1.2, 3.5);
=======
    b.timer = b.land ? 20 : rand(4, 8);
>>>>>>> 96820b4bd6cd494e0f8107f94a454347022fe305
  };

  // Kupu-kupu menghindar saat kursor / jari mendekat
  const onPointer = (e: PointerEvent) => {
    const ctm = svg.getScreenCTM();
    if (!ctm) return;
    const p = new DOMPoint(e.clientX, e.clientY).matrixTransform(ctm.inverse());
    flies.forEach((b) => {
      const dx = b.x - p.x;
      const dy = b.y - p.y;
      const d = Math.hypot(dx, dy);
      if (d > 80 || d === 0) return;
      b.rest = 0;
      b.land = false;
      b.glide = 0;
<<<<<<< HEAD
      b.timer = 1;
      b.tx = Math.min(maxX - 30, Math.max(minX + 30, b.x + (dx / d) * 180));
      b.ty = Math.min(340, Math.max(150, b.y + (dy / d) * 140 - 40));
      b.vx += (dx / d) * 90;
      b.vy += (dy / d) * 90 - 40;
=======
      b.timer = 3;
      b.tx = Math.min(maxX - 30, Math.max(minX + 30, b.x + (dx / d) * 180));
      b.ty = Math.min(340, Math.max(150, b.y + (dy / d) * 140 - 40));
      b.vx += (dx / d) * 14;
      b.vy += (dy / d) * 14 - 6;
>>>>>>> 96820b4bd6cd494e0f8107f94a454347022fe305
    });
  };
  window.addEventListener('pointermove', onPointer, { passive: true });

  let frame = 0;
  let last = performance.now();
  let visible = true;
  const observer = new IntersectionObserver(([entry]) => { visible = entry.isIntersecting; });
  observer.observe(svg);

  const tick = (now: number) => {
    frame = requestAnimationFrame(tick);
    const dt = Math.min((now - last) / 1000, 0.05);
    last = now;
    if (!visible) return;
    const t = now / 1000;

    // Bagian layar yang benar-benar terlihat (penting untuk HP)
    const ctm = svg.getScreenCTM();
    if (ctm) {
      const r = svg.getBoundingClientRect();
      minX = Math.max(0, (r.left - ctm.e) / ctm.a);
      maxX = Math.min(1440, (r.right - ctm.e) / ctm.a);
    }

<<<<<<< HEAD
    // Angin: hembusan merambat dari kiri ke kanan, diselingi getaran halus
    winds.forEach((w) => {
      const gust = Math.pow(0.5 + 0.5 * Math.sin(t * 0.9 - w.wx * 0.005), 3);
      const sway = Math.sin(t * 1.3 + w.phase) * 0.55 + Math.sin(t * 2.7 + w.phase * 2) * 0.25;
      const flutter = Math.sin(t * 7.5 + w.phase * 3) * 0.22 * gust;
      const angle = w.amp * (sway + gust * 1.3 + flutter);
      w.el.setAttribute('transform', `rotate(${angle.toFixed(2)} ${w.px} ${w.py})`);
    });

    flies.forEach((b, i) => {
      let open: number;
      if (b.rest > 0) {
        // Hinggap: sayap buka-tutup pelan
        b.rest -= dt;
        open = 0.2 + 0.75 * Math.pow(0.5 + 0.5 * Math.sin(t * 2.6 + i), 2);
        b.tilt *= 0.9;
        if (b.rest <= 0) {
          newTarget(b);
          b.vy = -70;
        }
      } else {
        b.timer -= dt;
        const dist = Math.hypot(b.tx - b.x, b.ty - b.y);
        if (b.land && dist < 7) {
          b.rest = rand(2, 4.5);
          b.vx = b.vy = 0;
        } else if (b.timer <= 0 || (!b.land && dist < 25)) {
          newTarget(b);
        }
        b.vx += ((b.tx - b.x) * 0.9 - b.vx * 1.4 + Math.sin(t * 3.1 + i * 4) * 70) * dt;
        b.vy += ((b.ty - b.y) * 0.9 - b.vy * 1.4 + Math.cos(t * 4.3 + i * 2) * 90) * dt;
=======
    // Angin: hembusan merambat, tiap ranting mengikuti seperti pegas
    winds.forEach((w) => {
      const gust = Math.sin(t * 0.7 - w.wx * 0.004) + Math.sin(t * 1.13 - w.wx * 0.007 + 1.7);
      const goal = w.amp * (0.5 + gust * 0.8 + Math.sin(t * 1.9 + w.phase) * 0.45);
      const stiffness = 10 + ((w.phase * 3) % 12);
      w.vel += ((goal - w.angle) * stiffness - w.vel * 3.2) * dt;
      w.angle += w.vel * dt;
      w.el.setAttribute('transform', `rotate(${w.angle.toFixed(3)} ${w.px} ${w.py})`);
    });

    flies.forEach((b, i) => {
      let target: number; // bukaan sayap yang dituju (0 = tertutup, 1 = terbuka)
      let bob = 0;
      let lean = 0;
      if (b.rest > 0) {
        // Hinggap: sayap buka-tutup sangat pelan
        b.rest -= dt;
        target = 0.6 + 0.35 * Math.sin(t * 1.5 + i);
        if (b.rest <= 0) {
          newTarget(b);
          b.vy = -16;
        }
      } else {
        b.timer -= dt;
        const dx = b.tx - b.x;
        const dy = b.ty - b.y;
        const dist = Math.hypot(dx, dy);
        if (b.land && dist < 2.5) {
          b.rest = rand(3, 6);
          b.vx = b.vy = 0;
        } else if (b.timer <= 0 || (!b.land && dist < 30)) {
          newTarget(b);
        }
        // Melaju ke tujuan, melambat saat mendekat, dengan liukan halus
        const pace = Math.min(b.speed, dist * 0.9) / (dist || 1);
        const wander = Math.min(1, dist / 60);
        const wantX = dx * pace + Math.sin(t * 1.1 + i * 4) * 14 * wander;
        const wantY = dy * pace + Math.sin(t * 1.7 + i * 2) * 16 * wander;
        const ease = 1 - Math.exp(-dt * 1.6);
        b.vx += (wantX - b.vx) * ease;
        b.vy += (wantY - b.vy) * ease;
>>>>>>> 96820b4bd6cd494e0f8107f94a454347022fe305
        b.x += b.vx * dt;
        b.y += b.vy * dt;

        if (b.glide > 0) b.glide -= dt;
<<<<<<< HEAD
        else if (!b.land && Math.random() < dt * 0.35) b.glide = rand(0.25, 0.6);

        if (b.glide > 0) {
          open = 0.9;
          b.y += 14 * dt;
        } else {
          b.flap += dt * (48 + Math.sin(t * 2 + i) * 9);
          open = 0.15 + 0.85 * Math.abs(Math.cos(b.flap / 2));
        }
        const lean = Math.max(-35, Math.min(35, b.vx * 0.35));
        b.tilt += (lean - b.tilt) * Math.min(1, dt * 5);
      }
      const bob = b.rest > 0 || b.glide > 0 ? 0 : Math.sin(b.flap) * 3;
      b.el.setAttribute('transform', `translate(${b.x.toFixed(1)} ${(b.y + bob).toFixed(1)}) rotate(${b.tilt.toFixed(1)}) scale(${b.size})`);
      const lift = (1 - open) * 32;
      b.wings.forEach((w) => {
        w.setAttribute('transform', `scale(${(Number(w.dataset.wing) * open).toFixed(3)} 1) skewY(${(-lift).toFixed(1)})`);
=======
        else if (!b.land && Math.random() < dt * 0.25) b.glide = rand(0.5, 1.1);

        b.flap += dt * (19 + Math.sin(t * 0.8 + i) * 3); // sekitar 3 kepakan per detik
        target = b.glide > 0 ? 0.92 : 0.6 + 0.4 * Math.cos(b.flap);
        bob = Math.sin(b.flap - 1) * 1.4 * b.size;
        lean = Math.max(-22, Math.min(22, b.vx * 0.45));
      }
      // Semua perubahan diperhalus supaya tidak ada lompatan antar-gerakan
      b.open += (target - b.open) * (1 - Math.exp(-dt * 18));
      b.tilt += (lean - b.tilt) * (1 - Math.exp(-dt * 3));
      b.el.setAttribute('transform', `translate(${b.x.toFixed(2)} ${(b.y + bob).toFixed(2)}) rotate(${b.tilt.toFixed(2)}) scale(${b.size})`);
      const lift = (1 - b.open) * 24;
      b.wings.forEach((w) => {
        w.setAttribute('transform', `scale(${(Number(w.dataset.wing) * b.open).toFixed(3)} 1) skewY(${(-lift).toFixed(2)})`);
>>>>>>> 96820b4bd6cd494e0f8107f94a454347022fe305
      });
    });
  };
  frame = requestAnimationFrame(tick);

  return () => {
    cancelAnimationFrame(frame);
    observer.disconnect();
    window.removeEventListener('pointermove', onPointer);
  };
}

/* ───────────── Lanskap ───────────── */

function MeadowScene({ topColor }: { topColor: string }) {
  const uid = useId().replace(/:/g, '');
  const id = (name: string) => `${name}-${uid}`;
  const svgRef = useRef<SVGSVGElement>(null);

  useEffect(() => (svgRef.current ? animateNature(svgRef.current) : undefined), []);

  const gradient = (name: string, stops: [string, string][]) => (
    <linearGradient id={id(name)} x1="0" y1="0" x2="0" y2="1">
      {stops.map(([offset, color]) => <stop key={offset} offset={offset} stopColor={color} />)}
    </linearGradient>
  );

  return (
    <svg
      ref={svgRef}
      aria-hidden="true"
      focusable="false"
      className="absolute inset-0 z-0 h-full w-full pointer-events-none select-none"
      viewBox="0 0 1440 440"
      preserveAspectRatio="xMidYMax slice"
    >
      <style>{SCENE_CSS}</style>
      <defs>
        {gradient('sky', [['0%', topColor], ['16%', '#ffe6c4'], ['42%', '#ffc98a'], ['72%', '#ffab5c'], ['100%', '#ff9b4a']])}
<<<<<<< HEAD
        {gradient('hillBack', [['0%', '#b4d94a'], ['100%', '#9bc72c']])}
        {gradient('hillMid', [['0%', '#97c425'], ['100%', '#82b51d']])}
        {gradient('hillFront', [['0%', '#8cbd1f'], ['55%', '#9ccb3a'], ['100%', '#d6ec9c']])}
        {gradient('dirt', [['0%', '#c58e5c'], ['55%', '#bb844f'], ['100%', '#d9b697']])}
        {gradient('dirtRim', [['0%', '#6b4223'], ['100%', '#a87a55']])}
=======
        {gradient('hillBack', [['0%', '#c3d560'], ['100%', '#8db52f']])}
        {gradient('hillMid', [['0%', '#a2c92e'], ['100%', '#5f8f1a']])}
        {gradient('hillFront', [['0%', '#8cbd1f'], ['55%', '#9ccb3a'], ['100%', '#d6ec9c']])}
        {gradient('dirt', [['0%', '#c58e5c'], ['55%', '#bb844f'], ['100%', '#d9b697']])}
>>>>>>> 96820b4bd6cd494e0f8107f94a454347022fe305
        <radialGradient id={id('sun')} cx="0.5" cy="0.5" r="0.5">
          <stop offset="0%" stopColor="#fff3d6" stopOpacity="1" />
          <stop offset="35%" stopColor="#ffd08a" stopOpacity="0.65" />
          <stop offset="100%" stopColor="#ff9b4a" stopOpacity="0" />
        </radialGradient>
        <radialGradient id={id('dirtShine')} cx="0.5" cy="0.35" r="0.65">
          <stop offset="0%" stopColor="#e2b283" stopOpacity="0.7" />
          <stop offset="100%" stopColor="#e2b283" stopOpacity="0" />
        </radialGradient>
      </defs>
      <rect width="1440" height="440" fill={`url(#${id('sky')})`} />
      <circle cx="1090" cy="215" r="240" fill={`url(#${id('sun')})`} />
      <circle cx="1090" cy="215" r="46" fill="#fff1cf" opacity="0.95" />
      <Cloud x={260} y={92} s={1.1} dur={46} delay={-12} />
      <Cloud x={720} y={60} s={0.8} dur={58} delay={-30} />
      <Cloud x={1180} y={112} s={1} dur={52} delay={-4} />

<<<<<<< HEAD
      <path d="M0 292 C150 262 300 254 470 276 C650 300 760 322 940 270 C1100 226 1250 246 1440 282 V440 H0 Z" fill={`url(#${id('hillBack')})`} />
      <Bush x={470} y={300} scale={0.42} dark="#4a8a34" mid="#69a43f" light="#93cf5a" />
      <Bush x={1000} y={292} scale={0.36} flip dark="#4a8a34" mid="#69a43f" light="#93cf5a" />

      <path d="M0 330 C200 304 420 322 640 336 C860 350 1080 308 1240 306 C1320 305 1390 312 1440 322 V440 H0 Z" fill={`url(#${id('hillMid')})`} />
      <Bush x={140} y={382} scale={1.12} />
      <Bush x={1320} y={380} scale={1.18} flip />
      <Bush x={405} y={352} scale={0.52} />
      <Bush x={1075} y={350} scale={0.5} flip />
      <path d="M0 368 C210 354 430 376 700 370 C960 364 1200 372 1440 350 V440 H0 Z" fill={`url(#${id('hillFront')})`} />

      <path d="M176 370 C250 344 390 331 560 326 C800 320 1080 322 1260 336 C1370 346 1420 366 1396 384 C1370 404 1260 408 1120 410 C900 414 640 424 420 420 C300 418 220 410 190 402 C145 398 102 396 176 370 Z" fill={`url(#${id('dirtRim')})`} />
      <path d="M194 372 C260 350 400 339 566 334 C804 329 1074 331 1240 344 C1340 352 1384 368 1366 382 C1344 398 1250 400 1116 402 C900 406 640 414 424 410 C310 408 235 402 205 396 C155 393 128 394 194 372 Z" fill={`url(#${id('dirt')})`} />
      <path d="M230 372 C300 352 460 344 700 342 C940 340 1160 346 1290 360 C1230 378 1000 384 760 386 C520 388 300 388 230 372 Z" fill={`url(#${id('dirtShine')})`} />
      <g fill="#a9703f" opacity="0.8">
        <ellipse cx="380" cy="368" rx="30" ry="7" />
        <ellipse cx="560" cy="358" rx="44" ry="9" />
        <ellipse cx="880" cy="380" rx="36" ry="7" />
        <ellipse cx="1140" cy="352" rx="26" ry="6" />
      </g>
      <g fill="#e2bd98" opacity="0.8">
        <ellipse cx="560" cy="356" rx="30" ry="4" />
        <ellipse cx="880" cy="378" rx="24" ry="3" />
        <ellipse cx="1180" cy="408" rx="20" ry="5" />
        <ellipse cx="1290" cy="414" rx="16" ry="4" />
      </g>

      {TUFTS.map(([x, y, s, delay]) => <Tuft key={x} x={x} y={y} s={s} delay={delay} />)}
      {FLOWERS.map(([x, y, s, delay, petal]) => <Flower key={x} x={x} y={y} s={s} delay={delay} petal={petal} />)}

=======
      <path d={`${ridgeLine(FAR)}V440H0Z`} fill="#c7b77a" />
      <Hill pts={BACK} fill={`url(#${id('hillBack')})`} colors={['#8fb03a', '#a9c94a', '#d3df74']} seed={3} count={420} len={4} />
      <Bush x={470} y={296} scale={0.4} dark="#54863a" mid="#73a445" light="#a3cc62" />
      <Bush x={1000} y={280} scale={0.34} flip dark="#54863a" mid="#73a445" light="#a3cc62" />
      <Hill pts={MID} fill={`url(#${id('hillMid')})`} colors={['#5f8f1c', '#8fbc2b', '#c0db52']} seed={5} count={560} len={7} />
      <Bush x={140} y={378} scale={1.12} />
      <Bush x={1320} y={374} scale={1.18} flip />
      <Bush x={405} y={340} scale={0.52} />
      <Bush x={1075} y={338} scale={0.5} flip />
      <Hill pts={FRONT} fill={`url(#${id('hillFront')})`} colors={['#669a1d', '#8fc02f', '#c4e266']} seed={11} count={700} len={10} />
      <DirtPath fill={`url(#${id('dirt')})`} shine={`url(#${id('dirtShine')})`} />

      {TUFTS.map(([x, y, s, delay]) => <Tuft key={x} x={x} y={y} s={s} delay={delay} />)}
      {FLOWERS.map(([x, y, s, , petal]) => <Flower key={x} x={x} y={y} s={s} petal={petal} />)}

>>>>>>> 96820b4bd6cd494e0f8107f94a454347022fe305
      {/* Cahaya sore: tint hangat tipis di atas bukit */}
      <rect width="1440" height="440" fill="#ff8a2a" opacity="0.1" />
      {BUTTERFLIES.map((b, i) => <Butterfly key={i} {...b} gid={id(`wing${i}`)} />)}
    </svg>
  );
}

/**
 * Kucing pixel bebas berkeliaran di lanskap padang bukit full-bleed.
 */
export default function InteractivePixelCat({ height, messages, className = '', topColor = '#F4F7FC' }: Props) {
  const boxRef = useRef<HTMLDivElement>(null);
  const sceneRef = useRef<HTMLDivElement>(null);
  const shadowRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const box = boxRef.current;
    const scene = sceneRef.current;
    const shadow = shadowRef.current;
    if (!box || !scene || !shadow) return;

    const cat = mountPixelCat({
      container: box,
      // Jaga kaki kucing pada satu garis yang berada di dalam jalur tanah.
      bottom: (boxH: number) => Math.round(boxH * 0.16),
      side: 'right',
      scale: 'auto',
      hideButton: false,
      roam: false,
      timeScale: 1.2,
      sleepAfter: 90,
      sound: true,
      messages: messages && messages.length ? messages : undefined,
      zIndex: 5,
    });

    const shadowTimer = window.setInterval(() => {
      const catElement = box.querySelector<HTMLElement>('.pxcat-wrap');
      if (!catElement) return;

      const boxBounds = box.getBoundingClientRect();
      const catBounds = catElement.getBoundingClientRect();
      const scale = catBounds.height / 38;
      const footY = catBounds.top - boxBounds.top + catBounds.height * (34 / 38);
      const groundY = box.clientHeight * 0.84;
      const lift = Math.max(0, groundY - footY);

      shadow.style.left = `${catBounds.left - boxBounds.left + catBounds.width / 2}px`;
      shadow.style.width = `${catBounds.width * 0.78}px`;
      shadow.style.opacity = String(Math.max(0.16, 0.42 - lift / 100));
      shadow.style.transform = `translateX(-50%) scaleX(${1 + Math.min(lift / 100, 0.65)})`;
      shadow.style.filter = `blur(${1 + Math.min(lift / 12, 3)}px)`;
      shadow.style.setProperty('--cat-shadow-height', `${Math.max(3, scale * 2.4)}px`);
    }, 40);

    let lastInteraction = 0;
    let hopTimer: ReturnType<typeof setTimeout> | undefined;
    const interactionTimer = window.setInterval(() => {
      const catElement = box.querySelector<HTMLElement>('.pxcat-wrap');
      if (!catElement) return;

      const catBounds = catElement.getBoundingClientRect();
      const catX = catBounds.left + catBounds.width / 2;
      const catY = catBounds.top + catBounds.height / 2;
      const maxDistanceX = Math.max(110, Math.min(240, scene.clientWidth * 0.18));
      const butterflyIsNear = Array.from(
        scene.querySelectorAll<SVGGElement>('[data-pc-butterfly="true"]'),
      ).some((butterfly) => {
        const bounds = butterfly.getBoundingClientRect();
        const dx = Math.abs(bounds.left + bounds.width / 2 - catX);
        const dy = Math.abs(bounds.top + bounds.height / 2 - catY);
        return dx < maxDistanceX && dy < scene.clientHeight * 0.42;
      });

      if (!butterflyIsNear || Date.now() - lastInteraction < 9000) return;
      lastInteraction = Date.now();
      if (cat.trigger('look')) {
        hopTimer = setTimeout(() => cat.trigger('hop'), 700);
      }
    }, 350);

    return () => {
      window.clearInterval(shadowTimer);
      window.clearInterval(interactionTimer);
      if (hopTimer) clearTimeout(hopTimer);
      cat.destroy();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <div
      ref={sceneRef}
      className={`relative w-full overflow-hidden select-none ${className}`}
      style={{ height: height ?? 'clamp(280px, 33vw, 440px)' }}
      aria-label="Area kucing pixel berjalan di jalur tanah"
    >
      <style>{`.pc-cat-stage .pxcat-wrap.pxcat-in::after { display: none; }`}</style>
      <MeadowScene topColor={topColor} />
      <div ref={boxRef} className="pc-cat-stage absolute inset-y-0 left-[10%] right-[7%] z-[2]">
        <div
          ref={shadowRef}
          aria-hidden="true"
          className="pointer-events-none absolute z-[4] rounded-[50%]"
          style={{
            bottom: '16%',
            height: 'var(--cat-shadow-height, 7px)',
            background:
              'radial-gradient(ellipse at center, rgba(47, 36, 24, 0.48) 0%, rgba(47, 36, 24, 0.25) 48%, rgba(47, 36, 24, 0) 100%)',
            transition: 'left 80ms linear, opacity 120ms ease-out, filter 120ms ease-out, transform 120ms ease-out',
          }}
        />
      </div>
      {/* Tepi atas: memudar dari warna section di atasnya */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 z-[1]"
        style={{
          height: 'clamp(72px, 11vw, 128px)',
          background: `linear-gradient(to bottom, ${topColor} 0%, color-mix(in srgb, ${topColor} 82%, transparent) 30%, color-mix(in srgb, ${topColor} 35%, transparent) 65%, transparent 100%)`,
        }}
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 bottom-0 z-[1]"
        style={{
          height: 'clamp(44px, 7vw, 84px)',
          background:
            'linear-gradient(to bottom, transparent 0%, rgba(255, 255, 255, 0.18) 30%, rgba(255, 255, 255, 0.62) 65%, #ffffff 100%)',
        }}
      />
    </div>
  );
}