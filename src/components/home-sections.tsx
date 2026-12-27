// ============================================================
// IMPORT
// ============================================================
import { useState, useRef, useEffect, Fragment, type MouseEvent } from 'react';
import {
  motion,
  AnimatePresence,
  MotionConfig,
  animate,
  useInView,
  useMotionValue,
  useReducedMotion,
  useSpring,
  type Variants,
} from 'motion/react';
import {
  ArrowUpRight,
  Code2,
  Heart,
  Sparkles,
  ChevronLeft,
  ChevronRight,
  X,
  PenTool,
  Server,
  Zap,
  type LucideIcon,
} from 'lucide-react';

import { APP_CONFIG } from '../appConfig';
import { APP_CONFIG_EN } from '../appConfigEn';
import { useLanguage } from '../contexts/LanguageContext';
import { ImageWithFallback } from './ImageWithFallback';
import InteractivePixelCat from './InteractivePixelCat';
import DigitalIdCard from './DigitalIdCard';
import BeachBackground from './BeachBackground';

// ============================================================
// KONSTANTA
// ============================================================

const ABOUT_IMAGE = '/assets/images/logoaril.webp';

// Kurva animasi halus yang dipakai di Hero
const SMOOTH_EASE = [0.16, 1, 0.3, 1] as const;

// ============================================================
// JUDUL "Porto*folio*"
// Bagian depan: sans-serif tebal. Huruf "f" dan sisanya: serif italic.
// Berlaku untuk "Portofolio" (ID) maupun "Portfolio" (EN).
// ============================================================
function PortfolioTitle({ text }: { text: string }) {
  const i = text.toLowerCase().indexOf('f');
  if (i === -1) return <span className="title-bold">{text}</span>;

  return (
    <>
      <span className="title-bold">{text.slice(0, i)}</span>
      <span className="title-serif title-serif-f">{text[i]}</span>
      <span className="title-serif">{text.slice(i + 1)}</span>
    </>
  );
}

// ============================================================
// ALAT ANIMASI (dipakai di About, Projects, dan Skills)
// ============================================================

// Efek miring 3D mengikuti mouse
function useTilt(strength = 8) {
  const reduceMotion = useReducedMotion();
  const x = useMotionValue(0);
  const y = useMotionValue(0);
  const rotateX = useSpring(x, { stiffness: 150, damping: 16 });
  const rotateY = useSpring(y, { stiffness: 150, damping: 16 });

  return {
    style: { rotateX, rotateY, transformPerspective: 1000 },
    onPointerMove: (event: React.PointerEvent<HTMLElement>) => {
      if (reduceMotion || event.pointerType !== 'mouse') return;
      const box = event.currentTarget.getBoundingClientRect();
      y.set(((event.clientX - box.left) / box.width - 0.5) * strength);
      x.set(((event.clientY - box.top) / box.height - 0.5) * -strength);
    },
    onPointerLeave: () => {
      x.set(0);
      y.set(0);
    },
  };
}

// Judul yang hurufnya melompat naik satu per satu
function LetterTitle({ text, className }: { text: string; className: string }) {
  return (
    <motion.h2
      aria-label={text}
      initial="hidden"
      whileInView="show"
      viewport={{ once: true, amount: 0.6 }}
      transition={{ staggerChildren: 0.06 }}
      className={className}
    >
      {text.split('').map((letter, i) => (
        <motion.span
          key={i}
          aria-hidden="true"
          className="inline-block"
          variants={{
            hidden: { opacity: 0, y: 60, rotate: 25 },
            show: { opacity: 1, y: 0, rotate: 0, transition: { type: 'spring', stiffness: 240, damping: 13 } },
          }}
          whileHover={{ y: -10, rotate: -8 }}
        >
          {letter}
        </motion.span>
      ))}
    </motion.h2>
  );
}

// Angka yang menghitung naik saat terlihat
function CountUp({ value }: { value: number }) {
  const ref = useRef<HTMLSpanElement>(null);
  const isVisible = useInView(ref, { once: true });
  const [shown, setShown] = useState(0);

  useEffect(() => {
    if (!isVisible) return;
    const controls = animate(0, value, {
      duration: 1.4,
      delay: 0.3,
      ease: 'easeOut',
      onUpdate: (latest) => setShown(Math.round(latest)),
    });
    return () => controls.stop();
  }, [isVisible, value]);

  return <span ref={ref}>{shown}</span>;
}

// ============================================================
// SECTION 1: HERO (bagian paling atas halaman)
// ============================================================
export function Hero() {
  const { language, t } = useLanguage();
  const config = language === 'id' ? APP_CONFIG : APP_CONFIG_EN;

  return (
    <section className="hero-section relative min-h-[100svh] bg-[#43baf2] overflow-hidden flex items-center pt-20">
      {/* Background Animasi Pantai Tropis */}
      <BeachBackground />

      {/* Transisi menyatu mulus ke halaman/section berikutnya (About) */}
      <div
        className="absolute bottom-0 left-0 right-0 pointer-events-none z-[2]"
        style={{
          height: 'clamp(120px, 18vh, 220px)',
          background:
            'linear-gradient(to bottom, transparent 0%, color-mix(in srgb, var(--color-background) 15%, transparent) 25%, color-mix(in srgb, var(--color-background) 55%, transparent) 60%, color-mix(in srgb, var(--color-background) 92%, transparent) 88%, var(--color-background) 100%)',
        }}
      />

      {/* Atmospheric subtle readability overlay */}
      <div
        className="absolute inset-0 pointer-events-none z-[1]"
        style={{
          background:
            'radial-gradient(ellipse at 25% 45%, rgba(6, 28, 64, 0.35) 0%, rgba(6, 28, 64, 0.12) 55%, transparent 80%)',
        }}
      />

      <div className="max-w-7xl mx-auto w-full px-4 sm:px-6 grid grid-cols-1 lg:grid-cols-12 gap-12 items-center relative z-10">
        <motion.div
          initial={{ opacity: 0, y: 40 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.8, ease: SMOOTH_EASE }}
          className="relative z-20 w-full min-w-0 lg:z-auto lg:col-span-7 max-w-4xl"
        >
          {/* Label peran/profesi */}
          <div className="mb-4 inline-block px-4 py-2 bg-blue-950/40 backdrop-blur-md text-accent font-bold text-sm rounded-full tracking-wider border border-accent/25 shadow-sm">
            {config.personal.role}
          </div>

          {/* Judul besar: Portofolio + nama */}
          <h1 className="font-black tracking-tighter mb-6 flex flex-col items-start gap-1">
            <span
              className="max-w-full leading-[0.9] text-surface-white break-words drop-shadow-[0_4px_16px_rgba(2,20,50,0.55)]"
              style={{ fontSize: 'clamp(2.75rem, 13vw, 6.5rem)' }}
            >
              <PortfolioTitle text={t('Portofolio', 'Portfolio')} />
            </span>
            <span
              className="max-w-full leading-tight text-[#111111] bg-accent px-3 py-1 mt-1 inline-block break-words shadow-lg shadow-accent/25"
              style={{ fontSize: 'clamp(1rem, 5vw, 3rem)' }}
            >
              {config.personal.name.toUpperCase()}
            </span>
          </h1>

          {/* Tagline singkat */}
          <p className="text-surface-white text-lg md:text-xl font-medium max-w-xl mb-12 leading-relaxed drop-shadow-[0_2px_8px_rgba(2,20,50,0.65)]">
            {config.personal.tagline}
          </p>

          {/* Tombol ajakan */}
          <div className="flex flex-col sm:flex-row flex-wrap gap-4">
            <a
              href="#projects"
              className="w-full sm:w-auto text-center bg-accent text-[#111111] px-6 sm:px-8 py-4 rounded-full font-bold text-sm tracking-wider hover:bg-white hover:scale-105 transition-all flex items-center justify-center gap-2 shadow-lg shadow-accent/20"
            >
              {t('LIHAT PORTOFOLIO', 'VIEW PORTFOLIO')}
            </a>
            <a
              href="#contact"
              className="w-full sm:w-auto text-center bg-blue-950/30 backdrop-blur-md border-2 border-white/60 text-surface-white px-6 sm:px-8 py-4 rounded-full font-bold text-sm tracking-wider hover:bg-surface-white hover:text-dark hover:scale-105 transition-all shadow-lg"
            >
              {t('HUBUNGI SAYA', 'CONTACT ME')}
            </a>
          </div>
        </motion.div>
        <motion.div
          initial={{ opacity: 0, x: 30 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ duration: 0.8, delay: 0.15, ease: SMOOTH_EASE }}
          className="relative z-0 w-full min-w-0 lg:z-auto lg:col-span-5"
        >
          <DigitalIdCard />
        </motion.div>
      </div>
    </section>
  );
}

