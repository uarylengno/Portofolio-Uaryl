// ============================================================
// IMPORT
// ============================================================
import { useEffect, useId, useRef, useState } from 'react';
import {
  motion,
  AnimatePresence,
  useInView,
  useReducedMotion,
  useMotionValue,
  useSpring,
  useTransform,
  useMotionTemplate,
  MotionConfig,
  type Variants,
} from 'motion/react';
import {
  Mail,
  Phone,
  Instagram,
  Linkedin,
  Youtube,
  X,
  Trophy,
  Medal,
  Send,
  type LucideIcon,
} from 'lucide-react';

import { APP_CONFIG } from '../appConfig';
import { APP_CONFIG_EN } from '../appConfigEn';
import { useLanguage } from '../contexts/LanguageContext';
import { ImageWithFallback } from './ImageWithFallback';
import FlyingRocket from './FlyingRocket';

// ============================================================
// TIPE DATA & KONSTANTA
// ============================================================

// Bentuk data satu sertifikat (diambil dari appConfig)
type CertificateCategory = 'achievement' | 'non-achievement' | 'committee';

type Certificate = {
  title: string;
  issuer: string;
  year: string;
  image: string;
  category?: CertificateCategory;
  rank?: string;        // opsional: peringkat, mis. "Juara 1"
  competition?: string; // opsional: nama lomba
};

// Class untuk lingkaran ikon (dipakai di kontak & sosial media)
const ICON_CIRCLE = 'w-12 h-12 rounded-full bg-surface-white/10 flex items-center justify-center';

// Class untuk tombol sosial media (lingkaran + efek hover)
const SOCIAL_BUTTON = `${ICON_CIRCLE} hover:bg-accent hover:text-dark transition-colors`;

// Class untuk kolom isian form
const INPUT_CLASS =
  'w-full bg-background border border-gray-200 rounded-xl px-4 py-3 outline-none focus:border-primary focus:ring-2 focus:ring-primary/20 transition-all';

// Class untuk label form
const LABEL_CLASS = 'block text-sm font-bold tracking-wider text-muted uppercase';

// Kategori sertifikat (jika kosong, ditentukan dari ada/tidaknya peringkat)
const getCategory = (cert: Certificate): CertificateCategory =>
  cert.category ?? (cert.rank?.trim() ? 'achievement' : 'non-achievement');

// Ambil angka peringkat dari teks, mis. "Juara 1" atau "1st Place" -> 1
const getRankNumber = (rank?: string) => Number(rank?.match(/\d+/)?.[0]) || 0;

// Warna lencana sesuai peringkat (1 = hijau neon, 2 = perak, 3 = perunggu)
const MEDAL_STYLE: Record<number, string> = {
  1: 'bg-accent text-dark',
  2: 'bg-gray-200 text-dark',
  3: 'bg-orange-300 text-dark',
};

// ============================================================
// SECTION 1: CERTIFICATES & AWARDS
// ============================================================

// ---------- Pengaturan animasi Certificates ----------
const TITLE: Variants = { hidden: {}, show: { transition: { staggerChildren: 0.045 } } };

const TITLE_LETTER: Variants = {
  hidden: { y: '110%', rotate: 12 },
  show: { y: 0, rotate: 0, transition: { type: 'spring', stiffness: 220, damping: 18 } },
};

const GRID: Variants = {
  hidden: {},
  show: { transition: { staggerChildren: 0.1 } },
  exit: { transition: { staggerChildren: 0.04 } },
};

// Kartu "dibagikan" seperti kartu remi
const CARD: Variants = {
  hidden: { opacity: 0, y: 90, rotateX: -55, rotateZ: -5, scale: 0.85 },
  show: {
    opacity: 1,
    y: 0,
    rotateX: 0,
    rotateZ: 0,
    scale: 1,
    transition: { type: 'spring', stiffness: 130, damping: 15 },
  },
  exit: { opacity: 0, y: -40, scale: 0.85, transition: { duration: 0.2 } },
};

// Kartu 3D dengan kilau hologram
function CertificateCard({ cert, onOpen }: { cert: Certificate; onOpen: () => void }) {
  const reduceMotion = useReducedMotion();
  const px = useMotionValue(0.5);
  const py = useMotionValue(0.5);
  const rotateX = useSpring(useTransform(py, [0, 1], [10, -10]), { stiffness: 180, damping: 18 });
  const rotateY = useSpring(useTransform(px, [0, 1], [-12, 12]), { stiffness: 180, damping: 18 });
  const glareX = useTransform(px, (v) => `${v * 100}%`);
  const glareY = useTransform(py, (v) => `${v * 100}%`);
  const glare = useMotionTemplate`radial-gradient(circle at ${glareX} ${glareY}, rgba(255,255,255,0.35), rgba(120,200,255,0.15) 25%, rgba(255,120,220,0.1) 40%, transparent 65%)`;

  const rankNumber = getRankNumber(cert.rank);
  const medal = MEDAL_STYLE[rankNumber] ?? 'bg-surface-white/20 text-surface-white';

  const move = (e: React.PointerEvent<HTMLButtonElement>) => {
    if (reduceMotion || e.pointerType !== 'mouse') return;
    const box = e.currentTarget.getBoundingClientRect();
    px.set((e.clientX - box.left) / box.width);
    py.set((e.clientY - box.top) / box.height);
  };

  const reset = () => {
    px.set(0.5);
    py.set(0.5);
  };

  return (
    <motion.div
      variants={CARD}
      className="flex w-full sm:w-[calc(50%-0.75rem)] lg:w-[calc(33.333%-1rem)]"
      style={{ transformPerspective: 1000 }}
    >
      <motion.button
        type="button"
        onClick={onOpen}
        onPointerMove={move}
        onPointerLeave={reset}
        whileHover={{ y: -10 }}
        whileTap={{ scale: 0.96 }}
        style={{ rotateX, rotateY, transformPerspective: 900 }}
        className="group relative flex w-full flex-col rounded-[2rem] p-[2px] text-left overflow-hidden bg-surface-white/10"
      >
        {/* Garis tepi cahaya yang berputar saat hover */}
        <span
          aria-hidden="true"
          className="absolute -inset-[60%] opacity-0 transition-opacity duration-300 group-hover:opacity-100 group-focus-visible:opacity-100 motion-safe:animate-[spin_4s_linear_infinite]"
          style={{
            background:
              'conic-gradient(transparent 0 60%, var(--color-accent, #c6ff00) 75%, transparent 85%)',
          }}
        />

        <div className="relative flex h-full flex-col rounded-[calc(2rem-2px)] bg-dark p-3">
          <div className="relative flex aspect-[4/3] items-center justify-center overflow-hidden rounded-3xl bg-surface-white/10">
            {cert.image ? (
              <ImageWithFallback
                src={cert.image}
                alt={cert.title}
                className="h-full w-full object-contain transition-transform duration-500 group-hover:scale-110"
              />
            ) : (
              <Trophy size={48} className="text-accent/70" aria-hidden="true" />
            )}

            {/* Sapuan kilau */}
            <span
              aria-hidden="true"
              className="pointer-events-none absolute inset-y-0 -left-1/2 w-1/3 -skew-x-12 bg-white/30 blur-md transition-all duration-700 group-hover:left-[130%]"
            />

            {cert.rank && (
              <motion.div
                animate={reduceMotion ? undefined : { rotate: [0, -6, 6, -3, 0] }}
                transition={{ duration: 1.2, repeat: Infinity, repeatDelay: 2.5 }}
                style={{ transformOrigin: 'top center' }}
                className={`absolute top-3 left-3 flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-black shadow-lg ${medal}`}
              >
                {rankNumber > 0 && rankNumber <= 3 ? <Medal size={14} /> : <Trophy size={14} />}
                {cert.rank}
              </motion.div>
            )}

            <div className="absolute bottom-3 right-3 bg-dark/70 backdrop-blur-md text-surface-white text-xs font-bold px-3 py-1.5 rounded-full">
              {cert.year}
            </div>
          </div>

          <div className="p-4 pb-3">
            <h4 className="font-black text-lg leading-snug mb-2 group-hover:text-accent transition-colors">
              {cert.title}
            </h4>
            <p className="text-surface-white/60 text-sm font-medium">{cert.issuer}</p>
          </div>
        </div>

        {/* Pantulan hologram mengikuti kursor */}
        <motion.span
          aria-hidden="true"
          style={{ background: glare }}
          className="pointer-events-none absolute inset-0 opacity-0 transition-opacity duration-300 group-hover:opacity-100"
        />
      </motion.button>
    </motion.div>
  );
}

// ---------- Pengaturan perayaan juara (silakan diubah sesuai selera) ----------
const CONFETTI_SOUND = true; // ubah ke false jika tidak ingin ada suara
const CONFETTI_DELAY = 2.2; // lama suasana tegang (detik) sebelum meledak
const CONFETTI_COLORS = ['#c6ff00', '#38bdf8', '#f472b6', '#a78bfa', '#fb7185', '#ffffff'];
const GOLD_COLORS = ['#ffd700', '#ffec8b', '#f5b301', '#fff4c2'];

type Piece = {
  shape: 'paper' | 'dot' | 'star' | 'ribbon';
  delay: number; // kapan diluncurkan (detik)
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  depth: number; // jarak: kecil = jauh, besar = dekat ke mata
  color: string;
  gold: boolean; // kertas emas mengkilap
  angle: number;
  spin: number;
  flip: number;
  flipSpeed: number;
  sway: number; // arah sumbu jungkir balik
  drag: number;
  bend: number; // seberapa tertekuk kertasnya
  trail: { x: number; y: number; px: number; py: number }[]; // ruas pita
};

type Spark = {
  delay: number;
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number; // sisa umur (detik)
  color: string;
};

const random = (min: number, max: number) => min + Math.random() * (max - min);
const pickColor = (colors: string[]) => colors[Math.floor(Math.random() * colors.length)];

// Konfeti: meriam kiri & kanan, ledakan tengah, lalu hujan emas
function createPieces(width: number, height: number): Piece[] {
  const pieces: Piece[] = [];
  const density = width < 640 ? 0.42 : 0.75; // layar HP lebih sedikit agar tetap lancar

  const add = (
    total: number,
    delay: number,
    launch: (drag: number) => { x: number; y: number; vx: number; vy: number },
    goldChance = 0.35
  ) => {
    for (let i = 0; i < Math.round(total * density); i++) {
      const pick = Math.random();
      const shape: Piece['shape'] =
        pick < 0.74 ? 'paper' : pick < 0.82 ? 'dot' : pick < 0.89 ? 'star' : 'ribbon';
      const drag = random(2, 3.4);
      const gold = Math.random() < goldChance;
      // sebagian kecil terbang sangat dekat ke "kamera" sehingga terlihat besar
      const depth = Math.random() < 0.05 ? random(2, 3.2) : random(0.55, 1.35);

      pieces.push({
        shape,
        drag,
        depth,
        gold,
        delay: delay + random(0, 0.15),
        ...launch(drag),
        size: random(9, 17),
        color: pickColor(gold ? GOLD_COLORS : CONFETTI_COLORS),
        angle: random(0, Math.PI * 2),
        spin: random(-6, 6),
        flip: random(0, Math.PI * 2),
        flipSpeed: random(5, 17),
        sway: random(0, Math.PI * 2),
        bend: random(0.25, 0.8),
        trail: [],
      });
    }
  };

  const cannon = (side: 0 | 1, total: number, delay: number) =>
    add(total, delay, (drag) => {
      const x = side === 0 ? -10 : width + 10;
      const y = height + 10;
      const targetX = side === 0 ? random(0, 0.85) * width : random(0.15, 1) * width;
      const targetY = random(-0.15, 0.65) * height;
      return { x, y, vx: (targetX - x) * drag * 1.05, vy: (targetY - y) * drag * 1.1 };
    });

  const burst = (total: number, delay: number) =>
    add(total, delay, (drag) => {
      const direction = random(0, Math.PI * 2);
      const reach = Math.sqrt(Math.random()) * Math.max(width, height) * 0.7;
      return {
        x: width / 2,
        y: height / 2,
        vx: Math.cos(direction) * reach * drag,
        vy: Math.sin(direction) * reach * drag - 300,
      };
    });

  burst(220, CONFETTI_DELAY);
  cannon(0, 120, CONFETTI_DELAY);
  cannon(1, 120, CONFETTI_DELAY);
  cannon(0, 80, CONFETTI_DELAY + 0.6);
  cannon(1, 80, CONFETTI_DELAY + 0.6);
  cannon(0, 60, CONFETTI_DELAY + 1.5);
  cannon(1, 60, CONFETTI_DELAY + 1.5);

  // Hujan emas dari atas
  for (let wave = 0; wave < 20; wave++) {
    add(
      10,
      CONFETTI_DELAY + 1 + wave * 0.16,
      () => ({
        x: random(0, width),
        y: random(-90, -20),
        vx: random(-60, 60),
        vy: random(40, 180),
      }),
      0.75
    );
  }

  return pieces;
}

// Jadwal kembang api: [posisi x, posisi y, waktu setelah ledakan]
const FIREWORKS = [
  [0.18, 0.24, 0.25],
  [0.82, 0.2, 0.55],
  [0.5, 0.12, 0.95],
  [0.1, 0.55, 1.45],
  [0.9, 0.5, 1.8],
  [0.3, 0.15, 2.3],
  [0.72, 0.14, 2.7],
];

