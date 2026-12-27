import React from "react";

// angka acak yang tetap (bentuk batu tidak berubah tiap render)
const rand = (n: number) => {
  const v = Math.sin(n * 127.1) * 43758.5453;
  return v - Math.floor(v);
};

type Pt = [number, number];
const f = (p: Pt) => `${p[0].toFixed(1)} ${p[1].toFixed(1)}`;
const lerp = (a: Pt, b: Pt, t: number): Pt => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];

// poligon dengan sudut agak tumpul, seperti batu terkikis air
const rounded = (pts: Pt[]) =>
  pts
    .map((p, i) => {
      const prev = pts[(i + pts.length - 1) % pts.length];
      const next = pts[(i + 1) % pts.length];
      return `${i ? "L" : "M"}${f(lerp(p, prev, 0.22))} Q ${f(p)} ${f(lerp(p, next, 0.22))}`;
    })
    .join(" ") + " Z";

const TONES = [
  { light: "#c9c2b8", mid: "#8f877f", dark: "#4d4850" },
  { light: "#b7b3b4", mid: "#7b7680", dark: "#3f3d4b" },
  { light: "#d2c4ae", mid: "#9b8a76", dark: "#584b43" },
];

const Rock: React.FC<{
  x: number; // tengah batu
  y: number; // dasar batu
  w: number;
  h: number;
  seed: number;
  tone?: number;
}> = ({ x, y, w, h, seed, tone = 0 }) => {
  const c = TONES[tone];
  const id = `bb-rock-${seed}`;
  const top: Pt[] = Array.from({ length: 9 }, (_, i) => {
    const a = Math.PI + (Math.PI * i) / 8;
    const j = 0.84 + rand(seed + i) * 0.3;
    return [(Math.cos(a) * w * j) / 2, Math.sin(a) * h * j];
  });
  const outline = rounded([...top, [w * 0.38, h * 0.16], [-w * 0.4, h * 0.14]]);
  const ridge: Pt = [w * (rand(seed + 20) * 0.2 - 0.08), -h * 0.52];

  return (
    <g transform={`translate(${x} ${y})`}>
      {/* bayangan menempel di pasir */}
      <ellipse cx={w * 0.08} cy={h * 0.14} rx={w * 0.62} ry={h * 0.17} fill="#3b2a1c" opacity="0.28" />
      <clipPath id={id}>
        <path d={outline} />
      </clipPath>
      <path d={outline} fill={c.mid} />
      <g clipPath={`url(#${id})`}>
        {/* bidang terkena matahari (kiri atas) */}
        <path d={`M${f(top[0])} L${f(top[1])} L${f(top[2])} L${f(top[3])} L${f(top[5])} L${f(ridge)} Z`} fill={c.light} />
        {/* bidang teduh (kanan) */}
        <path d={`M${f(top[5])} L${f(top[6])} L${f(top[8])} L${w * 0.4} ${h * 0.3} L${w * 0.05} ${h * 0.3} L${f(ridge)} Z`} fill={c.dark} opacity="0.85" />
        {/* bintik tekstur */}
        {Array.from({ length: 70 }, (_, i) => (
          <circle
            key={i}
            cx={(rand(seed * 3 + i) - 0.5) * w}
            cy={-rand(seed * 7 + i) * h}
            r={0.8 + rand(seed + i * 5) * 2.6}
            fill={i % 3 ? "#2e2a30" : "#f3ede2"}
            opacity={0.28}
          />
        ))}
        {/* retakan */}
        <path
          d={`M${f(top[3])} L${f(ridge)} L${w * 0.02} ${-h * 0.24} L${w * 0.1} ${h * 0.1} M${f(ridge)} L${-w * 0.2} ${-h * 0.34} L${-w * 0.26} ${-h * 0.12}`}
          fill="none"
          stroke="#2b2730"
          strokeWidth="2"
          strokeLinejoin="round"
          opacity="0.45"
        />
        {/* bagian bawah basah dan sedikit lumut */}
        <rect x={-w} y={-h * 0.18} width={w * 2} height={h} fill="#1f1d26" opacity="0.35" />
        <path d={`M${-w / 2} ${-h * 0.18} q ${w * 0.12} -7 ${w * 0.25} 0 t ${w * 0.25} 0`} fill="none" stroke="#6f7f3a" strokeWidth="6" opacity="0.45" />
      </g>
      {/* garis cahaya di puncak */}
      <path d={`M${f(top[1])} L${f(top[2])} L${f(top[3])} L${f(top[4])}`} fill="none" stroke="#fff6e6" strokeWidth="2.5" strokeLinecap="round" opacity="0.6" />
    </g>
  );
};

const Pebbles: React.FC<{ x: number; y: number; spread: number; seed: number }> = ({ x, y, spread, seed }) => (
  <g>
    {Array.from({ length: 14 }, (_, i) => {
      const r = 4 + rand(seed + i) * 9;
      return (
        <ellipse
          key={i}
          cx={x + rand(seed + i * 3) * spread}
          cy={y + rand(seed + i * 9) * 30}
          rx={r}
          ry={r * 0.55}
          fill={TONES[i % 3].mid}
        />
      );
    })}
  </g>
);

export const LeftRocks = () => (
  <g>
    <Rock x={48} y={1112} w={74} h={32} seed={11} />
    <Rock x={150} y={1120} w={120} h={28} seed={23} tone={1} />
    <Rock x={208} y={1122} w={52} h={20} seed={31} tone={2} />
  </g>
);

export const IslandRocks = () => (
  <g>
    <Rock x={2090} y={1004} w={80} h={30} seed={41} tone={1} />
    <Rock x={2185} y={1010} w={105} h={22} seed={53} />
  </g>
);

export const RightRocks = () => (
  <g>
    <Rock x={2230} y={1450} w={300} h={150} seed={61} tone={1} />
    <Rock x={1990} y={1480} w={230} h={96} seed={73} />
    <Rock x={2320} y={1530} w={250} h={125} seed={87} tone={1} />
    <Rock x={1820} y={1505} w={150} h={58} seed={97} tone={2} />
    <Rock x={2130} y={1525} w={170} h={66} seed={103} />
    <Pebbles x={1700} y={1490} spread={420} seed={7} />
  </g>
);