// ============================================================
// LATAR PANTAI UNTUK ABOUT: GELOMBANG AIR ALAMI
//
// Digambar di <canvas> supaya ombaknya tidak terlihat berulang
// seperti gambar yang digeser:
//
// - Tiap lapisan ombak = gabungan 3 gelombang sinus berbeda panjang
//   dan kecepatan, ditambah "swell" (naik-turunnya tinggi ombak) yang
//   sangat pelan. Hasilnya bentuk ombak terus berubah dan tidak pernah
//   sama persis.
// - 5 lapisan dari jauh (pucat, kecil, lambat) ke dekat (pekat, besar),
//   arah geraknya bergantian, jadi ada efek kedalaman (parallax).
// - Puncak ombak diberi garis cahaya putih yang menyala di puncak
//   dan meredup di lembah, seperti buih tipis.
// - Kilau air: sorotan tipis memanjang yang berkedip pelan dan ikut
//   naik-turun mengikuti permukaan ombak.
// - Atas & bawah memudar ke #F4F7FC, sama dengan ujung Hero dan awal
//   Skills, jadi tidak ada garis sambungan.
// - Animasi berhenti saat section tidak terlihat atau tab disembunyikan.
//   "Reduce motion": satu gambar diam tanpa animasi.
// ============================================================

const TAU = Math.PI * 2;

type WaveLayer = {
  base: number; // posisi permukaan air (pecahan dari tinggi section)
  amp: number; // tinggi ombak (px)
  dir: 1 | -1; // arah gerak
  scale: number; // pengali panjang gelombang (makin dekat makin panjang)
  phase: number;
  top: [number, number, number, number]; // warna atas (r, g, b, alpha)
  bottom: [number, number, number, number]; // warna bawah
};

// Dari yang paling jauh (atas) ke yang paling dekat (bawah)
const WAVE_LAYERS: WaveLayer[] = [
  { base: 0.42, amp: 6, dir: 1, scale: 0.8, phase: 0.4, top: [198, 239, 249, 0.55], bottom: [172, 233, 246, 0.55] },
  { base: 0.52, amp: 9, dir: -1, scale: 0.96, phase: 2.1, top: [174, 233, 246, 0.6], bottom: [142, 225, 243, 0.6] },
  { base: 0.62, amp: 13, dir: 1, scale: 1.14, phase: 4.3, top: [142, 227, 244, 0.65], bottom: [110, 215, 238, 0.65] },
  { base: 0.72, amp: 17, dir: -1, scale: 1.32, phase: 1.2, top: [114, 217, 238, 0.7], bottom: [80, 201, 229, 0.7] },
  { base: 0.82, amp: 22, dir: 1, scale: 1.52, phase: 5.2, top: [86, 205, 232, 0.75], bottom: [58, 189, 223, 0.75] },
];

// Tiga gelombang sinus yang ditumpuk: panjang (px), kecepatan, bobot, fase
const WAVE_PARTS = [
  { wl: 560, speed: 0.32, weight: 0.58, ph: 0 },
  { wl: 310, speed: 0.55, weight: 0.3, ph: 1.7 },
  { wl: 173, speed: 0.9, weight: 0.12, ph: 4.1 },
];

// Tinggi ombak naik-turun sangat pelan (swell)
const swellOf = (l: WaveLayer, t: number) => 1 + 0.22 * Math.sin(t * 0.18 + l.phase);

// Bentuk ombak di posisi x pada waktu t: hasil -1 (lembah) sampai 1 (puncak negatif = naik)
function waveS(l: WaveLayer, x: number, t: number) {
  let s = 0;
  for (const p of WAVE_PARTS) {
    s += p.weight * Math.sin((TAU * x) / (p.wl * l.scale) + l.dir * p.speed * t + p.ph + l.phase);
  }
  return s;
}

// Angka acak yang konsisten (supaya posisi kilau tidak loncat saat render ulang)
function seeded(seed: number) {
  let a = seed;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

type Glint = { layer: number; xf: number; off: number; phase: number; period: number; len: number };

function makeGlints(count: number): Glint[] {
  const rnd = seeded(20261103);
  return Array.from({ length: count }, () => ({
    layer: 1 + Math.floor(rnd() * 4), // lapisan 1..4 (bukan yang paling jauh)
    xf: rnd(),
    off: 6 + rnd() * 20,
    phase: rnd() * TAU,
    period: 2.6 + rnd() * 3.4,
    len: 16 + rnd() * 30,
  }));
}

function AboutBeachBackdrop() {
  const wrapRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const wrap = wrapRef.current;
    const canvas = canvasRef.current;
    if (!wrap || !canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const STEP = 8; // jarak antar titik gelombang (px)

    let w = 0;
    let h = 0;
    let glints: Glint[] = [];
    let raf = 0;
    let visible = false;
    const t0 = performance.now();

    const draw = (t: number) => {
      if (!w || !h) return;
      ctx.clearRect(0, 0, w, h);
      const n = Math.ceil(w / STEP);

      WAVE_LAYERS.forEach((layer) => {
        const baseY = layer.base * h;
        const amp = layer.amp * swellOf(layer, t);

        // Garis tepi atas ombak
        const edge = new Path2D();
        const ss: number[] = new Array(n + 1);
        for (let k = 0; k <= n; k++) {
          const x = k * STEP;
          const s = waveS(layer, x, t);
          ss[k] = s;
          const y = baseY + s * amp;
          if (k === 0) edge.moveTo(x, y);
          else edge.lineTo(x, y);
        }

        // Badan air dengan gradasi warna
        const body = new Path2D(edge);
        body.lineTo(n * STEP, h + 2);
        body.lineTo(0, h + 2);
        body.closePath();
        const g = ctx.createLinearGradient(0, baseY - amp, 0, Math.min(h, baseY + h * 0.3));
        g.addColorStop(0, `rgba(${layer.top[0]},${layer.top[1]},${layer.top[2]},${layer.top[3]})`);
        g.addColorStop(1, `rgba(${layer.bottom[0]},${layer.bottom[1]},${layer.bottom[2]},${layer.bottom[3]})`);
        ctx.fillStyle = g;
        ctx.fill(body);

        // Cahaya lembut di sepanjang permukaan
        ctx.lineJoin = 'round';
        ctx.lineCap = 'round';
        ctx.strokeStyle = 'rgba(255,255,255,0.14)';
        ctx.lineWidth = 6;
        ctx.stroke(edge);

        // Garis buih tipis: menyala di puncak, meredup di lembah
        ctx.lineWidth = 1.6;
        for (let k = 0; k < n; k++) {
          const crest = Math.max(0, -(ss[k] + ss[k + 1]) / 2);
          if (crest < 0.2) continue;
          const a = 0.12 + 0.6 * crest * crest;
          const x0 = k * STEP;
          const x1 = (k + 1) * STEP;
          ctx.strokeStyle = `rgba(255,255,255,${a.toFixed(3)})`;
          ctx.beginPath();
          ctx.moveTo(x0, baseY + ss[k] * amp);
          ctx.lineTo(x1, baseY + ss[k + 1] * amp);
          ctx.stroke();
        }
      });

      // Kilau air: sorotan memanjang yang berkedip pelan, ikut naik-turun dengan ombak
      for (const gl of glints) {
        const layer = WAVE_LAYERS[gl.layer];
        const x = gl.xf * w;
        const y = layer.base * h + waveS(layer, x, t) * layer.amp * swellOf(layer, t) + gl.off;
        const a = Math.pow(Math.max(0, Math.sin((TAU * t) / gl.period + gl.phase)), 3);
        if (a < 0.03) continue;
        ctx.fillStyle = `rgba(60,195,228,${(0.2 * a).toFixed(3)})`;
        ctx.beginPath();
        ctx.ellipse(x, y, gl.len * 0.7, 4, 0, 0, TAU);
        ctx.fill();
        ctx.fillStyle = `rgba(255,255,255,${(0.9 * a).toFixed(3)})`;
        ctx.beginPath();
        ctx.ellipse(x, y, gl.len / 2, 1.4, 0, 0, TAU);
        ctx.fill();
      }
    };

    const frame = (now: number) => {
      raf = requestAnimationFrame(frame);
      draw((now - t0) / 1000 + 3);
    };
    const start = () => {
      if (!raf && visible && !document.hidden && !reduceMotion) raf = requestAnimationFrame(frame);
    };
    const stop = () => {
      if (raf) {
        cancelAnimationFrame(raf);
        raf = 0;
      }
    };

    const resize = () => {
      const rect = wrap.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      w = rect.width;
      h = rect.height;
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      glints = makeGlints(w < 700 ? 14 : 28);
      draw(3); // gambar diam (dipakai juga saat "reduce motion")
    };

    resize();
    const ro = new ResizeObserver(resize);
    ro.observe(wrap);
    const io = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      if (visible) start();
      else stop();
    });
    io.observe(wrap);
    const onVisibility = () => (document.hidden ? stop() : start());
    document.addEventListener('visibilitychange', onVisibility);

    return () => {
      stop();
      ro.disconnect();
      io.disconnect();
      document.removeEventListener('visibilitychange', onVisibility);
    };
  }, []);

  return (
    <div ref={wrapRef} aria-hidden="true" className="about-beach-backdrop pointer-events-none absolute inset-0 z-0 overflow-hidden">
      {/* Dasar: #F4F7FC -> langit pantai yang sangat pucat -> #F4F7FC */}
      <div
        className="absolute inset-0"
        style={{
          background:
            'linear-gradient(to bottom, #F4F7FC 0%, #eef8fd 32%, #e8f7fc 50%, #F4F7FC 100%)',
        }}
      />

      {/* Air */}
      <canvas ref={canvasRef} className="absolute inset-0 h-full w-full" />

      <div className="about-beach-night-overlay absolute inset-0" />

      {/* Atas memudar ke warna halaman (menyambung dari Hero) */}
      <div
        className="absolute inset-x-0 top-0"
        style={{
          height: 'clamp(80px, 14vw, 200px)',
          background: 'linear-gradient(to bottom, var(--color-background) 0%, transparent 100%)',
        }}
      />

      {/* Bawah memudar ke warna halaman (menyambung ke Skills) */}
      <div
        className="absolute inset-x-0 bottom-0"
        style={{
          height: 'clamp(140px, 24vw, 340px)',
          background:
            'linear-gradient(to bottom, transparent 0%, color-mix(in srgb, var(--color-background) 55%, transparent) 55%, var(--color-background) 100%)',
        }}
      />
    </div>
  );
}