function createSparks(width: number, height: number): Spark[] {
  const total = width < 640 ? 45 : 80;
  return FIREWORKS.flatMap(([px, py, time]) => {
    const color = pickColor([...CONFETTI_COLORS, ...GOLD_COLORS]);
    const power = random(320, 480);
    return Array.from({ length: total }, () => {
      const direction = random(0, Math.PI * 2);
      const speed = power * random(0.55, 1);
      return {
        delay: CONFETTI_DELAY + time,
        x: width * px,
        y: height * py,
        vx: Math.cos(direction) * speed,
        vy: Math.sin(direction) * speed,
        life: random(0.9, 1.5),
        color,
      };
    });
  });
}

// Semua suara dibuat langsung oleh browser: drumroll, dentuman, kembang api, fanfare
function playCelebrationSound() {
  if (!window.AudioContext) return undefined;
  const audio = new AudioContext();
  void audio.resume();
  const now = audio.currentTime;

  const noise = (time: number, length: number, volume: number, decay: number) => {
    const buffer = audio.createBuffer(1, Math.floor(audio.sampleRate * length), audio.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < data.length; i++) {
      data[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / data.length, decay);
    }
    const source = audio.createBufferSource();
    const gain = audio.createGain();
    source.buffer = buffer;
    gain.gain.value = volume;
    source.connect(gain).connect(audio.destination);
    source.start(now + time);
  };

  const tone = (
    time: number,
    length: number,
    from: number,
    to: number,
    volume: number,
    type: OscillatorType
  ) => {
    const oscillator = audio.createOscillator();
    const gain = audio.createGain();
    oscillator.type = type;
    oscillator.frequency.setValueAtTime(from, now + time);
    oscillator.frequency.exponentialRampToValueAtTime(to, now + time + length);
    gain.gain.setValueAtTime(volume, now + time);
    gain.gain.exponentialRampToValueAtTime(0.001, now + time + length);
    oscillator.connect(gain).connect(audio.destination);
    oscillator.start(now + time);
    oscillator.stop(now + time + length);
  };

  // drumroll yang makin keras
  for (let time = 0; time < CONFETTI_DELAY - 0.1; time += 0.045) {
    noise(time, 0.05, 0.04 + (time / CONFETTI_DELAY) * 0.18, 3);
  }

  // dentuman besar
  tone(CONFETTI_DELAY, 0.8, 160, 35, 0.6, 'sine');
  noise(CONFETTI_DELAY, 0.6, 0.45, 4);

  // letupan kembang api
  FIREWORKS.forEach(([, , time]) => noise(CONFETTI_DELAY + time, 0.3, 0.16, 5));

  // fanfare kemenangan: do - mi - sol - DO
  [523, 659, 784, 1047].forEach((frequency, i) => {
    const length = i === 3 ? 1.1 : 0.18;
    tone(CONFETTI_DELAY + 0.15 + i * 0.14, length, frequency, frequency, 0.12, 'triangle');
    tone(CONFETTI_DELAY + 0.15 + i * 0.14, length, frequency / 2, frequency / 2, 0.08, 'square');
  });

  return audio;
}

const SPRITE = 48; // ukuran gambar tekstur (piksel)

// tinggi tumpukan konfeti di lantai: menggunduk di beberapa tempat, tipis di tempat lain
const heapAt = (x: number) => {
  const mound = Math.max(0, (Math.sin(x * 0.011) + Math.sin(x * 0.027 + 2) + Math.sin(x * 0.063 + 4) * 0.5 + 1.2) / 3.7);
  return 4 + Math.pow(Math.random(), 1.7) * (10 + mound * mound * 95);
};

// Membuat gambar tekstur satu potong konfeti: serat kertas, atau garis kilau untuk foil emas
function createTexture(shape: Piece['shape'], color: string, gold: boolean) {
  const sprite = document.createElement('canvas');
  sprite.width = SPRITE;
  sprite.height = SPRITE;
  const g = sprite.getContext('2d')!;
  const half = SPRITE / 2;

  g.beginPath();
  if (shape === 'dot') {
    g.arc(half, half, half - 2, 0, Math.PI * 2);
  } else if (shape === 'star') {
    for (let i = 0; i < 10; i++) {
      const radius = i % 2 === 0 ? half - 1 : half * 0.45;
      const a = (i / 10) * Math.PI * 2 - Math.PI / 2;
      g.lineTo(half + Math.cos(a) * radius, half + Math.sin(a) * radius);
    }
  } else {
    g.rect(1, 1, SPRITE - 2, SPRITE - 2);
  }
  g.clip();

  g.fillStyle = color;
  g.fillRect(0, 0, SPRITE, SPRITE);

  // gradasi cahaya
  const light = g.createLinearGradient(0, 0, SPRITE, SPRITE);
  light.addColorStop(0, 'rgba(255,255,255,0.35)');
  light.addColorStop(0.5, 'rgba(255,255,255,0)');
  light.addColorStop(1, 'rgba(0,0,0,0.25)');
  g.fillStyle = light;
  g.fillRect(0, 0, SPRITE, SPRITE);

  if (gold) {
    // foil: garis-garis pantulan yang tidak rata
    for (let i = 0; i < 16; i++) {
      g.strokeStyle = i % 2 ? 'rgba(255,255,255,0.55)' : 'rgba(120,75,0,0.4)';
      g.lineWidth = random(1, 4);
      const x = random(-half, SPRITE);
      g.beginPath();
      g.moveTo(x, 0);
      g.lineTo(x + half, SPRITE);
      g.stroke();
    }
  }

  // bintik serat kertas
  for (let i = 0; i < 260; i++) {
    g.fillStyle = Math.random() < 0.5 ? 'rgba(255,255,255,0.3)' : 'rgba(0,0,0,0.22)';
    g.fillRect(random(0, SPRITE), random(0, SPRITE), 1.5, 1.5);
  }

  return sprite;
}

// Tekstur gelombang kejut: kepulan debu dan percikan dengan tepi tidak beraturan
function createShockTexture() {
  const size = 1024;
  const center = size / 2;
  const edge = center * 0.78;
  const sprite = document.createElement('canvas');
  sprite.width = size;
  sprite.height = size;
  const g = sprite.getContext('2d')!;
  g.translate(center, center);
  g.globalCompositeOperation = 'lighter';
  g.lineCap = 'round';

  // jari-jari tepi dibuat bergelombang acak
  const seeds = [random(0, 6), random(0, 6), random(0, 6)];
  const rim = (a: number) =>
    edge + Math.sin(a * 3 + seeds[0]) * 26 + Math.sin(a * 7 + seeds[1]) * 17 + Math.sin(a * 17 + seeds[2]) * 9;
  // sebagian sisi tebal, sebagian menipis atau terputus
  const thickness = (a: number) => Math.max(0, 0.55 + Math.sin(a * 2 + seeds[1]) * 0.35 + Math.sin(a * 5 + seeds[2]) * 0.3);

  const puff = (x: number, y: number, radius: number, color: string, alpha: number) => {
    const glow = g.createRadialGradient(x, y, 0, x, y, radius);
    glow.addColorStop(0, `rgba(${color},${alpha})`);
    glow.addColorStop(1, `rgba(${color},0)`);
    g.fillStyle = glow;
    g.fillRect(x - radius, y - radius, radius * 2, radius * 2);
  };

  // kepulan debu
  for (let i = 0; i < 520; i++) {
    const a = random(0, Math.PI * 2);
    const r = rim(a) - Math.pow(Math.random(), 1.8) * 120 + random(-14, 22);
    puff(Math.cos(a) * r, Math.sin(a) * r, random(10, 46), i % 3 ? '255,170,80' : '255,235,200', thickness(a) * random(0.04, 0.17));
  }

  // percikan yang terlempar keluar
  for (let i = 0; i < 700; i++) {
    const a = random(0, Math.PI * 2);
    const outer = rim(a) + Math.pow(Math.random(), 3) * 100;
    const inner = outer - random(8, 110);
    g.strokeStyle = `rgba(255, ${random(190, 250) | 0}, ${random(120, 220) | 0}, ${thickness(a) * random(0.08, 0.45)})`;
    g.lineWidth = random(0.6, 2.6);
    g.beginPath();
    g.moveTo(Math.cos(a) * inner, Math.sin(a) * inner);
    g.lineTo(Math.cos(a) * outer, Math.sin(a) * outer);
    g.stroke();
  }

  // butiran bara
  for (let i = 0; i < 1800; i++) {
    const a = random(0, Math.PI * 2);
    const r = rim(a) + (Math.random() - 0.65) * Math.random() * 170;
    g.fillStyle = `rgba(255, ${random(190, 255) | 0}, ${random(120, 220) | 0}, ${random(0.15, 0.8)})`;
    g.beginPath();
    g.arc(Math.cos(a) * r, Math.sin(a) * r, random(0.5, 2.6), 0, Math.PI * 2);
    g.fill();
  }

  return sprite;
}

