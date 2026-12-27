import React, { useEffect, useRef } from "react";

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
 *   kecil membelah permukaan air, ada bayangan ikan di bawah air dan jejak air.
 * - Lompatan berbentuk parabola, badan 3 segmen meliuk berantai, rotasi
 *   mengikuti arah lintasan, ada percikan, riak, dan tetesan air.
 *
 * Perahu nelayan melintas, dan transisi siang <-> malam (matahari terbenam,
 * langit senja, bulan terbit, lampu perahu menyala) mengikuti atribut
 * data-theme='night' pada .portfolio-app. Lama transisi: DAY_NIGHT_SECONDS.
 *
 * Burung camar, ikan, pohon, dan perahu digerakkan tiap frame lewat
 * satu jam bersama (useFishClock), bukan putaran CSS.
 */

const W = 2353;
const H = 1568;
const HORIZON = 940;

const NIGHT_STARS = [
  { x: '8%', y: '12%', size: 2, delay: 0.2 },
  { x: '15%', y: '31%', size: 3, delay: 1.1 },
  { x: '23%', y: '18%', size: 2, delay: 2.4 },
  { x: '31%', y: '39%', size: 2, delay: 0.8 },
  { x: '38%', y: '9%', size: 3, delay: 1.8 },
  { x: '46%', y: '27%', size: 2, delay: 3.2 },
  { x: '53%', y: '15%', size: 2, delay: 0.5 },
  { x: '61%', y: '38%', size: 3, delay: 2.7 },
  { x: '69%', y: '11%', size: 2, delay: 1.5 },
  { x: '77%', y: '28%', size: 2, delay: 3.7 },
  { x: '86%', y: '17%', size: 3, delay: 0.9 },
  { x: '93%', y: '39%', size: 2, delay: 2.1 },
  { x: '5%', y: '47%', size: 2, delay: 3.4 },
  { x: '19%', y: '54%', size: 2, delay: 1.7 },
  { x: '34%', y: '49%', size: 3, delay: 0.4 },
  { x: '49%', y: '57%', size: 2, delay: 2.9 },
  { x: '64%', y: '51%', size: 2, delay: 1.3 },
  { x: '80%', y: '56%', size: 3, delay: 3.5 },
  { x: '96%', y: '51%', size: 2, delay: 0.7 },
];

const cv = (o: Record<string, string | number>) =>
  o as unknown as React.CSSProperties;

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

// Ombak tak beraturan: gabungan 3 gelombang. Semua kelipatan panjang wl,
// jadi tetap bisa digeser terus tanpa sambungan
function waveLine(y: number, amp: number, wl: number, phase = 0): string {
  const step = wl / 24;
  let d = "";
  for (let x = -wl; x <= W + wl; x += step) {
    const a = (x / wl) * Math.PI * 2 + phase;
    const k = 0.65 * Math.sin(a) + 0.25 * Math.sin(2 * a + 1.7) + 0.1 * Math.sin(3 * a + 4);
    d += `${d ? " L" : "M"}${x.toFixed(1)} ${(y - amp * k).toFixed(1)}`;
  }
  return d;
}