// ============================================================
// SECTION 2: ABOUT (tentang saya)
// ============================================================
export function About() {
  const { language, t } = useLanguage();
  const config = language === 'id' ? APP_CONFIG : APP_CONFIG_EN;

  const tilt = useTilt(18);

  return (
    <MotionConfig reducedMotion="user">
    <section
      id="about"
      className="relative isolate overflow-hidden pt-20 md:pt-32 pb-24 md:pb-36 px-6 bg-background"
    >
      {/* Latar pantai: melanjutkan Hero, menyatu ke Skills */}
      <AboutBeachBackdrop />

      <motion.div
        aria-hidden="true"
        className="pointer-events-none absolute -left-28 top-12 h-72 w-72 rounded-full bg-primary/10 blur-3xl"
        animate={{ x: [0, 42, 0], y: [0, 34, 0], scale: [1, 1.2, 1] }}
        transition={{ duration: 15, repeat: Infinity, ease: 'easeInOut' }}
      />

      <div className="relative z-10 max-w-7xl mx-auto grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-16 items-center">
        {/* ---------- Kolom kiri: foto bulat + lingkaran dekoratif ---------- */}
        <motion.div
          className="lg:col-span-5 relative min-w-0"
          initial={{ opacity: 0, x: -60, rotate: -7, scale: 0.88 }}
          whileInView={{ opacity: 1, x: 0, rotate: 0, scale: 1 }}
          viewport={{ once: true, amount: 0.25 }}
          transition={{ duration: 0.9, ease: [0.22, 1, 0.36, 1] }}
        >
          <motion.div
            aria-hidden="true"
            className="absolute top-0 right-0 z-0 h-32 w-32 rounded-full bg-accent"
            animate={{ x: [0, 10, 0], y: [0, -16, 0], scale: [1, 1.08, 1] }}
            transition={{ duration: 5, repeat: Infinity, ease: 'easeInOut' }}
          />
          <motion.div
            aria-hidden="true"
            className="absolute bottom-0 left-0 z-0 h-48 w-48 rounded-full bg-primary"
            animate={{ x: [0, -10, 0], y: [0, 14, 0], scale: [1, 1.06, 1] }}
            transition={{ duration: 6, repeat: Infinity, ease: 'easeInOut' }}
          />
          {/* Cincin putus-putus + lencana yang mengorbit foto */}
          <motion.div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 z-20 m-auto aspect-square w-[88%] rounded-full border-2 border-dashed border-primary/40 lg:w-[102%] lg:-translate-x-[1%]"
            animate={{ rotate: 360 }}
            transition={{ duration: 28, repeat: Infinity, ease: 'linear' }}
          >
            {[
              { Icon: Code2, position: 'left-1/2 top-0' },
              { Icon: PenTool, position: 'left-[93.3%] top-3/4' },
              { Icon: Sparkles, position: 'left-[6.7%] top-3/4' },
            ].map(({ Icon, position }, i) => (
              <div key={i} className={`absolute -ml-6 -mt-6 h-12 w-12 ${position}`}>
                {/* diputar balik supaya ikonnya tetap tegak */}
                <motion.div
                  className="flex h-full w-full items-center justify-center rounded-2xl bg-surface-white text-primary shadow-xl"
                  animate={{ rotate: -360 }}
                  transition={{ duration: 28, repeat: Infinity, ease: 'linear' }}
                >
                  <Icon size={22} />
                </motion.div>
              </div>
            ))}
          </motion.div>

          <motion.div
            onPointerMove={tilt.onPointerMove}
            onPointerLeave={tilt.onPointerLeave}
            style={tilt.style}
            className="relative z-10 mx-auto aspect-square w-3/4 overflow-hidden rounded-full border-8 border-surface-white bg-surface-white shadow-2xl lg:w-full"
            animate={{ y: [0, -8, 0] }}
            transition={{ duration: 5, repeat: Infinity, ease: 'easeInOut' }}
            whileHover={{ scale: 1.035, rotate: 2 }}
          >
            <ImageWithFallback
              src={ABOUT_IMAGE}
              alt="Logo Aril Engno Creative"
              className="w-full h-full object-contain p-6"
            />
            <motion.div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 -translate-x-full bg-gradient-to-r from-transparent via-white/30 to-transparent"
              animate={{ x: ['-100%', '200%'] }}
              transition={{ duration: 1.1, repeat: Infinity, repeatDelay: 4.5, ease: 'easeInOut' }}
            />
          </motion.div>
        </motion.div>

        {/* ---------- Kolom kanan: teks ---------- */}
        <motion.div
          className="lg:col-span-7 min-w-0"
          initial="hidden"
          whileInView="visible"
          viewport={{ once: true, amount: 0.2 }}
          variants={{
            hidden: {},
            visible: { transition: { staggerChildren: 0.14, delayChildren: 0.12 } },
          }}
        >
          {/* Label kecil */}
          <motion.div
            variants={{ hidden: { opacity: 0, y: 18 }, visible: { opacity: 1, y: 0 } }}
            transition={{ duration: 0.55, ease: 'easeOut' }}
            className="inline-block bg-primary/10 text-primary px-4 py-2 rounded-full text-xs font-bold tracking-widest uppercase mb-6"
          >
            {t('TENTANG SAYA', 'ABOUT ME')}
          </motion.div>

          {/* Judul: kata naik satu per satu, kata terakhir diberi garis bawah */}
          <motion.h2
            variants={{ hidden: {}, visible: { transition: { staggerChildren: 0.09 } } }}
            className="font-black text-dark text-3xl sm:text-4xl md:text-5xl lg:text-6xl tracking-tighter leading-[1.1] mb-8"
          >
            {t('Lebih dari sekadar', 'More than just a')
              .split(' ')
              .map((word, i) => (
                <Fragment key={i}>
                  <motion.span
                    className="inline-block"
                    variants={{
                      hidden: { opacity: 0, y: 40, rotate: 8, filter: 'blur(8px)' },
                      visible: { opacity: 1, y: 0, rotate: 0, filter: 'blur(0px)' },
                    }}
                    transition={{ duration: 0.6, ease: SMOOTH_EASE }}
                  >
                    {word}
                  </motion.span>{' '}
                </Fragment>
              ))}
            <motion.span
              className="relative inline-block text-primary"
              variants={{ hidden: { opacity: 0, scale: 0.3 }, visible: { opacity: 1, scale: 1 } }}
              transition={{ type: 'spring', stiffness: 260, damping: 12 }}
            >
              <motion.span
                animate={{ color: ['#250BF0', '#7C3AED', '#250BF0'] }}
                transition={{ duration: 7, repeat: Infinity, ease: 'linear' }}
              >
                {t('Kreator.', 'Creator.')}
              </motion.span>
              <svg aria-hidden="true" viewBox="0 0 200 20" preserveAspectRatio="none" className="absolute -bottom-2 left-0 h-3 w-full" fill="none">
                <motion.path
                  d="M3 14 C 50 4, 110 4, 197 11"
                  stroke="currentColor"
                  strokeWidth="5"
                  strokeLinecap="round"
                  variants={{ hidden: { pathLength: 0 }, visible: { pathLength: 1 } }}
                  transition={{ duration: 0.8, delay: 0.3 }}
                />
              </svg>
            </motion.span>
          </motion.h2>

          {/* Deskripsi: paragraf pertama dari config, kedua ditulis langsung */}
          <div className="space-y-6 text-lg text-dark/80 font-medium">
            <motion.p
              variants={{ hidden: { opacity: 0, y: 22 }, visible: { opacity: 1, y: 0 } }}
              transition={{ duration: 0.6, ease: 'easeOut' }}
            >
              {config.personal.description}
            </motion.p>
            <motion.p
              variants={{ hidden: { opacity: 0, y: 22 }, visible: { opacity: 1, y: 0 } }}
              transition={{ duration: 0.6, ease: 'easeOut' }}
            >
              {t(
                'Saya meraih Juara 2 Aplikasi Dapur Kuliner Pak Ndut di Java Tech Exhibition 4.0, Juara 1 lomba poster Think Before You Post dan Java Tech Exhibition 3.0, serta Juara 3 Java Tech Exhibition 2.0. Saya juga aktif sebagai peserta dan panitia di berbagai kegiatan kampus.',
                'My achievements include 2nd Place for the Pak Ndut Culinary Kitchen app at Java Tech Exhibition 4.0, 1st Place in the Think Before You Post and Java Tech Exhibition 3.0 poster competitions, and 3rd Place at Java Tech Exhibition 2.0. I have also taken part as a participant and committee member in campus events.'
              )}
            </motion.p>
          </div>

          {/* Ringkasan juara dengan angka yang menghitung naik */}
          <div className="mt-8 grid grid-cols-3 gap-3 sm:gap-4">
            {[
              { total: 2, label: t('Juara 1', '1st Place') },
              { total: 1, label: t('Juara 2', '2nd Place') },
              { total: 1, label: t('Juara 3', '3rd Place') },
            ].map((item) => (
              <motion.div
                key={item.label}
                variants={{ hidden: { opacity: 0, y: 30, scale: 0.7 }, visible: { opacity: 1, y: 0, scale: 1 } }}
                transition={{ type: 'spring', stiffness: 220, damping: 14 }}
                whileHover={{ y: -8, rotate: -3 }}
                className="rounded-2xl border border-primary/15 bg-surface-white/80 px-2 py-4 text-center shadow-md backdrop-blur"
              >
                <p className="text-3xl font-black text-primary sm:text-4xl">
                  <CountUp value={item.total} />×
                </p>
                <p className="text-xs font-bold uppercase tracking-wider text-muted">{item.label}</p>
              </motion.div>
            ))}
          </div>
        </motion.div>
      </div>
    </section>
    </MotionConfig>
  );
}