// Konfeti 3D + kembang api (digambar di canvas)
function Confetti() {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext('2d');
    if (!canvas || !ctx) return;

    let width = 0;
    let height = 0;
    let ratio = 1;

    const resize = () => {
      ratio = Math.min(window.devicePixelRatio || 1, 1.25);
      width = canvas.clientWidth;
      height = canvas.clientHeight;
      canvas.width = width * ratio;
      canvas.height = height * ratio;
      ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
    };

    resize();
    window.addEventListener('resize', resize);

    let pieces = createPieces(width, height);
    let sparks = createSparks(width, height);
    const audio = CONFETTI_SOUND ? playCelebrationSound() : undefined;
    const shock = createShockTexture();
    // tempat tiap konfeti mendarat di dasar layar
    const floors = new WeakMap<Piece, number>();
    const landed = new WeakSet<Piece>();

    // tekstur cukup dibuat sekali per bentuk & warna, lalu dipakai berulang
    const textures = new Map<string, HTMLCanvasElement>();
    const textureOf = (piece: Piece) => {
      const key = `${piece.shape}-${piece.color}-${piece.gold}`;
      let texture = textures.get(key);
      if (!texture) {
        texture = createTexture(piece.shape, piece.color, piece.gold);
        textures.set(key, texture);
      }
      return texture;
    };

    const shadowOf = (shape: Piece['shape']) => {
      let shadow = textures.get(shape);
      if (!shadow) {
        shadow = createTexture(shape, '#000', false);
        const g = shadow.getContext('2d')!;
        g.globalCompositeOperation = 'source-in';
        g.fillStyle = '#000';
        g.fillRect(0, 0, SPRITE, SPRITE);
        textures.set(shape, shadow);
      }
      return shadow;
    };

    // Menggambar separuh kertas yang dimiringkan secara 3D. side: -1 = kiri, 1 = kanan
    const drawHalf = (p: Piece, side: -1 | 1, alpha: number) => {
      const tilt = p.flip + side * p.bend * 0.5 * (1 + Math.sin(p.flip * 0.7));
      const cos = Math.cos(tilt);
      const sin = Math.sin(tilt);
      const ax = Math.cos(p.sway); // sumbu jungkir balik
      const ay = Math.sin(p.sway);

      // memutar satu sisi kertas di ruang 3D
      const rotate = (x: number, y: number) => {
        const along = (x * ax + y * ay) * (1 - cos);
        return { x: x * cos + ax * along, y: y * cos + ay * along, z: (ax * y - ay * x) * sin };
      };
      const u = rotate(Math.cos(p.angle), Math.sin(p.angle));
      const v = rotate(-Math.sin(p.angle), Math.cos(p.angle));

      const size = p.size * p.depth;
      const long = p.shape === 'paper' ? size * 1.25 : size;
      const short = p.shape === 'paper' ? size * 0.75 : size;
      const scaleU = (long / SPRITE) * ratio;
      const scaleV = (short / SPRITE) * ratio;

      ctx.setTransform(
        u.x * scaleU,
        u.y * scaleU,
        v.x * scaleV,
        v.y * scaleV,
        p.x * ratio,
        p.y * ratio
      );

      const texture = textureOf(p);
      const sourceX = side < 0 ? 0 : SPRITE / 2;
      const targetX = side < 0 ? -SPRITE / 2 : 0;
      const draw = () =>
        ctx.drawImage(texture, sourceX, 0, SPRITE / 2, SPRITE, targetX, -SPRITE / 2, SPRITE / 2, SPRITE);

      // seberapa menghadap ke mata (nz) menentukan terang-gelapnya
      const nz = u.x * v.y - u.y * v.x;
      ctx.globalAlpha = alpha;
      draw();

      // sisi belakang / miring jadi lebih gelap (memakai siluet hitam)
      const shade = nz < 0 ? 0.35 : Math.max(0, 0.7 - nz) * 0.6;
      if (shade > 0.03) {
        ctx.globalAlpha = alpha * shade;
        ctx.drawImage(shadowOf(p.shape), sourceX, 0, SPRITE / 2, SPRITE, targetX, -SPRITE / 2, SPRITE / 2, SPRITE);
      }

      // kilau saat permukaan memantulkan cahaya
      const glint = Math.pow(Math.max(0, u.z * 0.6 + Math.abs(nz) * 0.8), 10);
      if (glint > 0.08) {
        ctx.globalCompositeOperation = 'lighter';
        ctx.globalAlpha = alpha * Math.min(1, glint) * (p.gold ? 0.9 : 0.35);
        draw();
        ctx.globalCompositeOperation = 'source-over';
      }
    };

    // Pita lentur: tiap ruas mengikuti ruas di depannya seperti tali sungguhan
    const drawRibbon = (p: Piece, dt: number, alpha: number) => {
      const segment = 6 * p.depth;
      if (!p.trail.length) {
        p.trail = Array.from({ length: 16 }, () => ({ x: p.x, y: p.y, px: p.x, py: p.y }));
      }
      p.trail[0].x = p.x;
      p.trail[0].y = p.y;

      for (let i = 1; i < p.trail.length; i++) {
        const node = p.trail[i];
        const vx = (node.x - node.px) * 0.92;
        const vy = (node.y - node.py) * 0.92;
        node.px = node.x;
        node.py = node.y;
        node.x += vx + Math.sin(p.flip * 0.6 + i * 0.7) * 30 * dt;
        node.y += vy + 900 * dt * dt;
        node.y = Math.min(node.y, floors.get(p) ?? node.y);

        const lead = p.trail[i - 1];
        const dx = node.x - lead.x;
        const dy = node.y - lead.y;
        const distance = Math.hypot(dx, dy) || 1;
        if (distance > segment) {
          node.x = lead.x + (dx / distance) * segment;
          node.y = lead.y + (dy / distance) * segment;
        }
      }

      ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
      // dua titik tepi pita di tiap ruas; lebarnya mengecil saat pita terpuntir
      const depth = Math.min(p.depth, 1.3);
      const edges = p.trail.map((node, i) => {
        const before = p.trail[Math.max(i - 1, 0)];
        const after = p.trail[Math.min(i + 1, p.trail.length - 1)];
        const dx = after.x - before.x;
        const dy = after.y - before.y;
        const length = Math.hypot(dx, dy) || 1;
        const half = Math.cos(p.flip * 0.5 + i * 0.45) * 3.5 * depth;
        const ox = (-dy / length) * half;
        const oy = (dx / length) * half;
        return { lx: node.x + ox, ly: node.y + oy, rx: node.x - ox, ry: node.y - oy };
      });

      for (let i = 1; i < edges.length; i++) {
        const from = edges[i - 1];
        const to = edges[i];
        const twist = Math.cos(p.flip * 0.5 + i * 0.45);
        ctx.beginPath();
        ctx.moveTo(from.lx, from.ly);
        ctx.lineTo(to.lx, to.ly);
        ctx.lineTo(to.rx, to.ry);
        ctx.lineTo(from.rx, from.ry);
        ctx.closePath();
        ctx.globalAlpha = alpha;
        ctx.fillStyle = p.color;
        ctx.fill();
        // sisi depan lebih terang, sisi belakang lebih gelap
        ctx.globalAlpha = alpha * Math.abs(twist) * 0.3;
        ctx.fillStyle = twist > 0 ? '#fff' : '#000';
        ctx.fill();
      }
    };

    let frame = 0;
    const start = performance.now();
    let previous = start;

    const draw = (now: number) => {
      const dt = Math.min(Math.max((now - previous) / 1000, 0), 0.033);
      previous = now;
      const elapsed = (now - start) / 1000;

      ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
      ctx.clearRect(0, 0, width, height);
      // Memudar mulai detik ke-8.5, hilang total di detik ke-10
      const fade = Math.min(1, Math.max(0, (11.5 - elapsed) / 1.5));

      // ---------- Gelombang kejut (tiga lapis) ----------
      ctx.globalCompositeOperation = 'lighter';
      [
        // [mulai, durasi, ukuran, terang]
        [0, 0.9, 1, 1],
        [0.14, 1.1, 0.75, 0.7],
        [0.3, 1.5, 0.55, 0.45],
      ].forEach(([offset, duration, scale, strength], i) => {
        const t = (elapsed - CONFETTI_DELAY - offset) / duration;
        if (t <= 0 || t >= 1) return;
        // meledak sangat cepat lalu melambat
        const radius = (1 - Math.pow(1 - t, 3)) * Math.hypot(width, height) * 0.75 * scale;
        ctx.save();
        ctx.translate(width / 2, height / 2);
        ctx.rotate(i * 2.1 + t * 0.25);
        ctx.globalAlpha = Math.pow(1 - t, 1.6) * strength;
        ctx.drawImage(shock, -radius, -radius, radius * 2, radius * 2);
        ctx.restore();
      });
      ctx.globalCompositeOperation = 'source-over';

      // ---------- Konfeti ----------
      pieces = pieces.filter((p) => {
        if (elapsed < p.delay) return true;

        // titik mendarat baru ditentukan saat sudah dekat lantai, sesuai posisinya
        let floor = floors.get(p) ?? height + 200;
        if (!floors.has(p) && p.vy > 0 && p.y > height - 150) {
          floor = height - heapAt(p.x);
          floors.set(p, floor);
        }

        // yang sudah mendarat diam tergeletak
        if (!landed.has(p)) {
          // arah hadap permukaan kertas (menentukan bagaimana udara menahannya)
          const nx = Math.sin(p.sway) * Math.sin(p.flip);
          const ny = -Math.cos(p.sway) * Math.sin(p.flip);
          // angin berputar-putar, berbeda di tiap titik layar
          const wind =
            Math.sin(p.y * 0.008 + elapsed * 1.7) * 55 + Math.sin(p.x * 0.005 - elapsed * 1.1) * 40;
          const speed = Math.hypot(p.vx, p.vy);
          const rising = p.vy < 0;

          if (speed > 320 && (rising || Math.abs(p.vx) > 250)) {
            // baru ditembakkan: melesat lalu direm udara dengan cepat
            const air = Math.exp(-p.drag * dt);
            p.vx *= air;
            p.vy = p.vy * air + 620 * dt;
            p.flip += p.flipSpeed * 1.4 * dt;
          } else {
            // jatuh: tertahan jika datar, meluncur cepat jika miring
            const rx = p.vx - wind;
            const normal = rx * nx + p.vy * ny;
            const flat = 1 - Math.exp(-4.5 * dt);
            const edge = Math.exp(-1.2 * dt);
            p.vx = wind + (rx - normal * nx * flat) * edge;
            p.vy = (p.vy - normal * ny * flat) * edge + 1250 * dt;
            p.flip += p.flipSpeed * (0.45 + speed / 700) * dt;
          }

          p.angle += p.spin * 0.4 * dt;
          p.sway += p.spin * 0.25 * dt;
          p.x += p.vx * dt * (0.75 + p.depth * 0.25);
          p.y += p.vy * dt * (0.75 + p.depth * 0.25);

          if (p.vy > 0 && p.y >= floor) {
            landed.add(p);
            p.y = floor;
            p.sway = random(-0.5, 0.5); // rebah, masing-masing sedikit miring
            p.flip = random(0.7, 1.35);
            p.bend *= 0.3;
          }
        }

        const alpha = fade * (p.depth > 1.9 ? 0.75 : 1);
        if (p.shape === 'ribbon') {
          drawRibbon(p, dt, alpha);
        } else {
          drawHalf(p, -1, alpha);
          drawHalf(p, 1, alpha);
        }
        return true;
      });

      // ---------- Kembang api (bercahaya) ----------
      ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
      ctx.globalCompositeOperation = 'lighter';
      ctx.lineCap = 'round';
      sparks = sparks.filter((spark) => {
        if (elapsed < spark.delay) return true;
        const air = Math.exp(-2.2 * dt);
        spark.vx *= air;
        spark.vy = spark.vy * air + 220 * dt;
        spark.x += spark.vx * dt;
        spark.y += spark.vy * dt;
        spark.life -= dt;
        if (spark.life <= 0) return false;

        ctx.globalAlpha = Math.min(1, spark.life) * fade;
        ctx.strokeStyle = spark.color;
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.moveTo(spark.x, spark.y);
        ctx.lineTo(spark.x - spark.vx * 0.06, spark.y - spark.vy * 0.06);
        ctx.stroke();
        return true;
      });
      ctx.globalCompositeOperation = 'source-over';
      ctx.globalAlpha = 1;

      if ((pieces.length || sparks.length) && fade > 0) {
        frame = requestAnimationFrame(draw);
      } else {
        ctx.clearRect(0, 0, width, height);
      }
    };

    frame = requestAnimationFrame(draw);

    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener('resize', resize);
      audio?.close();
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 z-40 h-full w-full"
    />
  );
}

// ---------- Piala emas 3D (digambar di canvas, tanpa file gambar) ----------
type Point3 = { x: number; y: number; z: number };
type Face = { points: Point3[]; normal: Point3; kind: 'gold' | 'marble'; grain: number };

// angka acak yang tetap, supaya tekstur tidak berkedip saat berputar
const hash = (a: number, b: number) => {
  const v = Math.sin(a * 127.1 + b * 311.7) * 43758.5453;
  return v - Math.floor(v);
};

// Permukaan dari deretan cincin titik (dipakai untuk badan piala, alas, dan gagang)
function joinRings(rings: Point3[][], kind: Face['kind'], faces: Face[]) {
  for (let i = 0; i < rings.length - 1; i++) {
    const count = rings[i].length;
    for (let j = 0; j < count; j++) {
      const a = rings[i][j];
      const b = rings[i][(j + 1) % count];
      const c = rings[i + 1][(j + 1) % count];
      const d = rings[i + 1][j];
      const u = { x: c.x - a.x, y: c.y - a.y, z: c.z - a.z };
      const v = { x: d.x - b.x, y: d.y - b.y, z: d.z - b.z };
      const n = { x: u.y * v.z - u.z * v.y, y: u.z * v.x - u.x * v.z, z: u.x * v.y - u.y * v.x };
      const length = Math.hypot(n.x, n.y, n.z) || 1;
      faces.push({
        points: [a, b, c, d],
        normal: { x: n.x / length, y: n.y / length, z: n.z / length },
        kind,
        grain: hash(i, j),
      });
    }
  }
}

// Bentuk yang diputar mengelilingi sumbu tegak. profile = [jari-jari, tinggi]
function lathe(profile: number[][], segments: number) {
  return profile.map(([radius, y]) =>
    Array.from({ length: segments }, (_, j) => {
      const a = (j / segments) * Math.PI * 2;
      return { x: Math.cos(a) * radius, y, z: Math.sin(a) * radius };
    })
  );
}

// menambah titik di antara profil agar lengkungan piala halus, tidak bersegi
function smoothProfile(points: number[][], steps = 3) {
  const result: number[][] = [];
  for (let i = 0; i < points.length - 1; i++) {
    const p0 = points[Math.max(i - 1, 0)];
    const p1 = points[i];
    const p2 = points[i + 1];
    const p3 = points[Math.min(i + 2, points.length - 1)];
    for (let k = 0; k < steps; k++) {
      const u = k / steps;
      result.push(
        [0, 1].map(
          (axis) =>
            0.5 *
            (2 * p1[axis] +
              (p2[axis] - p0[axis]) * u +
              (2 * p0[axis] - 5 * p1[axis] + 4 * p2[axis] - p3[axis]) * u * u +
              (3 * p1[axis] - p0[axis] - 3 * p2[axis] + p3[axis]) * u * u * u)
        )
      );
    }
  }
  result.push(points[points.length - 1]);
  return result;
}

function createTrophy(lite = false) {
  const faces: Face[] = [];
  const round = lite ? 52 : 64; // jumlah sisi putaran; di HP dibuat lebih ringan

  // mangkuk, leher, dan kaki piala
  joinRings(
    lathe(
      smoothProfile([
        [0, -48], [50, -50], [57, -56], [66, -100], [70, -101], [72, -96], [69, -90], [66, -66],
        [60, -42], [48, -20], [31, -4], [15, 5], [10, 14], [10, 26], [18, 31], [18, 36], [10, 41],
        [10, 52], [20, 62], [38, 70], [41, 76], [38, 78],
      ].reverse(), lite ? 2 : 3),
      round
    ),
    'gold',
    faces
  );

  // alas marmer dan cincin emasnya
  joinRings(lathe([[52, 112], [52, 106], [47, 103], [44, 82], [0, 82]], round), 'marble', faces);
  joinRings(lathe([[46, 82], [46, 77], [0, 77]], round), 'gold', faces);

  // dua gagang berbentuk tabung melengkung
  [-1, 1].forEach((side) => {
    const steps = lite ? 14 : 24;
    const rings = Array.from({ length: steps + 1 }, (_, i) => {
      const t = i / steps;
      const m = 1 - t;
      // kurva bezier dari bibir mangkuk ke bagian bawah mangkuk
      const x = m * m * m * 64 + 3 * m * m * t * 118 + 3 * m * t * t * 104 + t * t * t * 40;
      const y = m * m * m * -86 + 3 * m * m * t * -100 + 3 * m * t * t * -22 + t * t * t * -12;
      const dx = 3 * m * m * 54 + 6 * m * t * -14 + 3 * t * t * -64;
      const dy = 3 * m * m * -14 + 6 * m * t * 78 + 3 * t * t * 10;
      const length = Math.hypot(dx, dy) || 1;
      const sides = lite ? 7 : 10;
      return Array.from({ length: sides }, (_, j) => {
        const a = (j / sides) * Math.PI * 2 * side;
        const r = Math.cos(a) * 6;
        return {
          x: side * (x + (-dy / length) * r),
          y: y + (dx / length) * r,
          z: Math.sin(a) * 6 * side,
        };
      });
    });
    joinRings(rings, 'gold', faces);
  });

  return faces;
}

// Warna emas dari gelap ke kilau putih
const GOLD_RAMP = [
  [58, 32, 2],
  [138, 91, 6],
  [214, 158, 22],
  [255, 207, 64],
  [255, 232, 140],
  [255, 253, 232],
];