// Satu lapisan laut: badan air + garis buih di puncaknya
const Sea: React.FC<{
  y: number;
  amp: number;
  wl: number;
  speed: number; // detik per satu panjang gelombang (negatif = arah balik)
  swell: number; // lama naik-turun
  color: string;
  opacity: number;
}> = ({ y, amp, wl, speed, swell, color, opacity }) => {
  const line = waveLine(y, amp, wl, y);
  // busa di puncak ombak, diulang tiap panjang gelombang supaya mulus
  const crestY = (x: number) => {
    const k = (x / wl) * Math.PI * 2 + y;
    return y - amp * (0.65 * Math.sin(k) + 0.25 * Math.sin(2 * k + 1.7) + 0.1 * Math.sin(3 * k + 4));
  };
  const offsets = [0, 1, 2].map((i) => ((i * 0.37 + (y % 100) / 100) % 1) * wl);
  const crests = offsets.map((offset, i) => {
    let d = "";
    for (let x = -wl + offset; x <= W + wl; x += wl) d += foamPatch(x, y, wl * (0.12 + i * 0.05), 9, Math.round(offset) + i * 31 + 7, crestY);
    return d;
  });
  return (
    <g className="bb-swell" style={{ animationDuration: `${swell}s`, animationDelay: `${-y % 7}s`, transformOrigin: `0px ${y}px` }}>
      <g
        className="bb-drift"
        style={cv({
          animationDuration: `${Math.abs(speed)}s`,
          animationDirection: speed < 0 ? "reverse" : "normal",
          "--wl": `${wl}px`,
        })}
      >
        <path d={`${line} V ${H} H ${-wl} Z`} fill={color} opacity={opacity} />
        <path d={line} fill="none" stroke="#ffffff" strokeWidth="1.6" opacity="0.22" />
        {crests.map((d, i) => (
          <path key={i} className="bb-crest" d={d} fill="#ffffff" style={{ animationDuration: `${4.3 + i * 1.7}s`, animationDelay: `${-i * 2.1 - (y % 5)}s` }} />
        ))}
      </g>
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
  [112, 78], [66, 70], // dua yang paling belakang: pelepah kering
  [-100, 92], [-62, 108], [-140, 112], [-28, 124], [-170, 118], [6, 116], [172, 108], [38, 98], [142, 96],
];

// kekuatan angin, kira-kira -1 sampai 1
function windAt(t: number, phase: number) {
  const gust = 0.65 + 0.35 * Math.sin(t * 0.23 + phase * 0.6);
  return gust * (0.6 * Math.sin(t * 0.8 + phase) + 0.28 * Math.sin(t * 1.7 + phase * 1.7) + 0.12 * Math.sin(t * 3.3 + phase));
}

function trunkShape(t: number, phase: number, height: number, lean: number) {
  const bend = (windAt(t, phase) + 0.25) * height * 0.045;
  const tipX = lean + bend;
  const tipY = -height + Math.abs(bend) * 0.12;
  const cx = lean * 0.15 + bend * 0.2;
  const cy = -height * 0.55;
  return {
    tipX,
    tipY,
    body: `M-8 0 Q ${cx - 6} ${cy} ${tipX - 3.5} ${tipY} L ${tipX + 3.5} ${tipY} Q ${cx + 8} ${cy} 8 0 Z`,
    // garis ruas batang
    rings: Array.from({ length: 9 }, (_, i) => {
      const u = (i + 1) / 10;
      const x = 2 * (1 - u) * u * cx + u * u * tipX;
      const y = 2 * (1 - u) * u * cy + u * u * tipY;
      const half = 7 - 3.5 * u;
      return `M${(x - half).toFixed(1)} ${y.toFixed(1)} q ${half} 4 ${half * 2} 0`;
    }).join(" "),
  };
}

// Satu pelepah: tulang daun melengkung + anak daun di kedua sisinya
function frondShape(t: number, phase: number, index: number, angle: number, length: number) {
  const a = (angle * Math.PI) / 180;
  const wind = windAt(t - 0.3 - index * 0.04, phase); // tertinggal dari batang
  const flutter = Math.sin(t * (2.1 + (index % 4) * 0.35) + index * 2.3 + phase) * (0.5 + Math.abs(wind));
  const push = wind * 18 + 6;

  const x1 = Math.cos(a) * length * 0.5 + push * 0.3;
  const y1 = Math.sin(a) * length * 0.55 - 30;
  const x2 = Math.cos(a) * length + push + flutter * 2;
  const y2 = Math.sin(a) * length * 0.5 + 32 + flutter * 6 - wind * 5;

  let leaves = "";
  for (let k = 1; k <= 12; k++) {
    const u = k / 13;
    const x = 2 * (1 - u) * u * x1 + u * u * x2;
    const y = 2 * (1 - u) * u * y1 + u * u * y2;
    const heading = Math.atan2(2 * (1 - u) * y1 + 2 * u * (y2 - y1), 2 * (1 - u) * x1 + 2 * u * (x2 - x1));
    const size = 8 + 30 * Math.sin(Math.PI * u);
    for (const side of [-1, 1]) {
      const spread = heading + side * 0.95 + Math.sin(t * 4.2 + k * 0.9 + index + side) * 0.07 * (1 + Math.abs(wind));
      const tx = x + Math.cos(spread) * size + wind * 5;
      const ty = y + Math.sin(spread) * size + size * 0.38; // daun menjuntai
      const bx = x + Math.cos(heading) * 7;
      const by = y + Math.sin(heading) * 7;
      leaves += `M${x.toFixed(1)} ${y.toFixed(1)}L${tx.toFixed(1)} ${ty.toFixed(1)}L${bx.toFixed(1)} ${by.toFixed(1)}Z`;
    }
  }
  return { rib: `M0 0 Q ${x1.toFixed(1)} ${y1.toFixed(1)} ${x2.toFixed(1)} ${y2.toFixed(1)}`, leaves };
}

const Palm: React.FC<{
  x: number;
  y: number;
  height: number;
  lean: number;
  scale?: number;
  delay?: number;
  trunk?: string;
}> = ({ x, y, height, lean, scale = 1, delay = 0, trunk = "#8a5a35" }) => {
  const phase = delay - x * 0.002;
  const body = useRef<SVGPathElement>(null);
  const rings = useRef<SVGPathElement>(null);
  const crown = useRef<SVGGElement>(null);

  useTicker((t) => {
    const shape = trunkShape(t, phase, height, lean);
    set(body.current, "d", shape.body);
    set(rings.current, "d", shape.rings);
    if (!crown.current) return;
    set(crown.current, "transform", `translate(${shape.tipX} ${shape.tipY})`);
    FRONDS.forEach(([angle, length], i) => {
      const frond = frondShape(t, phase, i, angle, length);
      const group = crown.current!.children[i];
      set(group.children[0], "d", frond.leaves);
      set(group.children[1], "d", frond.rib);
    });
  });

  // gambar awal (juga dipakai saat "reduce motion")
  const start = trunkShape(0, phase, height, lean);

  return (
    <g transform={`translate(${x} ${y}) scale(${scale})`}>
      <path ref={body} d={start.body} fill={trunk} />
      <path ref={rings} d={start.rings} fill="none" stroke="#5f3b20" strokeWidth="1.6" opacity="0.55" />
      <g ref={crown} transform={`translate(${start.tipX} ${start.tipY})`}>
        {FRONDS.map(([angle, length], i) => {
          const frond = frondShape(0, phase, i, angle, length);
          return (
            <g key={angle}>
              <path d={frond.leaves} fill={i < 2 ? "#a5813f" : ["#2f7d24", "#4aa634", "#66bd3c"][i % 3]} />
              <path d={frond.rib} fill="none" stroke={i < 2 ? "#7a5a28" : "#2d6e1c"} strokeWidth="2.4" strokeLinecap="round" />
            </g>
          );
        })}
        {/* buah kelapa */}
        <g fill="#8b6b2e">
          <circle cx="-9" cy="8" r="8" />
          <circle cx="8" cy="10" r="8.5" />
          <circle cx="0" cy="14" r="7.5" fill="#a5843c" />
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

const Rock: React.FC<{
  x: number; // tengah dasar batu
  y: number;
  w: number;
  h: number;
  seed: number;
  moss?: boolean;
  foam?: boolean;
}> = ({ x, y, w, h, seed, moss, foam }) => {
  const rnd = rockRandom(seed);
  const jitter = (v: number) => v * (0.88 + rnd() * 0.24);

  // garis luar: setengah lingkaran atas yang tidak rata, dasar agak datar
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
      <clipPath id={id}>
        <path d={d} />
      </clipPath>
      <path d={d} fill="url(#bb-rockg)" />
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
        {/* bagian bawah basah */}
        <path d={`M ${-w} ${-h * 0.16} q ${w / 4} -8 ${w / 2} 0 t ${w / 2} 0 t ${w / 2} 0 t ${w / 2} 0 V ${h} H ${-w}Z`} fill="#241f2b" opacity="0.32" />
        {moss &&
          Array.from({ length: 16 }, (_, i) => (
            <ellipse
              key={i}
              cx={(rnd() - 0.6) * w * 0.7}
              cy={-h * (0.72 + rnd() * 0.3)}
              rx={w * (0.025 + rnd() * 0.045)}
              ry={h * (0.025 + rnd() * 0.04)}
              fill={i % 2 ? "#5c7f34" : "#7a9a45"}
              opacity="0.8"
            />
          ))}
      </g>
      {foam && (
        <g>
          {[0, 1].map((i) => (
            <path
              key={i}
              className="bb-rockfoam"
              d={foamPatch((i ? 0.12 : -0.1) * w, h * (i ? 0.16 : 0.08), w * (i ? 0.85 : 1.05), 14, seed + i * 13 + 1)}
              fill="#ffffff"
              style={{ animationDuration: `${4.6 + i * 1.9}s`, animationDelay: `${-(seed % 5) - i * 2.3}s` }}
            />
          ))}
        </g>
      )}
    </g>
  );
};

const Grass: React.FC<{ x: number; y: number; s?: number }> = ({
  x,
  y,
  s = 1,
}) => (
  <g transform={`translate(${x} ${y}) scale(${s})`}>
    {[-28, -8, 14, 34].map((a, i) => (
      <g key={a} transform={`rotate(${a})`}>
        <g className="bb-frond" style={{ animationDelay: `${i * 0.4}s` }}>
          <path
            d="M0 0 Q -6 -26 2 -52 Q 10 -26 0 0 Z"
            fill={i % 2 ? "#4aa634" : "#74c346"}
          />
        </g>
      </g>
    ))}
  </g>
);

/* ============================================================
   PULAU PASIR DI TENGAH LAUT
   Air dangkal di sekelilingnya, pasir berbutir, tepi basah,
   buih yang bergerak, dan semak di pangkal pohon.
   ============================================================ */
const ISLAND_RIGHT = `M1190 1034 C 1300 1022 1440 1020 1560 1004 C 1690 984 1800 1000 1940 996 C 2060 992 2130 952 2230 928 C 2290 913 2330 912 ${W + 20} 910 L ${W + 20} 1036 C 2180 1052 1980 1038 1780 1048 C 1580 1058 1370 1046 1190 1034 Z`;
const ISLAND_LEFT = `M-20 1050 C 80 1054 150 1086 250 1092 C 350 1098 430 1092 510 1118 C 580 1136 660 1134 715 1148 C 600 1166 460 1158 340 1166 C 220 1174 90 1160 -20 1166 Z`;

const Island: React.FC<{ id: string; d: string; ripples: number[][] }> = ({ id, d, ripples }) => (
  <g>
    {/* air dangkal */}
    <path d={d} fill="none" stroke="#a5f4ee" strokeWidth="46" opacity="0.28" strokeLinejoin="round" />
    <path d={d} fill="none" stroke="#d8fbf2" strokeWidth="22" opacity="0.45" strokeLinejoin="round" />
    <clipPath id={id}>
      <path d={d} />
    </clipPath>
    <path d={d} fill="url(#bb-sand)" />
    <path d={d} fill="url(#bb-grain)" opacity="0.8" />
    <g clipPath={`url(#${id})`} fill="none">
      {/* tepi basah */}
      <path d={d} stroke="#b07f4a" strokeWidth="24" opacity="0.38" />
      {/* lekuk gundukan pasir */}
      {ripples.map(([x, y, len], i) => (
        <g key={i} strokeLinecap="round">
          <path d={`M${x} ${y} q ${len / 2} -12 ${len} 0`} stroke="#c58f52" strokeWidth="3" opacity="0.45" />
          <path d={`M${x + 8} ${y - 4} q ${len / 2} -12 ${len - 16} 0`} stroke="#fff2d4" strokeWidth="3" opacity="0.75" />
        </g>
      ))}
    </g>
    {/* buih di garis air */}
    <path d={d} fill="none" stroke="#ffffff" strokeWidth="2.5" opacity="0.55" />
    {[["0.1 7 0.1 12 0.1 36", 4.5], ["0.1 19 0.1 5 0.1 52", 6], ["0.1 4 0.1 27", 3]].map(([dash, size], i) => (
      <path key={i} className="bb-shorefoam" d={d} fill="none" stroke="#ffffff" strokeWidth={size} strokeLinecap="round" strokeDasharray={dash} style={{ animationDuration: `${5 + i * 2.2}s`, animationDelay: `${-i * 1.7}s` }} />
    ))}
  </g>
);

// Semak pantai: helai daun dengan arah dan warna beragam
const Bush: React.FC<{ x: number; y: number; s?: number; seed: number }> = ({ x, y, s = 1, seed }) => {
  const rnd = rockRandom(seed);
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`}>
      <ellipse cx="6" cy="4" rx="52" ry="8" fill="#6b4a25" opacity="0.28" />
      {Array.from({ length: 22 }, (_, i) => {
        const a = -170 + rnd() * 160;
        const len = 24 + rnd() * 34;
        return (
          <g key={i} transform={`translate(${(rnd() - 0.5) * 50} 0) rotate(${a})`}>
            <g className="bb-frond" style={{ animationDelay: `${-rnd() * 5}s` }}>
              <path d={`M0 0 Q ${len * 0.5} ${-len * 0.22} ${len} 0 Q ${len * 0.5} ${len * 0.14} 0 0Z`} fill={["#2f6f28", "#458f31", "#63ab3c", "#7fbb47"][i % 4]} />
            </g>
          </g>
        );
      })}
    </g>
  );
};

/* ============================================================
   BENTUK IKAN
   Badan digambar dari "tulang belakang" yang bergelombang, jadi
   meliuk mulus dari kepala ke ekor tanpa sambungan.
   ============================================================ */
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

  return [tail, dorsal, anal, bill, body, top, belly, shine, gill, eye(f.girth * 0.19), eye(f.girth * 0.11), pectoral];
}

const fishStyles = (kind: FishKind): React.SVGProps<SVGPathElement>[] => {
  const { fin } = FISH[kind];
  const skin = `url(#bb-fish-${kind})`;
  return [
    { fill: fin }, { fill: fin }, { fill: fin }, { fill: "#173f86" },
    { fill: skin },
    { fill: "#0b2450", opacity: 0.35 },
    { fill: "#ffffff", opacity: 0.45 },
    { fill: "none", stroke: "#ffffff", strokeWidth: 1.6, strokeOpacity: 0.55, strokeLinecap: "round" },
    { fill: "none", stroke: "#10294a", strokeWidth: 1.2, strokeOpacity: 0.45 },
    { fill: "#f6fbff" }, { fill: "#0b1b36" },
    { fill: fin, opacity: kind === "flying" ? 0.7 : 0.95 },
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

// Jalankan jam hanya saat latar terlihat di layar
function useFishClock(ref: React.RefObject<HTMLDivElement | null>) {
  useEffect(() => {
    const el = ref.current;
    if (!el || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    let frame = 0;
    const loop = (now: number) => {
      tickers.forEach((tick) => tick(now / 1000));
      frame = requestAnimationFrame(loop);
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
      <ellipse fill="none" stroke="#ffffff" strokeWidth="3" />
      <ellipse fill="none" stroke="#ffffff" strokeWidth="2" />
      <path d="M-16 0 Q-14 -12 -8 -3 Q-6 -24 0 -4 Q6 -24 8 -3 Q14 -12 16 0 Z" fill="#ffffff" />
      {DROPS.map(([, , r], i) => (
        <circle key={i} r={r * s} fill="#ffffff" />
      ))}
    </g>
  </g>
));

const Fish: React.FC<{
  kind: FishKind;
  x: number; // titik keluar dari air
  y: number; // garis permukaan air
  s: number; // ukuran
  dx: number; // jarak lompat (negatif = ke kiri)
  h: number; // tinggi lompatan
  slot: number; // detik ke berapa dalam siklus ia melompat
  air?: number; // lama di udara (detik)
  beat?: number; // kibasan ekor per detik
}> = ({ kind, x, y, s, dx, h, slot, air = 1.6, beat = 3.2 }) => {
  const dir = dx >= 0 ? 1 : -1;
  const sink = 40 * s;
  const rise = h + sink;
  // bagian lintasan saat ikan menembus permukaan air
  const exit = (1 - Math.sqrt(1 - sink / rise)) / 2;

  const body = useRef<SVGGElement>(null);
  const splashOut = useRef<SVGGElement>(null);
  const splashIn = useRef<SVGGElement>(null);

  useTicker((t) => {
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
    <g transform={`translate(${x} ${y})`}>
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

// Ikan berenang: sirip punggung membelah air + bayangan di bawahnya
const Swimmer: React.FC<{
  x: number;
  y: number;
  s: number;
  dx: number; // jarak renang (negatif = ke kiri)
  dur: number; // lama satu perjalanan (detik)
  offset: number; // posisi awal (0 - 1)
}> = ({ x, y, s, dx, dur, offset }) => {
  const dir = dx >= 0 ? 1 : -1;
  const root = useRef<SVGGElement>(null);
  const shadow = useRef<SVGPathElement>(null);
  const tail = useRef<SVGPathElement>(null);

  useTicker((t) => {
    const u = mod(t / dur + offset, 1);
    // melesat lalu meluncur (tidak pernah mundur)
    const eased = u + 0.022 * Math.sin(TAU * u * 6);
    const sway = 14 * Math.sin(TAU * u * 2.5) + 5 * Math.sin(TAU * u * 6.5);
    const swaySlope = 14 * TAU * 2.5 * Math.cos(TAU * u * 2.5) + 5 * TAU * 6.5 * Math.cos(TAU * u * 6.5);
    const heading = (Math.atan2(swaySlope, Math.abs(dx)) * 180) / Math.PI;
    const phase = eased * TAU * dur * 1.3; // kibasan mengikuti kecepatan

    set(root.current, "opacity", Math.min(1, u * 8, (1 - u) * 8));
    set(root.current, "transform", `translate(${dx * eased} ${sway}) scale(${dir * s} ${s}) rotate(${heading})`);
    const paths = fishPaths("tuna", phase, 1, 0);
    set(shadow.current, "d", paths[4]);
    set(tail.current, "d", paths[0]);
  });

  return (
    <g transform={`translate(${x} ${y})`}>
      <g ref={root} opacity="0">
        <g transform="translate(2 9) scale(0.75 0.55)" fill="#0b5f86" opacity="0.32">
          <path ref={shadow} d={fishPaths("tuna", 0, 0, 0)[4]} />
          <path ref={tail} d={fishPaths("tuna", 0, 0, 0)[0]} />
        </g>
        {/* jejak air di belakang sirip */}
        <path d="M-2 2 Q -22 0 -52 3" stroke="#ffffff" strokeOpacity="0.5" strokeWidth="1.6" fill="none" strokeLinecap="round" />
        <path d="M0 4 Q -14 5 -34 7" stroke="#ffffff" strokeOpacity="0.28" strokeWidth="1.2" fill="none" strokeLinecap="round" />
        {/* sirip punggung */}
        <path d="M0 2.5 C1.5 -1 4 -5 8 -7.5 C8.4 -4 9.5 -1 12 2.5 Z" fill="#2f6f93" fillOpacity="0.92" />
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
};

const BIRDS: BirdSpec[] = [
  // rombongan jauh, terbang longgar bersama
  { top: 470, size: 13, duration: 95, offset: 0.52, beat: 2.3, seed: 1 },
  { top: 494, size: 11, duration: 95, offset: 0.5, beat: 2.5, seed: 2 },
  { top: 452, size: 10, duration: 95, offset: 0.488, beat: 2.4, seed: 3 },
  { top: 520, size: 12, duration: 95, offset: 0.476, beat: 2.2, seed: 4 },
  { top: 482, size: 9, duration: 95, offset: 0.462, beat: 2.6, seed: 5 },
  // sepasang di jarak sedang, ke arah sebaliknya
  { top: 650, size: 28, duration: 58, offset: 0.62, dir: -1, beat: 1.7, seed: 6 },
  { top: 692, size: 24, duration: 58, offset: 0.585, dir: -1, beat: 1.8, seed: 7 },
  // satu yang dekat
  { top: 610, size: 46, duration: 44, offset: 0.18, beat: 1.35, seed: 8 },
];

function birdShape(t: number, b: BirdSpec) {
  const dir = b.dir ?? 1;
  const k = t + b.seed * 7.3;
  // 0 = melayang, 1 = mengepak (berganti dengan halus)
  const raw = Math.min(1, Math.max(0, Math.sin(k * 0.62) * 1.8 + 0.6));
  const power = raw * raw * (3 - 2 * raw);
  const phase = k * TAU * (b.beat ?? 2);
  const inner = 0.14 + power * 0.7 * Math.sin(phase); // sudut pangkal (radian, + = naik)
  const outer = -0.1 + inner * 0.6 + power * 0.55 * Math.sin(phase - 1.15); // ujung menyusul

  const u = mod(t / b.duration + b.offset, 1);
  const x = (dir === 1 ? -200 + (W + 400) * u : W + 200 - (W + 400) * u) + 16 * Math.sin(k * 0.4);
  const y = b.top + 18 * Math.sin(k * 0.33) + 7 * Math.sin(k * 0.87) - power * Math.sin(phase) * b.size * 0.09;
  const tilt = (18 * 0.33 * Math.cos(k * 0.33) + 7 * 0.87 * Math.cos(k * 0.87)) * 0.9;

  // span: sayap dekat lebih panjang daripada sayap jauh (sudut pandang serong)
  const wing = (span: number, side: number) => {
    const ex = side * span * 0.46 * Math.cos(inner);
    const ey = -span * 0.5 * Math.sin(inner);
    const tx = ex + side * span * 0.56 * Math.cos(outer) - span * 0.16;
    const ty = ey - span * 0.6 * Math.sin(outer);
    return {
      whole: `M0.1 -0.02 Q ${ex * 0.7} ${ey - 0.17} ${ex} ${ey - 0.08} Q ${(ex + tx) / 2 + 0.05} ${(ey + ty) / 2 - 0.1} ${tx} ${ty} Q ${(ex + tx) / 2 - 0.1} ${(ey + ty) / 2 + 0.07} ${ex - 0.14} ${ey + 0.07} Q ${ex * 0.4 - 0.12} ${ey * 0.4 + 0.1} -0.14 0.02 Z`,
      tip: `M${tx} ${ty} L ${tx + (ex - tx) * 0.34} ${ty + (ey - ty) * 0.34 - 0.06} L ${tx + (ex - 0.1 - tx) * 0.3} ${ty + (ey + 0.05 - ty) * 0.3 + 0.03} Z`,
    };
  };

  return { move: `translate(${x} ${y}) rotate(${tilt * dir}) scale(${dir * b.size} ${b.size})`, far: wing(0.78, 1), near: wing(1, -1) };
}

const Bird: React.FC<BirdSpec> = (spec) => {
  const root = useRef<SVGGElement>(null);
  const farWing = useRef<SVGPathElement>(null);
  const farTip = useRef<SVGPathElement>(null);
  const nearWing = useRef<SVGPathElement>(null);
  const nearTip = useRef<SVGPathElement>(null);

  useTicker((t) => {
    const b = birdShape(t, spec);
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
      {/* badan, ekor, kepala, paruh */}
      <path d="M-0.3 0 L-0.5 -0.07 L-0.47 0.08 Z" fill="#e9eef4" />
      <path d="M-0.34 0 C-0.18 -0.13 0.14 -0.12 0.27 -0.06 C0.36 -0.08 0.42 -0.03 0.4 0.02 C0.24 0.13 -0.14 0.12 -0.34 0 Z" fill="#ffffff" />
      <path d="M0.39 -0.02 L0.5 0.01 L0.39 0.035 Z" fill="#f2a43a" />
      <circle cx="0.34" cy="-0.025" r="0.018" fill="#1d2430" />
      <path ref={nearWing} d={s.near.whole} fill="#f4f7fa" stroke="#aab7c6" strokeWidth="0.018" />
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
};

// Makin bawah (y besar) = makin dekat = makin besar dan lebih cepat di layar
const BOATS: BoatSpec[] = [
  { y: 1094, s: 0.38, dir: -1, duration: 150, offset: 0.34, sail: "#d9cdb4" },
  { y: 1262, s: 1.15, dir: 1, duration: 78, offset: 0.3, sail: "#e8743b" },
];

function boatMotion(t: number, b: BoatSpec) {
  const u = mod(t / b.duration + b.offset, 1);
  const from = b.dir === 1 ? -300 : W + 300;
  const to = b.dir === 1 ? W + 300 : -300;
  const k = t + b.y * 0.01; // tiap perahu beda fase
  return {
    x: from + (to - from) * u + 14 * Math.sin(k * 0.47) * b.s, // melaju tersendat halus
    heave: 5 * Math.sin(k * 1.13) + 2.4 * Math.sin(k * 1.91 + 1) + 1.2 * Math.sin(k * 3.1),
    pitch: 1.7 * Math.sin(k * 1.13 - 1.2) + 0.7 * Math.sin(k * 2.3),
    wind: 0.55 * Math.sin(k * 0.6) + 0.3 * Math.sin(k * 1.4 + 2) + 0.15 * Math.sin(k * 3.7),
    k,
  };
}

const sailPath = (wind: number) =>
  `M2 -168 C ${44 + wind * 16} -142 ${84 + wind * 20} -96 ${90 + wind * 7} -34 C ${62 + wind * 14} ${-46 - wind * 5} ${32 + wind * 8} -40 2 -38 Z`;

const seamPath = (wind: number) =>
  [
    [-136, 34, 0.55],
    [-104, 56, 0.8],
    [-72, 74, 0.95],
  ]
    .map(([y, x, f]) => `M2 ${y} Q ${x * 0.55 + wind * 16 * f} ${y + 2} ${x + wind * 15 * f} ${y + 14}`)
    .join(" ");

// ujung joran dan tali pancing
const rodShape = (k: number) => {
  const tug = Math.pow(Math.max(0, Math.sin(k * 0.55)), 12) * 14; // sesekali ditarik ikan
  const tx = -128, ty = -82 + tug + Math.sin(k * 1.6) * 2;
  return {
    rod: `M-46 -36 Q -90 ${-70 + tug * 0.2} ${tx} ${ty}`,
    line: `M${tx} ${ty} Q ${-146 + Math.sin(k * 1.3) * 5} -34 ${-150 + Math.sin(k * 0.9) * 7} 14`,
  };
};

const Boat: React.FC<BoatSpec & { part: "body" | "light" }> = ({ part, ...spec }) => {
  const root = useRef<SVGGElement>(null);
  const hull = useRef<SVGGElement>(null);
  const sail = useRef<SVGPathElement>(null);
  const seams = useRef<SVGPathElement>(null);
  const flag = useRef<SVGPathElement>(null);
  const rod = useRef<SVGPathElement>(null);
  const line = useRef<SVGPathElement>(null);
  const wake = useRef<SVGGElement>(null);
  const mirror = useRef<SVGGElement>(null);

  const place = (x: number) => `translate(${x} ${spec.y}) scale(${spec.dir * spec.s} ${spec.s})`;

  useTicker((t) => {
    const m = boatMotion(t, spec);
    set(root.current, "transform", place(m.x));
    set(hull.current, "transform", `translate(0 ${m.heave}) rotate(${m.pitch} 0 10)`);
    set(sail.current, "d", sailPath(m.wind));
    set(seams.current, "d", seamPath(m.wind));
    const f = Math.sin(m.k * 7) * 4;
    set(flag.current, "d", `M-4 -184 Q 10 ${-184 + f} 28 ${-178 - f * 0.5} Q 10 ${-172 + f} -4 -172 Z`);
    const r = rodShape(m.k);
    set(rod.current, "d", r.rod);
    set(line.current, "d", r.line);
    Array.from(wake.current?.children ?? []).forEach((p, i) => set(p, "stroke-dashoffset", -t * (38 + i * 9)));
    set(mirror.current, "transform", `translate(${Math.sin(m.k * 1.7) * 4} 0) scale(1 ${0.34 + 0.02 * Math.sin(m.k * 2.2)})`);
  });

  const start = boatMotion(0, spec);
  const firstRod = rodShape(start.k);

  return (
    <g ref={root} transform={place(start.x)}>
      {part === "body" && (
        <>
          {/* bayangan & pantulan di air */}
          <ellipse cx="0" cy="24" rx="132" ry="11" fill="#08536f" opacity="0.28" />
          <g transform="translate(0 30)">
            <g ref={mirror} transform="scale(1 0.34)" opacity="0.22">
              <path d={sailPath(0)} transform="scale(1 -1)" fill={spec.sail} />
              <path d="M-100 6 Q 0 70 110 0 L 70 -6 L -70 -6 Z" fill="#173f5f" />
            </g>
          </g>
          {/* jejak buih berbentuk V */}
          <g ref={wake} stroke="#ffffff" strokeLinecap="round" fill="none">
            <path d="M-92 14 Q -170 8 -290 2" strokeWidth="5" strokeDasharray="0.1 9 0.1 14 7 16" opacity="0.85" />
            <path d="M-84 24 Q -170 34 -270 44" strokeWidth="4" strokeDasharray="0.1 12 0.1 22" opacity="0.7" />
            <path d="M-96 19 L -220 21" strokeWidth="8" strokeDasharray="0.1 11 0.1 7 0.1 19" opacity="0.55" />
          </g>
          {/* cadik sisi jauh */}
          <path d="M-58 -4 Q -50 -24 -40 6 M52 -4 Q 62 -24 72 4" stroke="#6b4626" strokeWidth="3" fill="none" />
          <path d="M-88 6 Q 0 12 96 2" stroke="#8d6538" strokeWidth="4" fill="none" strokeLinecap="round" />
        </>
      )}

      <g ref={hull}>
        {part === "body" ? (
          <>
            {/* tiang, tali temali, layar */}
            <path d="M-3 -6 L-3 -184" stroke="#6b4626" strokeWidth="5" strokeLinecap="round" />
            <path d="M-3 -180 L-100 -18 M-3 -180 L112 -34" stroke="#3b2c22" strokeWidth="1" opacity="0.6" fill="none" />
            <path ref={sail} d={sailPath(0)} fill={spec.sail} />
            <path d={sailPath(0)} fill="url(#bb-sailshade)" />
            <path ref={seams} d={seamPath(0)} stroke="#5a3418" strokeWidth="1.6" opacity="0.4" fill="none" />
            <path d="M-3 -38 L92 -34" stroke="#6b4626" strokeWidth="4" strokeLinecap="round" />
            <path ref={flag} d="M-4 -184 Q 10 -184 28 -178 Q 10 -172 -4 -172 Z" fill="#d62828" />

            {/* nelayan duduk, bercaping */}
            <path d="M-66 -8 Q -62 -22 -46 -18 L -28 -14 L -30 -6 Z" fill="#2b2d42" />
            <path d="M-66 -10 Q -68 -40 -54 -48 Q -42 -48 -42 -34 L -44 -12 Z" fill="#2f6690" />
            <path d="M-54 -38 Q -48 -30 -40 -34" stroke="#2f6690" strokeWidth="7" strokeLinecap="round" fill="none" />
            <circle cx="-42" cy="-35" r="3.6" fill="#b9784a" />
            <circle cx="-51" cy="-55" r="7.5" fill="#b9784a" />
            <path d="M-72 -56 Q -52 -74 -30 -56 Q -51 -52 -72 -56 Z" fill="#c9973f" />
            <path d="M-64 -60 L-52 -68 M-40 -60 L-52 -68 M-52 -54 L-52 -68" stroke="#8a6426" strokeWidth="1" />
            <path ref={rod} d={firstRod.rod} stroke="#4a3220" strokeWidth="2.4" fill="none" strokeLinecap="round" />
            <path ref={line} d={firstRod.line} stroke="#ffffff" strokeWidth="1" fill="none" opacity="0.85" />

            {/* jaring, keranjang ikan, pelampung */}
            <path d="M20 -8 Q 22 -26 36 -24 Q 50 -26 50 -8 Z" fill="#a9743c" />
            <path d="M24 -18 H 47 M23 -12 H 49 M30 -23 V -8 M40 -23 V -8" stroke="#6b4626" strokeWidth="1.2" />
            <path d="M54 -8 q 12 -16 30 -4 l -2 6 Z" fill="#4f7d72" />
            <path d="M58 -10 l 16 -6 M64 -8 l 14 -5 M62 -15 l 12 8" stroke="#b7d3c4" strokeWidth="0.8" />
            <circle cx="72" cy="-13" r="4" fill="#f4a261" />

            {/* lambung kayu */}
            <path d="M-112 -30 Q -92 -8 -62 -8 L 66 -8 Q 98 -12 130 -46 Q 118 4 80 20 L -66 20 Q -96 12 -112 -30 Z" fill="#f1ece0" />
            <path d="M-98 -2 Q 0 8 108 -10 Q 96 14 80 20 L -66 20 Q -86 16 -98 -2 Z" fill="#1f5f99" />
            <path d="M-84 12 Q 0 18 92 9 Q 86 18 80 20 L -66 20 Q -76 18 -84 12 Z" fill="#7a2e22" />
            <path d="M-106 -20 Q -80 -2 0 -1 Q 80 -1 123 -32" stroke="#d62828" strokeWidth="5" fill="none" />
            <path d="M-102 -10 Q -60 4 20 3 Q 80 2 114 -18" stroke="#f4b942" strokeWidth="2" fill="none" />
            {/* sambungan papan dan bibir perahu */}
            <path d="M-90 4 Q 0 12 100 0 M-56 -8 L-52 19 M-12 -8 L-12 20 M34 -8 L32 20 M76 -10 L68 19" stroke="#1d2b36" strokeWidth="0.9" opacity="0.3" fill="none" />
            <path d="M-112 -30 Q -92 -8 -62 -8 L 66 -8 Q 98 -12 130 -46" stroke="#8a5a32" strokeWidth="4" fill="none" strokeLinecap="round" />
            {/* mata perahu khas jukung */}
            <circle cx="96" cy="-12" r="5" fill="#ffffff" />
            <circle cx="97.5" cy="-12" r="2.4" fill="#14202b" />

            {/* cadik sisi dekat (bambu) */}
            <path d="M-52 2 Q -68 -16 -74 30 M46 2 Q 66 -18 76 29" stroke="#7a5230" strokeWidth="4.5" fill="none" strokeLinecap="round" />
            <path d="M-116 30 Q 0 40 120 24" stroke="#c49a5c" strokeWidth="7" fill="none" strokeLinecap="round" />
            <path d="M-74 26 v 10 M-20 30 v 10 M34 30 v 9 M76 26 v 10" stroke="#8a6436" strokeWidth="2" />
            {/* air menutup dasar perahu dan cadik */}
            <path d="M-124 34 Q -96 26 -70 34 T -16 36 T 38 34 T 92 32 T 128 26" stroke="#ffffff" strokeWidth="3" fill="none" strokeLinecap="round" strokeDasharray="22 9 8 12" opacity="0.85" />
          </>
        ) : (
          <g className="bb-lamp">
            <circle cx="104" cy="-44" r="54" fill="url(#bb-lampglow)" />
            <path d="M104 -54 v 6" stroke="#3b2c22" strokeWidth="2" />
            <circle cx="104" cy="-43" r="5.5" fill="#fff3b0" />
            <path d="M80 34 h 48 M88 44 h 34 M95 54 h 20" stroke="#ffd166" strokeWidth="3" strokeLinecap="round" opacity="0.7" />
          </g>
        )}
      </g>
    </g>
  );
};

/* ============================================================
   BUIH OMBAK
   Buih dibentuk dari gelembung-gelembung kecil, bukan garis putus.
   Tiap ombak naik cepat, surut pelan, jangkauannya berbeda-beda,
   datang sedikit miring, dan gelembungnya pecah saat surut.
   ============================================================ */
const bubble = (x: number, y: number, r: number) =>
  `M${(x - r).toFixed(1)} ${y.toFixed(1)}a${r.toFixed(1)} ${(r * 0.62).toFixed(1)} 0 1 0 ${(2 * r).toFixed(1)} 0a${r.toFixed(1)} ${(r * 0.62).toFixed(1)} 0 1 0 ${(-2 * r).toFixed(1)} 0`;

// gelembung di belakang bibir ombak; makin rapat di dekat bibir
const LACE = (() => {
  const rnd = rockRandom(977);
  return Array.from({ length: 430 }, (_, i) => {
    const back = Math.pow(rnd(), 2.2) * 52;
    return { x: (i / 430) * (W + 40) - 20 + rnd() * 14, back, r: 1.6 + rnd() * (back < 14 ? 4.5 : 7), life: rnd(), ring: back > 9 && rnd() > 0.35 };
  });
})();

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
    let dots = "";
    let rings = "";
    for (const b of LACE) {
      if (b.life < retreat * 1.15) continue; // gelembung pecah satu per satu
      const y = surfState(t, b.x, shift).y - b.back * (1 + retreat * 0.7);
      if (b.ring) rings += bubble(b.x, y, b.r);
      else dots += bubble(b.x, y, b.r * (1 - retreat * 0.45));
    }
    const fade = Math.min(1, u * 9) * (1 - Math.pow(retreat, 2.2));
    return { sheet: `${edge} L ${W + 40} 1330 L -20 1330 Z`, edge, dots, rings, fade };
  };

  useTicker((t) => {
    const s = build(t);
    const [sheet, soft, crisp, rings, dots] = Array.from(group.current?.children ?? []);
    set(group.current, "opacity", s.fade);
    set(sheet, "d", s.sheet);
    set(soft, "d", s.edge);
    set(crisp, "d", s.edge);
    set(rings, "d", s.rings);
    set(dots, "d", s.dots);
  });

  const s = build(2);
  return (
    <g ref={group} opacity={s.fade}>
      <path d={s.sheet} fill="url(#bb-sheet)" />
      <path d={s.edge} fill="none" stroke="#ffffff" strokeWidth="13" strokeLinejoin="round" opacity="0.35" />
      <path d={s.edge} fill="none" stroke="#ffffff" strokeWidth="4" strokeLinejoin="round" opacity="0.95" />
      <path d={s.rings} fill="none" stroke="#ffffff" strokeWidth="1.7" opacity="0.75" />
      <path d={s.dots} fill="#ffffff" opacity="0.9" />
    </g>
  );
};

// Gumpalan busa acak (untuk puncak ombak dan kaki batu)
function foamPatch(cx: number, cy: number, width: number, height: number, seed: number, yAt?: (x: number) => number) {
  const rnd = rockRandom(seed);
  let d = "";
  const count = Math.round(width / 4.5);
  for (let i = 0; i < count; i++) {
    const u = rnd();
    const thick = Math.sin(Math.PI * u); // menipis di kedua ujung
    const x = cx + (u - 0.5) * width;
    const y = (yAt ? yAt(x) : cy) + (rnd() - 0.35) * height * thick;
    d += bubble(x, y, 1 + rnd() * 4 * thick);
  }
  return d;
}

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
      parts.disc.forEach((el) => (el.style.fill = `rgb(255, ${Math.round(255 - 110 * warm)}, ${Math.round(255 - 190 * warm)})`));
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

const BeachBackground: React.FC<{ className?: string }> = ({ className }) => {
  const rootRef = useRef<HTMLDivElement>(null);
  useFishClock(rootRef);
  useDayNight(rootRef);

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
        containerType: "size", // dipakai untuk posisi pantulan bulan
      }}
      aria-hidden="true"
    >
      <style>{`
        /* rumput & daun besar: hembusan tidak beraturan */
        .bb-frond { animation: bb-frond 5.3s ease-in-out infinite; transform-origin: 0 0; }
        @keyframes bb-frond {
          0%, 100% { transform: rotate(-2deg) skewX(0deg); }
          19% { transform: rotate(4deg) skewX(-3deg); }
          34% { transform: rotate(1deg) skewX(1deg); }
          57% { transform: rotate(6deg) skewX(-4deg); }
          78% { transform: rotate(-3deg) skewX(2deg); }
        }
        .bb-leaf { animation: bb-leaf 7.4s ease-in-out infinite; }
        @keyframes bb-leaf {
          0%, 100% { transform: rotate(-1deg) skewX(0deg); }
          23% { transform: rotate(1.8deg) skewX(-1.6deg); }
          41% { transform: rotate(0.3deg) skewX(0.6deg); }
          66% { transform: rotate(2.4deg) skewX(-2deg); }
          84% { transform: rotate(-1.6deg) skewX(1deg); }
        }
        /* ---------- OMBAK ---------- */
        .bb-drift { animation: bb-drift linear infinite; }
        @keyframes bb-drift { to { transform: translateX(calc(var(--wl) * -1)); } }
        .bb-swell { animation: bb-swell ease-in-out infinite; }
        @keyframes bb-swell {
          0%, 100% { transform: translateY(0) scaleY(1); }
          28% { transform: translateY(-7px) scaleY(1.012); }
          53% { transform: translateY(1px) scaleY(0.995); }
          76% { transform: translateY(8px) scaleY(0.988); }
        }
        /* buih batu, tepi pulau, dan puncak ombak */
        .bb-rockfoam, .bb-crest { animation: bb-rockfoam 5s ease-in-out infinite; transform-box: fill-box; transform-origin: center; }
        @keyframes bb-rockfoam {
          0%, 100% { transform: translate(0, 5px) scale(0.86, 0.8); opacity: .1; }
          27% { transform: translate(3px, -5px) scale(1.04, 1.1); opacity: .95; }
          55% { transform: translate(-2px, -1px) scale(1.1, 0.95); opacity: .65; }
          78% { transform: translate(0, 3px) scale(1.14, 0.8); opacity: .3; }
        }
        .bb-shorefoam { animation: bb-shorefoam 6s ease-in-out infinite alternate; }
        @keyframes bb-shorefoam {
          from { stroke-dashoffset: 0; opacity: .25; }
          55% { opacity: 1; }
          to { stroke-dashoffset: 34; opacity: .5; }
        }

        /* ---------- PERAHU ---------- */
        .bb-lamp { animation: bb-lamp 2.3s ease-in-out infinite alternate; }
        @keyframes bb-lamp { from { opacity: .75; } to { opacity: 1; } }

        .bb-sparkle { animation: bb-sparkle 3.4s ease-in-out infinite; }
        @keyframes bb-sparkle {
          0%, 100% { opacity: 0; }
          50% { opacity: .8; }
        }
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
        .bb-reflect {
          position: absolute;
          top: calc(50% + 165 * max(100cqw / 2353, 100cqh / 1568));
          right: clamp(24px, 9vw, 140px);
          width: clamp(48px, 6vw, 92px);
          height: 22%;
          background: repeating-linear-gradient(to bottom, rgba(255,242,196,.75) 0 2px, transparent 2px 11px);
          -webkit-mask-image: radial-gradient(closest-side, #000, transparent);
          mask-image: radial-gradient(closest-side, #000, transparent);
          animation: bb-reflect 3.2s ease-in-out infinite alternate;
        }
        @keyframes bb-reflect { from { transform: scaleX(.75); background-position-y: 0; } to { transform: scaleX(1.2); background-position-y: 11px; } }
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
          top: clamp(110px, 16vh, 210px);
          right: clamp(24px, 9vw, 140px);
          width: clamp(48px, 6vw, 92px);
          height: auto;
          overflow: visible;
          filter: drop-shadow(0 0 22px rgba(224, 236, 255, 0.55));
        }
        @keyframes bb-star-twinkle {
          from { opacity: 0.35; transform: scale(0.8); }
          to { opacity: 1; transform: scale(1.2); }
        }
        .bb-sun-core {
          animation: bb-sun-core 9s ease-in-out infinite alternate;
          transform-box: fill-box;
          transform-origin: center;
        }
        @keyframes bb-sun-core {
          0% { transform: scale(0.985); }
          100% { transform: scale(1.015); }
        }
        .bb-sun-corona {
          animation: bb-sun-corona 8s ease-in-out infinite alternate;
          transform-box: fill-box;
          transform-origin: center;
        }
        @keyframes bb-sun-corona {
          0% { transform: scale(0.96); opacity: 0.8; }
          50% { transform: scale(1.03); opacity: 0.95; }
          100% { transform: scale(1.07); opacity: 0.85; }
        }
        .bb-sun-ambient {
          animation: bb-sun-ambient 12s ease-in-out infinite alternate;
          transform-box: fill-box;
          transform-origin: center;
        }
        @keyframes bb-sun-ambient {
          0% { transform: scale(0.94); opacity: 0.45; }
          100% { transform: scale(1.08); opacity: 0.8; }
        }
        .bb-haze { animation: bb-haze 26s ease-in-out infinite alternate; }
        @keyframes bb-haze {
          0% { transform: translateX(-50px); }
          100% { transform: translateX(50px); }
        }

        @media (prefers-reduced-motion: reduce) {
          .bb-frond,.bb-leaf,.bb-rockfoam,.bb-crest,.bb-drift,.bb-swell,
          .bb-lamp,.bb-reflect,.bb-meteor,.bb-sparkle,.bb-sun-core,.bb-sun-corona,.bb-sun-ambient,.bb-haze,.bb-shorefoam { animation: none !important; }
          .bb-star { animation: none !important; }
          .bb-fishwrap { display: none; }
        }
      `}</style>

      <svg
        viewBox={`0 0 ${W} ${H}`}
        preserveAspectRatio="xMidYMid slice"
        width="100%"
        height="100%"
        style={{ display: "block" }}
      >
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

          {/* Gradien ikan (userSpaceOnUse agar warna konsisten antar segmen) */}
          <linearGradient id="bb-fish-tuna" gradientUnits="userSpaceOnUse" x1="0" y1="-20" x2="0" y2="18">
            <stop offset="0" stopColor="#1d3f7a" />
            <stop offset="0.35" stopColor="#3f7fc4" />
            <stop offset="0.58" stopColor="#cfe3f2" />
            <stop offset="1" stopColor="#ffffff" />
          </linearGradient>
          <linearGradient id="bb-fish-flying" gradientUnits="userSpaceOnUse" x1="0" y1="-12" x2="0" y2="10">
            <stop offset="0" stopColor="#2457b8" />
            <stop offset="0.5" stopColor="#7fb7e8" />
            <stop offset="1" stopColor="#f3fbff" />
          </linearGradient>
          <linearGradient id="bb-fish-marlin" gradientUnits="userSpaceOnUse" x1="0" y1="-24" x2="0" y2="20">
            <stop offset="0" stopColor="#0f2f6b" />
            <stop offset="0.55" stopColor="#2a65b5" />
            <stop offset="0.8" stopColor="#9cc3e8" />
            <stop offset="1" stopColor="#eef6fb" />
          </linearGradient>
          <linearGradient id="bb-fish-sardine" gradientUnits="userSpaceOnUse" x1="0" y1="-8" x2="0" y2="7">
            <stop offset="0" stopColor="#3a6f9e" />
            <stop offset="0.45" stopColor="#a9c8de" />
            <stop offset="0.6" stopColor="#eef5fa" />
            <stop offset="1" stopColor="#ffffff" />
          </linearGradient>

          {/* Memotong bagian ikan yang ada di bawah permukaan air */}
          <clipPath id="bb-fishclip">
            <rect x="-700" y="-700" width="2600" height="700" />
          </clipPath>
        </defs>

        {/* Langit */}
        <rect width={W} height={HORIZON + 4} fill="url(#bb-sky)" />

        {/* Kabut / awan tipis bergelombang */}
        <g className="bb-haze">
          <path
            d="M-80 700 Q 200 730 360 700 Q 600 640 700 655 Q 900 790 1040 830 Q 1300 760 1550 580 Q 1760 610 1900 635 Q 2150 600 2450 540 L2450 960 L-80 960 Z"
            fill="#ffffff"
            opacity="0.16"
          />
          <path
            d="M-80 785 Q 420 775 700 765 Q 940 850 1080 872 Q 1400 800 1640 760 Q 1900 800 2100 790 Q 2300 730 2450 715 L2450 960 L-80 960 Z"
            fill="#ffffff"
            opacity="0.22"
          />
        </g>

        {/* Langit senja (hanya tampak saat ganti mode) */}
        <rect data-dn="dusk" opacity="0" width={W} height={HORIZON + 4} fill="url(#bb-dusksky)" />

        {/* Matahari: Sistem Pendaran Alami Multi-Layer */}
        <g id="bb-sun-system" data-dn="sun">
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

          {/* Inti Matahari Cerah Bercahaya (Sun Core, r=144) */}
          <circle
            data-dn="disc"
            cx="683"
            cy="461"
            r="144"
            fill="#ffffff"
            className="bb-sun-core"
          />
        </g>

        {/* Laut */}
        <rect y={HORIZON} width={W} height={H - HORIZON} fill="url(#bb-sea)" />
        <rect y={HORIZON} width={W} height="4" fill="#d5f9ff" opacity="0.9" />

        <g clipPath="url(#bb-seaclip)">
          {/* Gelombang jauh */}
          <Sea y={985} amp={9} wl={520} speed={24} swell={7.2} color="#25c6e2" opacity={0.45} />
          <Sea y={1040} amp={11} wl={420} speed={-19} swell={6.1} color="#1fb7dc" opacity={0.4} />
        </g>

        {/* Pulau kanan (tidak dipotong, agar pohon terlihat penuh) */}
        <g>
          <Island id="bb-island-r" d={ISLAND_RIGHT} ripples={[[1330, 1034, 150], [1620, 1024, 190], [1900, 1022, 170], [2120, 1010, 150], [2180, 958, 110]]} />
          <Rock x={1985} y={1018} w={78} h={30} seed={11} foam />
          <Rock x={2070} y={1012} w={46} h={20} seed={23} />
          <Bush x={2128} y={992} s={0.85} seed={5} />
          {/* tiga pohon: tinggi dan arah condong berbeda */}
          <Palm x={2225} y={984} height={232} lean={34} scale={0.9} delay={1.9} />
          <Palm x={2190} y={996} height={335} lean={-88} scale={1} delay={0.6} />
          <Palm x={2160} y={1006} height={158} lean={-118} scale={0.82} delay={1.2} />
          <Bush x={2235} y={1004} s={1.1} seed={9} />
          <Grass x={2150} y={1012} s={0.7} />
        </g>

        <g clipPath="url(#bb-seaclip)">
          {/* Gelombang tengah */}
          <Sea y={1075} amp={13} wl={600} speed={15} swell={5.6} color="#19b5e0" opacity={0.38} />
          <Sea y={1160} amp={15} wl={480} speed={-12} swell={6.7} color="#5ff0fa" opacity={0.4} />
        </g>

        {/* Perahu nelayan jauh: di depan pulau kanan, di belakang pulau kiri */}
        <Boat part="body" {...BOATS[0]} />

        {/* Pulau kiri (tidak dipotong, agar pohon terlihat penuh) */}
        <g>
          <Island id="bb-island-l" d={ISLAND_LEFT} ripples={[[60, 1140, 170], [250, 1128, 140], [400, 1146, 180], [170, 1112, 90]]} />
          <Bush x={48} y={1108} s={1.15} seed={13} />
          <Palm x={62} y={1112} height={305} lean={-18} scale={0.95} delay={1.4} />
          <Palm x={96} y={1120} height={425} lean={118} scale={1} delay={0} />
          <Palm x={150} y={1128} height={188} lean={104} scale={0.85} delay={2.3} />
          <Bush x={128} y={1130} s={0.9} seed={21} />
          <Grass x={200} y={1126} s={0.9} />
          <Rock x={268} y={1134} w={132} h={34} seed={41} foam />
          <Rock x={348} y={1140} w={52} h={20} seed={53} foam />
        </g>

        <g clipPath="url(#bb-seaclip)">
          {/* Gelombang depan */}
          <Sea y={1235} amp={17} wl={700} speed={11} swell={5.1} color="#6df2fa" opacity={0.45} />
          <Sea y={1320} amp={15} wl={560} speed={-9} swell={4.4} color="#9bf6f6" opacity={0.4} />

          {/* Kilauan air */}
          <g stroke="#ffffff" strokeWidth="4" strokeLinecap="round" fill="none">
            {[
              [980, 1010, 0],
              [1250, 1100, 0.9],
              [820, 1150, 1.7],
              [1500, 1180, 0.4],
              [620, 1240, 2.4],
              [1100, 1260, 1.2],
              [1700, 1290, 2.0],
              [380, 1310, 0.7],
            ].map(([x, y, d], i) => (
              <path
                key={i}
                className="bb-sparkle"
                style={{ animationDelay: `${d}s` }}
                d={`M${x} ${y} l 52 0`}
              />
            ))}
          </g>
        </g>

        {/* Ikan (di atas air, di bawah tepi pantai) */}
        <g className="bb-fishwrap">
          {/* Ukuran ikan mengikuti kedalaman dan jauh lebih kecil dari perahu */}
          <Swimmer x={820} y={1105} s={0.45} dx={260} dur={24} offset={0.2} />
          <Swimmer x={1720} y={1150} s={0.6} dx={-300} dur={28} offset={0.55} />
          <Swimmer x={420} y={1205} s={0.8} dx={380} dur={32} offset={0.7} />

          {/* Ikan melompat, digilir satu per satu (lihat SLOT di atas) */}
          {/* tuna: ikan terdekat */}
          <Fish kind="tuna" x={1010} y={1190} s={0.48} dx={170} h={62} slot={SLOT.tunaMain} air={1.15} beat={4} />

          {/* kawanan sarden: kecil, lompatan pendek berurutan */}
          {[0, 1, 2, 3, 4].map((i) => (
            <Fish key={`sar-${i}`} kind="sardine" x={1230 + i * 22} y={1128 + (i % 3) * 6} s={0.32} dx={66 + (i % 2) * 12} h={24 - (i % 3) * 4} slot={SLOT.sardines + i * 0.13} air={0.7} beat={7} />
          ))}

          {/* marlin: jauh di tengah laut */}
          <Fish kind="marlin" x={1100} y={1112} s={0.4} dx={-200} h={80} slot={SLOT.marlin} air={1.35} beat={3} />

          {/* ikan terbang: meluncur rendah berkelompok */}
          {[0, 1, 2].map((i) => (
            <Fish key={`fly-${i}`} kind="flying" x={860 + i * 34} y={1140 + i * 9} s={0.3} dx={250 + i * 18} h={24 + i * 3} slot={SLOT.flying + i * 0.18} air={1.5} beat={5} />
          ))}

          {/* tuna kecil di kejauhan */}
          <Fish kind="tuna" x={1420} y={1088} s={0.28} dx={-100} h={34} slot={SLOT.tunaFar} air={0.95} beat={5} />
        </g>

        {/* Perahu nelayan yang lebih dekat */}
        <Boat part="body" {...BOATS[1]} />

        {/* ---------- Pasir pantai ---------- */}
        <path d={`${SAND_EDGE} L ${W} ${H} L 0 ${H} Z`} fill="url(#bb-drysand)" />
        {/* butiran pasir */}
        <path d={`${SAND_EDGE} L ${W} ${H} L 0 ${H} Z`} fill="url(#bb-grain)" />
        {/* pasir basah di dekat air, memantulkan langit */}
        <path d={SAND_EDGE} fill="none" stroke="#b98a55" strokeWidth="44" opacity="0.32" transform="translate(0 18)" />
        <path d={SAND_EDGE} fill="none" stroke="#c9f3f4" strokeWidth="14" opacity="0.45" transform="translate(0 10)" />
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
            <ellipse rx="13" ry="6.5" fill="#b9874f" opacity="0.5" />
            <ellipse cx="17" rx="4.5" ry="5" fill="#b9874f" opacity="0.5" />
            <path d="M-12 5 Q 0 10 12 5" stroke="#fff1d2" strokeWidth="2" fill="none" />
          </g>
        ))}
        {/* bintang laut */}
        <g transform="translate(1010 1448) rotate(14) scale(1 0.62)">
          <path d="M0 -30 L8 -9 L30 -8 L12 6 L19 28 L0 15 L-19 28 L-12 6 L-30 -8 L-8 -9 Z" fill="#e8743b" stroke="#e8743b" strokeWidth="7" strokeLinejoin="round" />
          <path d="M0 -22 V0 L22 -6 M0 0 L13 20 M0 0 L-13 20 M0 0 L-22 -6" stroke="#ffd09a" strokeWidth="2.5" strokeDasharray="2 5" fill="none" />
        </g>
        {/* kerang dan kerikil */}
        {SHELLS.map(([x, y, r, turn], i) => (
          <g key={i} transform={`translate(${x} ${y}) rotate(${turn})`}>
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

        {/* air menyapu pasir: lembar air tipis dengan buih bergelembung */}
        <SurfWave shift={0} />
        <SurfWave shift={0.47} />

        {/* Batu kanan bawah: digambar dari yang belakang ke depan */}
        <Rock x={2300} y={1375} w={330} h={185} seed={101} moss />
        <Rock x={2050} y={1395} w={300} h={125} seed={203} moss />
        <Rock x={1700} y={1410} w={340} h={105} seed={307} foam />
        <Rock x={2210} y={1455} w={360} h={120} seed={409} />
        <Rock x={1910} y={1460} w={250} h={82} seed={503} foam />
        <Rock x={1500} y={1440} w={170} h={58} seed={601} foam />
        <Rock x={1385} y={1455} w={76} h={32} seed={701} foam />
        <Rock x={2090} y={1490} w={130} h={50} seed={809} />

        {/* Tanaman besar kanan bawah */}
        <g transform="translate(2300 1568)">
          <g className="bb-leaf" style={{ transformOrigin: "0px 0px" }}>
            <path
              d="M-60 -528 Q 30 -320 53 -140 L0 -70 Q -10 -300 -60 -528 Z"
              fill="url(#bb-leafg)"
            />
            <path
              d="M-315 -233 Q -150 -258 -10 -148 Q 40 -98 53 -68 Q -100 -168 -315 -233 Z"
              fill="url(#bb-leafg)"
            />
            <path
              d="M-190 -148 Q -70 -98 -10 0 L-60 0 Q -120 -88 -190 -148 Z"
              fill="#5fb52c"
            />
            <path
              d="M-290 -148 Q -310 -68 -305 0 L-340 0 Q -320 -78 -290 -148 Z"
              fill="#74c23a"
            />
            <path
              d="M-190 -170 Q -250 -90 -210 0 L-250 0 Q -270 -90 -190 -170 Z"
              fill="#3f9a1f"
              opacity="0.9"
            />
          </g>
        </g>

        {/* Burung camar */}
        <g>
          {BIRDS.map((bird) => (
            <Bird key={bird.seed} {...bird} />
          ))}
        </g>

        {/* Transisi pantai menyatu ke halaman berikutnya (#F4F7FC) */}
        <path
          d={`M0 ${H} L0 1525 Q 400 1500 900 1530 Q 1400 1555 1900 1520 Q 2150 1500 ${W} 1510 L${W} ${H} Z`}
          fill="#F4F7FC"
          opacity="0.8"
        />
        <path
          d={`M0 ${H} L0 1548 Q 500 1525 1100 1548 Q 1650 1566 2050 1540 L${W} 1545 L${W} ${H} Z`}
          fill="#F4F7FC"
        />

        {/* Lapisan malam, lalu lampu-lampu di atasnya */}
        {/* semburat jingga di laut saat matahari terbenam */}
        <rect data-dn="glow" opacity="0" y={HORIZON} width={W} height={H - HORIZON} fill="url(#bb-duskglow)" />
        <rect data-dn="tint" opacity="0" width={W} height={H} fill="url(#bb-nighttint)" />
        <g data-dn="lights" opacity="0">
          {BOATS.map((boat) => (
            <Boat key={boat.y} part="light" {...boat} />
          ))}
        </g>
      </svg>

      <div className="bb-night-sky" data-dn="sky">
        <div className="bb-reflect" />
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
            <mask id="bb-moon-crescent">
              <rect width="100" height="100" fill="black" />
              <circle cx="47" cy="50" r="44" fill="white" />
              <circle cx="67" cy="34" r="41" fill="black" />
            </mask>
          </defs>
          <circle cx="47" cy="50" r="44" fill="#fff2c4" mask="url(#bb-moon-crescent)" />
        </svg>
      </div>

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
        }}
      />
    </div>
  );
};

export default BeachBackground;