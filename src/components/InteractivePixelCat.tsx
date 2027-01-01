import { useEffect, useId, useMemo, useRef, type CSSProperties } from 'react';
import { mountPixelCat } from '../lib/pixel-cat.esm.js';
import { createCat3D } from './cat3d';
import { createCat2D } from './cat2d';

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

/** Titik jangkar sprite di pixel-cat.esm.js: tengah kepala (x) pada kanvas 44 x 38. */
const CAT_AX = 22;

type CatApi = ReturnType<typeof mountPixelCat> & {
  brain?: any;
  hunt?: (x: number, y: number) => boolean;
};
type CatRef = { current: CatApi | null };

/** Batas piksel pekat sprite saat ini, untuk posisi kepala dan bayangan. */
function readSprite(canvas: HTMLCanvasElement) {
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;
  const { data } = ctx.getImageData(0, 0, canvas.width, canvas.height);
  let left = canvas.width, right = 0, top = canvas.height, bottom = 0;
  for (let y = 0; y < canvas.height; y++) {
    for (let x = 0; x < canvas.width; x++) {
      if (data[(y * canvas.width + x) * 4 + 3] < 200) continue;
      top = Math.min(top, y);
      bottom = Math.max(bottom, y + 1);
      if (y < 20) continue; // lebar bayangan hanya dari badan bawah
      left = Math.min(left, x);
      right = Math.max(right, x + 1);
    }
  }
  return right > left ? { left, right, top, bottom } : null;
}

const SCENE_CSS = `
.pc-blade, .pc-cloud {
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
}
.pc-cloud { animation-name: pc-cloud; animation-timing-function: linear; animation-direction: alternate; }
@keyframes pc-cloud { from { transform: translateX(-70px); } to { transform: translateX(90px); } }
.pc-soft { mix-blend-mode: soft-light; }
.pc-multiply { mix-blend-mode: multiply; }
.pc-screen { mix-blend-mode: screen; }
@media (prefers-reduced-motion: reduce) {
  .pc-blade, .pc-cloud { animation: none !important; }
}
`;

/* ───────────── Tekstur prosedural (noise + bump) ───────────── */

/**
 * Tile noise yang diterangi dari kanan (arah matahari).
 * Dibuat sebagai gambar data URI supaya dihitung sekali, bukan setiap frame.
 */
const noiseTile = (freq: string, octaves: number, relief: number, seed: number) =>
  `data:image/svg+xml,${encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" width="256" height="128">` +
      `<filter id="f" x="0" y="0" width="100%" height="100%" color-interpolation-filters="sRGB">` +
      `<feTurbulence type="fractalNoise" baseFrequency="${freq}" numOctaves="${octaves}" seed="${seed}" stitchTiles="stitch"/>` +
      `<feDiffuseLighting surfaceScale="${relief}" diffuseConstant="1" lighting-color="#fff">` +
      `<feDistantLight azimuth="0" elevation="32"/></feDiffuseLighting></filter>` +
      `<rect width="256" height="128" filter="url(#f)"/></svg>`,
  )}`;

const TEXTURES = {
  grass: noiseTile('0.16 0.07', 4, 3, 4),
  soil: noiseTile('0.09 0.14', 5, 4, 9),
  rough: noiseTile('0.55', 3, 1.6, 2),
  rock: noiseTile('0.018 0.035', 5, 9, 12),
};

/* ───────────── Utilitas ───────────── */

/** Angka acak yang konsisten (bentuk tidak berubah saat render ulang). */
const seeded = (seed: number) => () => {
  seed = (seed * 16807) % 2147483647;
  return seed / 2147483647;
};

const f = (n: number) => n.toFixed(1);

const leafPath = (x: number, y: number, a: number, len: number) => {
  const tx = x + Math.cos(a) * len;
  const ty = y + Math.sin(a) * len;
  const mx = (x + tx) / 2;
  const my = (y + ty) / 2;
  const nx = -Math.sin(a) * len * 0.45;
  const ny = Math.cos(a) * len * 0.45;
  return `M${f(x)} ${f(y)}Q${f(mx + nx)} ${f(my + ny)} ${f(tx)} ${f(ty)}Q${f(mx - nx)} ${f(my - ny)} ${f(x)} ${f(y)}Z`;
};

/** Helai rumput meruncing (pangkal lebar, ujung tajam). */
const bladePath = (x: number, y: number, len: number, bend: number, w: number) =>
  `M${f(x - w)} ${f(y)}Q${f(x - w * 0.4 + bend * 0.2)} ${f(y - len * 0.65)} ${f(x + bend)} ${f(y - len)}` +
  `Q${f(x + w * 0.6 + bend * 0.2)} ${f(y - len * 0.55)} ${f(x + w)} ${f(y)}Z`;

/* ───────────── Kucing berbulu (menggantikan sprite piksel) ───────────── */

/** Semua angka dalam satuan seni; y = 0 adalah telapak, x positif = arah hadap. */
type CatPose = number[];
// 0 pinggulX,1 pinggulY,2 pinggulR, 3 bahuX,4 bahuY,5 bahuR, 6 kepalaX,7 kepalaY,
// 8-11 kaki belakang (x,y dekat, x,y jauh), 12-15 kaki depan, 16-19 ekor (tengah x,y, ujung x,y)
const POSES: Record<string, CatPose> = {
  stand:   [-6, -9, 5.8, 4, -9.5, 5.2, 9, -16, -7.5, 0, -4, 0, 4.5, 0, 7.5, 0, -16, -11, -13, -23],
  sit:     [-3.5, -6, 6.4, 1.5, -10, 5.2, 3, -18.5, -2, 0, 0.5, 0, 3, 0, 5.8, 0, -13, 1, -1, -1],
  crouch:  [-6, -6.5, 6, 4, -5.8, 5.2, 10, -9.5, -6, 0, -3, 0, 8.5, 0, 11, 0, -16, -3, -21, -7],
  rise:    [-7, -9, 5.4, 6, -12, 5, 11.5, -18, -14, -2, -12, -4, 13, -8, 15, -10, -18, -9, -24, -9],
  fall:    [-6, -12, 5.4, 5, -9.5, 5, 10.5, -14, -9, -6, -7, -8, 11, 0, 13.5, -2, -14, -20, -18, -26],
  stretch: [-6, -10.5, 5.8, 4, -5, 4.8, 11, -8, -8, 0, -5, 0, 14.5, 0, 17, 0, -15, -16, -12, -26],
  lie:     [-4.5, -4.9, 6, 3, -5, 5.4, 7, -10.5, -1, 0, 1, 0, 10, 0, 12.5, 0, -15, 0, -3, -0.8],
  sleep:   [-3.5, -4.8, 6.2, 3, -4.4, 5.4, 6.5, -6, -1, 0, 1, 0, 7, 0, 9, 0, -13, 0, 2, -1],
  held:    [-1, -7, 5.6, 0.5, -13.5, 5, 1.5, -22, -3, 1, 0.5, 2, 1, -4, 4.5, -5, -7, -2, -5, 6],
};

/** Jumlah ruas ekor. */
const TAIL_SEGMENTS = 18;

/* ───────────── Semak ───────────── */

const BUSH_LUMPS: [number, number, number][] = [
  [42, -80, 45], [-34, -78, 50], [88, -30, 50], [-84, -26, 46],
  [0, -44, 62], [-128, -8, 32], [132, -6, 34], [4, -4, 70],
  [-58, -48, 44], [56, -52, 46], [-8, -96, 36], [-108, -34, 34], [112, -36, 36], [-48, -6, 46], [52, -4, 48],
];

function buildBush(seed: number) {
  const rnd = seeded(seed);
  // Tiap semak punya susunan rumpun sendiri
  const clusters = BUSH_LUMPS.map(([bx0, by0, br0]) => {
    const cx = bx0 * (0.82 + rnd() * 0.36), cy = by0 * (0.7 + rnd() * 0.6), r = br0 * (0.72 + rnd() * 0.5);
    const paths = ['', '', ''];
    let veins = '';
    let glow = '';
    const total = Math.round(r * 2.6);
    for (let i = 0; i < total; i++) {
      const ang = rnd() * Math.PI * 2;
      // Sebagian daun menonjol keluar agar siluetnya tidak bulat
      const dist = i % 9 === 0 ? r * (0.95 + rnd() * 0.3) : Math.sqrt(rnd()) * r;
      const x = cx + Math.cos(ang) * dist;
      const y = cy + Math.sin(ang) * dist;
      // Cahaya datang dari kanan atas
      const light = (cy - y) / r + ((x - cx) / r) * 0.4 + (rnd() - 0.5) * 0.9;
      const tone = light > 0.45 ? 2 : light > -0.25 ? 1 : 0;
      const a = ang + (rnd() - 0.5) * 1.4;
      const len = 6 + rnd() * 9;
      paths[tone] += leafPath(x, y, a, len);
      if (tone > 0) veins += `M${f(x)} ${f(y)}l${f(Math.cos(a) * len * 0.8)} ${f(Math.sin(a) * len * 0.8)}`;
      // Daun tipis di tepi yang tembus cahaya (subsurface)
      if (light > 0.6 && dist > r * 0.6) glow += leafPath(x + 1, y - 1, a, len * 0.8);
    }
    let shine = '', deep = '';
    for (let i = 0; i < r * 2.4; i++) {
      const a = rnd() * 6.28, d = Math.sqrt(rnd()) * r;
      const px = cx + Math.cos(a) * d, py = cy + Math.sin(a) * d;
      if (py < cy) shine += leafPath(px, py, a, 3 + rnd() * 3);
      else deep += leafPath(px, py, a, 4 + rnd() * 4);
    }
    let buds = '';
    for (let i = 0; i < 4; i++) {
      const bx = cx + (rnd() - 0.5) * r * 1.4;
      const by = cy - rnd() * r * 0.7;
      buds += `M${f(bx)} ${f(by)}h0.1m4 3h0.1m-7 2h0.1`;
    }
    return { cx, cy, r, paths, shine, deep, veins, glow, buds, phase: rnd() * 6.28 };
  });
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
  dark?: string; mid?: string; light?: string; ao: string;
};

function Bush({ x, y, scale = 1, flip = false, dark = '#24501f', mid = '#4a842a', light = '#86c446', ao }: BushProps) {
  const { clusters, sprigs } = useMemo(() => buildBush(Math.round(x * 7 + y)), [x, y]);
  const dir = flip ? -1 : 1;
  return (
    <g data-bush={`${x} ${y} ${scale}`} transform={`translate(${x} ${y}) scale(${dir * scale} ${scale})`}>
      {/* Bayangan jatuh ke kiri dan oklusi di pangkal */}
      <ellipse cx={-55 * dir} cy="34" rx="210" ry="30" fill={ao} opacity="0.55" />
      <ellipse cy="26" rx="160" ry="20" fill={ao} />
      <g data-wind={`0 0 ${0.8 * dir} 0 ${x}`}>
        {sprigs.map((s, i) => (
          <g key={i} data-wind={`${s.x} ${s.y} ${5 * dir} ${s.phase} ${x + s.x}`}>
            <path d={`M${s.x} ${s.y}Q${s.x} ${(s.y + s.tipY) / 2} ${s.tipX} ${s.tipY}`} fill="none" stroke="#4b3a1e" strokeWidth="2.2" />
            <path d={s.leaves} fill={i % 2 ? mid : light} />
          </g>
        ))}
        {clusters.map((c, i) => (
          <g key={i}>
            <circle cx={c.cx} cy={c.cy} r={c.r * 0.72} fill={dark} />
            <g data-wind={`${c.cx} ${c.cy + c.r} ${2.2 * dir} ${c.phase} ${x + c.cx}`}>
              <ellipse cx={c.cx} cy={c.cy + c.r * 0.35} rx={c.r} ry={c.r * 0.75} fill={ao} />
              <path d={c.paths[0]} fill={dark} />
              <path d={c.paths[1]} fill={mid} />
              <path d={c.paths[2]} fill={light} />
              <path d={c.veins} stroke="#173a12" strokeWidth="0.7" opacity="0.5" fill="none" />
              <path d={c.deep} fill="#102c0c" opacity="0.45" />
              {/* Lapisan daun kedua yang digeser menambah kerimbunan */}
              <path d={c.paths[1]} fill={mid} stroke="#1d4515" strokeWidth="0.5" transform="translate(5 7)" opacity="0.75" />
              <path d={c.paths[2]} fill={light} stroke="#2f5e1a" strokeWidth="0.5" transform="translate(-4 5)" opacity="0.7" />
              <path d={c.shine} fill="#cdee6e" opacity="0.6" />
              <path d={c.glow} fill="#e4f27a" opacity="0.55" />
              <path d={c.buds} stroke="#fff6d8" strokeWidth="3.4" strokeLinecap="round" fill="none" />
            </g>
          </g>
        ))}
      </g>
    </g>
  );
}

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
  for (let x = pts[0][0] + 12; x <= pts[pts.length - 1][0]; x += 12) d += `L${x} ${f(yAt(pts, x))}`;
  return d;
};

/** Rumput digabung jadi 4 path: bayangan, dua warna tengah, dan ujung terang. */
function blades(pts: Pts, seed: number, count: number, len: number, depth: number) {
  const rnd = seeded(seed);
  const out = ['', '', '', ''];
  const first = pts[0][0];
  const span = pts[pts.length - 1][0] - first;
  for (let i = 0; i < count; i++) {
    const x = first + rnd() * span;
    const d = rnd() * rnd() * depth;
    const y = yAt(pts, x) + d + 2;
    const l = len * (0.5 + rnd()) * (1 + d / (depth * 2 + 1));
    const bend = rnd() * l - l * 0.4;
    const w = 0.5 + l * 0.08;
    out[0] += bladePath(x - 2.5, y + 1.5, l * 0.8, bend - 2, w * 1.3);
    out[1 + (i % 2)] += bladePath(x, y, l, bend, w);
    if (i % 3 === 0) out[3] += bladePath(x + 1.5, y - 0.5, l * 0.85, bend + 1, w * 0.5);
  }
  return out;
}

const Blades = ({ paths, colors }: { paths: string[]; colors: string[] }) => (
  <g>
    {paths.map((d, i) => (
      <path key={i} d={d} fill={i === 0 ? '#23420d' : colors[i - 1]} opacity={i === 0 ? 0.45 : 1} />
    ))}
  </g>
);

type HillProps = {
  pts: Pts; fill: string; colors: string[]; seed: number; count: number; len: number;
  texture: string; relief: string; shade: string;
};

function Hill({ pts, fill, colors, seed, count, len, texture, relief, shade }: HillProps) {
  const grass = useMemo(() => blades(pts, seed, count, len, 75), [pts, seed, count, len]);
  const line = ridgeLine(pts);
  const area = `${line}V440H0Z`;
  const clipId = `hill-${useId().replace(/:/g, '')}`;
  // Gundukan: sisi kanan terkena matahari, sisi kiri teduh
  const mounds = useMemo(() => {
    const rnd = seeded(seed * 131 + 7);
    return Array.from({ length: 13 }, (_, i) => {
      const x = i * 115 + rnd() * 70;
      return { x, y: yAt(pts, x) + 24 + rnd() * 34, rx: 55 + rnd() * 80, ry: 14 + rnd() * 20 };
    });
  }, [pts, seed]);
  return (
    <g>
      <clipPath id={clipId}><path d={area} /></clipPath>
      {[[28, 0.07], [16, 0.1], [7, 0.16]].map(([w, o]) => (
        <path key={w} d={line} transform="translate(-5 -2)" fill="none" stroke="#24420c" strokeWidth={w} opacity={o} />
      ))}
      <path d={area} fill={fill} />
      <path d={area} fill={relief} className="pc-soft" opacity="0.55" />
      <path d={area} fill={texture} className="pc-soft" />
      <path d={area} fill={shade} />
      <g clipPath={`url(#${clipId})`}>
        {mounds.map((m, i) => (
          <g key={i}>
            <ellipse cx={m.x - m.rx * 0.45} cy={m.y + m.ry * 0.5} rx={m.rx} ry={m.ry} fill={`url(#${clipId}-dark)`} />
            <ellipse cx={m.x + m.rx * 0.25} cy={m.y - m.ry * 0.35} rx={m.rx * 0.75} ry={m.ry * 0.8} fill={`url(#${clipId}-light)`} />
          </g>
        ))}
      </g>
      {([['dark', '#1f3f08', 0.42], ['light', '#fff09a', 0.38]] as const).map(([name, color, opacity]) => (
        <radialGradient key={name} id={`${clipId}-${name}`}>
          <stop offset="0%" stopColor={color} stopOpacity={opacity} />
          <stop offset="100%" stopColor={color} stopOpacity="0" />
        </radialGradient>
      ))}
      {/* Rim light di punggung bukit */}
      <path d={line} fill="none" stroke="#ffe9a0" strokeWidth="5" opacity="0.08" />
      <path d={line} fill="none" stroke="#fff3bd" strokeWidth="1.2" opacity="0.3" />
      <Blades paths={grass} colors={colors} />
    </g>
  );
}