function goldColor(value: number) {
  const v = Math.min(0.999, Math.max(0, value)) * (GOLD_RAMP.length - 1);
  const i = Math.floor(v);
  const [r, g, b] = GOLD_RAMP[i].map((c, k) => c + (GOLD_RAMP[i + 1][k] - c) * (v - i));
  return `rgb(${r | 0},${g | 0},${b | 0})`;
}

function Trophy3D() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const ringRef = useRef<HTMLDivElement>(null);
  const beamRef = useRef<HTMLDivElement>(null);

  // gerakan panggung: melompat naik, mendarat memantul, bergetar makin kencang, lalu menerjang
  useEffect(() => {
    const total = CONFETTI_DELAY * 1000;
    const at = (transform: string, offset: number, opacity = 1): Keyframe => ({ transform, offset, opacity });
    const animations = [
      stageRef.current?.animate(
        [
          { ...at('translateY(190px) scale(0.25, 0.25) rotate(-14deg)', 0, 0), easing: 'cubic-bezier(0.2, 0.7, 0.3, 1)' },
          { ...at('translateY(-34px) scale(0.94, 1.1) rotate(5deg)', 0.2), easing: 'cubic-bezier(0.6, 0, 0.9, 0.5)' },
          { ...at('translateY(10px) scale(1.16, 0.84) rotate(0deg)', 0.31), easing: 'ease-out' },
          at('translateY(-12px) scale(0.96, 1.05) rotate(0deg)', 0.39),
          at('translateY(0px) scale(1, 1) rotate(0deg)', 0.47),
          at('translateY(-6px) scale(1.04) rotate(-3deg)', 0.56),
          at('translateY(-10px) scale(1.07) rotate(3deg)', 0.63),
          at('translateY(-14px) scale(1.1) rotate(-5deg)', 0.69),
          at('translateY(-18px) scale(1.12) rotate(5deg)', 0.74),
          at('translateY(-22px) scale(1.14) rotate(-7deg)', 0.79),
          at('translateY(-26px) scale(1.16) rotate(7deg)', 0.84),
          { ...at('translateY(-20px) scale(1.04) rotate(0deg)', 0.9), easing: 'cubic-bezier(0.7, 0, 1, 0.6)' },
          at('translateY(-34px) scale(1.55) rotate(0deg)', 1),
        ],
        { duration: total, fill: 'both' }
      ),
      // cincin cahaya menyebar saat piala mendarat
      ringRef.current?.animate(
        [
          { transform: 'scale(0.2)', opacity: 1 },
          { transform: 'scale(2.4)', opacity: 0 },
        ],
        { duration: 650, delay: total * 0.31, easing: 'ease-out', fill: 'both' }
      ),
      // sorot lampu dari atas, makin terang menjelang ledakan
      beamRef.current?.animate(
        [
          { opacity: 0, transform: 'scaleX(0.3)' },
          { opacity: 0.55, transform: 'scaleX(1)', offset: 0.35 },
          { opacity: 1, transform: 'scaleX(1.25)' },
        ],
        { duration: total, fill: 'both' }
      ),
    ];
    return () => animations.forEach((animation) => animation?.cancel());
  }, []);

  useEffect(() => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext('2d');
    if (!canvas || !ctx) return;

    // resolusi dibuat tinggi agar tetap tajam saat piala membesar
    const size = 240;
    const lite = window.innerWidth < 640;
    const ratio = lite ? Math.min(window.devicePixelRatio || 1, 1.35) : Math.min(window.devicePixelRatio || 1, 2) * 1.2;
    canvas.width = size * ratio;
    canvas.height = size * ratio;

    const faces = createTrophy(lite);
    const tiltCos = Math.cos(0.3);
    const tiltSin = Math.sin(0.3);
    const start = performance.now();
    let frame = 0;

    let drawn = 0;
    const draw = (now: number) => {
      // di HP piala cukup digambar sekitar 20 kali per detik; gerakan lompat dan getarnya tetap mulus
      if (lite && now - drawn < 45) {
        frame = requestAnimationFrame(draw);
        return;
      }
      drawn = now;
      const time = (now - start) / 1000;
      // berputar kencang saat muncul, melambat saat mendarat, lalu makin cepat lagi
      const turn = -0.9 + 7.5 * (1 - Math.exp(-time * 3)) + time * 1.1 + 0.55 * time ** 3;
      const cos = Math.cos(turn);
      const sin = Math.sin(turn);

      // putar mengelilingi sumbu tegak, lalu miringkan sedikit ke arah penonton
      const view = (p: Point3) => {
        const x = p.x * cos + p.z * sin;
        const z = p.z * cos - p.x * sin;
        return { x, y: p.y * tiltCos + z * tiltSin, z: z * tiltCos - p.y * tiltSin };
      };

      ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
      ctx.clearRect(0, 0, size, size);
      ctx.lineJoin = 'round';

      const orbit = (front: boolean) => {
        const grow = Math.min(1, Math.max(0, (time - 0.6) / 0.5));
        if (!grow) return;
        ctx.globalCompositeOperation = 'lighter';
        for (let i = 0; i < 3; i++) {
          // tiap bintang diikuti ekor yang memudar
          for (let k = 0; k < 9; k++) {
            const a = time * 3.4 + time ** 3 * 0.5 + (i * Math.PI * 2) / 3 - k * 0.09;
            const z = Math.sin(a);
            if (z > 0 !== front) continue;
            const x = size / 2 + Math.cos(a) * 104;
            const y = size / 2 + 6 + z * 30 + (i - 1) * 22;
            ctx.globalAlpha = grow * (1 - k / 9);
            ctx.fillStyle = k ? '#ffc94a' : '#fffbe6';
            ctx.beginPath();
            ctx.arc(x, y, (k ? 2.6 : 4) * (1 - k / 12) * (1 + z * 0.25), 0, Math.PI * 2);
            ctx.fill();
          }
        }
        ctx.globalAlpha = 1;
        ctx.globalCompositeOperation = 'source-over';
      };
      orbit(false);

      const visible = faces
        .map((face) => {
          const points = face.points.map(view);
          const depth = (points[0].z + points[1].z + points[2].z + points[3].z) / 4;
          return { face, points, depth };
        })
        .sort((a, b) => a.depth - b.depth); // yang jauh digambar dulu

      for (const { face, points } of visible) {
        let n = view(face.normal);
        if (n.z < 0) n = { x: -n.x, y: -n.y, z: -n.z };

        let color: string;
        if (face.kind === 'gold') {
          // pantulan lampu studio pada logam mengkilap
          const reflectX = 2 * n.z * n.x;
          const reflectY = 2 * n.z * n.y;
          const mainLight = Math.exp(-((reflectX + 0.55) ** 2) * 6);
          const sideLight = Math.exp(-((reflectX - 0.75) ** 2) * 12);
          const value =
            0.26 + n.z * 0.2 + mainLight * 0.52 + sideLight * 0.36 - reflectY * 0.16 +
            (face.grain - 0.5) * 0.012; // tekstur tempaan yang sangat halus
          color = goldColor(value);
        } else {
          const vein = face.grain > 0.93 ? 90 : 0;
          const light = 18 + n.z * 22 + Math.exp(-((n.x + 0.45) ** 2) * 12) * 60;
          const shade = (light + vein + face.grain * 16) | 0;
          color = `rgb(${shade},${shade + 3},${shade + 10})`;
        }

        ctx.beginPath();
        points.forEach((p, i) => {
          const scale = (900 / (900 - p.z)) * 0.93; // perspektif
          const x = size / 2 + p.x * scale;
          const y = size / 2 + p.y * scale - 4;
          if (i === 0) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        });
        ctx.closePath();
        ctx.fillStyle = color;
        ctx.strokeStyle = color;
        ctx.lineWidth = 0.6;
        ctx.fill();
        ctx.stroke();
      }

      orbit(true);

      // kilau bintang yang berkedip
      ctx.globalCompositeOperation = 'lighter';
      [[78, 34, 0], [156, 62, 2.1], [104, 108, 4.2]].forEach(([x, y, phase]) => {
        const r = Math.max(0, Math.sin(time * 5 + phase)) ** 3 * 14;
        ctx.fillStyle = 'rgba(255,255,255,0.9)';
        ctx.beginPath();
        ctx.moveTo(x, y - r);
        ctx.quadraticCurveTo(x, y, x + r, y);
        ctx.quadraticCurveTo(x, y, x, y + r);
        ctx.quadraticCurveTo(x, y, x - r, y);
        ctx.quadraticCurveTo(x, y, x, y - r);
        ctx.fill();
      });
      ctx.globalCompositeOperation = 'source-over';

      frame = requestAnimationFrame(draw);
    };

    frame = requestAnimationFrame(draw);
    // berhenti setelah ledakan, karena pialanya sudah tidak terlihat
    const stop = window.setTimeout(() => cancelAnimationFrame(frame), (CONFETTI_DELAY + 0.3) * 1000);

    return () => {
      window.clearTimeout(stop);
      cancelAnimationFrame(frame);
    };
  }, []);

  return (
    <div className="relative h-60 w-60">
      <div
        ref={beamRef}
        className="absolute -top-56 left-1/2 -ml-36 h-[28rem] w-72"
        style={{
          opacity: 0,
          background: 'linear-gradient(to bottom, rgba(255,230,150,0), rgba(255,215,110,0.28) 75%, rgba(255,215,110,0))',
          clipPath: 'polygon(38% 0, 62% 0, 100% 100%, 0 100%)',
        }}
      />
      <div
        ref={ringRef}
        className="absolute -bottom-2 left-8 right-8 h-10 rounded-[50%] border-[3px] border-amber-200"
        style={{ opacity: 0, boxShadow: '0 0 24px rgba(255,200,60,0.9)' }}
      />
      <div ref={stageRef} className="relative h-full w-full" style={{ transformOrigin: '50% 95%' }}>
        {/* pijaran emas di belakang piala */}
        <div
          className="absolute -inset-10"
          style={{ background: 'radial-gradient(circle, rgba(255,200,40,0.45), rgba(255,200,40,0) 65%)' }}
        />
        <canvas ref={canvasRef} className="relative h-full w-full" />
      </div>
    </div>
  );
}

// ---------- Efek cahaya (digambar di canvas) ----------
// Menjalankan gambar di canvas selama beberapa detik
function useLightCanvas(
  duration: number,
  paint: (ctx: CanvasRenderingContext2D, time: number, width: number, height: number) => void
) {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext('2d');
    if (!canvas || !ctx) return;

    const start = performance.now();
    let frame = 0;

    const draw = (now: number) => {
      const time = (now - start) / 1000;
      // resolusi sepertiga: cahaya memang lembut, jadi tetap bagus dan jauh lebih ringan
      const width = Math.round(canvas.clientWidth / 3);
      const height = Math.round(canvas.clientHeight / 3);
      if (canvas.width !== width || canvas.height !== height) {
        canvas.width = width;
        canvas.height = height;
      }
      ctx.clearRect(0, 0, width, height);
      ctx.globalCompositeOperation = 'lighter';
      if (time < duration) {
        paint(ctx, time, width, height);
        frame = requestAnimationFrame(draw);
      }
    };

    frame = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(frame);
  }, []);

  return canvasRef;
}

// Pijaran bulat lembut
function paintGlow(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  radius: number,
  alpha: number
) {
  const glow = ctx.createRadialGradient(x, y, 0, x, y, radius);
  glow.addColorStop(0, `rgba(255,252,235,${alpha})`);
  glow.addColorStop(0.25, `rgba(255,220,140,${alpha * 0.45})`);
  glow.addColorStop(1, 'rgba(255,170,60,0)');
  ctx.fillStyle = glow;
  ctx.fillRect(x - radius, y - radius, radius * 2, radius * 2);
}

// Berkas cahaya dengan lebar & terang yang acak, tepinya kabur
function createRayTexture() {
  const size = 1024;
  const center = size / 2;
  const sprite = document.createElement('canvas');
  sprite.width = size;
  sprite.height = size;
  const g = sprite.getContext('2d')!;

  const fade = g.createRadialGradient(center, center, 0, center, center, center);
  fade.addColorStop(0, 'rgba(255,250,230,1)');
  fade.addColorStop(0.3, 'rgba(255,225,165,0.5)');
  fade.addColorStop(1, 'rgba(255,200,120,0)');
  g.fillStyle = fade;
  g.globalCompositeOperation = 'lighter';

  for (let i = 0; i < 70; i++) {
    const angle = random(0, Math.PI * 2);
    const spread = random(0.006, 0.07);
    const length = center; // selalu penuh agar ujungnya memudar halus
    const strength = random(0.03, 0.11);
    // ditumpuk beberapa kali dari lebar ke sempit supaya tepinya lembut
    [2.4, 1.6, 1, 0.45].forEach((widen) => {
      g.globalAlpha = strength;
      g.beginPath();
      g.moveTo(center, center);
      g.arc(center, center, length, angle - spread * widen, angle + spread * widen);
      g.closePath();
      g.fill();
    });
  }

  return sprite;
}