// ============================================================
// SECTION 3: PROJECTS (SelectedWorks)
// ============================================================

// Dua gaya warna kartu proyek: putih (default) dan biru (kartu tengah)
const PROJECT_STYLES = {
  white: {
    card: 'bg-surface-white border-primary text-dark',
    arrow: 'bg-primary text-surface-white',
    divider: 'bg-primary/20',
    description: 'text-dark/80',
  },
  blue: {
    card: 'bg-primary border-primary text-surface-white',
    arrow: 'bg-accent text-primary',
    divider: 'bg-surface-white/30',
    description: 'text-surface-white/90',
  },
};

const LOVE_PARTICLES = [
  { x: -78, y: -62, size: 18, rotate: -24 },
  { x: -60, y: -108, size: 14, rotate: 18 },
  { x: -38, y: -78, size: 22, rotate: -12 },
  { x: -16, y: -126, size: 13, rotate: 26 },
  { x: 8, y: -88, size: 19, rotate: -20 },
  { x: 29, y: -120, size: 15, rotate: 14 },
  { x: 52, y: -76, size: 22, rotate: 24 },
  { x: 76, y: -106, size: 14, rotate: -18 },
  { x: -92, y: -24, size: 13, rotate: 12 },
  { x: 94, y: -36, size: 16, rotate: -28 },
  { x: -49, y: -31, size: 12, rotate: 22 },
  { x: 48, y: -28, size: 13, rotate: -14 },
];

// Bentuk data satu proyek (diambil dari appConfig)
type Project = {
  id: string;
  title: string;
  description: string;
  image: string;
  techStack: string[];
  role?: string;
  demoLink?: string;
  githubLink?: string;
  comingSoon?: boolean;
};

function readProjectLike(projectId: string) {
  if (typeof window === 'undefined') return false;
  try {
    return window.localStorage.getItem(`portfolio-project-like-${projectId}`) === 'true';
  } catch (error) {
    console.error('Could not read saved project like:', error);
    return false;
  }
}