const FAR: Pts = [[0, 262], [220, 222], [430, 260], [660, 232], [880, 264], [1120, 212], [1300, 246], [1440, 228]];
const BACK: Pts = [[0, 292], [210, 256], [470, 278], [740, 306], [960, 264], [1180, 240], [1440, 282]];
const MID: Pts = [[0, 330], [260, 308], [640, 336], [950, 330], [1240, 304], [1440, 322]];
const FRONT: Pts = [[0, 368], [210, 356], [460, 376], [700, 370], [1000, 362], [1220, 370], [1440, 348]];
const PATH_TOP: Pts = [[-24, 366], [180, 362], [330, 346], [580, 330], [900, 328], [1240, 340], [1464, 352]];
const PATH_BOTTOM: Pts = [[-24, 400], [240, 406], [420, 418], [760, 408], [1100, 412], [1464, 398]];

function DirtPath({ fill, shine, soil, rough }: { fill: string; shine: string; soil: string; rough: string }) {
  const puddleId = `puddle-${useId().replace(/:/g, '')}`;
  const { shape, dark, lit, gloss, cracks, pools, ripple, clods, clodLight, sprouts, lip, lipShade, prints, stones, top, bottom, clumps, crumbs } = useMemo(() => {
    const rnd = seeded(91);
    const oval = (cx: number, cy: number, rx: number, ry: number) =>
      `M${f(cx - rx)} ${f(cy)}a${f(rx)} ${f(ry)} 0 1 0 ${f(rx * 2)} 0a${f(rx)} ${f(ry)} 0 1 0 ${f(-rx * 2)} 0`;
    const spot = (margin: number) => {
      const x = rnd() * 1440;
      const a = yAt(PATH_TOP, x);
      const k = rnd();
      return { x, k, y: a + margin + k * Math.max(0, yAt(PATH_BOTTOM, x) - a - margin * 2) };
    };
    let dark = '', lit = '', gloss = '', cracks = '';
    for (let i = 0; i < 420; i++) {
      const { x, y, k } = spot(5);
      const r = (0.6 + rnd() * rnd() * 4) * (0.6 + k * 0.6);
      dark += oval(x - r * 0.5, y + r * 0.35, r * 1.15, r * 0.55);
      lit += oval(x, y, r, r * 0.5);
      if (r > 1.8) gloss += oval(x + r * 0.35, y - r * 0.15, r * 0.35, r * 0.16);
    }
    for (let i = 0; i < 45; i++) {
      const { x, y } = spot(9);
      cracks += `M${f(x)} ${f(y)}l${f(5 + rnd() * 9)} ${f(rnd() * 5 - 2.5)}l${f(3 + rnd() * 7)} ${f(rnd() * 6 - 3)}`;
    }
    // Bentuk tak beraturan dengan tepi halus
    const blob = (cx: number, cy: number, rx: number, ry: number, rough: number) => {
      const pts = Array.from({ length: 11 }, (_, i) => {
        const a = (i / 11) * Math.PI * 2;
        const k = 1 - rough + rnd() * rough * 2;
        return [cx + Math.cos(a) * rx * k, cy + Math.sin(a) * ry * k];
      });
      const mid = (i: number) => {
        const [ax, ay] = pts[i % 11], [bx, by] = pts[(i + 1) % 11];
        return `${f((ax + bx) / 2)} ${f((ay + by) / 2)}`;
      };
      return `M${mid(10)}` + pts.map(([x, y], i) => `Q${f(x)} ${f(y)} ${mid(i)}`).join('') + 'Z';
    };
    // Genangan lumpur: tiap lapis memudar ke tepi sehingga menyatu dengan tanah
    const pools: { wet: string; water: string; sky: string }[] = [];
    let ripple = '', clods = '', clodLight = '', sprouts = '', lip = '', lipShade = '', prints = '';
    for (let i = 0; i < 8; i++) {
      const x = 90 + i * 172 + rnd() * 90;
      const y = yAt(PATH_TOP, x) + (yAt(PATH_BOTTOM, x) - yAt(PATH_TOP, x)) * (0.38 + rnd() * 0.35);
      const rx = 22 + rnd() * 30, ry = 4 + rx * 0.11;
      pools.push({
        wet: blob(x, y, rx * 1.9, ry * 2.2, 0.32),
        water: blob(x, y, rx * 1.12, ry * 1.1, 0.3),
        sky: blob(x + rx * 0.18, y - ry * 0.08, rx * 0.7, ry * 0.55, 0.3),
      });
      ripple += `M${f(x - rx * 0.55)} ${f(y + ry * 0.3)}q${f(rx * 0.3)} ${f(ry * 0.25)} ${f(rx * 0.6)} 0M${f(x + rx * 0.1)} ${f(y - ry * 0.35)}q${f(rx * 0.2)} ${f(-ry * 0.15)} ${f(rx * 0.4)} 0`;
      lip += `M${f(x - rx * 0.95)} ${f(y + ry * 0.35)}Q${f(x)} ${f(y + ry * 1.75)} ${f(x + rx * 0.95)} ${f(y + ry * 0.3)}`;
      lipShade += `M${f(x - rx * 0.95)} ${f(y - ry * 0.3)}Q${f(x)} ${f(y - ry * 1.6)} ${f(x + rx * 0.95)} ${f(y - ry * 0.35)}`;
      for (let j = 0; j < 4; j++) {
        const px = x + rx * 1.5 + j * 15, py = y + (j % 2 ? 4 : -2);
        prints += oval(px, py, 3.2, 1.6);
        for (const t of [-1, 0, 1]) prints += oval(px + 4, py + t * 1.5, 1, 0.6);
      }
      // Gumpalan tanah dan kerikil menutupi tepi air
      for (let j = 0; j < 34; j++) {
        const a = rnd() * 6.283, d = 0.85 + rnd() * 0.55;
        const cx = x + Math.cos(a) * rx * d, cy = y + Math.sin(a) * ry * d * 1.15;
        const size = 0.8 + rnd() * rnd() * 3.2;
        clods += blob(cx, cy, size * 1.3, size * 0.7, 0.3);
        clodLight += oval(cx + size * 0.3, cy - size * 0.3, size * 0.6, size * 0.25);
      }
      for (let j = 0; j < 9; j++) {
        const side = j % 2 ? 1 : -1;
        sprouts += bladePath(x + side * rx * (0.9 + rnd() * 0.35), y + rnd() * ry, 4 + rnd() * 8, side * rnd() * 6, 0.9);
      }
    }
    // Kerikil: bayangan, badan, sisi gelap, sorot cahaya, dan bintik mineral
    const stones = { shadow: '', body: ['', '', ''], shade: '', light: '', speck: '' };
    for (let i = 0; i < 90; i++) {
      const x = rnd() * 1440;
      const a = yAt(PATH_TOP, x), b = yAt(PATH_BOTTOM, x);
      const y = a + 4 + rnd() * Math.max(0, b - a - 6);
      const rad = (1.8 + rnd() * rnd() * 8) * (0.7 + ((y - a) / Math.max(1, b - a)) * 0.6);
      const ry = rad * (0.5 + rnd() * 0.15);
      stones.shadow += oval(x - rad * 0.45, y + ry * 0.65, rad * 1.25, ry * 0.6);
      stones.body[i % 3] += blob(x, y, rad, ry, 0.2);
      stones.shade += `M${f(x - rad * 0.9)} ${f(y + ry * 0.1)}Q${f(x)} ${f(y + ry * 1.25)} ${f(x + rad * 0.9)} ${f(y + ry * 0.1)}Q${f(x)} ${f(y + ry * 0.5)} ${f(x - rad * 0.9)} ${f(y + ry * 0.1)}Z`;
      stones.light += blob(x + rad * 0.25, y - ry * 0.35, rad * 0.45, ry * 0.3, 0.25);
      for (let j = 0; j < rad; j++) stones.speck += `M${f(x + (rnd() - 0.5) * rad * 1.3)} ${f(y + (rnd() - 0.5) * ry)}h0.1`;
    }
    // Rumpun rumput yang menjorok ke tanah dan butiran tanah yang tumpah ke rumput
    const clumps = ['', '', ''];
    let crumbs = '';
    for (let i = 0; i < 150; i++) {
      const x = rnd() * 1440;
      const upper = i % 2 === 0;
      const edge = yAt(upper ? PATH_TOP : PATH_BOTTOM, x);
      const inward = (upper ? 1 : -1) * rnd() * rnd() * 14;
      for (let j = 0; j < 7; j++) {
        clumps[j % 3] += bladePath(x + j * 2 - 7 + rnd() * 2, edge + inward + rnd() * 3, 4 + rnd() * 9, (j - 3) * 2 + rnd() * 3 - 1.5, 1.1);
      }
      for (let j = 0; j < 4; j++) {
        const rr = 0.8 + rnd() * 2;
        crumbs += oval(x + rnd() * 30 - 15, edge + (upper ? -1 : 1) * rnd() * 10, rr, rr * 0.55);
      }
    }
    const back = ridgeLine([...PATH_BOTTOM]).slice(1).split('L').reverse().join('L');
    return {
      shape: `${ridgeLine(PATH_TOP)}L${back}Z`,
      dark, lit, gloss, cracks, pools, ripple, clods, clodLight, sprouts, lip, lipShade, prints, stones, clumps, crumbs,
      top: blades(PATH_TOP, 17, 300, 8, 3),
      bottom: blades(PATH_BOTTOM, 23, 340, 12, 7),
    };
  }, []);
  const greens = ['#5f8f1f', '#86b52c', '#c9e06a'];
  return (
    <g>
      {/* Tepi melebur: tanah memudar ke rumput tanpa garis luar */}
      {[[26, 0.14], [17, 0.22], [9, 0.38]].map(([w, o]) => (
        <path key={w} d={shape} fill="none" stroke="#7d6a24" strokeWidth={w} strokeLinejoin="round" opacity={o} />
      ))}
      <path d={shape} fill={fill} />
      <path d={crumbs} fill="#9a6a3a" opacity="0.85" />
      <path d={shape} fill={soil} className="pc-soft" />
      <path d={shape} fill={rough} className="pc-soft" opacity="0.8" />
      <path d={shape} fill={shine} />
      <path d={ridgeLine(PATH_TOP)} fill="none" stroke="#4a2a12" strokeWidth="9" opacity="0.35" />
      <defs>
        {([
          ['wet', [['0%', '#4a2a10', 0.75], ['55%', '#5a3416', 0.45], ['100%', '#6b4020', 0]]],
          ['water', [['0%', '#4d2d14', 0.95], ['65%', '#6a4022', 0.85], ['100%', '#6a4022', 0]]],
          ['sky', [['0%', '#ffd9a8', 0.6], ['60%', '#e8a870', 0.3], ['100%', '#c98a55', 0]]],
        ] as [string, [string, string, number][]][]).map(([name, stops]) => (
          <radialGradient key={name} id={`${puddleId}-${name}`}>
            {stops.map(([offset, color, opacity]) => <stop key={offset} offset={offset} stopColor={color} stopOpacity={opacity} />)}
          </radialGradient>
        ))}
      </defs>
      {pools.map((pool, i) => (
        <g key={i}>
          <path d={pool.wet} fill={`url(#${puddleId}-wet)`} />
          <path d={pool.water} fill={`url(#${puddleId}-water)`} />
          <path d={pool.sky} fill={`url(#${puddleId}-sky)`} />
          <path d={pool.water} fill={rough} className="pc-soft" opacity="0.3" />
        </g>
      ))}
      <path d={lipShade} fill="none" stroke="#3a1f0a" strokeWidth="2.6" strokeLinecap="round" opacity="0.4" />
      <path d={lip} fill="none" stroke="#f0c592" strokeWidth="1.8" strokeLinecap="round" opacity="0.6" />
      <path d={prints} fill="#52300f" opacity="0.38" />
      <path d={ripple} fill="none" stroke="#ffe8c4" strokeWidth="0.7" strokeLinecap="round" opacity="0.45" />
      <path d={clods} fill="#9c6a3c" />
      <path d={clodLight} fill="#dcb286" opacity="0.8" />
      <path d={sprouts} fill="#6f9a28" opacity="0.85" />
      <path d={cracks} fill="none" stroke="#5c3717" strokeWidth="1.1" opacity="0.55" />
      <path d={dark} fill="#5e3819" opacity="0.6" />
      <path d={lit} fill="#d8ac7e" />
      <path d={gloss} fill="#fff0d2" opacity="0.85" />
      <path d={stones.shadow} fill="#3a200c" opacity="0.5" />
      {stones.body.map((d, i) => <path key={i} d={d} fill={['#9c8b78', '#7f6f62', '#b3a089'][i]} />)}
      <path d={stones.shade} fill="#3f3026" opacity="0.55" />
      <path d={stones.light} fill="#f2e2c6" opacity="0.75" />
      {stones.body.map((d, i) => <path key={i} d={d} fill={rough} className="pc-soft" />)}
      <path d={stones.speck} stroke="#4a3a2e" strokeWidth="1" strokeLinecap="round" fill="none" />
      <Blades paths={top} colors={greens} />
      <Blades paths={bottom} colors={greens} />
      {clumps.map((d, i) => <path key={i} d={d} fill={['#4f7d16', '#719f24', '#9cc23c'][i]} />)}
    </g>
  );
}