// Sinar cahaya sinematik saat meledak (seperti sorot lampu menembus debu)
function LightBurst() {
  const texture = useRef<HTMLCanvasElement | null>(null);
  const dust = useRef(
    Array.from({ length: 110 }, () => ({
      angle: random(0, Math.PI * 2),
      distance: random(0.05, 0.6),
      size: random(0.5, 2),
      phase: random(0, Math.PI * 2),
    }))
  );

  const canvasRef = useLightCanvas(CONFETTI_DELAY + 4.5, (ctx, time, width, height) => {
    texture.current ??= createRayTexture();
    const t = time - CONFETTI_DELAY;
    if (t < 0) return;

    // menyala seketika, lalu meredup pelan
    const power = Math.min(1, t / 0.08) * Math.pow(Math.max(0, 1 - t / 4.5), 1.8);
    const x = width / 2;
    const y = height / 2;
    const reach = Math.hypot(width, height) * 0.75;

    // dua lapis berputar berlawanan, sehingga berkasnya tampak hidup
    [
      [0.09, 1, 0.9],
      [-0.06, 0.8, 0.6],
    ].forEach(([speed, scale, strength], i) => {
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(t * speed + i * 2);
      ctx.globalAlpha = power * strength * (0.88 + 0.12 * Math.sin(t * 9 + i * 3));
      const radius = reach * scale;
      ctx.drawImage(texture.current!, -radius, -radius, radius * 2, radius * 2);
      ctx.restore();
    });

    // inti cahaya dan garis pantulan lensa kamera
    ctx.globalAlpha = 1;
    paintGlow(ctx, x, y, reach * 0.3, power * 0.9);
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(1, 0.025);
    paintGlow(ctx, 0, 0, width * 0.8, power);
    ctx.restore();

    // debu yang berkelap-kelip di dalam cahaya
    dust.current.forEach((d) => {
      const distance = (d.distance + t * 0.03) * reach;
      ctx.globalAlpha = power * (0.5 + 0.5 * Math.sin(t * 6 + d.phase));
      ctx.fillStyle = '#ffeec2';
      ctx.beginPath();
      ctx.arc(x + Math.cos(d.angle) * distance, y + Math.sin(d.angle) * distance, d.size, 0, Math.PI * 2);
      ctx.fill();
    });
  });

  return <canvas ref={canvasRef} className="absolute inset-0 h-full w-full" />;
}

// Adegan tegang: bara emas tersedot berputar ke arah piala
function EnergyGather() {
  const embers = useRef(
    Array.from({ length: 160 }, () => ({
      angle: random(0, Math.PI * 2),
      distance: random(0.3, 1),
      start: random(0, 0.75),
      size: random(0.5, 2),
    }))
  );

  const canvasRef = useLightCanvas(CONFETTI_DELAY, (ctx, time, width, height) => {
    const progress = time / CONFETTI_DELAY;
    const x = width / 2;
    const y = height / 2 - 30;
    const reach = Math.max(width, height) * 0.6;

    paintGlow(ctx, x, y, reach * (0.2 + progress * 0.45), progress * progress * 0.75);
    ctx.lineCap = 'round';

    embers.current.forEach((ember) => {
      const life = (progress - ember.start) / (1 - ember.start);
      if (life <= 0) return;

      // posisi bara pada saat tertentu; makin dekat pusat makin cepat
      const at = (k: number) => {
        const distance = ember.distance * reach * (1 - k * k * k);
        const angle = ember.angle + k * k * 2.6;
        return [x + Math.cos(angle) * distance, y + Math.sin(angle) * distance] as const;
      };
      const [headX, headY] = at(life);
      const [tailX, tailY] = at(Math.max(0, life - 0.09));

      ctx.globalAlpha = Math.min(1, life * 3);
      ctx.strokeStyle = ember.size > 1.5 ? '#fff6d5' : '#ffc14d';
      ctx.lineWidth = ember.size;
      ctx.beginPath();
      ctx.moveTo(tailX, tailY);
      ctx.lineTo(headX, headY);
      ctx.stroke();
    });
  });

  return <canvas ref={canvasRef} className="absolute inset-0 h-full w-full" />;
}

// Suasana tegang: piala bergetar sambil cahaya tersedot ke tengah
function Suspense({ label }: { label: string }) {
  return (
    <motion.div
      aria-hidden="true"
      initial={{ opacity: 1 }}
      animate={{ opacity: 0 }}
      transition={{ delay: CONFETTI_DELAY, duration: 0.1 }}
      className="pointer-events-none absolute inset-0 z-30 flex flex-col items-center justify-center gap-20"
    >
      <EnergyGather />
      {/* di HP piala diperkecil agar tidak memenuhi layar */}
      <div className="relative z-10 max-sm:scale-[0.8]">
        <Trophy3D />
      </div>
      <motion.p
        animate={{ opacity: [0.8, 1, 0.8], scale: [1, 1.04, 1] }}
        transition={{ duration: 0.45, repeat: Infinity }}
        className="relative z-10 rounded-full px-10 py-3 text-center text-xl font-black tracking-widest text-amber-100 sm:text-2xl"
        style={{
          background: 'radial-gradient(closest-side, rgba(0,0,0,0.92) 55%, rgba(0,0,0,0))',
          textShadow: '0 0 14px rgba(255,190,40,0.95), 0 2px 4px #000',
        }}
      >
        {label}
      </motion.p>
    </motion.div>
  );
}

// ---------- Tulisan juara emas 3D ----------
const TEXT_DEPTH = 11; // ketebalan huruf (jumlah lapisan), makin besar makin tebal

// Lapisan permukaan depan: pantulan emas bergaris + serat logam
const GOLD_FACE = [
  'repeating-linear-gradient(115deg, rgba(255,255,255,0.22) 0 1px, transparent 1px 4px, rgba(120,70,0,0.18) 4px 5px, transparent 5px 9px)',
  'linear-gradient(180deg, #fffdf0 0%, #ffe680 24%, #f5b800 46%, #8a5a00 54%, #e8a600 66%, #ffe27a 86%, #fff6c9 100%)',
].join(', ');

function GoldText({ text }: { text: string }) {
  const clip: React.CSSProperties = {
    color: 'transparent',
    WebkitBackgroundClip: 'text',
    backgroundClip: 'text',
  };

  return (
    <span
      className="relative block px-6 py-2 text-center text-[13vw] uppercase italic leading-none sm:text-8xl lg:text-9xl"
      style={{ fontFamily: "'Arial Black', Impact, sans-serif", fontWeight: 900, transformStyle: 'preserve-3d' }}
    >
      {/* sisi samping huruf: ditumpuk ke belakang, makin dalam makin gelap */}
      {Array.from({ length: TEXT_DEPTH }, (_, i) => {
        const layer = TEXT_DEPTH - i;
        return (
          <span
            key={layer}
            aria-hidden="true"
            className="absolute inset-0 px-6 py-2"
            style={{
              color: `hsl(38, 100%, ${38 - (layer / TEXT_DEPTH) * 26}%)`,
              transform: `translateZ(${-layer * 4}px)`,
              textShadow: layer === TEXT_DEPTH ? '0 0 40px rgba(0,0,0,0.9)' : undefined,
            }}
          >
            {text}
          </span>
        );
      })}

      {/* garis tepi terang (efek bevel) */}
      <span
        aria-hidden="true"
        className="absolute inset-0 px-6 py-2"
        style={{ color: '#fff3b0', WebkitTextStroke: '5px #fff3b0', transform: 'translateZ(0px)' }}
      >
        {text}
      </span>

      {/* permukaan depan bertekstur */}
      <span className="relative block" style={{ ...clip, backgroundImage: GOLD_FACE, transform: 'translateZ(1px)' }}>
        {text}
      </span>

      {/* kilau yang menyapu huruf */}
      <motion.span
        aria-hidden="true"
        className="absolute inset-0 px-6 py-2"
        initial={{ backgroundPosition: '150% 0' }}
        animate={{ backgroundPosition: '-50% 0' }}
        transition={{ duration: 0.8, delay: CONFETTI_DELAY + 0.45, repeat: Infinity, repeatDelay: 0.4 }}
        style={{
          ...clip,
          backgroundImage:
            'linear-gradient(105deg, transparent 40%, rgba(255,255,255,0.95) 50%, transparent 60%)',
          backgroundSize: '200% 100%',
          backgroundRepeat: 'no-repeat',
          transform: 'translateZ(2px)',
        }}
      >
        {text}
      </motion.span>
    </span>
  );
}

// Ledakan: sinar cahaya, kilatan, dan tulisan juara raksasa
function Explosion({ rank }: { rank: string }) {
  return (
    <div aria-hidden="true" className="pointer-events-none absolute inset-0 z-30 flex items-center justify-center">
      <LightBurst />

      {/* kilatan cahaya (hanya sekali) */}
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: [0, 1, 0] }}
        transition={{ duration: 0.6, delay: CONFETTI_DELAY, times: [0, 0.1, 1] }}
        className="absolute -inset-16 bg-white"
      />

      {/* tulisan juara menghantam layar, berputar 3D, lalu melesat pergi */}
      <motion.div
        initial={{ opacity: 0, scale: 6 }}
        animate={{ opacity: [0, 1, 1, 0], scale: [6, 1, 1.08, 3] }}
        transition={{ duration: 2.7, delay: CONFETTI_DELAY, times: [0, 0.12, 0.88, 1] }}
        className="relative"
        style={{ perspective: 900 }}
      >
        <motion.div
          initial={{ rotateX: 60, rotateY: -50 }}
          animate={{ rotateX: [60, 14, 8, 12], rotateY: [-50, -24, 24, 0] }}
          transition={{ duration: 2.4, delay: CONFETTI_DELAY, times: [0, 0.18, 0.65, 1], ease: 'easeInOut' }}
          style={{ transformStyle: 'preserve-3d', willChange: 'transform' }}
        >
          <GoldText text={rank} />
        </motion.div>
      </motion.div>
    </div>
  );
}

// Popup detail sertifikat (muncul saat kartu sertifikat diklik)
// Tombol Tab hanya berputar di dalam popup yang sedang terbuka
function useFocusTrap(ref: { current: HTMLElement | null }, active: boolean) {
  useEffect(() => {
    if (!active) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== 'Tab' || !ref.current) return;
      const items = Array.from(
        ref.current.querySelectorAll<HTMLElement>('button:not([disabled]), a[href], input, textarea, [tabindex]:not([tabindex="-1"])'),
      ).filter((item) => item.getClientRects().length > 0);
      e.preventDefault();
      if (!items.length) return;
      const at = items.indexOf(document.activeElement as HTMLElement);
      const next = at < 0 ? 0 : (at + (e.shiftKey ? -1 : 1) + items.length) % items.length;
      items[next].focus();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [active]);
}

