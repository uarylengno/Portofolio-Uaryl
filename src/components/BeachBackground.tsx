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
 * data-theme='night' pada .portfolio-app.
 *
 * Burung (natural)
 * - Sayap 2 ruas (lengan + ujung sayap) yang mengepak berantai dan
 *   tertinggal sedikit, bukan sekadar digepengkan.
 * - Pola terbang asli: mengepak beberapa kali lalu meluncur (glide).
 * - Ketinggian naik-turun pelan, badan miring mengikuti arah naik/turun.
 * - Kecepatan terbang tidak rata, ada yang ke kiri dan ada yang ke kanan,
 *   dan burung kecil/jauh lebih pelan (efek kedalaman).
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
        <path d={line} fill="none" stroke="#ffffff" strokeWidth="3" strokeLinecap="round" strokeDasharray={`${wl * 0.16} ${wl * 0.22} ${wl * 0.07} ${wl * 0.31}`} opacity="0.45" />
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
const FRONDS: [number, number][] = [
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
              <path d={frond.leaves} fill={["#2f7d24", "#4aa634", "#66bd3c"][i % 3]} />
              <path d={frond.rib} fill="none" stroke="#2d6e1c" strokeWidth="2.4" strokeLinecap="round" />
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
   BURUNG
   Digambar dalam satuan relatif (setengah rentang sayap = 1),
   lalu diskalakan oleh `size`.
   Sayap = lengan (bb-wi) + ujung sayap (bb-wo) yang ikut
   mengepak dengan sedikit keterlambatan, jadi sayap melengkung
   dan melecut seperti burung asli.
   ============================================================ */
const BirdWing: React.FC<{
  side: 1 | -1;
  flap: number;
  fd: number; // animation-delay kepakan (detik, negatif)
}> = ({ side, flap, fd }) => (
  <g transform={side === -1 ? "scale(-1 1)" : undefined}>
    <g
      className="bb-wi"
      style={{ animationDuration: `${flap}s`, animationDelay: `${fd}s` }}
    >
      {/* lengan sayap */}
      <path
        d="M0 0.02 C0.12 -0.2 0.42 -0.3 0.62 -0.16 L0.6 0 C0.42 -0.12 0.2 -0.02 0 0.08 Z"
        fill="#ffffff"
      />
      {/* ujung sayap (engsel di siku) */}
      <g transform="translate(0.6 -0.1)">
        <g
          className="bb-wo"
          style={{
            animationDuration: `${flap}s`,
            animationDelay: `${fd + flap * 0.012}s`,
          }}
        >
          <path
            d="M0 -0.06 C0.16 -0.1 0.32 0 0.42 0.2 C0.3 0.08 0.14 0.04 0 0.06 Z"
            fill="#ffffff"
          />
        </g>
      </g>
    </g>
  </g>
);

const Bird: React.FC<{
  top: number; // ketinggian rata-rata (y)
  size: number; // setengah rentang sayap (px di viewBox)
  duration: number; // waktu menyeberang layar (detik)
  delay: number; // offset (detik, negatif)
  dir?: 1 | -1; // 1 = terbang ke kanan, -1 = ke kiri
  flap?: number; // satu siklus (mengepak + meluncur), detik
  alt?: number; // seberapa besar naik-turun (0.5 - 1.6)
  altDur?: number; // lama satu siklus naik-turun (detik)
}> = ({
  top,
  size,
  duration,
  delay,
  dir = 1,
  flap = 4,
  alt = 1,
  altDur = 11,
}) => {
  const fd = delay * 0.37; // pola kepakan tiap burung tidak serempak
  return (
    <g
      className="bb-fly"
      style={cv({
        animationDuration: `${duration}s`,
        animationDelay: `${delay}s`,
        "--x0": dir === 1 ? "-160px" : "2520px",
        "--x1": dir === 1 ? "2520px" : "-160px",
      })}
    >
      <g transform={`translate(0 ${top})`}>
        <g
          className="bb-alt"
          style={cv({
            animationDuration: `${altDur}s`,
            animationDelay: `${delay * 0.7}s`,
            "--k": alt,
            "--rs": dir,
          })}
        >
          <g transform={`scale(${dir * size} ${size})`}>
            <g
              className="bb-bodybob"
              style={{
                animationDuration: `${flap}s`,
                animationDelay: `${fd}s`,
              }}
            >
              {/* badan, kepala, ekor */}
              <path
                d="M-0.11 0.01 C-0.06 -0.06 0.06 -0.06 0.1 -0.02 L0.15 -0.01 L0.1 0.01 C0.05 0.06 -0.06 0.06 -0.11 0.01 Z"
                fill="#ffffff"
              />
              <path d="M-0.1 0 L-0.21 -0.035 L-0.2 0.035 Z" fill="#ffffff" />
            </g>
            <BirdWing side={1} flap={flap} fd={fd} />
            <BirdWing side={-1} flap={flap} fd={fd} />
          </g>
        </g>
      </g>
    </g>
  );
};

/* ============================================================
   IKAN MELOMPAT
   Semua ikan digambar menghadap ke kanan (hidung di +x),
   dibagi 3 segmen supaya badannya meliuk berantai saat melompat.
   ============================================================ */

type FishKind = "tuna" | "flying" | "marlin" | "sardine";

interface FishShape {
  p1: number; // titik engsel segmen tengah
  p2: number; // titik engsel ekor
  front: React.ReactNode;
  mid: React.ReactNode;
  tail: React.ReactNode;
}

const FISH_SHAPES: Record<FishKind, FishShape> = {
  /* ---------- Tuna / tongkol: ramping, biru-perak ---------- */
  tuna: {
    p1: -20,
    p2: -48,
    front: (
      <>
        <path d="M-4 -15 L3 -28 L10 -16 Z" fill="#f5c542" />
        <path
          d="M-22 -12 C0 -21 38 -17 63 -2 C63 0 62 1 61 2 C38 12 6 16 -22 10 Z"
          fill="url(#bb-fish-tuna)"
        />
        <path d="M30 7 L16 19 L39 11 Z" fill="#2a5a96" />
        <path
          d="M-8 -14 C12 -18 34 -14 52 -5"
          stroke="#ffffff"
          strokeOpacity="0.3"
          strokeWidth="2"
          fill="none"
          strokeLinecap="round"
        />
        <path
          d="M-20 -2 C10 -4 34 -2 58 -1"
          stroke="#1b3f78"
          strokeOpacity="0.22"
          strokeWidth="1.2"
          fill="none"
        />
        <path
          d="M36 -10 Q32 -2 36 8"
          stroke="#0f2a55"
          strokeOpacity="0.4"
          strokeWidth="1.4"
          fill="none"
        />
        <circle cx="50" cy="-3" r="2.9" fill="#ffffff" />
        <circle cx="50.7" cy="-3" r="1.55" fill="#0b1b36" />
      </>
    ),
    mid: (
      <>
        <path
          d="M-30 -9 L-34 -16 L-39 -7 Z M-30 8 L-34 15 L-39 6 Z"
          fill="#f5c542"
        />
        <path
          d="M-20 -12 C-32 -9 -44 -5 -50 -3 L-50 3 C-44 5 -32 8 -20 10 Z"
          fill="url(#bb-fish-tuna)"
        />
      </>
    ),
    tail: (
      <path
        d="M-48 -3 L-58 -4 L-74 -21 C-68 -9 -67 -3 -65 0 C-67 3 -68 9 -74 21 L-58 4 L-48 3 Z"
        fill="#244f8c"
      />
    ),
  },

  /* ---------- Ikan terbang: sirip dada lebar seperti sayap ---------- */
  flying: {
    p1: -18,
    p2: -44,
    front: (
      <>
        {/* sayap jauh */}
        <g className="bb-wing" style={{ transformOrigin: "14px 2px" }}>
          <path
            d="M14 4 C4 22 -16 34 -40 33 C-28 22 -14 10 -6 2 Z"
            fill="#cfeaff"
            fillOpacity="0.55"
            stroke="#7fb7e8"
            strokeOpacity="0.6"
            strokeWidth="1"
          />
        </g>
        <path
          d="M-18 -9 C8 -15 38 -11 58 -1 C38 9 8 12 -18 8 Z"
          fill="url(#bb-fish-flying)"
        />
        <path
          d="M-8 -9 C14 -13 36 -9 52 -3"
          stroke="#ffffff"
          strokeOpacity="0.35"
          strokeWidth="1.6"
          fill="none"
          strokeLinecap="round"
        />
        {/* sayap dekat */}
        <g className="bb-wing" style={{ transformOrigin: "16px -4px" }}>
          <path
            d="M16 -4 C8 -28 -16 -46 -44 -44 C-30 -30 -14 -14 -4 0 Z"
            fill="#d9f1ff"
            fillOpacity="0.74"
            stroke="#7fb7e8"
            strokeOpacity="0.85"
            strokeWidth="1"
          />
          <path
            d="M14 -4 L-38 -42 M12 -3 L-30 -30 M10 -2 L-20 -17"
            stroke="#7fb7e8"
            strokeOpacity="0.6"
            strokeWidth="0.9"
            fill="none"
          />
        </g>
        <circle cx="46" cy="-3" r="2.5" fill="#ffffff" />
        <circle cx="46.6" cy="-3" r="1.3" fill="#0b1b36" />
      </>
    ),
    mid: (
      <path
        d="M-18 -9 C-30 -7 -40 -4 -46 -2 L-46 2 C-40 4 -30 6 -18 8 Z"
        fill="url(#bb-fish-flying)"
      />
    ),
    tail: (
      <path
        d="M-44 -2 L-54 -6 L-62 -14 C-58 -6 -58 -2 -56 0 C-58 6 -60 14 -70 28 L-54 4 L-44 2 Z"
        fill="#2f64bd"
      />
    ),
  },

  /* ---------- Marlin: besar, layar punggung, moncong panjang ---------- */
  marlin: {
    p1: -26,
    p2: -56,
    front: (
      <>
        <path
          d="M-16 -17 C-2 -44 24 -44 44 -18 C28 -23 6 -22 -16 -17 Z"
          fill="#173f86"
        />
        <path
          d="M0 -22 L2 -38 M12 -21 L16 -38 M24 -20 L30 -34"
          stroke="#6ea0e0"
          strokeOpacity="0.5"
          strokeWidth="1.2"
          fill="none"
        />
        <path
          d="M-26 -15 C0 -25 34 -19 62 -4 L120 0 L62 3 C36 15 4 21 -26 13 Z"
          fill="url(#bb-fish-marlin)"
        />
        <path
          d="M-6 -20 L-2 14 M8 -22 L12 16 M22 -20 L26 12"
          stroke="#8fc0ff"
          strokeOpacity="0.22"
          strokeWidth="2.5"
          fill="none"
        />
        <path d="M32 8 L14 27 L41 14 Z" fill="#17408a" />
        <path
          d="M-10 -17 C14 -22 40 -17 58 -6"
          stroke="#ffffff"
          strokeOpacity="0.28"
          strokeWidth="2"
          fill="none"
          strokeLinecap="round"
        />
        <circle cx="50" cy="-4" r="3.3" fill="#ffffff" />
        <circle cx="50.8" cy="-4" r="1.8" fill="#0b1b36" />
      </>
    ),
    mid: (
      <>
        <path
          d="M-40 -9 L-44 -16 L-50 -7 Z M-40 8 L-44 15 L-50 6 Z"
          fill="#173f86"
        />
        <path
          d="M-26 -15 C-38 -11 -50 -6 -58 -3 L-58 3 C-50 6 -38 10 -26 13 Z"
          fill="url(#bb-fish-marlin)"
        />
      </>
    ),
    tail: (
      <path
        d="M-56 -3 L-64 -6 L-82 -32 C-74 -13 -72 -4 -70 0 C-72 4 -74 13 -82 32 L-64 6 L-56 3 Z"
        fill="#173f86"
      />
    ),
  },

  /* ---------- Sarden: kecil, perak, berkawanan ---------- */
  sardine: {
    p1: -10,
    p2: -22,
    front: (
      <>
        <path d="M4 -7 L9 -12 L12 -7 Z" fill="#4a7aa5" />
        <path
          d="M-10 -6 C6 -9 22 -7 32 -1 C22 6 6 8 -10 5 Z"
          fill="url(#bb-fish-sardine)"
        />
        <path
          d="M-6 -4 C8 -6 20 -5 28 -2"
          stroke="#ffffff"
          strokeOpacity="0.55"
          strokeWidth="1.1"
          fill="none"
          strokeLinecap="round"
        />
        <circle cx="26" cy="-1.8" r="1.5" fill="#0b1b36" />
      </>
    ),
    mid: (
      <path
        d="M-10 -6 L-24 -3 L-24 3 L-10 5 Z"
        fill="url(#bb-fish-sardine)"
      />
    ),
    tail: <path d="M-22 -3 L-34 -11 L-31 0 L-34 11 L-22 3 Z" fill="#4a7aa5" />,
  },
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
  const sh = FISH_SHAPES[kind];
  const dir = dx >= 0 ? 1 : -1;
  const sink = 40 * s;
  const rise = h + sink;
  // bagian lintasan saat ikan menembus permukaan air
  const exit = (1 - Math.sqrt(1 - sink / rise)) / 2;

  const body = useRef<SVGGElement>(null);
  const front = useRef<SVGGElement>(null);
  const mid = useRef<SVGGElement>(null);
  const tail = useRef<SVGGElement>(null);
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

    const power = 0.3 + 0.7 * Math.abs(1 - 2 * p); // tenaga kibasan
    const arch = Math.sin(Math.PI * p); // badan melengkung di puncak
    const phase = time * TAU * beat;
    set(front.current, "transform", `rotate(${2.5 * power * Math.sin(phase)})`);
    set(mid.current, "transform", `rotate(${9 * power * Math.sin(phase - 1) - 6 * arch} ${sh.p1} 0)`);
    set(tail.current, "transform", `rotate(${20 * power * Math.sin(phase - 2) - 8 * arch} ${sh.p2} 0)`);
  });

  return (
    <g transform={`translate(${x} ${y})`}>
      <Splash ref={splashOut} x={dx * exit} s={s} />
      <g clipPath="url(#bb-fishclip)">
        <g ref={body} opacity="0">
          <g ref={front}>
            {sh.front}
            <g ref={mid}>
              {sh.mid}
              <g ref={tail}>{sh.tail}</g>
            </g>
          </g>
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
  const shadow = useRef<SVGGElement>(null);
  const tail = useRef<SVGGElement>(null);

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
    set(shadow.current, "transform", `translate(2 9) rotate(${3 * Math.sin(phase)})`);
    set(tail.current, "transform", `rotate(${20 * Math.sin(phase - 1.3)} -30 0)`);
  });

  return (
    <g transform={`translate(${x} ${y})`}>
      <g ref={root} opacity="0">
        <g ref={shadow}>
          <path d="M-30 0 C-14 -9 16 -9 36 0 C16 9 -14 9 -30 0 Z" fill="#0b5f86" fillOpacity="0.28" />
          <g ref={tail}>
            <path d="M-30 0 L-48 -10 L-43 0 L-48 10 Z" fill="#0b5f86" fillOpacity="0.28" />
          </g>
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
   PERAHU NELAYAN (jukung bercadik)
   part="body"  : perahunya
   part="light" : lampu petromaks, digambar di atas lapisan malam
   ============================================================ */
const Boat: React.FC<{
  part: "body" | "light";
  y: number;
  s: number;
  dir: 1 | -1;
  duration: number;
  delay: number;
  sail: string;
}> = ({ part, y, s, dir, duration, delay, sail }) => (
  <g
    className="bb-boat"
    style={cv({
      animationDuration: `${duration}s`,
      animationDelay: `${delay}s`,
      "--x0": dir === 1 ? "-260px" : "2620px",
      "--x1": dir === 1 ? "2620px" : "-260px",
    })}
  >
    <g transform={`translate(0 ${y}) scale(${dir * s} ${s})`}>
      {part === "body" && (
        <>
          {/* jejak buih di belakang perahu */}
          <g className="bb-wake" stroke="#ffffff" strokeLinecap="round" fill="none">
            <path d="M-95 8 q -40 -6 -80 0 t -90 2" strokeWidth="4" strokeDasharray="30 18" />
            <path d="M-80 20 q -50 6 -100 2 t -70 6" strokeWidth="3" strokeDasharray="18 22" opacity="0.7" />
          </g>
          {/* bayangan di air */}
          <ellipse cx="0" cy="22" rx="110" ry="10" fill="#0b5f86" opacity="0.25" />
        </>
      )}

      {/* perahu mengangguk mengikuti ombak */}
      <g className="bb-boatbob" style={{ animationDelay: `${delay}s` }}>
        {part === "body" ? (
          <>
            {/* tiang dan layar yang menggembung tertiup angin */}
            <path d="M-4 -4 L-4 -150" stroke="#5f3b20" strokeWidth="5" strokeLinecap="round" />
            <g className="bb-sail">
              <path d="M0 -146 Q 66 -100 78 -30 Q 36 -40 0 -32 Z" fill={sail} />
              <path d="M0 -108 Q 40 -86 60 -66 M0 -70 Q 36 -58 72 -46" stroke="#ffffff" strokeWidth="3" fill="none" opacity="0.55" />
            </g>
            <path d="M-4 -150 L22 -143 L-4 -136 Z" fill="#e63946" />

            {/* nelayan bercaping yang sedang memancing */}
            <path d="M-52 -6 Q -52 -34 -42 -36 Q -30 -34 -30 -6 Z" fill="#1d4e89" />
            <circle cx="-41" cy="-42" r="8" fill="#c98b5a" />
            <path d="M-60 -44 L-41 -60 L-22 -44 Z" fill="#d9a441" />
            <g className="bb-rod">
              <path d="M-38 -26 L-118 -70" stroke="#5f3b20" strokeWidth="2.5" strokeLinecap="round" />
              <path d="M-118 -70 Q -136 -30 -140 14" stroke="#ffffff" strokeWidth="1.2" fill="none" />
            </g>

            {/* lambung perahu */}
            <path d="M-96 -16 Q -82 -8 -60 -6 L66 -6 Q 92 -10 118 -34 Q 106 8 70 18 L-62 18 Q -86 12 -96 -16 Z" fill="#f4f1e8" />
            <path d="M-82 4 Q 0 12 96 -4 Q 86 14 70 18 L-62 18 Q -76 14 -82 4 Z" fill="#1d6fb8" />
            <path d="M-92 -10 Q 0 4 112 -24" stroke="#e63946" strokeWidth="4" fill="none" />

            {/* cadik bambu */}
            <path d="M-50 4 L-66 30 M50 4 L66 30" stroke="#7a5230" strokeWidth="4" strokeLinecap="round" />
            <path d="M-100 28 Q 0 36 104 26" stroke="#b98a52" strokeWidth="6" fill="none" strokeLinecap="round" />
          </>
        ) : (
          <g className="bb-lamp">
            <circle cx="62" cy="-24" r="46" fill="url(#bb-lampglow)" />
            <circle cx="62" cy="-24" r="6" fill="#fff3b0" />
            <path d="M36 28 h 52 M44 38 h 36 M52 48 h 20" stroke="#ffd166" strokeWidth="3" strokeLinecap="round" opacity="0.7" />
          </g>
        )}
      </g>
    </g>
  </g>
);

// Makin bawah (y besar) = makin dekat = makin besar
const BOATS = [
  // jauh: kecil, pelan, ke kiri. y di bawah pulau kanan supaya tidak "naik" ke pasir
  { y: 1058, s: 0.4, dir: -1 as const, duration: 130, delay: -40, sail: "#2a9d8f" },
  // dekat: besar, ke kanan. Berada di depan semua ikan
  { y: 1275, s: 1.05, dir: 1 as const, duration: 65, delay: -22, sail: "#ff8c42" },
];

const BeachBackground: React.FC<{ className?: string }> = ({ className }) => {
  const rootRef = useRef<HTMLDivElement>(null);
  useFishClock(rootRef);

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
        /* air menyapu pasir: naik cepat, surut pelan */
        .bb-wash { animation: bb-wash 7.5s infinite; }
        @keyframes bb-wash {
          0% { transform: translateY(34px); opacity: 0; animation-timing-function: cubic-bezier(.2,.7,.3,1); }
          12% { opacity: 1; }
          38% { transform: translateY(-34px); opacity: .95; animation-timing-function: cubic-bezier(.45,0,.8,.6); }
          100% { transform: translateY(30px); opacity: 0; }
        }

        /* ---------- PERAHU ---------- */
        .bb-boat { animation: bb-boat linear infinite; }
        @keyframes bb-boat { from { transform: translateX(var(--x0)); } to { transform: translateX(var(--x1)); } }
        .bb-boatbob { animation: bb-boatbob 6.3s ease-in-out infinite; }
        @keyframes bb-boatbob {
          0%, 100% { transform: translateY(0) rotate(-1.5deg); }
          22% { transform: translateY(-7px) rotate(1deg); }
          47% { transform: translateY(1px) rotate(2.6deg); }
          71% { transform: translateY(6px) rotate(-0.4deg); }
        }
        .bb-sail { animation: bb-sail 3.7s ease-in-out infinite alternate; transform-origin: 0px -90px; }
        @keyframes bb-sail { from { transform: scaleX(0.9) skewY(-1deg); } to { transform: scaleX(1.08) skewY(1.5deg); } }
        .bb-rod { animation: bb-rod 4.4s ease-in-out infinite; transform-origin: -38px -26px; }
        @keyframes bb-rod { 0%, 70%, 100% { transform: rotate(0deg); } 80% { transform: rotate(9deg); } 88% { transform: rotate(-3deg); } }
        .bb-wake path { animation: bb-wake 1.6s linear infinite; }
        @keyframes bb-wake { to { stroke-dashoffset: -48; } }
        .bb-lamp { animation: bb-lamp 2.3s ease-in-out infinite alternate; }
        @keyframes bb-lamp { from { opacity: .75; } to { opacity: 1; } }

        .bb-sparkle { animation: bb-sparkle 3.4s ease-in-out infinite; }
        @keyframes bb-sparkle {
          0%, 100% { opacity: 0; }
          50% { opacity: .8; }
        }
        /* ---------- TRANSISI SIANG <-> MALAM ---------- */
        .bb-sun-wrap { transition: transform 3s cubic-bezier(.5,0,.3,1), opacity 2.4s ease .5s; }
        .bb-tint, .bb-lights { opacity: 0; transition: opacity 2.6s ease; }
        /* langit senja muncul sebentar di tengah peralihan */
        .bb-dusk { opacity: 0; animation: bb-dawn 3s ease-in-out; }
        @keyframes bb-dawn { 50% { opacity: .85; } }
        @keyframes bb-dusk { 45% { opacity: .95; } }
        .bb-night-sky {
          position: absolute;
          inset: 0;
          z-index: 2;
          overflow: hidden;
          pointer-events: none;
          opacity: 0;
          transition: opacity 1.8s ease;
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
          transform: translateY(45vh) rotate(-40deg);
          transition: transform 3s cubic-bezier(.25,.8,.3,1);
        }
        @keyframes bb-star-twinkle {
          from { opacity: 0.35; transform: scale(0.8); }
          to { opacity: 1; transform: scale(1.2); }
        }
        .portfolio-app[data-theme='night'] .bb-sun-wrap { opacity: 0; transform: translateY(620px); }
        .portfolio-app[data-theme='night'] .bb-tint,
        .portfolio-app[data-theme='night'] .bb-lights { opacity: 1; }
        .portfolio-app[data-theme='night'] .bb-dusk { animation-name: bb-dusk; }
        .portfolio-app[data-theme='night'] .bb-night-sky { opacity: 1; }
        .portfolio-app[data-theme='night'] .bb-moon { transform: none; }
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

        /* ============================================================
           BURUNG
           1) bb-fly  : terbang menyeberang, kecepatan tidak rata
           2) bb-alt  : naik-turun pelan, badan miring mengikuti arah
           3) bb-wi   : kepakan lengan sayap (mengepak lalu meluncur)
           4) bb-wo   : ujung sayap, melecut mengikuti lengan
           5) bb-bodybob : badan naik tipis tiap sayap turun
           ============================================================ */
        .bb-fly { animation: bb-fly linear infinite; }
        @keyframes bb-fly {
          0%   { transform: translateX(var(--x0)); }
          30%  { transform: translateX(calc(var(--x0) + (var(--x1) - var(--x0)) * 0.27)); }
          62%  { transform: translateX(calc(var(--x0) + (var(--x1) - var(--x0)) * 0.66)); }
          100% { transform: translateX(var(--x1)); }
        }

        .bb-alt { animation: bb-alt ease-in-out infinite; }
        @keyframes bb-alt {
          0%   { transform: translateY(calc(var(--k) * -2px))  rotate(calc(var(--rs) * -3deg)); }
          18%  { transform: translateY(calc(var(--k) * -24px)) rotate(calc(var(--rs) * 0deg)); }
          45%  { transform: translateY(calc(var(--k) * 8px))   rotate(calc(var(--rs) * 4deg)); }
          62%  { transform: translateY(calc(var(--k) * 14px))  rotate(calc(var(--rs) * 0deg)); }
          85%  { transform: translateY(calc(var(--k) * -10px)) rotate(calc(var(--rs) * -4deg)); }
          100% { transform: translateY(calc(var(--k) * -2px))  rotate(calc(var(--rs) * -3deg)); }
        }

        .bb-wi { animation: bb-wi ease-in-out infinite; transform-origin: 0 0; }
        @keyframes bb-wi {
          0%   { transform: rotate(-30deg); }
          7%   { transform: rotate(24deg); }
          14%  { transform: rotate(-30deg); }
          21%  { transform: rotate(24deg); }
          28%  { transform: rotate(-30deg); }
          35%  { transform: rotate(24deg); }
          42%  { transform: rotate(-26deg); }
          49%  { transform: rotate(18deg); }
          56%  { transform: rotate(-22deg); }
          64%  { transform: rotate(-6deg); }
          92%  { transform: rotate(-3deg); }
          100% { transform: rotate(-30deg); }
        }
        .bb-wo { animation: bb-wo ease-in-out infinite; transform-origin: 0 0; }
        @keyframes bb-wo {
          0%   { transform: rotate(-20deg); }
          7%   { transform: rotate(32deg); }
          14%  { transform: rotate(-20deg); }
          21%  { transform: rotate(32deg); }
          28%  { transform: rotate(-20deg); }
          35%  { transform: rotate(32deg); }
          42%  { transform: rotate(-18deg); }
          49%  { transform: rotate(24deg); }
          56%  { transform: rotate(-14deg); }
          64%  { transform: rotate(4deg); }
          92%  { transform: rotate(7deg); }
          100% { transform: rotate(-20deg); }
        }
        .bb-bodybob { animation: bb-bodybob ease-in-out infinite; }
        @keyframes bb-bodybob {
          0%   { transform: translateY(0.03px); }
          7%   { transform: translateY(-0.05px); }
          14%  { transform: translateY(0.03px); }
          21%  { transform: translateY(-0.05px); }
          28%  { transform: translateY(0.03px); }
          35%  { transform: translateY(-0.05px); }
          42%  { transform: translateY(0.03px); }
          49%  { transform: translateY(-0.04px); }
          56%  { transform: translateY(0.02px); }
          64%  { transform: translateY(0px); }
          100% { transform: translateY(0.03px); }
        }

        @media (prefers-reduced-motion: reduce) {
          .bb-frond,.bb-leaf,.bb-drift,.bb-swell,.bb-wash,.bb-boatbob,.bb-sail,.bb-rod,
          .bb-lamp,.bb-reflect,.bb-meteor,.bb-dusk,.bb-sparkle,.bb-sun-core,.bb-sun-corona,.bb-sun-ambient,.bb-haze,.bb-fly,
          .bb-alt,.bb-wi,.bb-wo,.bb-bodybob { animation: none !important; }
          .bb-sun-wrap,.bb-tint,.bb-lights,.bb-night-sky,.bb-moon { transition: none !important; }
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
          <linearGradient id="bb-shore" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#f9dca6" stopOpacity="0" />
            <stop offset="0.5" stopColor="#f5d49a" stopOpacity="0.95" />
            <stop offset="1" stopColor="#fbd7a3" />
          </linearGradient>
          <linearGradient id="bb-leafg" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" stopColor="#a8d842" />
            <stop offset="1" stopColor="#3d9a1f" />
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
        <rect className="bb-dusk" width={W} height={HORIZON + 4} fill="url(#bb-dusksky)" />

        {/* Matahari: Sistem Pendaran Alami Multi-Layer */}
        <g id="bb-sun-system" className="bb-sun-wrap">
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
          <Boat part="body" {...BOATS[0]} />
        </g>

        {/* Pulau kanan (tidak dipotong, agar pohon terlihat penuh) */}
          <g>
            <path
              d="M1210 1028 L1530 1012 L1585 985 L1695 970 L1765 1005 L1860 1013 L2050 992 Q2150 972 2200 925 Q2250 905 2353 905 L2353 1030 Z"
              fill="url(#bb-sand)"
            />
            <path
              d="M2200 925 Q2250 905 2353 905 L2353 960 Q2270 950 2200 960 Z"
              fill="#fbd29a"
              opacity="0.6"
            />
            <path d="M2060 990 L2095 978 L2140 992 L2130 1004 L2060 1004 Z" fill="#8c8a98" />
            <path d="M2140 998 L2200 996 L2235 1006 L2140 1012 Z" fill="#a8a5b4" />
            <Grass x={2110} y={985} s={0.8} />
            <Palm x={2152} y={990} height={250} lean={-22} scale={1} delay={0.6} />
            <Palm x={2128} y={992} height={165} lean={-62} scale={0.95} delay={1.9} />
            <Palm x={2318} y={1012} height={165} lean={-62} scale={0.95} delay={1.2} />
          </g>

        <g clipPath="url(#bb-seaclip)">
          {/* Gelombang tengah */}
          <Sea y={1075} amp={13} wl={600} speed={15} swell={5.6} color="#19b5e0" opacity={0.38} />
          <Sea y={1160} amp={15} wl={480} speed={-12} swell={6.7} color="#5ff0fa" opacity={0.4} />
        </g>

        {/* Pulau kiri (tidak dipotong, agar pohon terlihat penuh) */}
          <g>
            <path
              d="M0 1050 Q 90 1062 200 1100 L380 1092 L430 1120 L660 1148 L0 1148 Z"
              fill="url(#bb-sand)"
            />
            <path d="M20 1100 L55 1092 L85 1102 L80 1116 L20 1116 Z" fill="#8c8a98" />
            <path d="M75 1118 L120 1104 L215 1100 L232 1118 L220 1124 L80 1124 Z" fill="#9b98a8" />
            <Grass x={22} y={1098} s={0.8} />
            <Grass x={150} y={1102} s={1.1} />
            <Palm x={35} y={1098} height={400} lean={62} scale={1} delay={0} />
            <Palm x={145} y={1102} height={272} lean={26} scale={1.05} delay={1.4} />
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
          <Fish kind="marlin" x={1760} y={1108} s={0.4} dx={-200} h={80} slot={SLOT.marlin} air={1.35} beat={3} />

          {/* ikan terbang: meluncur rendah berkelompok */}
          {[0, 1, 2].map((i) => (
            <Fish key={`fly-${i}`} kind="flying" x={860 + i * 34} y={1140 + i * 9} s={0.3} dx={250 + i * 18} h={24 + i * 3} slot={SLOT.flying + i * 0.18} air={1.5} beat={5} />
          ))}

          {/* tuna kecil di kejauhan */}
          <Fish kind="tuna" x={1420} y={1088} s={0.28} dx={-100} h={34} slot={SLOT.tunaFar} air={0.95} beat={5} />
        </g>

        {/* Perahu nelayan yang lebih dekat */}
        <Boat part="body" {...BOATS[1]} />

        {/* Tepi pantai */}
        <rect y="1330" width={W} height={H - 1330} fill="url(#bb-shore)" />
        {[0, -3.75].map((delay) => (
          <g key={delay} className="bb-wash" style={{ animationDelay: `${delay}s` }}>
            <path d={`${waveLine(1385, 14, 620, delay)} V 1470 H -620 Z`} fill="#bdf6f4" opacity="0.45" />
            <path d={waveLine(1385, 14, 620, delay)} fill="none" stroke="#ffffff" strokeWidth="11" strokeLinecap="round" />
            <path d={waveLine(1402, 12, 290, delay)} fill="none" stroke="#ffffff" strokeWidth="5" strokeLinecap="round" strokeDasharray="4 22 14 30" />
          </g>
        ))}
        <path
          d={`M0 ${H} L0 1490 Q 500 1450 1000 1485 Q 1500 1520 ${W} 1470 L${W} ${H} Z`}
          fill="#fbd7a3"
        />

        {/* Batu kanan bawah */}
        <path
          d="M1230 1568 L1490 1470 L1600 1360 L1760 1388 L1960 1425 L2100 1335 L2300 1262 L2353 1240 L2353 1568 Z"
          fill="#a29aa9"
        />
        <path
          d="M1490 1470 L1600 1360 L1760 1388 L1700 1440 Z"
          fill="#c8c2cf"
        />
        <path
          d="M1830 1568 L2000 1445 L2250 1392 L2353 1425 L2353 1568 Z"
          fill="#6e6f84"
        />
        <path
          d="M2100 1335 L2300 1262 L2353 1240 L2353 1290 L2200 1340 Z"
          fill="#bdb7c6"
        />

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

        {/* Burung-burung: ada yang ke kanan, ada yang ke kiri.
            Yang kecil/jauh lebih pelan, yang besar/dekat lebih cepat.
            Dua burung (#2 dan #3) terbang berdekatan sebagai pasangan. */}
        <g>
          <Bird top={527} size={22} duration={58} delay={-20} dir={1} flap={3.8} alt={0.9} altDur={12} />
          <Bird top={592} size={38} duration={46} delay={-6} dir={1} flap={4.6} alt={1.2} altDur={10} />
          <Bird top={618} size={30} duration={46} delay={-3.5} dir={1} flap={4.2} alt={1} altDur={11.5} />
          <Bird top={672} size={24} duration={54} delay={-30} dir={-1} flap={3.6} alt={0.8} altDur={13} />
          <Bird top={708} size={52} duration={38} delay={-14} dir={-1} flap={5.4} alt={1.5} altDur={9} />
          <Bird top={797} size={24} duration={56} delay={-38} dir={1} flap={3.4} alt={0.7} altDur={14} />
          <Bird top={541} size={8} duration={72} delay={-45} dir={-1} flap={2.8} alt={0.4} altDur={15} />
        </g>

        {/* Transisi pantai menyatu ke halaman berikutnya (#F4F7FC) */}
        <path
          d={`M0 ${H} L0 1480 Q 400 1440 900 1485 Q 1400 1530 1900 1470 Q 2150 1440 ${W} 1455 L${W} ${H} Z`}
          fill="#F4F7FC"
          opacity="0.8"
        />
        <path
          d={`M0 ${H} L0 1515 Q 500 1475 1100 1515 Q 1650 1555 2050 1505 L${W} 1510 L${W} ${H} Z`}
          fill="#F4F7FC"
        />

        {/* Lapisan malam, lalu lampu-lampu di atasnya */}
        <rect className="bb-tint" width={W} height={H} fill="url(#bb-nighttint)" />
        <g className="bb-lights">
          {BOATS.map((boat) => (
            <Boat key={boat.y} part="light" {...boat} />
          ))}
        </g>
      </svg>

      <div className="bb-night-sky">
        <div className="bb-reflect" />
        <span className="bb-meteor" />
        {NIGHT_STARS.map((star, index) => (
          <span
            key={index}
            className="bb-star"
            style={{
              left: star.x,
              top: star.y,
              width: `${star.size}px`,
              height: `${star.size}px`,
              animationDelay: `${star.delay}s`,
            }}
          />
        ))}
        <svg className="bb-moon" viewBox="0 0 100 100" aria-hidden="true">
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
          height: "clamp(120px, 18vh, 240px)",
          background:
            "linear-gradient(to bottom, transparent 0%, color-mix(in srgb, var(--color-background) 20%, transparent) 30%, color-mix(in srgb, var(--color-background) 65%, transparent) 65%, color-mix(in srgb, var(--color-background) 95%, transparent) 88%, var(--color-background) 100%)",
          pointerEvents: "none",
        }}
      />
    </div>
  );
};

export default BeachBackground;