/* ───────────── Rumput, bunga, awan ───────────── */

const TUFT_BLADES = Array.from({ length: 13 }, (_, i) => {
  const rnd = seeded(i * 37 + 11);
  const x = -9 + i * 1.5;
  const len = 14 + rnd() * 20;
  const bend = x * 1.4 + (rnd() - 0.5) * 8;
  return {
    body: bladePath(x, 0, len, bend, 1.9),
    vein: `M${f(x)} 0Q${f(x + bend * 0.2)} ${f(-len * 0.6)} ${f(x + bend)} ${f(-len)}`,
    color: ['#3f6f14', '#5c9420', '#7fb52c', '#a7cf45'][i % 4],
    dur: 2.8 + rnd() * 1.4,
    lag: rnd() * 2,
  };
});

function Tuft({ x, y, s = 1, delay = 0, ao }: { x: number; y: number; s?: number; delay?: number; ao: string }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`}>
      <ellipse cx="-6" cy="1" rx="22" ry="4.5" fill={ao} />
      {TUFT_BLADES.map((b, i) => (
        <g key={i} className="pc-blade" style={anim(b.dur, delay - b.lag)}>
          <path d={b.body} fill={b.color} />
          <path d={b.vein} fill="none" stroke="#e2f08a" strokeWidth="0.45" opacity="0.75" />
        </g>
      ))}
    </g>
  );
}

const TUFTS: [number, number, number, number][] = [
  [78, 398, 1.2, 0], [236, 410, 1, -1], [452, 354, 0.8, -2], [744, 338, 0.9, -0.5], [990, 376, 0.8, -1.6],
  [1196, 412, 1.1, -2.2], [1378, 402, 1.25, -0.8], [34, 420, 1.1, -2.7], [1430, 424, 1, -1.3],
];

const FLOWERS: [number, number, number, number, string?][] = [
  [64, 414, 1.1, 0], [176, 398, 0.9, -1.4], [282, 428, 1, -0.7, '#ffe3ee'], 
  [1212, 316, 0.7, -1.1], [1300, 420, 1, -1.9], [1396, 412, 1.15, -0.4, '#ffe3ee'],
  [1000, 430, 0.95, -0.9],
];

/** Posisi x bunga yang berjenis poppy merah (hanya di sisi kiri dan kanan). */
const POPPY_X = new Set([176, 1300]);

const POLLEN = Array.from({ length: 16 }, (_, i) => {
  const r = Math.sqrt(i / 16) * 3.2;
  return [Math.cos(i * 2.4) * r, Math.sin(i * 2.4) * r] as const;
});

function Flower({ x, y, s, ao, petalFill }: { x: number; y: number; s: number; ao: string; petalFill: string }) {
  const ring = (n: number, len: number, turn: number) =>
    Array.from({ length: n }, (_, i) => (
      <g key={i} transform={`rotate(${(360 / n) * i + turn})`}>
        <path d={`M0 0C-3.4 -2 -4 ${-len} -1 ${-len}L0 ${-len + 0.8}L1 ${-len}C4 ${-len} 3.4 -2 0 0Z`} fill={petalFill} stroke="#c98f95" strokeWidth="0.3" />
        <path d={`M0 -2L0 ${-len + 1.5}M-0.6 -3L-1.8 ${-len + 2}M0.6 -3L1.8 ${-len + 2}`} stroke="#c9929c" strokeWidth="0.25" opacity="0.7" fill="none" />
      </g>
    ));
  const bloom = (bx: number, by: number, k: number) => (
    <g transform={`translate(${bx} ${by}) scale(${k} ${k * 0.72})`}>
      <g>
        <g opacity="0.82">{ring(10, 10, 18)}</g>
        {ring(9, 8, 0)}
      </g>
      <circle r="4.4" fill="#8a4a06" opacity="0.4" />
      <circle r="3.6" fill="#e8920c" />
      {POLLEN.map(([px, py], i) => (
        <circle key={i} cx={px} cy={py} r="0.65" fill={px - py > 0 ? '#ffe66b' : '#b96a08'} />
      ))}
    </g>
  );
  return (
    <g data-flower={`${x} ${y} ${s} #fff3f4`} transform={`translate(${x} ${y}) scale(${s})`}>
      <ellipse cx="-6" cy="1" rx="18" ry="4" fill={ao} />
      <g data-wind={`0 0 2.6 ${(x % 63) / 10} ${x}`}>
        <g fill="none" strokeLinecap="round">
          <path d="M0 0Q-2 -12 0 -22M1 0Q6 -7 10 -13M-1 0Q-6 -6 -9 -9" stroke="#3c6614" strokeWidth="1.9" />
          <path d="M0.5 0Q-1.5 -12 0.5 -22" stroke="#a9d455" strokeWidth="0.6" />
        </g>
        <path d="M0 -3Q-12 -3 -16 -13Q-5 -15 0 -3ZM1 -5Q11 -3 16 -9Q7 -16 1 -5Z" fill="#4f861f" />
        <path d="M0 -3L-13 -11M1 -5L13 -9M-5 -6L-6 -10M7 -7L9 -11" stroke="#b6da63" strokeWidth="0.5" fill="none" />
        {bloom(0, -22, 1)}
        {bloom(10, -14, 0.65)}
        {bloom(-9, -10, 0.5)}
      </g>
    </g>
  );
}

function Poppy({ x, y, s, ao, fill }: { x: number; y: number; s: number; ao: string; fill: string }) {
  const petal = 'M0 0C-7 -2 -13 -9 -10 -14Q-8 -17 -5 -15.5Q-2 -18 1 -16Q5 -18 7 -15Q12 -14 11 -9C10 -4 5 -1 0 0Z';
  const head = (hx: number, hy: number, k: number) => (
    <g transform={`translate(${hx} ${hy}) scale(${k} ${k * 0.78})`}>
      {[180, 110, 250, 40, 320].map((a, i) => (
        <g key={a} transform={`rotate(${a})`}>
          <path d={petal} fill={fill} stroke="#8e1608" strokeWidth="0.4" />
          <path d="M0 -2Q-3 -8 -7 -13M0 -2Q-1 -9 -2 -15M0 -2Q2 -9 3 -15M0 -2Q4 -7 8 -12" fill="none" stroke="#7d1206" strokeWidth="0.35" opacity="0.7" />
          {i > 2 && <path d="M-9 -13Q-2 -18 7 -15" fill="none" stroke="#ffb27a" strokeWidth="0.9" opacity="0.8" />}
        </g>
      ))}
      <circle r="4.6" fill="#240b14" />
      {POLLEN.map(([px, py], i) => (
        <g key={i}>
          <path d={`M0 0L${f(px * 1.8)} ${f(py * 1.8)}`} stroke="#1a0710" strokeWidth="0.35" />
          <circle cx={px * 1.8} cy={py * 1.8} r="0.6" fill="#4a2440" />
        </g>
      ))}
      <circle r="2.1" fill="#7d8f3a" />
      <path d="M-2 0H2M0 -2V2" stroke="#2e3a10" strokeWidth="0.45" />
    </g>
  );
  return (
    <g data-flower={`${x} ${y} ${s} #e5351a`} transform={`translate(${x} ${y}) scale(${s})`}>
      <ellipse cx="-7" cy="1" rx="19" ry="4" fill={ao} />
      <g data-wind={`0 0 3.2 ${(x % 63) / 10} ${x}`}>
        <path d="M0 0Q-4 -13 0 -26M2 0Q9 -9 10 -17" fill="none" stroke="#557a22" strokeWidth="1.6" strokeLinecap="round" />
        <path d="M-1 -5l-2 -1M-2 -11l-2.4 -.6M-2 -17l-2.2 -.4M1 -22l2 -.6M6 -8l2 0" stroke="#c6dc86" strokeWidth="0.4" />
        <path d="M0 -1L-6 -5L-8 -3L-10 -9L-13 -8L-17 -14L-10 -12L-9 -15L-5 -9ZM1 -2L7 -5L9 -3L12 -9L16 -10L10 -10L8 -13L5 -7Z" fill="#668f3a" />
        {head(10, -18, 0.6)}
        {head(0, -27, 1)}
      </g>
    </g>
  );
}