function CertificateModal({
  cert,
  onClose,
}: {
  cert: Certificate | null;
  onClose: () => void;
}) {
  const reduceMotion = useReducedMotion();
  const [skipped, setSkipped] = useState(false); // pengunjung menekan "Lewati"
  const [revealed, setRevealed] = useState(false); // popup sudah muncul
  const [brokenImage, setBrokenImage] = useState<string | null>(null); // gambar yang gagal dimuat
  // Perayaan hanya untuk sertifikat yang punya peringkat
  const celebrate = !reduceMotion && !skipped && Boolean(cert?.rank);
  const { t } = useLanguage();
  // Popup baru muncul setelah tulisan juara lewat
  const reveal = celebrate ? CONFETTI_DELAY + 2.4 : 0;

  // setiap kali dibuka lagi, perayaan mulai dari awal
  useEffect(() => {
    if (cert) {
      setSkipped(false);
      setRevealed(false);
    }
  }, [cert]);

  // tombol "Lewati" disembunyikan begitu popup muncul
  useEffect(() => {
    if (!cert || !celebrate) return;
    const timer = window.setTimeout(() => setRevealed(true), reveal * 1000);
    return () => window.clearTimeout(timer);
  }, [cert, celebrate, reveal]);

  const overlayRef = useRef<HTMLDivElement>(null);
  useFocusTrap(overlayRef, Boolean(cert));

  // Kunci scroll halaman, pindahkan fokus ke popup, lalu kembalikan ke kartu
  useEffect(() => {
    if (!cert) return;
    const opener = document.activeElement as HTMLElement | null;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    overlayRef.current?.focus({ preventScroll: true });
    return () => {
      document.body.style.overflow = previousOverflow;
      opener?.focus({ preventScroll: true });
    };
  }, [cert]);

  // Tombol Escape menutup popup
  useEffect(() => {
    if (!cert) return;
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [cert, onClose]);

  return (
    <AnimatePresence>
      {cert && (
        // Latar gelap: klik di luar popup untuk menutup
        <motion.div
          ref={overlayRef}
          tabIndex={-1}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={onClose}
          className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-black/95 cursor-pointer overflow-hidden outline-none [overflow-wrap:anywhere]"
        >
          {celebrate && <Suspense label={t('DAN PEMENANGNYA...', 'AND THE WINNER IS...')} />}

          {/* Seluruh panggung terguncang tepat saat ledakan */}
          <motion.div
            key={skipped ? 'langsung' : 'meriah'}
            animate={
              celebrate
                ? { x: [0, -34, 28, -20, 14, -7, 0], y: [0, 22, -18, 12, -7, 3, 0] }
                : undefined
            }
            transition={{ duration: 0.7, delay: CONFETTI_DELAY }}
            className="absolute inset-0 flex items-center justify-center p-4"
          >
          {celebrate && <Explosion rank={cert.rank!} />}
          <div className="relative flex w-full max-w-4xl justify-center">
          {/* Kotak popup: klik di dalam tidak menutup */}
          <motion.div
            role="dialog"
            aria-modal="true"
            aria-label={cert.title}
            initial={{ opacity: 0, rotateY: -100, scale: 0.6 }}
            animate={{ opacity: 1, rotateY: 0, scale: 1 }}
            exit={{ opacity: 0, rotateY: 70, scale: 0.7, transition: { duration: 0.3 } }}
            transition={{ type: 'spring', stiffness: 110, damping: 16, delay: reveal }}
            style={{ transformPerspective: 1400 }}
            onClick={(e) => e.stopPropagation()}
            className="relative max-w-4xl w-full max-h-[90svh] flex flex-col bg-surface-white rounded-2xl sm:rounded-3xl overflow-hidden cursor-default shadow-2xl"
          >
            {/* Tombol tutup */}
            <motion.button
              type="button"
              onClick={onClose}
              aria-label="Close"
              whileHover={{ rotate: 90, scale: 1.1 }}
              className="absolute top-4 right-4 z-10 bg-black/50 text-white p-2 rounded-full hover:bg-black transition-colors"
            >
              <X size={24} />
            </motion.button>

            {/* Gambar sertifikat */}
            {cert.image && cert.image !== brokenImage ? (
              <div className="h-[38svh] sm:h-[55vh] min-h-0 bg-gray-100 flex items-center justify-center">
                <motion.img
                  initial={{ scale: 1.25, filter: 'blur(14px)' }}
                  animate={{ scale: 1, filter: 'blur(0px)' }}
                  transition={{ duration: 0.7, delay: reveal + 0.2 }}
                  src={cert.image}
                  alt={cert.title}
                  onError={() => setBrokenImage(cert.image!)}
                  className="max-w-full max-h-full object-contain"
                />
              </div>
            ) : (
              <div className="h-[20svh] min-h-32 bg-gray-100 flex items-center justify-center text-primary">
                <Trophy size={48} aria-hidden="true" />
              </div>
            )}

            {/* Keterangan sertifikat */}
            <motion.div
              initial={{ opacity: 0, y: 30 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: reveal + 0.35 }}
              className="p-4 sm:p-6 md:p-8 shrink-0 bg-white border-t border-gray-100 text-left"
            >
              {/* Badge peringkat (hanya tampil jika ada) */}
              {cert.rank && (
                <div className="inline-block bg-accent/20 text-dark px-3 py-1 rounded-full text-sm font-bold mb-3">
                  {cert.rank}
                </div>
              )}
              <h3 className="[overflow-wrap:anywhere] text-xl sm:text-2xl md:text-3xl font-black text-dark tracking-tight mb-2">
                {cert.competition || cert.title}
              </h3>
              <p className="text-muted font-medium text-lg">
                {cert.competition ? cert.title : cert.issuer}
              </p>
            </motion.div>
          </motion.div>
          </div>
          </motion.div>

          {celebrate && !revealed && (
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                setSkipped(true);
              }}
              className="absolute bottom-6 right-6 z-50 rounded-full border border-white/30 bg-black/60 px-5 py-2.5 text-sm font-bold text-white hover:bg-white hover:text-black transition-colors"
            >
              {t('Lewati', 'Skip')}
            </button>
          )}

          {/* Konfeti digambar paling depan, menutupi popup */}
          {celebrate && <Confetti />}
        </motion.div>
      )}
    </AnimatePresence>
  );
}

export function Certificates() {
  const { language, t } = useLanguage();
  const config = language === 'id' ? APP_CONFIG : APP_CONFIG_EN;
  const certs: Certificate[] = config.certificates;
  const certificateCategories: { id: CertificateCategory; label: string; short: string }[] = [
    { id: 'achievement', label: t('Sertifikat Prestasi', 'Achievement Certificates'), short: t('Prestasi', 'Awards') },
    { id: 'non-achievement', label: t('Sertifikat Partisipasi', 'Participation Certificates'), short: t('Partisipasi', 'Joined') },
    { id: 'committee', label: t('Sertifikat Kepanitiaan', 'Committee Certificates'), short: t('Panitia', 'Committee') },
  ];

  // Sertifikat yang sedang dibuka di popup (null = popup tertutup)
  const [selectedCert, setSelectedCert] = useState<Certificate | null>(null);
  const [activeCategory, setActiveCategory] = useState<CertificateCategory>('achievement');

  const activeCertificates = certs.filter((cert) => getCategory(cert) === activeCategory);

  return (
    <MotionConfig reducedMotion="user">
      <section id="awards" className="relative py-14 md:py-32 px-5 md:px-6 bg-dark text-surface-white overflow-hidden [overflow-wrap:anywhere]">
        {/* Cahaya latar yang bergerak */}
        <motion.div
          aria-hidden="true"
          animate={{ x: [0, -180, 0], y: [0, 140, 0], scale: [1, 1.25, 1] }}
          transition={{ duration: 14, repeat: Infinity, ease: 'easeInOut' }}
          className="absolute -top-32 -right-32 w-96 h-96 bg-primary rounded-full blur-3xl opacity-30"
        />
        <motion.div
          aria-hidden="true"
          animate={{ x: [0, 160, 0], y: [0, -120, 0], scale: [1, 1.3, 1] }}
          transition={{ duration: 17, repeat: Infinity, ease: 'easeInOut' }}
          className="absolute -bottom-32 -left-32 w-80 h-80 bg-accent rounded-full blur-3xl opacity-10"
        />

        <div className="relative max-w-7xl mx-auto">
          {/* ---------- Judul dan deskripsi ---------- */}
          <div className="mx-auto mb-8 max-w-3xl text-center md:mb-16">
            <motion.h2
              aria-label="CERTIFICATES"
              variants={TITLE}
              initial="hidden"
              whileInView="show"
              viewport={{ once: true }}
              className="font-black text-4xl sm:text-5xl md:text-6xl lg:text-7xl tracking-tighter leading-none mb-6 flex justify-center overflow-hidden pb-2"
            >
              {'CERTIFICATES'.split('').map((letter, i) => (
                <motion.span key={i} aria-hidden="true" variants={TITLE_LETTER} className="inline-block">
                  {letter}
                </motion.span>
              ))}
            </motion.h2>
            <motion.p
              initial={{ opacity: 0, x: -40 }}
              whileInView={{ opacity: 1, x: 0 }}
              viewport={{ once: true }}
              transition={{ delay: 0.4, duration: 0.6 }}
              className="mx-auto max-w-xl text-base font-medium text-surface-white/60 md:text-lg"
            >
              {t(
                'Bukti dedikasi dan pengembangan diri berkelanjutan di bidang teknologi dan desain. Klik sertifikat untuk melihat detail.',
                'Proof of dedication and continuous self-development in technology and design. Click on a certificate to view details.'
              )}
            </motion.p>
          </div>

          {/* ---------- Pilihan kategori sertifikat ---------- */}
          <div
            className="mb-6 grid grid-cols-3 gap-2 sm:mb-8 sm:flex sm:flex-wrap sm:justify-center sm:gap-3"
            role="tablist"
            aria-label={t('Kategori sertifikat', 'Certificate categories')}
          >
            {certificateCategories.map((category) => {
              const count = certs.filter((cert) => getCategory(cert) === category.id).length;
              const isActive = activeCategory === category.id;

              return (
                <motion.button
                  key={category.id}
                  type="button"
                  role="tab"
                  aria-selected={isActive}
                  onClick={() => setActiveCategory(category.id)}
                  whileTap={{ scale: 0.92 }}
                  className={`relative rounded-2xl bg-surface-white/10 px-1 py-2.5 text-xs font-bold transition-colors sm:rounded-full sm:px-5 sm:text-sm ${
                    isActive ? 'text-dark' : 'text-surface-white/80 hover:bg-surface-white/20'
                  }`}
                >
                  {isActive && (
                    <motion.span
                      layoutId="certificate-tab"
                      transition={{ type: 'spring', stiffness: 350, damping: 28 }}
                      className="absolute inset-0 rounded-2xl bg-accent sm:rounded-full"
                    />
                  )}
                  {/* di HP cukup kata utamanya, tiga tab sejajar */}
                  <span className="relative flex flex-col items-center sm:hidden">
                    <span>{category.short}</span>
                    <span className="text-[11px] opacity-70">{count}</span>
                  </span>
                  <span className="relative hidden sm:inline">
                    {category.label} ({count})
                  </span>
                </motion.button>
              );
            })}
          </div>

          {/* ---------- Galeri sertifikat kategori aktif ---------- */}
          <AnimatePresence mode="wait">
            {activeCertificates.length ? (
              <motion.div
                key={activeCategory}
                role="tabpanel"
                variants={GRID}
                initial="hidden"
                whileInView="show"
                exit="exit"
                viewport={{ once: true }}
                className="flex flex-wrap justify-center gap-6"
              >
                {activeCertificates.map((cert, i) => (
                  <CertificateCard
                    key={`${cert.title}-${i}`}
                    cert={cert}
                    onOpen={() => setSelectedCert(cert)}
                  />
                ))}
              </motion.div>
            ) : (
              <motion.p
                key="empty"
                role="tabpanel"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                className="text-center text-sm text-surface-white/50"
              >
                {t('Belum ada sertifikat di kategori ini.', 'No certificates in this category yet.')}
              </motion.p>
            )}
          </AnimatePresence>
        </div>

        {/* Popup detail sertifikat */}
        <CertificateModal cert={selectedCert} onClose={() => setSelectedCert(null)} />
      </section>
    </MotionConfig>
  );
}

// ============================================================
// SECTION 2: SERVICES
// ============================================================
const SERVICE_ARTWORK = [
  '/assets/images/dapurkuliner.webp',
  '/assets/images/ndut1.webp',
  '/assets/images/ndut2.webp',
  '/assets/images/tempe.webp',
  '/assets/images/lotusposter.webp',
  '/assets/images/lotusposter.webp',
] as const;

// Posisi satu kartu: (x, y) = titik paku di dalam "papan"
type PinSpot = {
  x: number;
  y: number;
  rotate: number; // kemiringan kartu (derajat)
  anchor: number; // letak paku pada lebar kartu (0 = kiri, 1 = kanan)
};

type Board = {
  width: number;
  height: number;
  cardWidth: number;
  cardHeight: number;
  spots: PinSpot[];
  ropes: string[]; // garis tali (path SVG), urut sesuai animasi
};

const PIN_OFFSET = -30; // negatif = paku berada di atas kartu, kartu tergantung pada benang

// Ukuran bingkai kartu, supaya area gambar pas dengan poster
const POSTER_RATIO = 1 / Math.SQRT2; // lebar / tinggi poster (ukuran A4)
const CARD_PADDING = 9; // tebal bingkai biru
const TITLE_HEIGHT_DESKTOP = 48; // tinggi area judul
const TITLE_HEIGHT_MOBILE = 56;

// Tinggi kartu dihitung dari lebarnya agar tidak ada ruang kosong di kiri-kanan poster
const getCardHeight = (cardWidth: number, titleHeight: number) =>
  Math.round((cardWidth - CARD_PADDING * 2) / POSTER_RATIO + CARD_PADDING * 2 + titleHeight);

// Desktop: grid 3 kolom dengan jarak yang sama
const COLUMN_X = [112, 350, 588]; // titik tengah tiap kolom
const ROW_Y = [30, 448]; // posisi paku tiap baris

const spot = (x: number, y: number, rotate: number): PinSpot => ({ x, y, rotate, anchor: 0.5 });

// Tali baris atas, menjuntai karena beratnya sendiri
const TOP_ROPES = [
  'M112 30 C 190 82, 272 82, 350 30',
  'M350 30 C 428 82, 510 82, 588 30',
];

const DESKTOP_BASE = {
  width: 700,
  height: 813,
  cardWidth: 200,
  cardHeight: getCardHeight(200, TITLE_HEIGHT_DESKTOP),
};

// Desktop, 5 layanan (baris bawah berisi 2 kartu di tengah)
const DESKTOP_FIVE: Board = {
  ...DESKTOP_BASE,
  spots: [
    spot(COLUMN_X[0], ROW_Y[0], -2),
    spot(COLUMN_X[1], ROW_Y[0], 2),
    spot(COLUMN_X[2], ROW_Y[0], -2),
    spot(469, ROW_Y[1], 2),
    spot(231, ROW_Y[1], -2),
  ],
  ropes: [
    ...TOP_ROPES,
    'M588 30 C 780 105, 735 510, 469 448',
    'M469 448 C 390 500, 310 500, 231 448',
  ],
};

// Desktop, 6 layanan
const DESKTOP_SIX: Board = {
  ...DESKTOP_BASE,
  spots: [
    spot(COLUMN_X[0], ROW_Y[0], -2),
    spot(COLUMN_X[1], ROW_Y[0], 2),
    spot(COLUMN_X[2], ROW_Y[0], -2),
    spot(COLUMN_X[2], ROW_Y[1], 2),
    spot(COLUMN_X[1], ROW_Y[1], -2),
    spot(COLUMN_X[0], ROW_Y[1], 2),
  ],
  ropes: [
    ...TOP_ROPES,
    'M588 30 C 780 95, 780 455, 588 448',
    'M588 448 C 510 500, 428 500, 350 448',
    'M350 448 C 272 500, 190 500, 112 448',
  ],
};