// Satu kartu proyek
function ProjectCard({ project, index }: { project: Project; index: number }) {
  const { t } = useLanguage();
  const [liked, setLiked] = useState(() => readProjectLike(project.id));
  const [loveBurst, setLoveBurst] = useState(0);
  // Setiap kartu ke-2, 5, 8, ... memakai gaya biru
  const style = index % 3 === 1 ? PROJECT_STYLES.blue : PROJECT_STYLES.white;

  // Link kartu: pakai link demo; kalau kosong ("#"), pakai link GitHub.
  // Kalau dua-duanya kosong, kartu tidak bisa diklik.
  const isReal = (l?: string) => !!l && l !== '#';
  const projectLink = project.comingSoon
    ? undefined
    : isReal(project.demoLink)
    ? project.demoLink
    : isReal(project.githubLink)
    ? project.githubLink
    : undefined;

  const tilt = useTilt(7);

  const toggleLike = () => {
    const nextLiked = !liked;
    setLiked(nextLiked);
    if (nextLiked) setLoveBurst((current) => current + 1);
    try {
      window.localStorage.setItem(`portfolio-project-like-${project.id}`, String(nextLiked));
    } catch (error) {
      console.error('Could not save project like:', error);
    }
  };

  const projectContent = (
    <>
      {/* Header: judul + ikon panah (hanya hiasan, karena seluruh kartu sudah jadi link) */}
      <div className="flex justify-between items-start mb-6 gap-4">
        {/* Kata pertama judul dipisah ke baris sendiri */}
        <h3 className="break-words text-2xl sm:text-3xl font-black tracking-tight leading-[1.1] pr-2 sm:pr-4 whitespace-pre-wrap">
          {project.title.replace(' ', '\n')}
        </h3>
        {project.comingSoon ? (
          <span className="flex-shrink-0 rounded-full bg-accent px-3 py-2 text-center text-xs font-black tracking-wide text-dark">
            {t('SEGERA HADIR', 'COMING SOON')}
          </span>
        ) : (
          <div
            className={`w-14 h-14 rounded-full flex items-center justify-center flex-shrink-0 transition-transform group-hover:scale-110 ${style.arrow}`}
          >
            <ArrowUpRight size={28} strokeWidth={3} />
          </div>
        )}
      </div>

      {/* Garis pemisah */}
      <div className={`w-full h-[2px] mb-6 ${style.divider}`}></div>

      {/* Deskripsi proyek */}
      <p className={`text-base font-medium mb-8 ${style.description}`}>{project.description}</p>

      {/* Gambar proyek (menempel di bagian bawah kartu) */}
      {project.comingSoon ? (
        <div className="mt-auto flex min-h-48 flex-col items-center justify-center gap-3 rounded-3xl bg-primary/5 px-6 py-10 text-center text-primary">
          <Sparkles size={32} aria-hidden="true" />
          <p className="font-black text-lg">{t('Sedang disiapkan', 'Work in progress')}</p>
          <p className="text-sm font-medium text-muted">{project.role}</p>
        </div>
      ) : (
        <div className="mt-auto relative overflow-hidden rounded-3xl bg-surface-white">
          <ImageWithFallback
            src={project.image}
            alt={project.title}
            className="block h-auto w-full transition-transform duration-700 ease-out group-hover:scale-110"
          />

          {/* Tirai yang terbuka saat gambar pertama kali terlihat */}
          <motion.div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 origin-top bg-accent"
            initial={{ scaleY: 1 }}
            whileInView={{ scaleY: 0 }}
            viewport={{ once: true, amount: 0.3 }}
            transition={{ duration: 0.8, delay: 0.25, ease: SMOOTH_EASE }}
          />

          {/* Kilau menyapu saat di-hover */}
          <span
            aria-hidden="true"
            className="pointer-events-none absolute inset-y-0 -left-1/2 w-1/3 -skew-x-12 bg-white/40 blur-md transition-all duration-700 group-hover:left-[130%]"
          />

          {/* Label teknologi (maksimal 3) di atas gambar */}
          <div className="absolute bottom-4 left-4 right-4 flex flex-wrap gap-2">
            {project.techStack.slice(0, 3).map((tech, i) => (
              <motion.span
                key={tech}
                initial={{ opacity: 0, y: 20, scale: 0.5 }}
                whileInView={{ opacity: 1, y: 0, scale: 1 }}
                viewport={{ once: true }}
                transition={{ type: 'spring', stiffness: 300, damping: 14, delay: 0.8 + i * 0.12 }}
                className="px-3 py-1.5 bg-white/90 backdrop-blur-md text-primary text-xs font-bold rounded-full shadow-sm"
              >
                {tech}
              </motion.span>
            ))}
          </div>
        </div>
      )}
    </>
  );

  return (
    <motion.div
      initial={{ opacity: 0, y: 100, rotate: index % 2 === 0 ? -7 : 7, scale: 0.85 }}
      whileInView={{ opacity: 1, y: 0, rotate: 0, scale: 1 }}
      viewport={{ once: true, amount: 0.15 }}
      transition={{ type: 'spring', stiffness: 80, damping: 14, delay: (index % 3) * 0.15 }}
      className="h-full"
    >
    <motion.div
      onPointerMove={tilt.onPointerMove}
      onPointerLeave={tilt.onPointerLeave}
      style={tilt.style}
      whileHover={projectLink ? { y: -12 } : undefined}
      className={`group relative flex h-full flex-col rounded-[2.5rem] border-[3px] p-6 shadow-sm transition-shadow duration-300 hover:shadow-2xl hover:shadow-primary/25 lg:p-8 ${style.card}`}
    >
      {projectLink ? (
        <a
          href={projectLink}
          target="_blank"
          rel="noreferrer"
          aria-label={project.title}
          className="flex flex-1 flex-col"
        >
          {projectContent}
        </a>
      ) : (
        <div className="flex flex-1 flex-col">{projectContent}</div>
      )}

      <div className="relative z-10 mt-4 flex justify-end">
        <motion.button
          type="button"
          onClick={toggleLike}
          whileTap={{ scale: 0.78, rotate: -5 }}
          animate={liked ? { scale: [1, 1.16, 0.96, 1], rotate: [0, -7, 6, 0] } : { scale: 1, rotate: 0 }}
          transition={{ duration: 0.5, ease: 'easeOut' }}
          aria-pressed={liked}
          aria-label={
            liked
              ? t(`Hapus suka untuk ${project.title}`, `Unlike ${project.title}`)
              : t(`Sukai ${project.title}`, `Like ${project.title}`)
          }
          className={`relative inline-flex items-center gap-2 rounded-full px-4 py-2 text-sm font-bold transition-colors ${
            liked
              ? 'bg-rose-100 text-rose-600'
              : 'bg-white/70 text-muted hover:bg-rose-50 hover:text-rose-500'
          }`}
        >
          <AnimatePresence>
            {loveBurst > 0 && liked && (
              <span key={loveBurst} className="pointer-events-none absolute inset-0 z-20 flex items-center justify-center">
                <motion.span
                  initial={{ opacity: 0, scale: 0.2, rotate: -25 }}
                  animate={{ opacity: [0, 1, 1, 0], scale: [0.2, 1.55, 1.15, 0.6], rotate: [-25, 12, -8, 0] }}
                  transition={{ duration: 0.85, times: [0, 0.28, 0.62, 1], ease: 'easeOut' }}
                  className="absolute text-rose-500 drop-shadow-lg"
                >
                  <Heart size={58} fill="currentColor" strokeWidth={1.5} />
                </motion.span>
                {LOVE_PARTICLES.map((particle, index) => (
                  <motion.span
                    key={index}
                    initial={{ opacity: 0, scale: 0.1, x: 0, y: 0, rotate: 0 }}
                    animate={{
                      opacity: [0, 1, 1, 0],
                      scale: [0.1, 1.25, 0.9, 0.2],
                      x: [0, particle.x * 0.65, particle.x],
                      y: [0, particle.y * 0.55, particle.y],
                      rotate: [0, particle.rotate, particle.rotate * 1.7],
                    }}
                    exit={{ opacity: 0 }}
                    transition={{ duration: 1.05, delay: index * 0.025, ease: 'easeOut' }}
                    className="absolute left-1/2 top-1/2 text-rose-500 drop-shadow-sm"
                  >
                    <Heart size={particle.size} fill="currentColor" />
                  </motion.span>
                ))}
                <motion.span
                  initial={{ opacity: 0.8, scale: 0.2 }}
                  animate={{ opacity: 0, scale: 2.8 }}
                  transition={{ duration: 0.65, ease: 'easeOut' }}
                  className="absolute h-14 w-14 rounded-full border-[3px] border-rose-400"
                />
              </span>
            )}
          </AnimatePresence>
          <motion.span
            animate={liked ? { scale: [1, 1.65, 0.85, 1.2, 1] } : { scale: 1 }}
            transition={{ duration: 0.55, times: [0, 0.25, 0.55, 0.78, 1] }}
          >
            <Heart size={18} fill={liked ? 'currentColor' : 'none'} />
          </motion.span>
          {liked ? t('Disukai', 'Liked') : t('Suka', 'Like')}
        </motion.button>
      </div>
    </motion.div>
    </motion.div>
  );
}