function Cloud({ x, y, s = 1, dur, delay, fill }: { x: number; y: number; s?: number; dur: number; delay: number; fill: string }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`} opacity="0.9">
      <g className="pc-cloud" style={anim(dur, delay)} fill={fill}>
        <ellipse cx="0" cy="0" rx="62" ry="17" />
        <ellipse cx="-24" cy="-9" rx="34" ry="19" />
        <ellipse cx="18" cy="-14" rx="40" ry="23" />
        <ellipse cx="42" cy="-2" rx="34" ry="13" />
      </g>
    </g>
  );
}

/* ───────────── Kupu-kupu ───────────── */

const BUTTERFLIES = [
  { x: 300, y: 270, c1: '#ffe08a', c2: '#ff7a1a', size: 0.66, speed: 46, fade: 1 },
  { x: 1060, y: 250, c1: '#bfe9ff', c2: '#2f7de1', size: 0.54, speed: 38, fade: 0.95 },
  { x: 700, y: 230, c1: '#ffd9ea', c2: '#e8528f', size: 0.44, speed: 30, fade: 0.88 },
];

const WING_UP = 'M1 -3C5 -15 17 -22 23 -17C27 -12 20 -2 11 0C6 1 2 0 1 -1Z';
const WING_DOWN = 'M1 1C8 0 18 3 17 10C16 17 9 19 5 15C2 11 1 6 1 3Z';

function Butterfly({ x, y, c1, c2, size, fade, gid }: (typeof BUTTERFLIES)[number] & { gid: string }) {
  const wing = (
    <>
      {[WING_UP, WING_DOWN].map((d) => (
        <g key={d}>
          <path d={d} fill={`url(#${gid})`} stroke="#22130d" strokeWidth="2.4" strokeLinejoin="round" />
          {/* Butiran sisik di tepi sayap */}
          <path d={d} fill="none" stroke="#fff4dc" strokeWidth="0.9" strokeDasharray="0.1 3" strokeLinecap="round" />
        </g>
      ))}
      <path d="M2 -3Q9 -11 19 -16M2 -2Q11 -8 22 -11M2 -2Q10 -4 17 -5M8 -8L13 -15M2 2Q9 3 15 8M2 3Q7 8 11 15M2 3L5 13" stroke="#22130d" strokeWidth="0.55" fill="none" opacity="0.75" />
      <circle cx="16" cy="-12" r="2.6" fill="#22130d" opacity="0.8" />
      <circle cx="16.6" cy="-12.6" r="0.9" fill="#fff" />
      <circle cx="11" cy="10" r="2" fill="#22130d" opacity="0.7" />
      <path d="M3 -4Q10 -15 20 -17" fill="none" stroke="#fff" strokeWidth="1.6" opacity="0.3" />
    </>
  );
  return (
    <g data-pc-butterfly="true" opacity={fade} transform={`translate(${x} ${y}) scale(${size})`}>
      <defs>
        <radialGradient id={gid} gradientUnits="userSpaceOnUse" cx="1" cy="0" r="24">
          <stop offset="0%" stopColor="#4a2614" />
          <stop offset="22%" stopColor={c1} />
          <stop offset="65%" stopColor={c2} />
          <stop offset="100%" stopColor="#4a2614" />
        </radialGradient>
      </defs>
      <path d="M-1 0L-6 7L-7 11M0 2L-3 9L-3 13M1 0L6 7L7 11M1 2L4 9L4 13" fill="none" stroke="#2b1a14" strokeWidth="0.7" />
      <g data-wing="-1" transform="scale(-1 1)" style={{ filter: 'brightness(0.68)' }}>{wing}</g>
      <g data-wing="1">{wing}</g>
      <ellipse cy="3" rx="1.8" ry="7" fill="#2b1a14" />
      <ellipse cy="-4" rx="2.3" ry="3.5" fill="#3d281c" />
      <path d="M-1.6 1h3.2M-1.8 4h3.6M-1.4 7h2.8" stroke="#a8805a" strokeWidth="0.6" />
      <path d="M1.2 -6V9" stroke="#ffd9a0" strokeWidth="0.5" opacity="0.8" />
      <circle cy="-8.5" r="2.2" fill="#2b1a14" />
      <ellipse cx="0.8" cy="-4.5" rx="0.8" ry="2" fill="#c9a06a" opacity="0.8" />
      <circle cx="0.8" cy="-9.3" r="0.7" fill="#fff" opacity="0.85" />
      <path d="M-1 -10Q-3 -17 -7 -19M1 -10Q3 -17 7 -19" fill="none" stroke="#2b1a14" strokeWidth="0.7" />
      <circle cx="-7" cy="-19" r="1.1" fill="#2b1a14" />
      <circle cx="7" cy="-19" r="1.1" fill="#2b1a14" />
    </g>
  );
}