// HP: dua kolom zigzag, tali berkelok mengikuti urutan kartu
function makeMobileBoard(count: number): Board {
  const cardWidth = 170;
  const cardHeight = getCardHeight(cardWidth, TITLE_HEIGHT_MOBILE);
  const gap = cardHeight + 72; // jarak antar baris paku

  const spots: PinSpot[] = Array.from({ length: count }, (_, i) => {
    const row = Math.floor(i / 2);
    const right = (i % 2 === 0) === (row % 2 === 1); // baris ganjil dibaca dari kanan
    return spot(right ? 296 : 104, 30 + row * gap, right ? 2 : -2);
  });

  const ropes = spots.slice(1).map((to, i) => {
    const from = spots[i];
    // sebaris: menjuntai ke bawah; pindah baris: melengkung lewat tepi papan
    if (from.y === to.y) return `M${from.x} ${from.y} C ${from.x} ${from.y + 44}, ${to.x} ${to.y + 44}, ${to.x} ${to.y}`;
    const side = from.x > 200 ? 420 : -20;
    return `M${from.x} ${from.y} C ${side} ${from.y + 20}, ${side} ${to.y - 30}, ${to.x} ${to.y}`;
  });

  return { width: 400, height: Math.ceil(count / 2) * gap - 30, cardWidth, cardHeight, spots, ropes };
}

type ServiceItem = { title: string; description: string };

// Paku payung biru bergaya 3D (ujung jarum ada di titik 13, 45)
function PushPin() {
  // id unik, karena papan desktop dan HP sama-sama ada di halaman
  const id = useId().replace(/:/g, '');
  const body = `url(#${id}-body)`;

  return (
    <svg viewBox="0 0 40 48" className="h-full w-full overflow-visible">
      <defs>
        <linearGradient id={`${id}-body`} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor="#0b3fae" />
          <stop offset="0.3" stopColor="#4f9bff" />
          <stop offset="0.6" stopColor="#1763ef" />
          <stop offset="1" stopColor="#062a7a" />
        </linearGradient>
        <radialGradient id={`${id}-top`} cx="0.35" cy="0.3" r="0.8">
          <stop offset="0" stopColor="#b9dcff" />
          <stop offset="0.45" stopColor="#3f8cff" />
          <stop offset="1" stopColor="#0a45c4" />
        </radialGradient>
        <linearGradient id={`${id}-steel`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#f8fafc" />
          <stop offset="0.5" stopColor="#94a3b8" />
          <stop offset="1" stopColor="#334155" />
        </linearGradient>
        <filter id={`${id}-blur`} x="-50%" y="-50%" width="200%" height="200%">
          <feGaussianBlur stdDeviation="1.8" />
        </filter>
      </defs>

      {/* bayangan paku yang jatuh di kartu */}
      <g filter={`url(#${id}-blur)`} fill="#020617" opacity="0.45">
        <path d="M13 45 L31 39 L32 42 Z" />
        <ellipse cx="34" cy="38" rx="10" ry="6" transform="rotate(-20 34 38)" />
      </g>

      {/* lubang tusukan */}
      <ellipse cx="13" cy="45" rx="2.2" ry="1.1" fill="#020617" opacity="0.6" />

      {/* jarum logam yang meruncing */}
      <path d="M13 45 L18.6 30.4 L22.4 32.6 Z" fill={`url(#${id}-steel)`} />

      <g transform="rotate(30 21 31)">
        {/* cincin logam */}
        <ellipse cx="21" cy="30.5" rx="4" ry="1.8" fill={`url(#${id}-steel)`} />
        {/* piringan bawah */}
        <path d="M10 25.5 V27.5 A11 4 0 0 0 32 27.5 V25.5 Z" fill={body} />
        <ellipse cx="21" cy="25.5" rx="11" ry="4" fill={`url(#${id}-top)`} />
        {/* leher paku */}
        <path d="M15 12 C18 17 18 21 14.5 25.5 Q21 28.5 27.5 25.5 C24 21 24 17 27 12 Z" fill={body} />
        {/* kepala paku */}
        <path d="M10.5 9 V12.5 A10.5 4.2 0 0 0 31.5 12.5 V9 Z" fill={body} />
        <ellipse cx="21" cy="9" rx="10.5" ry="4.6" fill={`url(#${id}-top)`} />
        {/* pantulan cahaya */}
        <ellipse cx="17.5" cy="7.6" rx="3.6" ry="1.4" fill="#fff" opacity="0.8" />
        <path d="M17 16 Q19 20 17 23.5" stroke="#fff" strokeWidth="1.3" strokeLinecap="round" fill="none" opacity="0.55" />
      </g>
    </svg>
  );
}

// Papan berisi kartu, tali, dan paku
function ServiceBoard({
  board,
  services,
  className,
}: {
  board: Board;
  services: ServiceItem[];
  className: string;
}) {
  const reduceMotion = useReducedMotion();
  const ref = useRef<HTMLDivElement>(null);
  const isVisible = useInView(ref, { once: true, amount: 0.15 });

  const percentX = (value: number) => `${(value / board.width) * 100}%`;
  const percentY = (value: number) => `${(value / board.height) * 100}%`;
  // Ukuran teks ikut mengecil/membesar bersama papan
  const fluid = (value: number) => `${(value / board.width) * 100}cqw`;

  return (
    <div
      ref={ref}
      className={`relative mx-auto w-full ${className}`}
      style={{
        aspectRatio: `${board.width} / ${board.height}`,
        containerType: 'inline-size',
        // di layar lebar, tinggi papan dibatasi agar dua baris terlihat sekaligus
        maxWidth: board.width > 500 ? `clamp(760px, calc(100svh * ${board.width / board.height}), 980px)` : undefined,
      }}
    >
      {/* ---------- Kartu ---------- */}
      {services.map((service, i) => {
        const spot = board.spots[i];
        if (!spot) return null;
        const art = SERVICE_ARTWORK[i] ?? SERVICE_ARTWORK[0];

        return (
          <motion.article
            key={i}
            tabIndex={0}
            initial={{ opacity: 0, y: -30, rotate: spot.rotate * 2 }}
            animate={isVisible ? { opacity: 1, y: 0, rotate: spot.rotate } : undefined}
            transition={{ type: 'spring', stiffness: 120, damping: 9, delay: i * 0.18 }}
            whileHover={{ rotate: 0, scale: 1.05, zIndex: 15, transition: { duration: 0.25 } }}
            className="group absolute z-10 outline-none"
            style={{
              left: percentX(spot.x - board.cardWidth * spot.anchor),
              top: percentY(spot.y - PIN_OFFSET),
              width: percentX(board.cardWidth),
              height: percentY(board.cardHeight),
              // Kartu berputar tepat di titik paku, jadi paku tidak bergeser
              transformOrigin: `${spot.anchor * 100}% ${(PIN_OFFSET / board.cardHeight) * 100}%`,
            }}
          >
            {/* Ayunan halus */}
            <motion.div
              animate={isVisible && !reduceMotion ? { rotate: [0, 0.6, 0, -0.6, 0] } : undefined}
              transition={{ duration: 5 + (i % 3), repeat: Infinity, ease: 'easeInOut', delay: 1.5 + i * 0.3 }}
              className="relative flex h-full w-full flex-col bg-[#0757f3] shadow-[0_18px_28px_-12px_rgba(15,23,42,0.5)] group-focus-visible:ring-4 group-focus-visible:ring-sky-300"
              style={{
                padding: fluid(CARD_PADDING),
                borderRadius: fluid(18),
                transformOrigin: `${spot.anchor * 100}% ${(PIN_OFFSET / board.cardHeight) * 100}%`,
              }}
            >
              {/* benang gantung: dari paku ke dua sisi atas kartu */}
              <svg
                aria-hidden="true"
                viewBox="0 0 100 100"
                preserveAspectRatio="none"
                className="pointer-events-none absolute left-0 w-full overflow-visible"
                style={{ bottom: '100%', height: fluid(-PIN_OFFSET) }}
                fill="none"
              >
                {[
                  { stroke: '#6f4a24', width: 2.6 },
                  { stroke: '#d2a86f', width: 1.2 },
                ].map((layer) => (
                  <path
                    key={layer.stroke}
                    d="M22 108 L50 0 L78 108"
                    stroke={layer.stroke}
                    strokeWidth={layer.width}
                    strokeLinejoin="round"
                    vectorEffect="non-scaling-stroke"
                  />
                ))}
              </svg>
              <div className="relative min-h-0 flex-1 overflow-hidden bg-sky-100" style={{ borderRadius: fluid(11) }}>
                <img
                  src={art}
                  alt=""
                  onError={(e) => (e.currentTarget.style.visibility = 'hidden')}
                  loading="lazy"
                  decoding="async"
                  className="absolute inset-0 h-full w-full object-cover"
                />
                {/* Deskripsi muncul saat disorot / diketuk */}
                <div
                  className="absolute inset-0 flex items-center justify-center bg-[#0757f3]/95 text-center text-white opacity-0 transition-opacity duration-300 group-hover:opacity-100 group-focus:opacity-100"
                  style={{ padding: fluid(10) }}
                >
                  <p className="font-medium leading-snug" style={{ fontSize: fluid(board.width > 500 ? 11 : 13) }}>
                    {service.description}
                  </p>
                </div>
              </div>

              <h3
                className="flex shrink-0 items-center justify-center text-center font-black italic leading-tight tracking-tight text-white"
                style={{
                  fontSize: fluid(board.width > 500 ? 15 : 17),
                  height: fluid(board.width > 500 ? TITLE_HEIGHT_DESKTOP : TITLE_HEIGHT_MOBILE),
                }}
              >
                {service.title}
              </h3>
            </motion.div>
          </motion.article>
        );
      })}

      {/* ---------- Tali penghubung ---------- */}
      <svg
        aria-hidden="true"
        viewBox={`0 0 ${board.width} ${board.height}`}
        className="pointer-events-none absolute inset-0 z-0 h-full w-full overflow-visible"
        fill="none"
      >
        {board.ropes.map((d, i) => (
          <g key={d}>
            {/* bayangan tali di papan, lalu serat tali; digambar dari paku ke paku */}
            {[
              { stroke: 'rgba(15,23,42,0.18)', width: 5, move: 'translate(4 9)' },
              { stroke: '#6f4a24', width: 4.6 },
              { stroke: '#b48450', width: 2.6 },
            ].map((layer) => (
              <motion.path
                key={layer.stroke}
                d={d}
                transform={layer.move}
                stroke={layer.stroke}
                strokeWidth={layer.width}
                strokeLinecap="round"
                initial={{ pathLength: 0, opacity: 0 }}
                animate={isVisible ? { pathLength: 1, opacity: 1 } : undefined}
                transition={{
                  pathLength: { duration: 0.7, delay: 0.9 + i * 0.6, ease: 'easeInOut' },
                  opacity: { duration: 0.01, delay: 0.9 + i * 0.6 },
                }}
              />
            ))}
            {/* pilinan serat */}
            <motion.path
              d={d}
              stroke="#e4c391"
              strokeWidth="2.2"
              strokeDasharray="1.5 5"
              strokeLinecap="round"
              initial={{ opacity: 0 }}
              animate={isVisible ? { opacity: 1 } : undefined}
              transition={{ duration: 0.25, delay: 1.5 + i * 0.6 }}
            />
            {/* titik cahaya yang berjalan di sepanjang tali */}
            {!reduceMotion && (
              <motion.path
                d={d}
                stroke="#1d6bff"
                strokeWidth="4"
                strokeLinecap="round"
                pathLength={1}
                strokeDasharray="0.04 2"
                initial={{ strokeDashoffset: 0.04, opacity: 0 }}
                animate={isVisible ? { strokeDashoffset: -1, opacity: 1 } : undefined}
                transition={{
                  strokeDashoffset: {
                    duration: 1,
                    delay: 4 + i,
                    repeat: Infinity,
                    repeatDelay: board.ropes.length - 1,
                    ease: 'linear',
                  },
                  opacity: { duration: 0.01, delay: 4 + i },
                }}
              />
            )}
          </g>
        ))}
      </svg>

      {/* ---------- Paku ---------- */}
      {services.map((_, i) => {
        const spot = board.spots[i];
        if (!spot) return null;
        const size = board.width > 500 ? 40 : 36;

        return (
          <div
            key={i}
            aria-hidden="true"
            className="pointer-events-none absolute z-30"
            style={{
              // ujung jarum (13, 45 pada viewBox 40x48) tepat di titik tali
              left: percentX(spot.x - size * (13 / 40)),
              top: percentY(spot.y - size * 1.2 * (45 / 48)),
              width: percentX(size),
              height: percentY(size * 1.2),
            }}
          >
            <motion.div
              className="h-full w-full"
              initial={{ opacity: 0, y: -24, scale: 1.6 }}
              animate={isVisible ? { opacity: 1, y: 0, scale: 1 } : undefined}
              transition={{ type: 'spring', stiffness: 300, damping: 14, delay: 0.5 + i * 0.18 }}
            >
              <PushPin />
            </motion.div>
          </div>
        );
      })}
    </div>
  );
}

export function Services() {
  const { language } = useLanguage();
  const config = language === 'id' ? APP_CONFIG : APP_CONFIG_EN;
  const services: ServiceItem[] = config.services.slice(0, 6);
  const desktopBoard = services.length > 5 ? DESKTOP_SIX : DESKTOP_FIVE;

  return (
    <section
      id="services"
      aria-labelledby="services-heading"
      className="relative isolate overflow-hidden bg-background px-4 py-14 text-dark [overflow-wrap:anywhere] sm:px-6 md:py-28"
    >
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 opacity-70"
        style={{
          backgroundImage:
            'linear-gradient(rgba(100, 116, 139, 0.12) 1px, transparent 1px), linear-gradient(90deg, rgba(100, 116, 139, 0.12) 1px, transparent 1px)',
          backgroundSize: '36px 36px',
        }}
      />
      <FlyingRocket />

      <div className="relative mx-auto max-w-7xl">
        <motion.h2
          initial={{ opacity: 0, y: 24 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.5 }}
          transition={{ duration: 0.65, ease: 'easeOut' }}
          id="services-heading"
          className="mb-6 text-center font-black italic leading-none text-4xl sm:text-5xl md:text-6xl lg:text-7xl tracking-tighter text-dark md:mb-14"
        >
          SERVICE
        </motion.h2>

        <ServiceBoard board={desktopBoard} services={services} className="hidden md:block" />
        <ServiceBoard
          board={makeMobileBoard(services.length)}
          services={services}
          className="max-w-[420px] md:hidden"
        />
      </div>
    </section>
  );
}

// ============================================================
// SECTION 3: CONTACT
// ============================================================

// ---------- Pengaturan animasi Contact ----------
// Induk memunculkan anak-anaknya satu per satu
const STAGGER: Variants = {
  hidden: {},
  show: { transition: { staggerChildren: 0.12, delayChildren: 0.1 } },
};

// Muncul dari bawah
const RISE: Variants = {
  hidden: { opacity: 0, y: 28 },
  show: { opacity: 1, y: 0, transition: { duration: 0.6, ease: [0.22, 1, 0.36, 1] } },
};

// Huruf judul berputar naik
const LETTER: Variants = {
  hidden: { opacity: 0, y: '0.8em', rotate: 18 },
  show: { opacity: 1, y: 0, rotate: 0, transition: { type: 'spring', stiffness: 260, damping: 14 } },
};

// Ikon sosial media "meletup"
const POP: Variants = {
  hidden: { opacity: 0, scale: 0 },
  show: { opacity: 1, scale: 1, transition: { type: 'spring', stiffness: 320, damping: 14 } },
};

// Judul per huruf
function AnimatedWord({ text, className = '' }: { text: string; className?: string }) {
  return (
    <span aria-hidden="true" className={`inline-block whitespace-nowrap ${className}`}>
      {text.split('').map((letter, i) => (
        <motion.span
          key={i}
          variants={LETTER}
          whileHover={{ y: -10, rotate: -6 }}
          className="inline-block"
        >
          {letter}
        </motion.span>
      ))}
    </span>
  );
}

// Latar bergerak: cahaya (roketnya datang dari footer)
function ContactBackground() {
  const reduceMotion = useReducedMotion();

  return (
    <div aria-hidden="true" className="pointer-events-none absolute inset-0 -z-10 overflow-hidden">
      <motion.div
        className="absolute -left-24 -top-24 h-96 w-96 rounded-full bg-accent opacity-20 blur-3xl"
        animate={reduceMotion ? undefined : { x: [0, 140, 40, 0], y: [0, 60, 180, 0], scale: [1, 1.2, 0.9, 1] }}
        transition={{ duration: 14, repeat: Infinity, ease: 'easeInOut' }}
      />
      <motion.div
        className="absolute -bottom-32 -right-16 h-[28rem] w-[28rem] rounded-full bg-dark opacity-30 blur-3xl"
        animate={reduceMotion ? undefined : { x: [0, -160, -40, 0], y: [0, -90, -180, 0], scale: [1, 0.85, 1.15, 1] }}
        transition={{ duration: 18, repeat: Infinity, ease: 'easeInOut' }}
      />

    </div>
  );
}

// Form pesan: isinya dikirim lewat WhatsApp saat disubmit
function ContactForm() {
  const { language, t } = useLanguage();
  const config = language === 'id' ? APP_CONFIG : APP_CONFIG_EN;

  // Isi form (nama, email, pesan)
  const [form, setForm] = useState({ name: '', email: '', message: '' });

  // Helper: update satu kolom form tanpa mengubah kolom lain
  const updateField = (field: keyof typeof form, value: string) =>
    setForm((prev) => ({ ...prev, [field]: value }));

  // Kartu form miring mengikuti gerak mouse (efek 3D)
  const reduceMotion = useReducedMotion();
  const tiltX = useMotionValue(0);
  const tiltY = useMotionValue(0);
  const rotateX = useSpring(tiltX, { stiffness: 150, damping: 18 });
  const rotateY = useSpring(tiltY, { stiffness: 150, damping: 18 });

  const handlePointerMove = (event: React.PointerEvent<HTMLDivElement>) => {
    if (reduceMotion || event.pointerType !== 'mouse') return;
    const box = event.currentTarget.getBoundingClientRect();
    tiltY.set(((event.clientX - box.left) / box.width - 0.5) * 6);
    tiltX.set(((event.clientY - box.top) / box.height - 0.5) * -6);
  };

  const resetTilt = () => {
    tiltX.set(0);
    tiltY.set(0);
  };

  // Dipakai untuk mengulang animasi pesawat setiap kali pesan dikirim
  const [sendCount, setSendCount] = useState(0);

  // Saat form dikirim: susun pesan lalu buka WhatsApp di tab baru
  const handleSubmit = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setSendCount((count) => count + 1);

    const whatsappMessage = [
      `Nama: ${form.name}`,
      `Email: ${form.email}`,
      '',
      form.message,
    ].join('\n');

    window.open(
      `${config.contact.whatsapp}?text=${encodeURIComponent(whatsappMessage)}`,
      '_blank',
      'noopener,noreferrer'
    );
  };

  return (
    <motion.div
      initial={{ opacity: 0, x: 80, scale: 0.94 }}
      whileInView={{ opacity: 1, x: 0, scale: 1 }}
      viewport={{ once: true, amount: 0.2 }}
      transition={{ type: 'spring', stiffness: 90, damping: 15, delay: 0.2 }}
    >
    <motion.div
      onPointerMove={handlePointerMove}
      onPointerLeave={resetTilt}
      style={{ rotateX, rotateY, transformPerspective: 1000 }}
      className="bg-surface-white rounded-[2rem] p-6 sm:p-8 md:p-12 text-dark shadow-2xl"
    >
      <h3 className="font-black text-2xl sm:text-3xl mb-8">{t('Kirim Pesan', 'Send Message')}</h3>

      <motion.form
        className="space-y-6"
        onSubmit={handleSubmit}
        variants={STAGGER}
        initial="hidden"
        whileInView="show"
        viewport={{ once: true, amount: 0.2 }}
      >
        {/* Kolom nama */}
        <motion.div variants={RISE} className="space-y-2">
          <label className={LABEL_CLASS}>{t('Nama Lengkap', 'Full Name')}</label>
          <input
            type="text"
            required
            value={form.name}
            onChange={(e) => updateField('name', e.target.value)}
            className={INPUT_CLASS}
            placeholder="John Doe"
          />
        </motion.div>

        {/* Kolom email */}
        <motion.div variants={RISE} className="space-y-2">
          <label className={LABEL_CLASS}>Email Address</label>
          <input
            type="email"
            required
            value={form.email}
            onChange={(e) => updateField('email', e.target.value)}
            className={INPUT_CLASS}
            placeholder="john@example.com"
          />
        </motion.div>

        {/* Kolom pesan */}
        <motion.div variants={RISE} className="space-y-2">
          <label className={LABEL_CLASS}>{t('Pesan', 'Message')}</label>
          <textarea
            rows={4}
            required
            value={form.message}
            onChange={(e) => updateField('message', e.target.value)}
            className={`${INPUT_CLASS} resize-none`}
            placeholder={t(
              'Ceritakan tentang ide atau project Anda...',
              'Tell us about your idea or project...'
            )}
          />
        </motion.div>

        {/* Tombol kirim */}
        <motion.div variants={RISE}>
          <motion.button
            whileHover={{ scale: 1.03 }}
            whileTap={{ scale: 0.96 }}
            className="group relative flex w-full items-center justify-center gap-3 overflow-hidden rounded-xl bg-dark py-4 text-lg font-bold tracking-wider text-surface-white transition-colors hover:bg-primary"
          >
            {/* kilau yang menyapu tombol */}
            <span
              aria-hidden="true"
              className="absolute inset-y-0 -left-1/3 w-1/4 -skew-x-12 bg-white/25 transition-all duration-700 group-hover:left-[120%]"
            />
            {t('KIRIM PESAN', 'SEND MESSAGE')}
            {/* pesawat lepas landas setiap kali dikirim */}
            <motion.span
              key={sendCount}
              aria-hidden="true"
              className="inline-flex"
              animate={
                sendCount > 0
                  ? { x: [0, 60, -40, 0], y: [0, -50, 30, 0], opacity: [1, 0, 0, 1] }
                  : undefined
              }
              transition={{ duration: 0.9, ease: 'easeInOut' }}
            >
              <Send size={20} />
            </motion.span>
          </motion.button>
        </motion.div>
      </motion.form>
    </motion.div>
    </motion.div>
  );
}