export function SelectedWorks() {
  const { language, t } = useLanguage();
  const config = language === 'id' ? APP_CONFIG : APP_CONFIG_EN;

  return (
    <MotionConfig reducedMotion="user">
    <section id="projects" className="relative isolate overflow-hidden py-20 md:py-32 px-6 bg-surface-white">
      {/* Bentuk dekoratif yang bergerak pelan */}
      <motion.div
        aria-hidden="true"
        className="pointer-events-none absolute -right-24 top-10 -z-10 h-72 w-72 rounded-full border-[36px] border-primary/10"
        animate={{ y: [0, 40, 0], scale: [1, 1.12, 1] }}
        transition={{ duration: 9, repeat: Infinity, ease: 'easeInOut' }}
      />
      <motion.div
        aria-hidden="true"
        className="pointer-events-none absolute -left-20 bottom-24 -z-10 h-52 w-52 rounded-[3rem] bg-accent/20"
        animate={{ rotate: 360 }}
        transition={{ duration: 30, repeat: Infinity, ease: 'linear' }}
      />
      <div className="max-w-7xl mx-auto">
        {/* Judul & deskripsi section */}
        <div className="mb-20 max-w-2xl">
          <LetterTitle
            text="PROJECTS"
            className="font-black text-dark text-4xl md:text-5xl lg:text-7xl tracking-tighter leading-none mb-6"
          />
          <p className="text-lg md:text-xl text-muted font-medium">
            {t(
              'Kumpulan proyek aplikasi dan website, termasuk Dapur Kuliner Pak Ndut serta proyek SMP Negeri 1 Loceret yang sedang disiapkan.',
              'A collection of app and website projects, including Pak Ndut Culinary Kitchen and the upcoming SMP Negeri 1 Loceret project.'
            )}
          </p>
        </div>

        {/* Grid kartu proyek: 1 kolom di HP, 2 di tablet, 3 di desktop */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 lg:gap-8">
          {config.projects.map((project, i) => (
            <ProjectCard key={project.id} project={project} index={i} />
          ))}
        </div>
      </div>
    </section>
    </MotionConfig>
  );
}

// ============================================================
// SECTION 4: DESIGNS (poster, pamflet, dan karya desain lain)
// Galeri 3D: kartu tengah menonjol, kartu samping miring
// ============================================================

// Bentuk data satu karya desain (diambil dari appConfig)
type Design = { id: string; title: string; category: string; year: string; image: string };

// Posisi bintang dekoratif di section Designs
const DESIGN_STARS = [
  { left: '8%', top: '14%', size: 22 },
  { left: '86%', top: '10%', size: 16 },
  { left: '14%', top: '62%', size: 14 },
  { left: '92%', top: '48%', size: 24 },
  { left: '74%', top: '84%', size: 18 },
  { left: '30%', top: '90%', size: 12 },
];

export function Designs() {
  const { language, t } = useLanguage();
  const config = language === 'id' ? APP_CONFIG : APP_CONFIG_EN;
  const all: Design[] = config.designs ?? [];

  const [filter, setFilter] = useState('all');     // kategori yang dipilih
  const [active, setActive] = useState(Math.floor((all.length - 1) / 2)); // kartu yang sedang di tengah
  const [preview, setPreview] = useState<Design | null>(null); // gambar yang dibuka penuh

  // Kategori dibuat otomatis dari data (Poster, Pamflet, dst.)
  const categories = Array.from(new Set(all.map((d) => d.category)));
  const list = filter === 'all' ? all : all.filter((d) => d.category === filter);

  // Pastikan posisi aktif tidak melewati jumlah data
  const current = Math.min(active, Math.max(list.length - 1, 0));
  const go = (dir: -1 | 1) => setActive(Math.min(Math.max(current + dir, 0), list.length - 1));

  // Ganti otomatis tiap 10 detik. Hitungan diulang setiap kartu berpindah,
  // jadi selalu pas dengan garis waktu di bawah judul karya
  useEffect(() => {
    if (list.length < 2 || preview) return;

    const timer = window.setTimeout(() => setActive((current + 1) % list.length), 10000);

    return () => window.clearTimeout(timer);
  }, [current, list.length, preview]);

  // Kartu "mekar" dari tumpukan saat galeri terlihat
  const galleryRef = useRef<HTMLDivElement>(null);
  const isShown = useInView(galleryRef, { once: true, amount: 0.4 });
  const tilt = useTilt(10);
  const swiped = useRef(false); // supaya geseran tidak dianggap klik

  // Section disembunyikan jika belum ada data desain
  if (all.length === 0) return null;

  return (
    <MotionConfig reducedMotion="user">
    <section id="designs" className="relative isolate py-20 md:py-32 px-6 bg-dark text-surface-white overflow-hidden">
      {/* Latar mengikuti warna karya yang sedang di tengah */}
      <AnimatePresence>
        {list[current] && (
          <motion.img
            key={list[current].id}
            src={list[current].image}
            alt=""
            aria-hidden="true"
            initial={{ opacity: 0, scale: 1.3 }}
            animate={{ opacity: 0.22, scale: 1.15 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 1.1 }}
            className="pointer-events-none absolute inset-0 -z-10 h-full w-full object-cover blur-3xl"
          />
        )}
      </AnimatePresence>

      {/* Bintang berkelap-kelip */}
      {DESIGN_STARS.map((star, i) => (
        <motion.span
          key={i}
          aria-hidden="true"
          className="pointer-events-none absolute text-accent"
          style={{ left: star.left, top: star.top }}
          animate={{ opacity: [0.1, 0.9, 0.1], scale: [0.6, 1.2, 0.6], rotate: [0, 90, 180] }}
          transition={{ duration: 3 + (i % 3), delay: i * 0.5, repeat: Infinity, ease: 'easeInOut' }}
        >
          <Sparkles size={star.size} />
        </motion.span>
      ))}
      {/* Cahaya warna di latar belakang */}
      <div className="designs-glow-blue absolute -top-32 -left-32 w-96 h-96 bg-primary rounded-full blur-3xl opacity-40"></div>
      <div className="designs-glow-neon absolute -bottom-32 -right-32 w-96 h-96 bg-accent rounded-full blur-3xl opacity-20"></div>

      <div className="relative max-w-7xl mx-auto">
        {/* ---------- Judul & deskripsi ---------- */}
        <div className="text-center mb-12">
          <LetterTitle
            text="DESIGNS"
            className="font-black text-4xl md:text-5xl lg:text-7xl tracking-tighter leading-none mb-6"
          />
          <p className="text-xl text-surface-white/60 font-medium max-w-2xl mx-auto">
            {t(
              'Hasil desain poster, pamflet, dan materi visual yang pernah saya buat.',
              'A showcase of posters, flyers, and visual materials I have designed.'
            )}
          </p>
        </div>

        {/* ---------- Tombol filter kategori ---------- */}
        <div className="flex flex-wrap justify-center gap-2 mb-14">
          {['all', ...categories].map((c) => (
            <button
              key={c}
              onClick={() => {
                const filteredDesigns = c === 'all' ? all : all.filter((design) => design.category === c);
                setFilter(c);
                setActive(Math.floor((filteredDesigns.length - 1) / 2));
              }}
              className={`relative px-5 py-2 rounded-full text-sm font-bold transition-colors ${
                filter === c ? 'text-dark' : 'bg-surface-white/10 text-surface-white/80 hover:bg-surface-white/20'
              }`}
            >
              {/* Sorotan yang meluncur ke tombol terpilih */}
              {filter === c && (
                <motion.span
                  layoutId="design-filter"
                  className="absolute inset-0 rounded-full bg-accent"
                  transition={{ type: 'spring', stiffness: 350, damping: 28 }}
                />
              )}
              <span className="relative">{c === 'all' ? t('Semua', 'All') : c}</span>
            </button>
          ))}
        </div>

        {/* ---------- Galeri 3D (bisa digeser dengan jari/mouse) ---------- */}
        <motion.div
          ref={galleryRef}
          onPointerMove={tilt.onPointerMove}
          onPointerLeave={tilt.onPointerLeave}
          onPointerDown={() => (swiped.current = false)}
          onDragStartCapture={(e: React.DragEvent) => e.preventDefault()} // gambar tidak ikut terseret
          // ditandai saat masih digeser, karena klik terjadi sebelum onPanEnd
          onPan={(_, info) => {
            if (Math.abs(info.offset.x) > 10) swiped.current = true;
          }}
          onPanEnd={(_, info) => {
            if (Math.abs(info.offset.x) < 50) return;
            go(info.offset.x < 0 ? 1 : -1);
          }}
          style={{ ...tilt.style, touchAction: 'pan-y' }}
        >
          <div className="relative h-[330px] min-[360px]:h-[350px] sm:h-[440px]" style={{ perspective: '1400px' }}>
            {list.map((d, i) => {
              const offset = isShown ? i - current : 0; // 0 = tengah, negatif = kiri, positif = kanan
              const abs = Math.abs(i - current);
              const isCenter = i === current;
              return (
                <button
                  key={d.id ?? i}
                  // Kartu tengah: buka gambar penuh. Kartu samping: pindah ke tengah
                  onClick={() => {
                    if (swiped.current) return;
                    if (isCenter) setPreview(d);
                    else setActive(i);
                  }}
                  aria-label={d.title}
                  className="group absolute top-0 left-1/2 w-[min(72vw,14rem)] sm:w-72 transition-all duration-700 ease-[cubic-bezier(0.34,1.45,0.64,1)]"
                  style={{
                    transform: `translateX(${-50 + offset * 78}%) translateY(${isShown ? abs * 14 : 120}px) rotateY(${offset * -30}deg) rotate(${offset * 4}deg) scale(${isCenter ? 1 : 0.84})`,
                    zIndex: 10 - abs,
                    opacity: !isShown || abs > 2 ? 0 : 1 - abs * 0.3,
                    pointerEvents: abs > 2 ? 'none' : 'auto',
                  }}
                >
                  {/* Kartu tengah melayang pelan */}
                  <motion.div
                    animate={isCenter ? { y: [0, -12, 0] } : { y: 0 }}
                    transition={isCenter ? { duration: 4, repeat: Infinity, ease: 'easeInOut' } : { duration: 0.4 }}
                    className="relative overflow-hidden rounded-3xl p-[3px]"
                  >
                    {/* Bingkai cahaya berputar di kartu tengah */}
                    {isCenter && (
                      <motion.span
                        aria-hidden="true"
                        className="absolute -inset-1/2"
                        style={{
                          background:
                            'conic-gradient(transparent 0deg, var(--color-accent) 80deg, transparent 160deg, var(--color-primary) 260deg, transparent 340deg)',
                        }}
                        animate={{ rotate: 360 }}
                        transition={{ duration: 5, repeat: Infinity, ease: 'linear' }}
                      />
                    )}
                    <div className="relative rounded-[calc(1.5rem-3px)] border border-surface-white/20 bg-dark/80 p-2 pt-7 shadow-2xl backdrop-blur-md">
                      {/* Tiga titik di pojok seperti jendela browser */}
                      <div className="absolute top-2.5 left-4 flex gap-1.5">
                        <span className="w-2 h-2 rounded-full bg-red-400"></span>
                        <span className="w-2 h-2 rounded-full bg-yellow-300"></span>
                        <span className="w-2 h-2 rounded-full bg-green-400"></span>
                      </div>
                      <div className="relative overflow-hidden rounded-2xl">
                        <ImageWithFallback
                          src={d.image}
                          alt={d.title}
                          className="block h-auto w-full transition-transform duration-700 group-hover:scale-110"
                        />
                        <span
                          aria-hidden="true"
                          className="pointer-events-none absolute inset-y-0 -left-1/2 w-1/3 -skew-x-12 bg-white/30 blur-md transition-all duration-700 group-hover:left-[130%]"
                        />
                      </div>
                    </div>
                  </motion.div>
                </button>
              );
            })}

            {/* Pantulan cahaya di bawah galeri (berdenyut) */}
            <motion.div
              aria-hidden="true"
              className="pointer-events-none absolute -bottom-6 left-1/4 w-1/2 h-10 bg-primary/50 blur-2xl rounded-full"
              animate={{ scaleX: [1, 1.35, 1], opacity: [0.6, 1, 0.6] }}
              transition={{ duration: 4, repeat: Infinity, ease: 'easeInOut' }}
            />
          </div>
        </motion.div>

        {/* ---------- Keterangan karya + tombol panah ---------- */}
        {list[current] && (
          <div className="mx-auto mt-16 grid h-32 w-full max-w-2xl grid-cols-[3rem_minmax(0,1fr)_3rem] items-center gap-4">
            <button
              onClick={() => go(-1)} disabled={current === 0} aria-label="Previous"
              className="flex h-12 w-12 items-center justify-center rounded-full bg-surface-white/10 transition-colors hover:bg-accent hover:text-dark disabled:opacity-30 disabled:hover:bg-surface-white/10 disabled:hover:text-surface-white"
            >
              <ChevronLeft size={22} />
            </button>

            <div className="min-w-0 text-center">
              {/* Judul lama keluar ke atas, judul baru masuk dari bawah */}
              <AnimatePresence mode="wait">
                <motion.div
                  key={list[current].id}
                  initial={{ opacity: 0, y: 24, filter: 'blur(8px)' }}
                  animate={{ opacity: 1, y: 0, filter: 'blur(0px)' }}
                  exit={{ opacity: 0, y: -24, filter: 'blur(8px)' }}
                  transition={{ duration: 0.3 }}
                >
                  <p className="break-words font-black text-base sm:text-2xl tracking-tight">{list[current].title}</p>
                  <p className="text-surface-white/60 font-medium mt-1">
                    {list[current].category} · {list[current].year}
                  </p>
                </motion.div>
              </AnimatePresence>

              {/* Garis waktu menuju karya berikutnya */}
              {list.length > 1 && (
                <div aria-hidden="true" className="mx-auto mt-3 h-1 w-32 overflow-hidden rounded-full bg-surface-white/10">
                  {!preview && (
                    <motion.div
                      key={`${filter}-${current}`}
                      className="h-full origin-left rounded-full bg-accent"
                      initial={{ scaleX: 0 }}
                      animate={{ scaleX: 1 }}
                      transition={{ duration: 10, ease: 'linear' }}
                    />
                  )}
                </div>
              )}
            </div>

            <button
              onClick={() => go(1)} disabled={current === list.length - 1} aria-label="Next"
              className="flex h-12 w-12 items-center justify-center rounded-full bg-surface-white/10 transition-colors hover:bg-accent hover:text-dark disabled:opacity-30 disabled:hover:bg-surface-white/10 disabled:hover:text-surface-white"
            >
              <ChevronRight size={22} />
            </button>
          </div>
        )}
      </div>

      {/* ---------- Popup gambar penuh ---------- */}
      <AnimatePresence>
        {preview && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setPreview(null)}
            className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/85 backdrop-blur-sm cursor-pointer"
          >
            <button
              onClick={() => setPreview(null)} aria-label="Close"
              className="absolute top-4 right-4 bg-white/10 text-white p-2 rounded-full hover:bg-white/20 transition-colors"
            >
              <X size={24} />
            </button>
            <motion.div
              initial={{ scale: 0.4, rotate: -12, opacity: 0 }}
              animate={{ scale: 1, rotate: 0, opacity: 1 }}
              exit={{ scale: 0.6, rotate: 8, opacity: 0 }}
              transition={{ type: 'spring', stiffness: 220, damping: 20 }}
              onClick={(e) => e.stopPropagation()}
              className="max-w-3xl w-full max-h-[90svh] overflow-y-auto cursor-default text-center"
            >
              <img
                src={preview.image} alt={preview.title}
                className="max-w-full max-h-[78vh] mx-auto object-contain rounded-2xl shadow-2xl"
              />
              <p className="text-white font-black text-xl mt-4">{preview.title}</p>
              <p className="text-white/60 font-medium">{preview.category} · {preview.year}</p>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </section>
    </MotionConfig>
  );
}

// ============================================================
// SECTION 5: SKILLS
// ============================================================

// Data skill. Untuk menambah skill, cukup tambah teks di array "skills".
// Judul grup memakai dua bahasa: [Indonesia, Inggris]
type SkillGroup = {
  title: [string, string];
  icon: LucideIcon;
  skills: string[];
  skillLogos?: Record<string, string>;
};

const SKILL_GROUPS: SkillGroup[] = [
  {
    title: ['Programming', 'Programming'],
    icon: Code2,
    skills: ['HTML', 'CSS', 'JavaScript', 'PHP', 'Python'],
    skillLogos: {
      HTML: '/assets/images/html.webp',
      CSS: '/assets/images/css.webp',
      JavaScript: '/assets/images/js.webp',
      PHP: '/assets/images/php.webp',
      Python: '/assets/images/py.webp',
    },
  },
  {
    title: ['Design', 'Design'],
    icon: PenTool,
    skills: ['Figma', 'Ibis Paint X', 'Infinite Design', 'Canva', 'PixelLab'],
    skillLogos: {
      Figma: '/assets/images/figma.webp',
      'Ibis Paint X': '/assets/images/ibis-paint-x.webp',
      'Infinite Design': '/assets/images/infinite-design.webp',
      Canva: '/assets/images/canva.webp',
      PixelLab: '/assets/images/pixellab.webp',
    },
  },
  {
    title: ['IT & Infra', 'IT & Infra'],
    icon: Server,
    skills: ['Networking', 'Database Management', 'Linux'],
  },
  {
    title: ['Keahlian Lain', 'Other Skills'],
    icon: Zap,
    skills: ['Video Editing', 'UI/UX Design'],
    skillLogos: {
      'Video Editing': '/assets/images/capcut.webp',
      'UI/UX Design': '/assets/images/figma.webp',
    },
  },
];

// Satu kartu skill: cahaya biru mengikuti kursor, kartu naik saat di-hover
function SkillCard({ group, index }: { group: SkillGroup; index: number }) {
  const { t } = useLanguage();
  const cardRef = useRef<HTMLDivElement>(null);
  const Icon = group.icon;
  const tilt = useTilt(12);

  // Simpan posisi kursor ke CSS variable supaya cahaya mengikuti mouse
  const handleMouseMove = (e: MouseEvent<HTMLDivElement>) => {
    const el = cardRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    el.style.setProperty('--mx', `${e.clientX - rect.left}px`);
    el.style.setProperty('--my', `${e.clientY - rect.top}px`);
  };

  return (
    // Kartu berputar masuk, lalu chip skill meletup satu per satu
    <motion.div
      initial="hidden"
      whileInView="show"
      viewport={{ once: true, amount: 0.2 }}
      variants={{
        hidden: { opacity: 0, y: 80, rotateY: -60, scale: 0.85 },
        show: {
          opacity: 1,
          y: 0,
          rotateY: 0,
          scale: 1,
          transition: {
            type: 'spring',
            stiffness: 80,
            damping: 14,
            delay: index * 0.15,
            delayChildren: 0.35 + index * 0.15,
            staggerChildren: 0.08,
          },
        },
      }}
      style={{ transformPerspective: 1000 }}
      className="h-full"
    >
      <motion.div
        onPointerMove={tilt.onPointerMove}
        onPointerLeave={tilt.onPointerLeave}
        style={tilt.style}
        whileHover={{ y: -10 }}
        className="group relative h-full overflow-hidden rounded-[2rem] bg-gray-200 p-[2px] shadow-sm transition-shadow duration-300 hover:shadow-2xl"
      >
        {/* Garis tepi berwarna yang berputar saat di-hover */}
        <motion.div
          aria-hidden="true"
          className="pointer-events-none absolute -inset-1/2 opacity-0 transition-opacity duration-300 group-hover:opacity-100"
          style={{
            background:
              'conic-gradient(from 0deg, transparent 0deg, var(--color-primary) 90deg, transparent 180deg, var(--color-accent) 270deg, transparent 360deg)',
          }}
          animate={{ rotate: 360 }}
          transition={{ duration: 4, repeat: Infinity, ease: 'linear' }}
        />

        <div
          ref={cardRef}
          onMouseMove={handleMouseMove}
          className="relative h-full overflow-hidden rounded-[calc(2rem-2px)] bg-white p-8 text-dark"
        >
          {/* Cahaya yang mengikuti kursor */}
          <div
            className="pointer-events-none absolute inset-0 opacity-0 transition-opacity duration-300 group-hover:opacity-100"
            style={{
              background:
                'radial-gradient(320px circle at var(--mx, 50%) var(--my, 50%), rgba(44,168,196,0.18), transparent 70%)',
            }}
          />

          <div className="relative">
            {/* Ikon melayang */}
            <motion.div
              animate={{ y: [0, -7, 0] }}
              transition={{ duration: 3, repeat: Infinity, ease: 'easeInOut', delay: index * 0.4 }}
              className="mb-8"
            >
              <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-primary text-surface-white shadow-lg shadow-cyan-500/25 transition-transform duration-500 group-hover:rotate-[360deg] group-hover:scale-110">
                <Icon size={26} strokeWidth={2} />
              </div>
            </motion.div>

            {/* Judul grup */}
            <h3 className="mb-6 text-xl font-black uppercase tracking-tight">
              {t(group.title[0], group.title[1])}
            </h3>

            {/* Daftar skill */}
            <div className="flex flex-wrap gap-2">
              {group.skills.map((skill) => {
                const logo = group.skillLogos?.[skill];

                return (
                  <motion.span
                    key={skill}
                    variants={CHIP}
                    whileHover={{ scale: 1.12, rotate: -4 }}
                    className="inline-flex cursor-default items-center gap-2 rounded-full border border-gray-200 bg-gray-50 px-3.5 py-1.5 text-sm font-medium text-dark/75 transition-colors duration-200 hover:border-accent hover:bg-accent hover:text-dark"
                  >
                    {logo && <img src={logo} alt="" aria-hidden="true" className="h-5 w-5 shrink-0 object-contain" />}
                    {skill}
                  </motion.span>
                );
              })}
            </div>
          </div>
        </div>
      </motion.div>
    </motion.div>
  );
}

const CHIP: Variants = {
  hidden: { opacity: 0, scale: 0, y: 16 },
  show: { opacity: 1, scale: 1, y: 0, transition: { type: 'spring', stiffness: 320, damping: 14 } },
};

// Pita skill yang berjalan terus tanpa putus
function SkillMarquee() {
  const reduceMotion = useReducedMotion();
  const skills = SKILL_GROUPS.flatMap((group) =>
    group.skills.map((name) => ({ name, logo: group.skillLogos?.[name] }))
  );

  return (
    <div aria-hidden="true" className="relative z-10 mt-14 -rotate-2 overflow-hidden bg-primary py-4 shadow-lg">
      <motion.div
        className="flex w-max"
        animate={reduceMotion ? undefined : { x: ['0%', '-50%'] }}
        transition={{ duration: 30, repeat: Infinity, ease: 'linear' }}
      >
        {/* daftar ditulis dua kali supaya sambungannya mulus */}
        {[...skills, ...skills].map((skill, i) => (
          <span key={i} className="mr-10 flex items-center gap-3 whitespace-nowrap text-lg font-black uppercase italic text-surface-white">
            {skill.logo ? (
              <img src={skill.logo} alt="" className="h-8 w-8 rounded-lg bg-white object-contain p-1" />
            ) : (
              <Sparkles size={20} className="text-accent" />
            )}
            {skill.name}
          </span>
        ))}
      </motion.div>
    </div>
  );
}

// Cahaya sore di bawah Skills. Warna SUNSET_TOP = warna awal langit kucing,
// jadi gradasinya menyambung mulus ke area kucing.
const SUNSET_TOP = '#ffe6c4';
const CAT_H = 'clamp(280px, 33vw, 440px)'; // tinggi area kucing
const GLOW_H = 'clamp(320px, 36vw, 520px)'; // seberapa tinggi oranye naik ke atas area kucing

export function Skills() {
  const { t } = useLanguage();

  return (
    <MotionConfig reducedMotion="user">
    <section
      id="skills"
      className="relative overflow-hidden bg-background pt-20 text-dark md:pt-32"
    >
      {/* Cahaya oranye sore naik dari area kucing sampai ke bawah kartu skill */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 bottom-0 z-0"
        style={{
          height: `calc(${CAT_H} + ${GLOW_H})`,
          background: `linear-gradient(to bottom,
            rgba(255, 230, 196, 0) 0px,
            rgba(255, 220, 178, 0.35) calc(${GLOW_H} * 0.45),
            rgba(255, 214, 168, 0.75) calc(${GLOW_H} * 0.78),
            ${SUNSET_TOP} ${GLOW_H},
            ${SUNSET_TOP} 100%)`,
        }}
      />

      <div className="relative mx-auto max-w-7xl px-6 z-10">
        {/* ---------- Judul & deskripsi ---------- */}
        <div className="mx-auto mb-16 max-w-2xl text-center">
          <LetterTitle
            text="SKILLS"
            className="mb-6 text-4xl font-black leading-none tracking-tighter md:text-5xl lg:text-7xl"
          />
          <p className="text-lg font-medium text-muted md:text-xl">
            {t(
              'Teknologi, perangkat lunak, dan disiplin ilmu yang saya kuasai untuk membangun solusi digital.',
              'Technologies, software, and disciplines I use to build digital solutions.'
            )}
          </p>
        </div>

        {/* ---------- Grid kartu: 1 kolom di HP, 2 di tablet, 4 di desktop ---------- */}
        <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {SKILL_GROUPS.map((group, index) => (
            <SkillCard key={group.skills[0]} group={group} index={index} />
          ))}
        </div>
      </div>

      <SkillMarquee />

      {/* Panggung Padang Rumput Kucing (langit sore oranye): Full-Bleed dari tepi ke tepi layar */}
      <div className="relative w-full mt-16 md:mt-24 z-10">
        <InteractivePixelCat topColor={SUNSET_TOP} height={CAT_H} />
      </div>
    </section>
    </MotionConfig>
  );
}