/** Menggerakkan semak (angin) dan kupu-kupu (terbang, meluncur, hinggap). */
function animateNature(svg: SVGSVGElement, catRef: CatRef) {
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return () => {};

  const winds = Array.from(svg.querySelectorAll<SVGGElement>('[data-wind]')).map((el) => {
    const [px, py, amp, phase, wx] = el.dataset.wind!.split(' ').map(Number);
    return { el, px, py, amp, phase, wx, angle: 0, vel: 0 };
  });

  const rand = (a: number, b: number) => a + Math.random() * (b - a);
  let minX = 0;
  let maxX = 1440;

  const flies = Array.from(svg.querySelectorAll<SVGGElement>('[data-pc-butterfly]')).map((el, i) => ({
    el,
    wings: Array.from(el.querySelectorAll<SVGGElement>('[data-wing]')),
    size: BUTTERFLIES[i].size,
    speed: BUTTERFLIES[i].speed,
    open: 0.8,
    x: BUTTERFLIES[i].x, y: BUTTERFLIES[i].y,
    tx: BUTTERFLIES[i].x, ty: BUTTERFLIES[i].y,
    vx: 0, vy: 0,
    flap: i * 2, glide: 0, rest: 0, timer: 0, land: false, tilt: 0, visit: false, onCat: false, dead: 0, spin: 0, down: 0,
  }));
  type Fly = (typeof flies)[number];

  const newTarget = (b: Fly) => {
    const perches = FLOWERS.filter(([fx]) => fx > minX + 20 && fx < maxX - 20);
    b.land = perches.length > 0 && Math.random() < 0.45;
    b.visit = b.onCat = false;
    if (b.land) {
      const [fx, fy, s] = perches[Math.floor(Math.random() * perches.length)];
      b.tx = fx;
      b.ty = fy - 25 * s;
    } else {
      b.tx = rand(minX + 40, maxX - 40);
      b.ty = rand(215, 355);
    }
    b.timer = b.land ? 20 : rand(4, 8);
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
      b.timer = 3;
      b.tx = Math.min(maxX - 30, Math.max(minX + 30, b.x + (dx / d) * 180));
      b.ty = Math.min(340, Math.max(150, b.y + (dy / d) * 140 - 40));
      b.vx += (dx / d) * 14;
      b.vy += (dy / d) * 14 - 6;
    });
  };
  const shadows = Array.from(svg.querySelectorAll<SVGEllipseElement>('[data-fly-shadow]'));
  const scene = svg.parentElement!.parentElement!;
  const bushes = Array.from(svg.querySelectorAll<SVGGElement>('[data-bush]'));
  let nextVisit = performance.now() + 5000;
  // Perburuan: intai -> ambil ancang-ancang -> terkam -> amati
  const hunt = { fly: -1, phase: 'idle' as 'idle' | 'lib' | 'stalk' | 'pounce', t: 0, cooldown: performance.now() + 2500 };
  const FREE = ['IDLE', 'WALK', 'RUN', 'NOTICE', 'APPROACH', 'PLAY', 'WAG', 'PET', 'MEOW', 'STRETCH'];
  /** Ubah posisi layar menjadi koordinat horizontal dunia kucing. */
  const catX = (clientX: number) => {
    const api = catRef.current;
    const box = svg.parentElement!.parentElement!.querySelector('.pc-cat-stage');
    const scale = api?.getState()?.scale;
    return box && scale ? (clientX - box.getBoundingClientRect().left) / scale : null;
  };
  const sendCat = (clientX: number) => {
    const brain = catRef.current?.brain;
    const x = catX(clientX);
    if (!brain || x === null || !FREE.includes(brain.name)) return;
    hunt.phase = 'idle';
    hunt.cooldown = performance.now() + 5000;
    brain.enter(Math.abs(x - brain.w.x) > 45 ? 'RUN' : 'WALK', { x });
  };

  const toSvg = (cx: number, cy: number) => {
    const ctm = svg.getScreenCTM();
    return ctm ? new DOMPoint(cx, cy).matrixTransform(ctm.inverse()) : null;
  };
  const flowers = Array.from(svg.querySelectorAll<SVGGElement>('[data-flower]'));
  const flyAt = (e: PointerEvent) => {
    if ((e.target as Element).closest('.pxcat-wrap, button, a')) return undefined;
    const p = toSvg(e.clientX, e.clientY);
    return p ? flies.find((b) => !b.dead && Math.hypot(p.x - b.x, p.y - b.y) < 16 + 22 * b.size) : undefined;
  };
  const flowerAt = (e: PointerEvent) => {
    if ((e.target as Element).closest('.pxcat-wrap, button, a')) return undefined;
    const p = toSvg(e.clientX, e.clientY);
    return p ? flowers.find((el) => {
      const [x, y, sc] = el.dataset.flower!.split(' ').map(Number);
      return Math.abs(p.x - x) < 20 * sc && p.y > y - 40 * sc && p.y < y + 6;
    }) : undefined;
  };
  const NS = 'http://www.w3.org/2000/svg';
  type Bit = {
    el: SVGGElement; x: number; y: number; vx: number; vy: number; floor: number;
    fall: number; sway: number; phase: number; angle: number; size: number; age: number; rest: number;
  };
  let bits: Bit[] = [];
  const uid = `bit${Math.random().toString(36).slice(2, 8)}`;
  const defs = document.createElementNS(NS, 'defs');
  const tones: [string, string, string][] = [
    ['leaf0', '#a9d654', '#3f7422'], ['leaf1', '#7fb23a', '#244f1a'], ['leaf2', '#e0d05a', '#7c8a26'],
    ['white', '#ffffff', '#e6c3c8'], ['red', '#ff7a35', '#a80f0a'],
  ];
  defs.innerHTML = tones.map(([n, a, b]) =>
    `<linearGradient id="${uid}${n}" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${a}"/><stop offset="1" stop-color="${b}"/></linearGradient>`).join('');
  svg.appendChild(defs);

  const LEAF = 'M-9 0Q-7 -3 -4 -3.5L-3 -5Q0 -4.5 2 -4.6L3 -4Q6 -3 10 0Q6 2.5 4 4L2 4.2Q-1 5.5 -3 4.5L-4 3.5Q-7 3 -9 0Z';
  const PETAL = 'M-8 0C-5 -3 0 -7 5 -6Q9 -5 7.5 -2Q10 0 7.5 2Q9 5 5 6C0 7 -5 3 -8 0Z';
  const spawn = (kind: 'leaf' | 'petal' | 'pollen', fill: string, x: number, y: number, floor: number) => {
    const el = document.createElementNS(NS, 'g');
    el.innerHTML = kind === 'pollen'
      ? `<circle r="1.4" fill="${fill || '#ffd23f'}" stroke="#a5650a" stroke-width="0.35"/>`
      : kind === 'leaf'
        ? `<path d="${LEAF}" fill="url(#${uid}${fill})" stroke="#24461a" stroke-width="0.5"/>` +
          '<path d="M-12 0.5L8 0M-5 0L-2 -3.5M-5 0L-2 3.5M-1 0L3 -3.5M-1 0L3 3.5M3 0L6 -2M3 0L6 2" fill="none" stroke="#e4f2a0" stroke-width="0.45" opacity="0.8"/>'
        : `<path d="${PETAL}" fill="url(#${uid}${fill})" stroke="#9c3b3b" stroke-width="0.3"/>` +
          '<path d="M-7 0Q0 -1 6 -3M-7 0H7M-7 0Q0 1 6 3" fill="none" stroke="#8d2430" stroke-width="0.3" opacity="0.55"/>';
    svg.appendChild(el);
    bits.push({
      el, x, y, floor,
      vx: rand(-55, 55),
      vy: rand(-70, -10),
      fall: kind === 'leaf' ? rand(45, 70) : kind === 'petal' ? rand(28, 45) : rand(20, 30),
      sway: kind === 'pollen' ? 10 : rand(30, 60),
      phase: rand(0, 6.28),
      angle: rand(0, 360),
      size: kind === 'petal' ? rand(0.6, 0.95) : rand(0.7, 1.15),
      age: 0,
      rest: 0,
    });
  };
  const updateBits = (dt: number) => {
    bits = bits.filter((b) => {
      b.age += dt;
      let flip = 0.45;
      if (b.y < b.floor || b.vy < 0) {
        const swing = Math.sin(b.phase + b.age * 4);
        const drag = 1 - Math.exp(-dt * 2.5);
        b.vx += (swing * b.sway - b.vx) * drag;
        b.vy += (b.fall * (0.55 + 0.45 * Math.abs(swing)) - b.vy) * drag;
        b.x += b.vx * dt;
        b.y = Math.min(b.floor, b.y + b.vy * dt);
        b.angle += swing * 140 * dt;
        flip = Math.cos(b.phase + b.age * 5.5);
      } else {
        b.rest += dt;
      }
      b.el.setAttribute('transform', `translate(${b.x.toFixed(1)} ${b.y.toFixed(1)}) scale(${b.size} ${(b.size * flip).toFixed(2)}) rotate(${b.angle.toFixed(0)})`);
      b.el.setAttribute('opacity', Math.max(0, Math.min(1, (6 - b.rest) / 2)).toFixed(2));
      if (b.rest < 6) return true;
      b.el.remove();
      return false;
    });
  };
  const scatterPetals = (x: number, y: number, color: string, floor: number) => {
    for (let i = 0; i < 7; i++) spawn('petal', color === '#e5351a' ? 'red' : 'white', x + rand(-7, 7), y + rand(-5, 5), floor + rand(-4, 10));
    for (let i = 0; i < 9; i++) spawn('pollen', '', x + rand(-5, 5), y, floor + rand(-6, 6));
  };
  const dropLeaves = (x: number, y: number, sc: number, floor: number) => {
    for (let i = 0; i < 16; i++) {
      spawn('leaf', `leaf${i % 7 === 0 ? 2 : i % 2}`, x + rand(-90, 90) * sc, y + rand(-40, 30) * sc, floor + rand(-6, 22) * sc);
    }
  };
  const bushAt = (e: PointerEvent) => {
    if ((e.target as Element).closest('.pxcat-wrap, button, a')) return undefined;
    const p = toSvg(e.clientX, e.clientY);
    if (!p) return undefined;
    // Semak yang digambar paling depan diperiksa dulu
    return [...bushes].reverse().find((el) => {
      const [x, y, sc] = el.dataset.bush!.split(' ').map(Number);
      return Math.abs(p.x - x) < 165 * sc && p.y > y - 135 * sc && p.y < y + 40 * sc;
    });
  };
  const onDown = (e: PointerEvent) => {
    const fly = flyAt(e);
    if (fly) {
      fly.dead = 0.001;
      fly.down = 0;
      const dust = BUTTERFLIES[flies.indexOf(fly)];
      for (let i = 0; i < 12; i++) spawn('pollen', i % 2 ? dust.c1 : dust.c2, fly.x + rand(-8, 8), fly.y + rand(-8, 8), yAt(FRONT, fly.x) + rand(14, 28));
      fly.rest = 0;
      fly.visit = fly.onCat = fly.land = false;
      fly.vy = -70;
      fly.vx = rand(-30, 30);
      fly.spin = rand(-260, 260);
      sendCat(e.clientX); // kucing menghampiri
      return;
    }
    const flower = flowerAt(e);
    if (flower) {
      const [x, y, sc] = flower.dataset.flower!.split(' ').map(Number);
      winds.forEach((w) => {
        if (flower.contains(w.el)) w.vel += (Math.random() < 0.5 ? -1 : 1) * rand(110, 160);
      });
      scatterPetals(x, y - 24 * sc, flower.dataset.flower!.split(' ')[3], y);
      return;
    }
    const bush = bushAt(e);
    if (!bush) {
      // Klik area kosong: kucing berlari ke sana
      if (!(e.target as Element).closest('.pxcat-wrap, button, a')) sendCat(e.clientX);
      return;
    }
    const [x, y, sc] = bush.dataset.bush!.split(' ').map(Number);
    winds.forEach((w) => {
      if (bush.contains(w.el)) w.vel += rand(45, 90) * (Math.random() < 0.5 ? -1 : 1);
    });
    dropLeaves(x, y - 60 * sc, sc, y + 16 * sc);
  };
  const onHover = (e: PointerEvent) => {
    scene.style.cursor = flyAt(e) || flowerAt(e) || bushAt(e) ? 'pointer' : '';
  };
  scene.addEventListener('pointerdown', onDown);
  scene.addEventListener('pointermove', onHover);

  let frame = 0;
  let last = performance.now();
  let visible = false;

  const tick = (now: number) => {
    frame = 0;
    if (!visible || document.hidden) return;
    const dt = Math.min((now - last) / 1000, 0.05);
    last = now;
    const t = now / 1000;

    const ctm = svg.getScreenCTM();
    if (ctm) {
      const r = svg.getBoundingClientRect();
      minX = Math.max(0, (r.left - ctm.e) / ctm.a);
      maxX = Math.min(1440, (r.right - ctm.e) / ctm.a);
    }

    // Angin: hembusan merambat, tiap ranting mengikuti seperti pegas
    winds.forEach((w) => {
      const gust = Math.sin(t * 0.7 - w.wx * 0.004) + Math.sin(t * 1.13 - w.wx * 0.007 + 1.7);
      const goal = w.amp * (0.5 + gust * 0.8 + Math.sin(t * 1.9 + w.phase) * 0.45);
      const stiffness = 10 + ((w.phase * 3) % 12);
      w.vel += ((goal - w.angle) * stiffness - w.vel * 3.2) * dt;
      w.angle += w.vel * dt;
      w.el.setAttribute('transform', `rotate(${w.angle.toFixed(3)} ${w.px} ${w.py})`);
    });

    const api = catRef.current;
    const brain = api?.brain;
    const wrap = scene.querySelector<HTMLElement>('.pxcat-wrap');
    const canvas = wrap?.querySelector('canvas');
    const rect = canvas?.getBoundingClientRect();
    const sprite = canvas ? readSprite(canvas) : null;
    const scale: number = api?.getState()?.scale ?? 3;
    const headPx = rect && sprite ? { x: rect.left + CAT_AX * scale, y: rect.top + (sprite.top + 3) * scale } : null;
    const head = headPx ? toSvg(headPx.x, headPx.y) : null;

    const startle = (b: Fly) => {
      b.rest = 0;
      b.land = b.visit = b.onCat = false;
      b.tx = Math.max(minX + 40, Math.min(maxX - 40, b.x + (head && b.x < head.x ? -170 : 170)));
      b.ty = rand(170, 240);
      b.vy = -85;
      b.timer = 4;
    };
    const screenOf = (b: Fly) => (ctm ? new DOMPoint(b.x, b.y).matrixTransform(ctm) : null);

    if (brain && headPx && ctm) {
      if (hunt.phase === 'idle') {
        if (now > hunt.cooldown && FREE.includes(brain.name)) {
          // Pilih mangsa terdekat yang cukup rendah; yang sedang hinggap lebih menarik
          let best = Infinity;
          flies.forEach((b, i) => {
            const at = screenOf(b);
            if (!at || b.dead || b.onCat || headPx.y - at.y > 190) return;
            const score = Math.abs(at.x - headPx.x) * (b.rest > 0 ? 0.6 : 1);
            if (score < best && score < 380) {
              best = score;
              hunt.fly = i;
            }
          });
          const at = best < Infinity ? screenOf(flies[hunt.fly]) : null;
          if (at && api?.hunt) {
            if (api.hunt(at.x, at.y)) hunt.phase = 'lib';
          } else if (at) {
            hunt.phase = 'stalk';
            hunt.t = 0;
            const x = catX(at.x) ?? brain.w.x;
            brain.enter(Math.abs(x - brain.w.x) > 70 ? 'RUN' : 'WALK', { x, speedMul: 0.65 });
          }
        }
      } else if (hunt.phase === 'stalk') {
        hunt.t += dt;
        const b = flies[hunt.fly];
        const at = screenOf(b);
        const x = at ? catX(at.x) : null;
        if (!at || x === null || b.dead || !['WALK', 'RUN', 'IDLE'].includes(brain.name)) {
          hunt.phase = 'idle';
          hunt.cooldown = now + 3000;
        } else {
          const dir = x < brain.w.x ? -1 : 1;
          if (brain.sd.target !== undefined) brain.sd.target = Math.max(brain.w.xMin, Math.min(brain.w.xMax, x - dir * 18));
          if (Math.abs(x - brain.w.x) < 30 || hunt.t > 2.8 || brain.name === 'IDLE') {
            brain.w.facing = dir;
            brain.enter('JUMP', {
              dx: Math.max(-42, Math.min(42, x - brain.w.x)),
              h: Math.max(9, Math.min(30, (headPx.y - at.y) / scale + 5)),
              crouch: 0.6,
              expr: 'wide',
            });
            hunt.phase = 'pounce';
            hunt.t = 0;
          }
        }
      } else if (hunt.phase === 'pounce') {
        hunt.t += dt;
        const b = flies[hunt.fly];
        const at = screenOf(b);
        if (brain.name === 'JUMP') {
          const crouching = brain.sd.phase === 'crouch';
          brain.pose.offX = crouching && hunt.t > 0.15 ? (Math.floor(hunt.t * 14) % 2 ? 1 : -1) : 0;
          if (!crouching && at && !b.dead && Math.hypot(at.x - headPx.x, at.y - headPx.y) < 75) startle(b);
        } else if (brain.name !== 'LAND') {
          hunt.phase = 'idle';
          hunt.cooldown = now + rand(3500, 7000);
        }
      } else {
        const b = flies[hunt.fly];
        const at = screenOf(b);
        if (brain.name === 'STALK' || brain.name === 'AIM') {
          if (at && !b.dead) api?.hunt?.(at.x, at.y);
          else brain.enter('IDLE', {});
        } else if (brain.name === 'JUMP') {
          if (brain.sd.phase === 'air' && at && !b.dead && Math.hypot(at.x - headPx.x, at.y - headPx.y) < 75) startle(b);
        } else if (brain.name !== 'LAND') {
          hunt.phase = 'idle';
          hunt.cooldown = now + rand(3500, 7000);
        }
      }
    }

    if (head && now > nextVisit) {
      const b = flies[Math.floor(Math.random() * flies.length)];
      b.visit = !b.dead && hunt.phase === 'idle';
      if (b.visit) {
        b.land = true;
        b.rest = 0;
        b.timer = 14;
        hunt.cooldown = now + 9000;
      }
      nextVisit = now + rand(14000, 22000);
    }

    flies.forEach((b, i) => {
      let target: number;
      let bob = 0;
      let lean = 0;
      if (b.dead) {
        b.dead += dt;
        const floor = yAt(FRONT, b.x) + 20;
        const falling = b.y < floor || b.vy < 0;
        // Sisa getaran sayap melemah seiring waktu
        const weak = Math.max(0, 1 - b.dead / 2.2);
        let squash = 0.88;
        if (falling) {
          const swing = Math.sin(b.dead * 5.5);
          b.vy += (210 - b.vy * 2.6) * dt; // hambatan udara: jatuh pelan
          b.vx += (swing * 55 - b.vx) * (1 - Math.exp(-dt * 3));
          b.x += b.vx * dt;
          b.y = Math.min(floor, b.y + b.vy * dt);
          b.tilt += (b.spin * (0.4 + weak) + swing * 90) * dt;
          squash = 0.55 + 0.4 * Math.abs(Math.cos(b.dead * 7));
          if (b.y >= floor && b.vy > 45) b.vy = -b.vy * 0.28; // memantul kecil
        } else {
          b.down += dt;
          b.y = floor;
          b.vy = 0;
          const rest = Math.round((b.tilt - 100) / 360) * 360 + 100;
          b.tilt += (rest - b.tilt) * (1 - Math.exp(-dt * 7));
          squash = 0.45;
        }
        // Kedutan kaki dan sayap sesaat setelah menyentuh tanah
        const twitch = !falling && b.down < 1.8 && Math.sin(b.down * 7) > 0.8 ? Math.sin(b.down * 60) * 0.18 : 0;
        const flutter = falling ? Math.max(0, Math.sin(b.dead * 34)) * weak : 0;
        b.open += ((falling ? 0.35 + flutter * 0.6 : 0.85) - b.open) * (1 - Math.exp(-dt * (falling ? 25 : 5)));
        b.el.style.opacity = String(Math.max(0, Math.min(1, 10 - b.dead)));
        b.el.setAttribute('transform', `translate(${b.x.toFixed(2)} ${b.y.toFixed(2)}) scale(${b.size} ${(b.size * squash).toFixed(3)}) rotate(${(b.tilt + twitch * 30).toFixed(1)})`);
        b.wings.forEach((w, side) => {
          const open = Math.max(0.15, b.open * (side ? 1 : 0.7) + twitch);
          w.setAttribute('transform', `scale(${(Number(w.dataset.wing) * open).toFixed(3)} 1) skewY(${(-18 - side * 8).toFixed(0)})`);
        });
        const height = Math.max(0, Math.min(1, (floor - b.y) / 220));
        shadows[i].setAttribute('transform', `translate(${(b.x - height * 45).toFixed(1)} ${(floor + 2).toFixed(1)}) scale(${(b.size * (1 + height)).toFixed(2)})`);
        shadows[i].setAttribute('opacity', b.dead < 9 ? (0.45 - height * 0.3).toFixed(2) : '0');
        // Muncul kembali dari luar layar
        if (b.dead > 11) {
          b.dead = b.down = 0;
          b.el.style.opacity = '';
          b.x = i % 2 ? maxX + 30 : minX - 30;
          b.y = 220;
          b.vx = b.vy = b.tilt = 0;
          newTarget(b);
        }
        return;
      }
      if (head && b.visit) {
        b.tx = head.x;
        b.ty = head.y - 6;
      }
      if (b.rest > 0) {
        b.rest -= dt;
        // Saat hinggap, sayap lebih sering tertutup lalu membuka perlahan
        target = 0.35 + 0.6 * Math.max(0, Math.sin(t * 2.2 + i));
        if (b.onCat && head) {
          b.x = head.x;
          b.y = head.y - 6;
        }
        if (b.rest <= 0) {
          if (b.onCat) {
            if (brain && FREE.includes(brain.name)) brain.enter('JUMP', { h: 13, dx: 0, crouch: 0.2 });
            startle(b);
            hunt.cooldown = now + 2500;
          } else {
            newTarget(b);
            b.vy = -45;
          }
        }
      } else {
        b.timer -= dt;
        const dx = b.tx - b.x;
        const dy = b.ty - b.y;
        const dist = Math.hypot(dx, dy);
        if (b.land && dist < 5) {
          b.rest = b.visit ? 2.2 : rand(2, 5);
          b.onCat = b.visit;
          if (b.visit && brain && FREE.includes(brain.name)) brain.enter('IDLE', { dwell: 3, expr: 'squint', exprT: 2 });
          b.x = b.tx;
          b.y = b.ty;
          b.vx = b.vy = 0;
        } else if (b.timer <= 0 || (!b.land && dist < 30)) {
          newTarget(b);
        }
        const pace = Math.min(b.speed * 1.3, dist * 1.4) / (dist || 1);
        const wander = Math.min(1, dist / 80);
        const wantX = dx * pace + (Math.sin(t * 2.3 + i * 4) * 28 + Math.sin(t * 5.1 + i) * 16) * wander;
        const wantY = dy * pace + (Math.sin(t * 3.1 + i * 2) * 30 + Math.cos(t * 6.7 + i) * 18) * wander;
        const ease = 1 - Math.exp(-dt * 3);
        b.vx += (wantX - b.vx) * ease;
        b.vy += (wantY - b.vy) * ease;
        b.x += b.vx * dt;
        b.y += b.vy * dt;

        if (b.glide > 0) b.glide -= dt;
        else if (dist > 90 && Math.random() < dt * 0.5) b.glide = rand(0.15, 0.45);

        b.flap += dt * (b.glide > 0 ? 6 : 40 + Math.sin(t * 2 + i) * 8);
        target = b.glide > 0 ? 0.9 : 0.55 + 0.45 * Math.cos(b.flap);
        // Badan terangkat tiap kepakan turun
        bob = Math.sin(b.flap) * 7 * b.size * wander;
        lean = Math.max(-38, Math.min(38, b.vx * 0.7));
      }
      b.open += (target - b.open) * (1 - Math.exp(-dt * 30));
      b.tilt += (lean - b.tilt) * (1 - Math.exp(-dt * 5));
      b.el.setAttribute('transform', `translate(${b.x.toFixed(2)} ${(b.y + bob).toFixed(2)}) rotate(${b.tilt.toFixed(2)}) scale(${b.size} ${b.size * 0.88})`);
      const lift = (1 - b.open) * 38;
      b.wings.forEach((w) => {
        w.setAttribute('transform', `scale(${(Number(w.dataset.wing) * Math.max(0.12, b.open)).toFixed(3)} 1) skewY(${(-lift).toFixed(2)})`);
      });
      // Bayangan di tanah: makin tinggi terbang, makin samar dan lebar
      const ground = yAt(FRONT, b.x) + 22;
      const high = Math.max(0, Math.min(1, (ground - b.y) / 220));
      shadows[i].setAttribute('transform', `translate(${(b.x - high * 45).toFixed(1)} ${ground.toFixed(1)}) scale(${(b.size * (1 + high) * (0.5 + b.open * 0.6)).toFixed(2)})`);
      shadows[i].setAttribute('opacity', b.onCat ? '0' : (0.42 - high * 0.28).toFixed(2));
    });
    updateBits(dt);
    frame = requestAnimationFrame(tick);
  };
  const start = () => {
    if (frame || !visible || document.hidden) return;
    last = performance.now();
    window.addEventListener('pointermove', onPointer, { passive: true });
    frame = requestAnimationFrame(tick);
  };
  const stop = () => {
    if (frame) cancelAnimationFrame(frame);
    frame = 0;
    window.removeEventListener('pointermove', onPointer);
  };
  const observer = new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    if (visible) start();
    else stop();
  });
  const handleVisibilityChange = () => {
    if (document.hidden) stop();
    else start();
  };
  observer.observe(svg);
  document.addEventListener('visibilitychange', handleVisibilityChange);
  return () => {
    stop();
    bits.forEach((b) => b.el.remove());
    defs.remove();
    observer.disconnect();
    scene.removeEventListener('pointerdown', onDown);
    scene.removeEventListener('pointermove', onHover);
    document.removeEventListener('visibilitychange', handleVisibilityChange);
  };
}