export function ContactSection() {
  const { language, t } = useLanguage();
  const config = language === 'id' ? APP_CONFIG : APP_CONFIG_EN;

  // Daftar sosial media. Untuk menambah ikon baru, cukup tambah satu baris di sini
  // (dan isi link-nya di appConfig.ts & appConfigEn.ts)
  const socialLinks: { label: string; href: string; Icon: LucideIcon }[] = [
    { label: 'Instagram', href: config.contact.instagram, Icon: Instagram },
    { label: 'LinkedIn', href: config.contact.linkedin, Icon: Linkedin },
    { label: 'YouTube', href: config.contact.youtube, Icon: Youtube },
  ];

  return (
    // reducedMotion="user": gerakan dikurangi jika diminta oleh perangkat pengunjung
    <MotionConfig reducedMotion="user">
      <section
        id="contact"
        className="relative isolate overflow-hidden bg-primary px-5 py-14 text-surface-white [overflow-wrap:anywhere] md:px-6 md:py-32"
      >
        <ContactBackground />

        <div className="max-w-7xl mx-auto grid grid-cols-1 gap-10 lg:grid-cols-2 lg:gap-16">
          {/* ---------- Kolom kiri: info kontak ---------- */}
          <motion.div
            variants={STAGGER}
            initial="hidden"
            whileInView="show"
            viewport={{ once: true, amount: 0.3 }}
          >
            {/* Judul */}
            <motion.h2
              variants={{ hidden: {}, show: { transition: { staggerChildren: 0.05 } } }}
              aria-label="CONTACT ME."
              className="font-black text-4xl sm:text-5xl md:text-6xl lg:text-7xl tracking-tighter leading-[0.9] mb-8"
            >
              <AnimatedWord text="CONTACT" /> <AnimatedWord text="ME." className="text-accent" />
            </motion.h2>

            {/* Deskripsi */}
            <motion.p variants={RISE} className="text-lg text-surface-white/80 font-medium mb-12 max-w-md">
              {t(
                'Terbuka untuk kolaborasi kreatif, proyek desain, pengembangan aplikasi, dan peluang menarik lainnya. Jangan ragu untuk menyapa!',
                "Open for creative collaborations, design projects, app development, and other exciting opportunities. Don't hesitate to say hello!"
              )}
            </motion.p>

            {/* Email & WhatsApp */}
            <div className="space-y-6 mb-12">
              <motion.div variants={RISE}>
                <motion.a
                  whileHover={{ x: 10 }}
                  href={`mailto:${config.contact.email}`}
                  className="group flex min-w-0 items-center gap-3 sm:gap-4 break-all text-surface-white hover:text-accent transition-colors font-bold text-sm sm:text-lg"
                >
                  <div className={`${ICON_CIRCLE} shrink-0 transition-transform duration-300 group-hover:rotate-12 group-hover:scale-110`}>
                    <Mail size={20} />
                  </div>
                  {config.contact.email}
                </motion.a>
              </motion.div>

              <motion.div variants={RISE}>
                <motion.a
                  whileHover={{ x: 10 }}
                  href={config.contact.whatsapp}
                  target="_blank"
                  rel="noreferrer"
                  className="group flex items-center gap-3 sm:gap-4 text-surface-white hover:text-accent transition-colors font-bold text-sm sm:text-lg"
                >
                  <div className={`${ICON_CIRCLE} relative shrink-0 transition-transform duration-300 group-hover:rotate-12 group-hover:scale-110`}>
                    {/* denyut di sekitar ikon WhatsApp */}
                    <span aria-hidden="true" className="absolute inset-0 rounded-full border-2 border-accent motion-safe:animate-ping" />
                    <Phone size={20} />
                  </div>
                  WhatsApp Message
                </motion.a>
              </motion.div>
            </div>

            {/* Ikon sosial media (dibuat otomatis dari daftar socialLinks) */}
            <motion.div variants={STAGGER} className="flex flex-wrap gap-4">
              {socialLinks.map(({ label, href, Icon }) => (
                <motion.a
                  key={label}
                  variants={POP}
                  whileHover={{ y: -8, rotate: -8, scale: 1.12 }}
                  whileTap={{ scale: 0.9 }}
                  href={href}
                  target="_blank"
                  rel="noreferrer"
                  aria-label={label}
                  className={SOCIAL_BUTTON}
                >
                  <Icon size={20} />
                </motion.a>
              ))}
            </motion.div>
          </motion.div>

          {/* ---------- Kolom kanan: form kirim pesan ---------- */}
          <ContactForm />
        </div>
      </section>
    </MotionConfig>
  );
}