/* ───────────── Lanskap ───────────── */

function MeadowScene({ topColor, catRef }: { topColor: string; catRef: CatRef }) {
  const uid = useId().replace(/:/g, '');
  const id = (name: string) => `${name}-${uid}`;
  const url = (name: string) => `url(#${id(name)})`;
  const svgRef = useRef<SVGSVGElement>(null);

  useEffect(() => (svgRef.current ? animateNature(svgRef.current, catRef) : undefined), [catRef]);

  const gradient = (name: string, stops: [string, string][]) => (
    <linearGradient id={id(name)} x1="0" y1="0" x2="0" y2="1">
      {stops.map(([offset, color]) => <stop key={offset} offset={offset} stopColor={color} />)}
    </linearGradient>
  );

  const radial = (name: string, stops: [string, string, number][]) => (
    <radialGradient id={id(name)}>
      {stops.map(([offset, color, opacity]) => <stop key={offset} offset={offset} stopColor={color} stopOpacity={opacity} />)}
    </radialGradient>
  );

  const bush = { ao: url('ao') };
  const farBush = { ...bush, dark: '#54863a', mid: '#73a445', light: '#a3cc62' };
  const hill = { relief: url('rock'), shade: url('shade') };

  return (
    <svg
      ref={svgRef}
      aria-hidden="true"
      focusable="false"
      className="absolute inset-0 z-0 h-full w-full pointer-events-none select-none"
      viewBox="0 0 1440 440"
      preserveAspectRatio="xMidYMax slice"
      style={{ isolation: 'isolate' }}
    >
      <style>{SCENE_CSS}</style>
      <defs>
        {gradient('sky', [['0%', topColor], ['16%', '#ffe6c4'], ['42%', '#ffc98a'], ['72%', '#ffab5c'], ['100%', '#ff9b4a']])}
        {gradient('hillBack', [['0%', '#c3d560'], ['100%', '#7fa62a']])}
        {gradient('hillMid', [['0%', '#a6cc30'], ['100%', '#4c7a14']])}
        {gradient('hillFront', [['0%', '#8cbd1f'], ['55%', '#8fbe32'], ['100%', '#c8e284']])}
        {gradient('dirt', [['0%', '#a8713f'], ['55%', '#b47c48'], ['100%', '#cda47c']])}
        {Object.entries(TEXTURES).map(([name, href]) => (
          <pattern key={name} id={id(name)} width={name === 'rock' ? 512 : 256} height={name === 'rock' ? 256 : 128} patternUnits="userSpaceOnUse">
            <image href={href} width={name === 'rock' ? 512 : 256} height={name === 'rock' ? 256 : 128} preserveAspectRatio="none" />
          </pattern>
        ))}
        <linearGradient id={id('shade')} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#1d3a08" stopOpacity="0" />
          <stop offset="100%" stopColor="#1d3a08" stopOpacity="0.28" />
        </linearGradient>
        <linearGradient id={id('fog')} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#ffd9ae" stopOpacity="0" />
          <stop offset="55%" stopColor="#ffd9ae" stopOpacity="0.5" />
          <stop offset="100%" stopColor="#ffd9ae" stopOpacity="0" />
        </linearGradient>
        {radial('ao', [['0%', '#13280a', 0.55], ['60%', '#13280a', 0.28], ['100%', '#13280a', 0]])}
        {radial('sun', [['0%', '#fff3d6', 1], ['35%', '#ffd08a', 0.65], ['100%', '#ff9b4a', 0]])}
        {radial('bloom', [['0%', '#ffe2a6', 0.5], ['100%', '#ff9b4a', 0]])}
        {radial('cloud', [['0%', '#fff4e4', 0.95], ['65%', '#ffdcbc', 0.75], ['100%', '#ffcaa0', 0]])}
        {[['petalWhite', '#ffffff'], ['petalPink', '#ffd3e4']].map(([name, color]) => (
          <radialGradient key={name} id={id(name)} gradientUnits="userSpaceOnUse" cx="0" cy="0" r="10">
            <stop offset="15%" stopColor="#d9b35a" />
            <stop offset="50%" stopColor={color} />
            <stop offset="100%" stopColor="#ffffff" />
          </radialGradient>
        ))}
        <radialGradient id={id('poppy')} gradientUnits="userSpaceOnUse" cx="0" cy="0" r="17">
          <stop offset="18%" stopColor="#3a0a14" />
          <stop offset="42%" stopColor="#d5200f" />
          <stop offset="78%" stopColor="#f2461c" />
          <stop offset="100%" stopColor="#ff8a3d" />
        </radialGradient>
        <radialGradient id={id('dirtShine')} cx="0.7" cy="0.35" r="0.6">
          <stop offset="0%" stopColor="#ffd7a0" stopOpacity="0.5" />
          <stop offset="100%" stopColor="#ffd7a0" stopOpacity="0" />
        </radialGradient>
      </defs>
      <rect width="1440" height="440" fill={url('sky')} />
      <circle cx="1090" cy="215" r="240" fill={url('sun')} />
      <circle cx="1090" cy="215" r="46" fill="#fff1cf" opacity="0.95" />
      <Cloud x={260} y={92} s={1.1} dur={46} delay={-12} fill={url('cloud')} />
      <Cloud x={720} y={60} s={0.8} dur={58} delay={-30} fill={url('cloud')} />
      <Cloud x={1180} y={112} s={1} dur={52} delay={-4} fill={url('cloud')} />

      <path d={`${ridgeLine(FAR)}V440H0Z`} fill="#bfae74" />
      <path d={`${ridgeLine(FAR)}V440H0Z`} fill={url('rock')} className="pc-soft" opacity="0.6" />
      <rect y="200" width="1440" height="110" fill={url('fog')} />
      <Hill {...hill} texture={url('rough')} pts={BACK} fill={url('hillBack')} colors={['#8fb03a', '#a9c94a', '#dbe67c']} seed={3} count={520} len={5} />
      <Bush {...farBush} x={470} y={296} scale={0.4} />
      <Bush {...farBush} x={1000} y={280} scale={0.34} flip />
      <rect y="250" width="1440" height="90" fill={url('fog')} opacity="0.65" />
      <Hill {...hill} texture={url('grass')} pts={MID} fill={url('hillMid')} colors={['#5f8f1c', '#8fbc2b', '#cfe35c']} seed={5} count={680} len={8} />
      <Bush {...bush} x={140} y={378} scale={1.12} />
      <Bush {...bush} x={1320} y={374} scale={1.18} flip />
      <Bush {...bush} x={405} y={340} scale={0.52} />
      <Bush {...bush} x={1075} y={338} scale={0.5} flip />
      <Hill {...hill} texture={url('grass')} pts={FRONT} fill={url('hillFront')} colors={['#5c9018', '#8fc02f', '#d5ec70']} seed={11} count={850} len={11} />
      <DirtPath fill={url('dirt')} shine={url('dirtShine')} soil={url('soil')} rough={url('rough')} />

      {TUFTS.map(([x, y, s, delay]) => <Tuft key={x} x={x} y={y} s={s} delay={delay} ao={url('ao')} />)}
      {FLOWERS.map(([x, y, s, , petal]) => POPPY_X.has(x)
        ? <Poppy key={x} x={x} y={y} s={s} ao={url('ao')} fill={url('poppy')} />
        : <Flower key={x} x={x} y={y} s={s} ao={url('ao')} petalFill={url(petal ? 'petalPink' : 'petalWhite')} />)}

      {/* Cahaya sore dan pancaran matahari */}
      <rect width="1440" height="440" fill="#ff8a2a" opacity="0.08" />
      <circle cx="1090" cy="215" r="170" fill={url('bloom')} className="pc-screen" />
      {BUTTERFLIES.map((_, i) => <ellipse key={i} data-fly-shadow rx="12" ry="3" fill="#1c2f0a" opacity="0" />)}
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
  const shadowRef = useRef<HTMLCanvasElement>(null);
  const catRef = useRef<CatApi | null>(null);

  useEffect(() => {
    const box = boxRef.current;
    const scene = sceneRef.current;
    const shadow = shadowRef.current;
    if (!box || !scene || !shadow) return;

    const cat = mountPixelCat({
      container: box,
      // Garis tanah berada 16% dari bawah area.
      bottom: (boxH: number) => Math.round(boxH * 0.16),
      side: 'right',
      scale: 'auto',
      hideButton: false,
      roam: false,
      timeScale: 1,
      sleepAfter: 90,
      sound: true,
      messages: messages && messages.length ? messages : undefined,
      zIndex: 5,
    }) as CatApi;
    catRef.current = cat;

    // Kalau 3D gagal (mis. WebGL mati), pakai kucing hitam versi 2D
    let cat3d: Pick<ReturnType<typeof createCat3D>, 'render' | 'clear' | 'dispose'>;
    try {
      cat3d = createCat3D(shadow);
    } catch (error) {
      console.error('Kucing 3D gagal dibuat:', error);
      cat3d = createCat2D(shadow);
    }
    const PAD = 90;
    const view = { feet: [0, 1, 2, 3].map(() => ({ x: 0, from: 0, t: 1, cycle: -1, time: 0.25 })), bodyX: 0,
      walk: 0, wasAir: false, glanceAt: 0, glanceX: 0, glanceY: 0, headX: 0, headY: 0,
      tailAngle: Array<number>(TAIL_SEGMENTS).fill(-2), tailVel: Array<number>(TAIL_SEGMENTS).fill(0), flick: 0, flickAt: 0, yaw: Math.PI, yawVel: 0, speed: 0, act: '', actStart: 0, actNext: performance.now() + 3000, pose: [...POSES.sit], vel: POSES.sit.map(() => 0), lookX: 0, lookY: 0, face: -1, gait: 0, prevX: 0, last: performance.now(), blink: 2, run: 0 };

    const updateShadow = () => {
      const source = box.querySelector<HTMLCanvasElement>('.pxcat-canvas');
      const scale: number | undefined = cat.getState()?.scale;
      const brain = cat.brain;
      const now = performance.now();
      const dt = Math.min(0.05, (now - view.last) / 1000);
      view.last = now;
      if (!source || !scale || !brain || cat.getState()?.hidden) {
        cat3d.clear();
        return;
      }

      // Pilih pose dari keadaan otak kucing
      const name: string = brain.name;
      const air = (name === 'JUMP' && brain.sd.phase === 'air') || name === 'FALL';
      const moving = !air && Math.abs(brain.w.vx) > 2;
      let key = 'sit';
      if (name === 'DRAG') key = 'held';
      else if (air) key = brain.w.vy > 0 ? 'rise' : 'fall';
      else if (name === 'JUMP' || name === 'LAND' || name === 'AIM' || name === 'STALK') key = 'crouch';
      else if (name === 'STRETCH') key = 'stretch';
      else if (name === 'SLEEP') key = brain.sd.phase === 'asleep' ? 'sleep' : 'lie';
      else if (name === 'PLAY' && brain.sd.phase === 'lie') key = 'lie';
      else if (moving || name === 'CHASE_TAIL') key = 'stand';

      // Pegas: ada sedikit ayunan lanjutan sehingga gerak terasa lentur. Ekor paling lambat.
      for (let i = 0; i < view.pose.length; i++) {
        // Pinggul bergerak dulu, bahu menyusul, kepala paling santai
        const [k, c] = i >= 16 ? [50, 8] : i >= 8 ? [170, 22] : i >= 6 ? [65, 11] : i >= 3 ? [85, 13] : [130, 17];
        const goal = POSES[key][i];
        for (let n = 0; n < 2; n++) {
          view.vel[i] += ((goal - view.pose[i]) * k - view.vel[i] * c) * (dt / 2);
          view.pose[i] += view.vel[i] * (dt / 2);
        }
      }
      // Berputar lewat depan (0 -> 90 -> 180 derajat) dengan percepatan dan perlambatan
      const yawGoal = brain.w.facing > 0 ? 0 : Math.PI;
      view.yawVel += ((yawGoal - view.yaw) * 110 - view.yawVel * 19) * dt;
      view.yaw += view.yawVel * dt;
      view.face = Math.cos(view.yaw);
      const turning = Math.min(1, Math.abs(view.yawVel) / 5);
      if (view.wasAir && !air) {
        view.vel[1] += 26;
        view.vel[4] += 34;
        view.vel[7] += 30;
      }
      view.wasAir = air;
      view.run += ((moving ? 1 : 0) - view.run) * (1 - Math.exp(-dt * 8));
      const fast = Math.abs(brain.w.vx) > 26;
      const duty = fast ? 0.42 : 0.66;
      const amp = fast ? 5 : 3;
      // Satu siklus menempuh jarak yang pas sehingga telapak tidak terseret
      view.gait += Math.abs(brain.w.x - view.prevX) / ((2 * amp * 1.2) / duty);
      view.prevX = brain.w.x;

      const pose = [...view.pose];
      const grounded = !air && name !== 'DRAG';
      // Sisa ayunan pegas tidak boleh mengangkat telapak dari tanah
      if (grounded) [9, 11, 13, 15].forEach((idx) => (pose[idx] = 0));
      const bodyX = brain.w.x / 1.2; // posisi badan dalam satuan gambar
      const moved = (bodyX - view.bodyX) / Math.max(dt, 0.001);
      const speed = Math.abs(moved) < 90 ? moved : 0; // abaikan loncatan saat baru dimuat
      view.bodyX = bodyX;
      const dir = brain.w.facing;
      const still = Math.abs(speed) < 1;
      const planting = grounded && !fast && Math.abs(view.face) > 0.97;
      const STRIDE = 10, SWING = 0.36;
      view.walk += (Math.abs(speed) * dt) / STRIDE;
      [8, 10, 12, 14].forEach((idx, i) => {
        const foot = view.feet[i];
        const home = bodyX + dir * pose[idx];
        if (!planting) {
          foot.x = home;
          foot.t = 1;
          if (fast && grounded) {
            const cycle = (view.gait + [0, 0.12, 0.48, 0.6][i]) % 1;
            const swing = Math.max(0, (cycle - duty) / (1 - duty));
            const x = cycle < duty ? amp - (2 * amp * cycle) / duty : -amp * Math.cos(swing * Math.PI);
            pose[idx] += x * view.run;
            pose[idx + 1] -= Math.sin(swing * Math.PI) * 4.6 * view.run;
          }
          return;
        }
        // Telapak diam di tanah; melangkah sesuai gilirannya, atau merapikan posisi saat berhenti
        const phase = (view.walk + [0, 0.5, 0.25, 0.75][i]) % 1;
        const others = view.feet.filter((o) => o.t < 1).length;
        const turn = !still && phase < SWING && foot.cycle !== Math.floor(view.walk + [0, 0.5, 0.25, 0.75][i]);
        const tidy = still && others === 0 && Math.abs(home - foot.x) > 0.8;
        const lagging = !still && Math.abs(home - foot.x) > STRIDE * 0.8;
        if (foot.t >= 1 && (turn || tidy || lagging)) {
          foot.from = foot.x;
          foot.t = 0;
          foot.cycle = Math.floor(view.walk + [0, 0.5, 0.25, 0.75][i]);
          foot.time = still ? 0.34 : Math.min(0.36, (STRIDE * SWING) / Math.abs(speed));
        }
        let lift = 0;
        if (foot.t < 1) {
          foot.t = Math.min(1, foot.t + dt / foot.time);
          const e = foot.t * foot.t * (3 - 2 * foot.t); // ayunan mengalir, tidak menyentak
          const land = home + speed * (STRIDE / Math.max(8, Math.abs(speed))) * 0.34;
          foot.x = foot.from + (land - foot.from) * e;
          lift = Math.sin(Math.pow(foot.t, 0.7) * Math.PI) * (still ? 1.1 : 2);
        }
        pose[idx] = (foot.x - bodyX) * dir;
        pose[idx + 1] = -lift;
        pose[i < 2 ? 1 : 4] -= lift * 0.2;
        pose[i < 2 ? 0 : 3] += lift * 0.12 * (i % 2 ? -1 : 1);
      });
      // Gerak halus saat diam: memindahkan berat badan dan melirik lalu menahan pandangan
      if (grounded && still && key !== 'sleep') {
        if (now > view.glanceAt) {
          view.glanceX = Math.random() * 2.4 - 1.2;
          view.glanceY = Math.random() * 1.6 - 0.8;
          view.glanceAt = now + 900 + Math.random() * 2600;
        }
        pose[0] += Math.sin(now / 1900) * 0.35;
        pose[3] += Math.sin(now / 2300 + 1) * 0.25;
        pose[4] += Math.sin(now / 420) * 0.18;
      } else view.glanceX = view.glanceY = 0;
      const soft = 1 - Math.exp(-dt * 5);
      view.headX += (view.glanceX - view.headX) * soft;
      view.headY += (view.glanceY - view.headY) * soft;
      pose[6] += view.headX;
      pose[7] += view.headY;
      if (fast) {
        const flex = Math.sin(view.gait * Math.PI * 2) * 1.4 * view.run;
        pose[0] += flex;
        pose[3] -= flex * 0.6;
      }
      const wave = Math.sin(view.gait * Math.PI * (fast ? 2 : 4));
      pose[1] -= wave * (fast ? 1.1 : 0.35) * view.run;
      pose[4] += wave * (fast ? 1.1 : -0.35) * view.run;
      pose[7] += Math.cos(view.gait * Math.PI * 4) * 0.5 * view.run;
      pose[6] += Math.sin(now / 1700) * 0.35;
      if (name === 'AIM' || (name === 'JUMP' && brain.sd.phase === 'crouch')) pose[0] += Math.sin(now / 38) * 0.8;

      // Saat berbalik, kaki melangkah bergantian dan badan sedikit merunduk
      if (grounded) {
        [9, 13].forEach((idx) => (pose[idx] -= Math.max(0, Math.sin(view.yaw * 4)) * 2 * turning));
        [11, 15].forEach((idx) => (pose[idx] -= Math.max(0, -Math.sin(view.yaw * 4)) * 2 * turning));
        [1, 4].forEach((idx) => (pose[idx] += turning * 0.8));
      }
      // Kelembaman: kepala tertinggal saat mulai bergerak dan maju saat berhenti
      const accel = (Math.abs(brain.w.vx) - view.speed) / Math.max(dt, 0.001);
      view.speed += (Math.abs(brain.w.vx) - view.speed) * (1 - Math.exp(-dt * 6));
      const drag = Math.max(-1.6, Math.min(1.6, accel * 0.012));
      pose[6] -= drag;
      pose[3] -= drag * 0.4;
      pose[7] += Math.abs(drag) * 0.6;

      // Kebiasaan saat duduk santai: menjilat kaki, menguap, menguleni, menggaruk, menoleh
      if (key !== 'sit' || name !== 'IDLE') {
        view.act = '';
        view.actNext = Math.max(view.actNext, now + 1500);
      } else if (!view.act && now > view.actNext) {
        const acts = ['groom', 'yawn', 'knead', 'scratch', 'look'];
        view.act = acts[Math.floor(Math.random() * acts.length)];
        view.actStart = now;
      }
      let actEyes = 1, actMouth = 0, actLook = 0;
      if (view.act) {
        const t = (now - view.actStart) / 3200;
        const k = Math.min(1, Math.sin(Math.min(1, t) * Math.PI) * 2); // masuk dan keluar halus
        const beat = Math.sin(now / 95);
        const move = (idx: number, to: number) => (pose[idx] += (to - pose[idx]) * k);
        if (view.act === 'groom') {
          move(12, 7.5);
          move(13, -12 + beat);
          move(6, 5);
          move(7, -15.5 + beat * 0.6);
          actEyes = 1 - k * 0.9;
          actMouth = k * Math.max(0, beat) * 0.6;
        } else if (view.act === 'yawn') {
          move(7, -20.5);
          move(1, -6.8);
          actEyes = 1 - k * 0.95;
          actMouth = k * 1.7;
        } else if (view.act === 'knead') {
          pose[13] -= Math.max(0, Math.sin(now / 210)) * 2.4 * k;
          pose[15] -= Math.max(0, -Math.sin(now / 210)) * 2.4 * k;
          pose[4] += Math.sin(now / 210) * 0.5 * k;
          actEyes = 1 - k * 0.7;
        } else if (view.act === 'scratch') {
          move(8, 1.5 + beat);
          move(9, -11 + Math.cos(now / 95) * 1.5);
          move(6, 1);
          move(7, -15.5 + beat * 0.3);
          actEyes = 1 - k * 0.8;
        } else {
          actLook = Math.sin(t * Math.PI * 3) * k;
          pose[6] += actLook * 2;
        }
        if (t >= 1) {
          view.act = '';
          view.actNext = now + 2500 + Math.random() * 5000;
        }
      }

      // Kupu-kupu terdekat diikuti mata dan kepala
      const headRect = source.getBoundingClientRect();
      let seeX = 0, seeY = 0, nearest = 260;
      scene.querySelectorAll('[data-pc-butterfly]').forEach((el) => {
        const fly = el.getBoundingClientRect();
        const dx = fly.left - (headRect.left + 22 * scale), dy = fly.top - (headRect.top + 16 * scale);
        const d = Math.hypot(dx, dy);
        if (d < nearest && fly.width > 0) {
          nearest = d;
          seeX = Math.max(-1, Math.min(1, dx / 90));
          seeY = Math.max(-1, Math.min(1, dy / 90));
        }
      });
      const follow = 1 - Math.exp(-dt * 7);
      view.lookX += ((key === 'sleep' ? 0 : seeX) - view.lookX) * follow;
      view.lookY += ((key === 'sleep' ? 0 : seeY) - view.lookY) * follow;
      pose[6] += view.lookX * view.face * 1.1;
      pose[7] += view.lookY * 0.9;

      const rootX = pose[0] - pose[2] * 0.7, rootY = pose[1] - 1;
      const curve = (t: number) => [
        (1 - t) ** 2 * rootX + 2 * (1 - t) * t * pose[16] + t * t * pose[18],
        (1 - t) ** 2 * rootY + 2 * (1 - t) * t * pose[17] + t * t * pose[19],
      ];
      const resting = key === 'sit' || key === 'lie' || key === 'sleep';
      if (now > view.flickAt) {
        view.flick = 1;
        view.flickAt = now + 1800 + Math.random() * 4000;
      }
      view.flick *= Math.exp(-dt * 2.6);
      const tailPoints = [rootX, rootY];
      let px = rootX, py = rootY;
      const steps = 3; // dihitung beberapa kali per bingkai agar stabil
      let base = 0;
      for (let i = 0; i < TAIL_SEGMENTS; i++) {
        const tip = (i + 1) / TAIL_SEGMENTS;
        const [x0, y0] = curve(i / TAIL_SEGMENTS), [x1, y1] = curve(tip);
        const shape = Math.atan2(y1 - y0, x1 - x0);
        const wave = Math.sin(now / (resting ? 700 : 330) - i * 0.3) * (resting ? 0.035 : 0.06) * (0.3 + tip);
        const wag = i === 0 ? Math.sin(now / (resting ? 1100 : 420)) * 0.25 : 0;
        const flick = Math.sin(now / 80 - i * 0.45) * view.flick * tip * tip * 0.22;
        const trail = Math.max(-0.025, Math.min(0.025, -speed * dir * 0.0012 + (air ? brain.w.vy * 0.0004 : 0))) * tip;
        const bend = i === 0 ? shape : view.tailAngle[i - 1] + Math.atan2(Math.sin(shape - base), Math.cos(shape - base));
        base = shape;
        const goal = bend + wave + wag + flick + trail;
        const stiff = 320 - tip * 190;
        for (let n = 0; n < steps; n++) {
          const diff = Math.atan2(Math.sin(goal - view.tailAngle[i]), Math.cos(goal - view.tailAngle[i]));
          view.tailVel[i] += ((diff * stiff - view.tailVel[i] * Math.sqrt(stiff) * 1.05) * dt) / steps;
          view.tailAngle[i] += (view.tailVel[i] * dt) / steps;
        }
        const len = Math.hypot(x1 - x0, y1 - y0);
        px += Math.cos(view.tailAngle[i]) * len;
        py = Math.min(-1.4, py + Math.sin(view.tailAngle[i]) * len);
        tailPoints.push(px, py);
      }

      view.blink -= dt;
      if (view.blink < -0.14) view.blink = 2 + Math.random() * 4;
      const eyes = key === 'sleep' || name === 'PET' ? 0.08 : view.blink < 0 ? 0.1 : 1;
      const breath = Math.sin(now / (key === 'sleep' ? 700 : 420)) * 0.025;

      const u = scale * 1.2;
      const boxBounds = box.getBoundingClientRect();
      const bounds = source.getBoundingClientRect();
      const ground = box.clientHeight - Math.round(box.clientHeight * 0.16);
      const tilt = air ? Math.max(-0.4, Math.min(0.4, brain.w.vy * 0.006)) : 0;
      cat3d.render(
        {
          pose,
          tail: tailPoints,
          walk: view.walk,
          speed,
          x: PAD + bounds.left - boxBounds.left + 22 * scale - view.face * 6 * u,
          ground,
          lift: Math.max(0, ground - (bounds.top - boxBounds.top + 34 * scale)),
          unit: u,
          yaw: view.yaw,
          tilt: tilt - (brain.pose.angle || 0),
          eyes: Math.min(eyes, actEyes),
          breath,
          mouth: name === 'MEOW' && brain.t < 0.7 ? 1 : actMouth,
          lookX: view.lookX + actLook * view.face,
          lookY: view.lookY,
          wide: key === 'crouch' || air || name === 'DRAG' ? 1 : 0.25,
          ear: Math.max(0, Math.sin(now / 900) - 0.93) * 14,
          time: now / 1000,
        },
        box.clientWidth + PAD * 2,
        box.clientHeight,
      );
    };

    let shadowFrame = 0;
    let isVisible = false;
    const followCat = () => {
      updateShadow();
      shadowFrame = requestAnimationFrame(followCat);
    };
    const startTimers = () => {
      if (!isVisible || document.hidden) return;
      cancelAnimationFrame(shadowFrame);
      shadowFrame = requestAnimationFrame(followCat);
    };
    const stopTimers = () => {
      cancelAnimationFrame(shadowFrame);
    };
    const observer = new IntersectionObserver(([entry]) => {
      isVisible = entry.isIntersecting;
      if (isVisible) startTimers();
      else stopTimers();
    });
    const handleVisibilityChange = () => {
      if (document.hidden) stopTimers();
      else startTimers();
    };
    observer.observe(scene);
    document.addEventListener('visibilitychange', handleVisibilityChange);

    return () => {
      observer.disconnect();
      document.removeEventListener('visibilitychange', handleVisibilityChange);
      stopTimers();
      catRef.current = null;
      cat3d.dispose();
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
      <style>{`
        .pc-cat-stage .pxcat-wrap.pxcat-in::after { display: none; }
        /* Sprite piksel disembunyikan, tetapi tetap bisa diklik dan diseret */
        .pc-cat-stage .pxcat-canvas { opacity: 0; }
      `}</style>
      {/* Kontras dan saturasi ringan sebagai pendekatan tone mapping filmik */}
      <div className="absolute inset-0" style={{ filter: 'contrast(1.06) saturate(1.06)' }}>
        <MeadowScene topColor={topColor} catRef={catRef} />
      </div>
      <div ref={boxRef} className="pc-cat-stage absolute inset-y-0 left-[10%] right-[7%] z-[2]">
        <canvas
          ref={shadowRef}
          aria-hidden="true"
          className="pointer-events-none absolute top-0 z-[4] h-full"
          style={{ left: -90, width: 'calc(100% + 180px)' }}
        />
      </div>
      {/* Color grading sore: sorotan hangat, bayangan kebiruan, dan vinyet.
          Tepi atas dan bawah dikecualikan agar tetap menyatu dengan section lain. */}
      {([
        ['soft-light', 'linear-gradient(225deg, rgba(255,170,70,0.75) 0%, rgba(255,190,120,0.2) 45%, rgba(20,80,120,0.65) 100%)'],
        ['multiply', 'radial-gradient(ellipse 95% 100% at 65% 55%, transparent 55%, rgba(110,70,90,0.35) 100%)'],
        ['screen', 'radial-gradient(circle at 74% 48%, rgba(255,190,110,0.22), transparent 38%)'],
      ] as const).map(([blend, background]) => (
        <div
          key={blend}
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 z-[6]"
          style={{
            background,
            mixBlendMode: blend,
            maskImage: 'linear-gradient(to bottom, transparent 4%, #000 38%, #000 88%, transparent 100%)',
            WebkitMaskImage: 'linear-gradient(to bottom, transparent 4%, #000 38%, #000 88%, transparent 100%)',
          }}
        />
      ))}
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
          height: 'clamp(12px, 1.6vw, 22px)',
          background:
            'linear-gradient(to bottom, transparent 0%, rgba(255, 255, 255, 0.18) 30%, rgba(255, 255, 255, 0.62) 65%, #ffffff 100%)',
        }}
      />
    </div>
  );
}