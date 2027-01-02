// ============================================================
// IMPORT
// ============================================================
import { lazy, Suspense, useState, useRef, useEffect, Fragment, type MouseEvent } from 'react';
import {
  motion, AnimatePresence, MotionConfig, useInView, useMotionValue,
  useReducedMotion, useSpring, type Variants,
} from 'motion/react';
import { createPortal } from 'react-dom';
import {
  ArrowUpRight, Code2, Heart, Sparkles, ChevronLeft, ChevronRight, X, PenTool,
  Server, Zap, ShoppingCart, Receipt, MapPin, Utensils, Search, Tag,
  History as HistoryIcon, User, FolderOpen, BookOpen, Trophy, Camera, Globe,
  type LucideIcon,
} from 'lucide-react';

import { APP_CONFIG } from '../appConfig';
import { APP_CONFIG_EN } from '../appConfigEn';
import { useLanguage } from '../contexts/LanguageContext';
import { ImageWithFallback } from './ImageWithFallback';
import SkillModal from './SkillModal';
import type { SkillSelection } from './SkillModal';

const InteractivePixelCat = lazy(() => import('./InteractivePixelCat'));
const BeachBackground = lazy(() => import('./BeachBackground'));

const ABOUT_IMAGE = '/assets/images/logoaril.webp';
const SMOOTH_EASE = [0.16, 1, 0.3, 1] as const;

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

// Huruf melayang masuk sambil berputar 3D, lalu mengayun pelan sampai tenang (fisika pegas)
const LETTER: Variants = {
  hidden: { opacity: 0, y: 90, x: 30, rotateX: -80, rotateY: 55, rotate: 14, scale: 0.5, filter: 'blur(14px)' },
  show: (i: number) => {
    const delay = 0.2 + i * 0.11;
    const spring = { type: 'spring' as const, stiffness: 55, damping: 9, mass: 1.1, delay };
    return {
      opacity: 1, y: 0, x: 0, rotateX: 0, rotateY: 0, rotate: 0, scale: 1, filter: 'blur(0px)',
      transition: {
        default: spring,
        opacity: { duration: 0.9, delay },
        filter: { duration: 1.1, delay },
      },
    };
  },
};

// Huruf nama muncul mulus dari bawah, dari buram menjadi tajam
const NAME_LETTER: Variants = {
  hidden: { opacity: 0, y: '110%', filter: 'blur(8px)' },
  show: (i: number) => ({
    opacity: 1,
    y: '0%',
    filter: 'blur(0px)',
    transition: { duration: 0.9, delay: 1.6 + i * 0.035, ease: SMOOTH_EASE },
  }),
};

function HeroTitle({ title, name }: { title: string; name: string }) {
  const f = title.toLowerCase().indexOf('f');
  const tilt = useTilt(22); // judul miring 3D mengikuti mouse

  const renderLetter = (letter: string, i: number) => (
    <motion.span key={i} custom={i} variants={LETTER} className="inline-block" style={{ transformPerspective: 700 }}>
      {/* Gelombang mengalir seperti diayun angin, disertai cahaya yang ikut merambat */}
      <motion.span
        className="inline-block"
        animate={{
          y: [0, -9, 0, 5, 0],
          rotate: [0, -2.5, 0, 2, 0],
          rotateY: [0, 14, 0, -10, 0],
          textShadow: [
            '0 0 0px rgba(255,255,255,0)',
            '0 0 22px rgba(255,255,255,0.85)',
            '0 0 0px rgba(255,255,255,0)',
            '0 0 0px rgba(255,255,255,0)',
            '0 0 0px rgba(255,255,255,0)',
          ],
        }}
        transition={{ duration: 6, delay: 2.4 + i * 0.22, repeat: Infinity, ease: 'easeInOut' }}
        style={{ transformPerspective: 500 }}
      >
        {/* Terangkat lembut saat disentuh mouse */}
        <motion.span
          className="inline-block cursor-default"
          whileHover={{ y: -18, scale: 1.16, rotate: -6 }}
          transition={{ type: 'spring', stiffness: 150, damping: 7, mass: 0.9 }}
        >
          {letter}
        </motion.span>
      </motion.span>
    </motion.span>
  );

  const words = name.toUpperCase().split(' ');
  let n = 0;

  return (
    <MotionConfig reducedMotion="user">
      <motion.h1
        key={title}
        aria-label={`${title} ${name}`}
        initial="hidden"
        animate="show"
        className="font-black tracking-tighter mb-6"
      >
        <motion.div
          animate={{ y: [0, -10, 0], rotate: [0, -0.8, 0, 0.8, 0] }}
          transition={{ duration: 9, repeat: Infinity, ease: 'easeInOut' }}
        >
        <motion.div
          aria-hidden="true"
          onPointerMove={tilt.onPointerMove}
          onPointerLeave={tilt.onPointerLeave}
          style={tilt.style}
          className="flex flex-col items-start gap-3 lg:items-center"
        >
          <span
            className="inline-block max-w-full leading-[0.9] text-surface-white drop-shadow-[0_10px_24px_rgba(2,20,50,0.55)]"
            style={{ fontSize: 'clamp(2.75rem, 13vw, 6.5rem)' }}
          >
            {f === -1 ? (
              <span className="title-bold">{title.split('').map(renderLetter)}</span>
            ) : (
              <>
                <span className="title-bold">{title.slice(0, f).split('').map(renderLetter)}</span>
                <span className="title-serif title-serif-f">{renderLetter(title[f], f)}</span>
                <span className="title-serif">
                  {title.slice(f + 1).split('').map((l, i) => renderLetter(l, f + 1 + i))}
                </span>
              </>
            )}
          </span>

          {/* Blok nama: terbuka mulus dari tengah */}
          <motion.span
            variants={{
              hidden: { clipPath: 'inset(0 50% 0 50%)', scale: 0.9 },
              show: {
                clipPath: 'inset(0 0% 0 0%)',
                scale: 1,
                transition: { duration: 1.1, delay: 1.3, ease: SMOOTH_EASE },
              },
            }}
            className="relative inline-block max-w-full overflow-hidden bg-accent px-3 py-1 leading-tight text-[#111111] shadow-xl shadow-black/20"
            style={{ fontSize: 'clamp(1rem, 5vw, 3rem)' }}
          >
            {words.map((word, w) => (
              <span key={w}>
                <span className="inline-block whitespace-nowrap">
                  {word.split('').map((letter) => {
                    const i = n++;
                    return (
                      <motion.span key={i} custom={i} variants={NAME_LETTER} className="inline-block">
                        {letter}
                      </motion.span>
                    );
                  })}
                </span>
                {w < words.length - 1 && ' '}
              </span>
            ))}

            {/* Pantulan cahaya lembut */}
            <motion.span
              className="pointer-events-none absolute inset-y-0 w-1/3 -skew-x-12 bg-gradient-to-r from-transparent via-white/55 to-transparent"
              initial={{ left: '-50%' }}
              animate={{ left: '150%' }}
              transition={{ duration: 4.5, delay: 3.5, repeat: Infinity, repeatDelay: 3, ease: [0.45, 0, 0.55, 1] }}
            />
          </motion.span>
        </motion.div>
        </motion.div>
      </motion.h1>
    </MotionConfig>
  );
}

export function Hero() {
  const { language, t } = useLanguage();
  const config = language === 'id' ? APP_CONFIG : APP_CONFIG_EN;

  return (
    <section className="hero-section relative min-h-[100svh] bg-[#43baf2] overflow-hidden flex items-center pt-20">
      {/* Background Animasi Pantai Tropis */}
      <Suspense fallback={null}><BeachBackground /></Suspense>

      {/* Transisi mulus ke section About */}
      <div
        className="absolute bottom-0 left-0 right-0 pointer-events-none z-[2]"
        style={{
          height: 'clamp(120px, 18vh, 220px)',
          background:
            'linear-gradient(to bottom, transparent 0%, color-mix(in srgb, var(--color-background) 15%, transparent) 25%, color-mix(in srgb, var(--color-background) 55%, transparent) 60%, color-mix(in srgb, var(--color-background) 92%, transparent) 88%, var(--color-background) 100%)',
        }}
      />

      {/* Lapisan gelap tipis supaya teks mudah dibaca */}
      <div
        className="absolute inset-0 pointer-events-none z-[1]"
        style={{
          background:
            'radial-gradient(ellipse at 50% 45%, rgba(6, 28, 64, 0.35) 0%, rgba(6, 28, 64, 0.12) 55%, transparent 80%)',
        }}
      />

      <div className="max-w-7xl mx-auto w-full px-4 sm:px-6 grid grid-cols-1 lg:grid-cols-12 gap-12 items-center relative z-10">
        <motion.div
          initial={{ opacity: 0, y: 40 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.8, ease: SMOOTH_EASE }}
          className="relative z-20 w-full min-w-0 lg:z-auto lg:col-span-12 max-w-4xl lg:mx-auto lg:text-center"
        >
          <HeroTitle title={t('Portofolio', 'Portfolio')} name={config.personal.name} />

          {/* Tagline singkat */}
          <p className="text-surface-white text-lg md:text-xl font-medium max-w-xl mb-12 leading-relaxed lg:mx-auto drop-shadow-[0_2px_8px_rgba(2,20,50,0.65)]">
            {config.personal.tagline}
          </p>

          {/* Tombol ajakan */}
          <div className="flex flex-col sm:flex-row flex-wrap gap-4 lg:justify-center">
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
      </div>
    </section>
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
          <div className="relative mx-auto w-3/4 lg:w-full">
          <motion.div
            aria-hidden="true"
            className="absolute top-0 right-0 z-0 h-24 w-24 lg:h-32 lg:w-32 rounded-full bg-accent"
            animate={{ x: [0, 10, 0], y: [0, -16, 0], scale: [1, 1.08, 1] }}
            transition={{ duration: 5, repeat: Infinity, ease: 'easeInOut' }}
          />
          <motion.div
            aria-hidden="true"
            className="absolute bottom-0 left-0 z-0 h-32 w-32 lg:h-48 lg:w-48 rounded-full bg-primary"
            animate={{ x: [0, -10, 0], y: [0, 14, 0], scale: [1, 1.06, 1] }}
            transition={{ duration: 6, repeat: Infinity, ease: 'easeInOut' }}
          />

          <motion.div
            className="relative z-10"
            animate={{ y: [0, -8, 0] }}
            transition={{ duration: 5, repeat: Infinity, ease: 'easeInOut' }}
          >
          <motion.div
            onPointerMove={tilt.onPointerMove}
            onPointerLeave={tilt.onPointerLeave}
            style={tilt.style}
            className="relative aspect-square w-full overflow-hidden rounded-full border-8 border-surface-white bg-surface-white shadow-2xl"
            whileHover={{ scale: 1.035, rotate: 2 }}
            transition={{ type: 'spring', stiffness: 300, damping: 20 }}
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
          </div>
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

const CHIP: Variants = {
  hidden: { opacity: 0, scale: 0, y: 16 },
  show: { opacity: 1, scale: 1, y: 0, transition: { type: 'spring', stiffness: 320, damping: 14 } },
};

// Animasi isi pop-up: muncul bergantian
const POPUP_LIST: Variants = { show: { transition: { delayChildren: 0.08, staggerChildren: 0.035 } } };
const POPUP_ITEM: Variants = {
  hidden: { opacity: 0, y: 14 },
  show: { opacity: 1, y: 0, transition: { duration: 0.35, ease: 'easeOut' } },
};

// Detail tambahan untuk pop-up, dua bahasa: [Indonesia, Inggris]
type Pair = [string, string];
type Detail = { match: RegExp; hook: Pair; story: Pair; features: [LucideIcon, Pair, Pair][]; perks: Pair[]; teaser: Pair; colors: [string, string]; badge?: Pair; hideRole?: boolean };

const PROJECT_DETAILS: Detail[] = [
  {
    match: /(?=.*web)(?=.*(dapur|ndut))/i, // dicocokkan dengan judul proyek
    colors: ['#9a3412', '#d97706'],
    badge: ['Juara Poster', 'Poster Award Winner'],
    hook: ['Lapar, pilih menu, pesan. Semudah itu?', 'Hungry, pick a dish, order. That easy?'],
    story: [
      'Dapur Kuliner Pak Ndut adalah UMKM makanan rumahan. Website ini menyatukan daftar menu, informasi usaha, dan layanan pemesanan dalam satu tempat dengan tampilan yang mudah diakses dari laptop maupun HP.',
      'Dapur Kuliner Pak Ndut is a home-style food business. This website brings the menu, business information, and ordering together in one place, easy to use on both laptop and phone.',
    ],
    features: [
      [ShoppingCart, ['Keranjang otomatis', 'Automatic cart'], ['Pilihan menu langsung masuk ke keranjang belanja.', 'Chosen dishes go straight into the cart.']],
      [Receipt, ['Total langsung terhitung', 'Instant total'], ['Harga dijumlahkan otomatis, tanpa hitung manual.', 'Prices are added up automatically.']],
      [MapPin, ['Lacak pesanan', 'Order tracking'], ['Status pesanan: pending, selesai, atau batal.', 'Order status: pending, completed, or cancelled.']],
      [Utensils, ['Kelola menu', 'Menu management'], ['Menu bisa ditambah, diubah, dan dihapus.', 'Dishes can be added, edited, and removed.']],
    ],
    perks: [
      ['Tampilan simpel dan mudah digunakan', 'Simple, easy interface'],
      ['Pesan online, proses cepat', 'Order online, fast process'],
      ['Dashboard lengkap untuk pemilik usaha', 'Full dashboard for the owner'],
      ['Harga dan stok real-time', 'Real-time prices and stock'],
      ['Sistem login terproteksi', 'Protected login system'],
    ],
    teaser: [
      'Penasaran seperti apa rasanya memesan di sini? Lihat sendiri di pameran websitenya.',
      'Curious what ordering here feels like? See it for yourself at the website showcase.',
    ],
  },
  {
    match: /(?=.*(aplikasi|app))(?=.*(dapur|ndut|culinary))/i,
    colors: ['#b91c1c', '#ea580c'],
    badge: ['Juara 2 Java Tech Exhibition 4.0', '2nd Place, Java Tech Exhibition 4.0'],
    hook: ['Menu favorit Pak Ndut, sekarang ada di genggaman.', "Pak Ndut's favorite dishes, now in your hand."],
    story: [
      'Aplikasi pemesanan makanan Dapur Kuliner Pak Ndut. Cari menu, pilih kategori, masukkan ke keranjang, lalu pantau riwayat pesananmu. Dirancang agar pemesanan terasa cepat dan mudah dipahami.',
      'A food ordering app for Dapur Kuliner Pak Ndut. Search the menu, pick a category, add to cart, and check your order history. Designed to make ordering quick and easy to understand.',
    ],
    features: [
      [Search, ['Cari menu', 'Menu search'], ['Pencarian menu yang cepat dan praktis.', 'Quick and practical menu search.']],
      [Tag, ['Filter kategori', 'Category filter'], ['Saring makanan atau minuman dengan sekali ketuk.', 'Filter food or drinks with one tap.']],
      [ShoppingCart, ['Keranjang belanja', 'Shopping cart'], ['Atur pesanan sebelum dikirim.', 'Manage your order before sending it.']],
      [HistoryIcon, ['Riwayat pesanan', 'Order history'], ['Lihat lagi transaksi sebelumnya.', 'Look back at past transactions.']],
      [User, ['Profil pengguna', 'User profile'], ['Atur data akun sendiri.', 'Manage your own account data.']],
    ],
    perks: [
      ['Tampilan modern dan ramah pengguna', 'Modern, user-friendly design'],
      ['Pemesanan lebih cepat dan efisien', 'Faster, more efficient ordering'],
      ['Bisa diakses kapan saja dan di mana saja', 'Access anytime, anywhere'],
      ['Navigasi mudah dipahami', 'Easy to navigate'],
    ],
    teaser: ['Mau tahu kenapa aplikasi ini meraih juara? Lihat pamerannya.', 'Wondering why this app won an award? See the showcase.'],
  },
  {
    match: /loceret/i,
    colors: ['#1e3a8a', '#0284c7'],
    hideRole: true, // sembunyikan label status di pop-up
    hook: ['Guru mengajar, naik level, dan masuk leaderboard?', 'Teachers teach, level up, and hit the leaderboard?'],
    story: [
      'LOTUS (Loceret Satu Siap) adalah ekosistem digital SMP Negeri 1 Loceret: website sekolah untuk informasi publik, dan aplikasi untuk membantu pekerjaan guru dalam satu tempat.',
      'LOTUS (Loceret Satu Siap) is the digital ecosystem of SMP Negeri 1 Loceret: a school website for public information, and an app that keeps teachers\u2019 work in one place.',
    ],
    features: [
      [FolderOpen, ['Arsip dokumen guru', 'Teacher archive'], ['Administrasi dan dokumen tersimpan rapi.', 'Administration and documents kept tidy.']],
      [BookOpen, ['LMS dan penilaian', 'LMS and grading'], ['Pembelajaran, absensi, dan nilai terhubung.', 'Learning, attendance, and grades connected.']],
      [Trophy, ['XP dan leaderboard', 'XP and leaderboard'], ['Ada rank dan badge agar guru makin aktif.', 'Ranks and badges to keep teachers active.']],
      [Camera, ['Galeri kegiatan', 'Activity gallery'], ['Dokumentasi momen penting sekolah.', 'Documentation of school moments.']],
      [Globe, ['Website sekolah', 'School website'], ['Informasi sekolah dengan pengelolaan admin.', 'School information managed by admins.']],
    ],
    perks: [
      ['Pekerjaan guru terpusat dan praktis', 'Teacher work in one practical place'],
      ['Dokumen rapi dan mudah dicari', 'Tidy, searchable documents'],
      ['Memotivasi guru agar lebih aktif', 'Motivates teachers to be more active'],
      ['Informasi sekolah mudah diakses', 'Easy access to school information'],
      ['Tampilan modern dan profesional', 'Modern, professional design'],
    ],
    teaser: ['Intip wajah digital sekolah ini sebelum orang lain.', 'Get an early look at this school\u2019s digital face.'],
  },
];

// Satu kartu proyek
function ProjectCard({ project, index }: { project: Project; index: number }) {
  const { t } = useLanguage();
  const detail = PROJECT_DETAILS.find((d) => d.match.test(project.title));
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

  // Pop-up detail: tutup dengan Esc dan kunci scroll halaman saat terbuka
  const [isDetailOpen, setIsDetailOpen] = useState(false);
  useEffect(() => {
    if (!isDetailOpen) return;
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setIsDetailOpen(false);
    document.addEventListener('keydown', onKey);
    document.body.style.overflow = 'hidden';
    return () => {
      document.removeEventListener('keydown', onKey);
      document.body.style.overflow = '';
    };
  }, [isDetailOpen]);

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
      {/* Header: judul + ikon panah (hanya hiasan, karena seluruh kartu bisa diklik) */}
      <div className="flex justify-between items-start mb-6 gap-4">
        <h3 className="break-words text-2xl sm:text-3xl lg:text-2xl xl:text-3xl font-black tracking-tight leading-[1.1] pr-2 sm:pr-4 [text-wrap:balance]">
          {project.title}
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
            className="block h-auto w-full transition-transform duration-700 ease-out group-hover:scale-[1.03]"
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
      whileHover={{ y: -12 }}
      className={`group relative flex h-full flex-col rounded-[2.5rem] border-[3px] p-6 shadow-sm transition-shadow duration-300 hover:shadow-2xl hover:shadow-primary/25 lg:p-8 ${style.card}`}
    >
      {/* Klik kartu: buka pop-up detail */}
      <div
        role="button"
        tabIndex={0}
        aria-haspopup="dialog"
        aria-label={t(`Lihat detail ${project.title}`, `View ${project.title} details`)}
        onClick={() => setIsDetailOpen(true)}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            setIsDetailOpen(true);
          }
        }}
        className="flex flex-1 cursor-pointer flex-col"
      >
        {projectContent}
      </div>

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

      {/* ---------- Pop-up detail proyek ---------- */}
      {createPortal(
        <AnimatePresence>
          {isDetailOpen && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setIsDetailOpen(false)}
              className="fixed inset-0 z-[100] flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm"
            >
              <motion.div
                role="dialog"
                aria-modal="true"
                aria-label={project.title}
                initial={{ opacity: 0, y: 60, scale: 0.94 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: 30, scale: 0.96, transition: { duration: 0.2 } }}
                transition={{ type: 'spring', stiffness: 260, damping: 26 }}
                onClick={(e) => e.stopPropagation()}
                className={`relative flex max-h-[90svh] w-full flex-col overflow-hidden rounded-[2rem] bg-surface-white text-dark shadow-2xl ${
                  project.comingSoon ? 'max-w-xl' : 'max-w-[calc(min(63.6svh,50vw)+36rem)] md:h-[min(90svh,70.7vw)]'
                }`}
              >
                <motion.button
                  initial={{ scale: 0, rotate: -180 }}
                  animate={{ scale: 1, rotate: 0 }}
                  transition={{ delay: 0.35, type: 'spring', stiffness: 260, damping: 16 }}
                  whileHover={{ rotate: 90, scale: 1.15 }}
                  whileTap={{ scale: 0.85 }}
                  type="button"
                  autoFocus
                  onClick={() => setIsDetailOpen(false)}
                  aria-label={t('Tutup', 'Close')}
                  className="absolute right-4 top-4 z-10 rounded-full bg-black/60 p-2 text-white transition-colors hover:bg-black/80"
                >
                  <X size={20} />
                </motion.button>

                <div className="flex min-h-0 flex-1 flex-col overflow-y-auto md:flex-row md:overflow-hidden">
                {/* Kiri: poster utuh */}
                {!project.comingSoon && (
                  <div
                    className="relative h-[45svh] w-full shrink-0 overflow-hidden md:h-full md:w-[min(63.6svh,50vw)]"
                    style={{ backgroundColor: detail?.colors[0] ?? '#1e1b4b' }}
                  >
                    <motion.div
                      className="h-full"
                      initial={{ scale: 1.06 }}
                      animate={{ scale: 1 }}
                      transition={{ duration: 0.8, ease: SMOOTH_EASE }}
                    >
                      <ImageWithFallback
                        src={project.image}
                        alt={project.title}
                        className="block h-full w-full object-contain md:object-cover"
                      />
                    </motion.div>
                  </div>
                )}

                {/* Kanan: detail (bisa digulir), tombol selalu terlihat di bawah */}
                <div className="flex min-w-0 flex-1 flex-col md:min-h-0">
                  <motion.div
                    variants={POPUP_LIST}
                    initial="hidden"
                    animate="show"
                    className="flex-1 pb-6 md:overflow-y-auto"
                  >
                    {/* Kepala berwarna sesuai tema poster */}
                    <div
                      className="relative mb-6 overflow-hidden px-6 pb-7 pt-6 text-white sm:px-8 md:pt-16"
                      style={{ background: `linear-gradient(135deg, ${(detail?.colors ?? ['#1e1b4b', '#250BF0']).join(', ')})` }}
                    >
                      {[0, 1].map((n) => (
                        <motion.span
                          key={n}
                          aria-hidden="true"
                          className={`pointer-events-none absolute rounded-full bg-white/10 ${n ? '-bottom-16 left-1/3 h-32 w-32' : '-right-10 -top-10 h-44 w-44'}`}
                          animate={{ scale: [1, 1.25, 1] }}
                          transition={{ duration: 5 + n * 2, repeat: Infinity, ease: 'easeInOut' }}
                        />
                      ))}
                      {detail?.badge && (
                        <motion.span variants={CHIP} className="mb-3 inline-block rounded-full bg-white px-3 py-1 text-xs font-black text-[#111111]">
                          {t(...detail.badge)}
                        </motion.span>
                      )}
                      {project.role && !detail?.hideRole && (
                        <motion.p variants={POPUP_ITEM} className="mb-2 text-xs font-black uppercase tracking-widest text-white/80">
                          {project.role}
                        </motion.p>
                      )}
                      <motion.h3 variants={POPUP_ITEM} className="break-words text-2xl font-black tracking-tight sm:text-3xl">
                        {project.title}
                      </motion.h3>
                      {detail && (
                        <motion.p variants={POPUP_ITEM} className="mt-3 text-lg font-bold leading-snug text-white/95">
                          {t(...detail.hook)}
                        </motion.p>
                      )}
                    </div>

                    <div className="px-6 sm:px-8">
                      <motion.p variants={POPUP_ITEM} className="mb-7 text-base font-medium leading-relaxed text-dark/80">
                        {detail ? t(...detail.story) : project.description}
                      </motion.p>

                      {detail && (
                        <>
                          <motion.h4 variants={POPUP_ITEM} className="mb-3 text-sm font-black uppercase tracking-widest">
                            {t('Fitur utama', 'Main features')}
                          </motion.h4>
                          <div className="mb-7 grid grid-cols-1 gap-3 xl:grid-cols-2">
                            {detail.features.map(([FeatureIcon, title, text], n) => (
                              <motion.div
                                key={title[0]}
                                variants={POPUP_ITEM}
                                whileHover={{ y: -4, scale: 1.03 }}
                                className={`flex gap-3 rounded-2xl p-4 ${
                                  n === detail.features.length - 1 && n % 2 === 0 ? 'xl:col-span-2' : ''
                                }`}
                                style={{ backgroundColor: `${detail.colors[1]}14`, border: `1px solid ${detail.colors[1]}33` }}
                              >
                                <span
                                  aria-hidden="true"
                                  className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl"
                                  style={{ backgroundColor: `${detail.colors[1]}2e`, color: detail.colors[0] }}
                                >
                                  <FeatureIcon size={20} />
                                </span>
                                <span>
                                  <span className="block text-sm font-black">{t(...title)}</span>
                                  <span className="mt-1 block text-xs font-medium text-muted">{t(...text)}</span>
                                </span>
                              </motion.div>
                            ))}
                          </div>

                          <motion.h4 variants={POPUP_ITEM} className="mb-3 text-sm font-black uppercase tracking-widest">
                            {t('Kenapa menarik', 'Why it stands out')}
                          </motion.h4>
                          <ul className="mb-7 space-y-2">
                            {detail.perks.map((perk) => (
                              <motion.li key={perk[0]} variants={POPUP_ITEM} className="flex gap-2 text-sm font-medium text-dark/80">
                                <Sparkles size={16} aria-hidden="true" className="mt-0.5 shrink-0" style={{ color: detail.colors[1] }} />
                                {t(...perk)}
                              </motion.li>
                            ))}
                          </ul>
                        </>
                      )}

                    <motion.div variants={POPUP_LIST} className="flex flex-wrap gap-2">
                      {project.techStack.map((tech) => (
                        <motion.span
                          key={tech}
                          variants={CHIP}
                          whileHover={{ scale: 1.15, rotate: -4 }}
                          className="rounded-full bg-primary/10 px-3 py-1.5 text-xs font-bold text-primary"
                        >
                          {tech}
                        </motion.span>
                      ))}
                    </motion.div>
                    </div>
                  </motion.div>

                  <div className="sticky bottom-0 z-10 shrink-0 border-t border-primary/15 bg-surface-white p-4 text-center sm:px-8 md:static md:p-5">
                    {projectLink ? (
                      <>
                        {detail && <p className="mb-3 hidden text-sm sm:block font-bold text-dark/80">{t(...detail.teaser)}</p>}
                        <motion.a
                          href={projectLink}
                          target="_blank"
                          rel="noreferrer"
                          whileHover={{ scale: 1.03 }}
                          transition={{ type: 'spring', stiffness: 320, damping: 20 }}
                          whileTap={{ scale: 0.95 }}
                          className="relative flex w-full items-center justify-center gap-2 overflow-hidden rounded-full bg-primary px-6 py-4 text-sm font-bold tracking-wider text-surface-white shadow-lg shadow-primary/30"
                        >
                          {t('LIHAT PAMERANNYA', 'VIEW THE SHOWCASE')}
                          <ArrowUpRight size={18} />
                          <motion.span
                            aria-hidden="true"
                            className="pointer-events-none absolute inset-y-0 w-1/4 -skew-x-12 bg-white/30"
                            initial={{ left: '-40%' }}
                            animate={{ left: '130%' }}
                            transition={{ duration: 0.9, repeat: Infinity, repeatDelay: 1.6 }}
                          />
                        </motion.a>
                      </>
                    ) : (
                      <p className="text-sm font-bold text-muted">
                        {project.comingSoon
                          ? t('Proyek ini segera hadir.', 'This project is coming soon.')
                          : t('Link belum tersedia.', 'Link not available yet.')}
                      </p>
                    )}
                  </div>
                </div>
                </div>
              </motion.div>
            </motion.div>
          )}
        </AnimatePresence>,
        document.body,
      )}
    </motion.div>
  );
}

export function SelectedWorks() {
  const { language, t } = useLanguage();
  const config = language === 'id' ? APP_CONFIG : APP_CONFIG_EN;

  return (
    <MotionConfig reducedMotion="user">
    <section id="projects" className="relative isolate overflow-hidden py-20 md:py-32 px-6 bg-surface-white">
      <div className="max-w-7xl mx-auto">
        {/* Judul & deskripsi section */}
        <div className="mb-20 max-w-2xl">
          <LetterTitle
            text="PROJECTS"
            className="font-black text-dark text-4xl md:text-5xl lg:text-7xl tracking-tighter leading-none mb-6"
          />
          <p className="text-lg md:text-xl text-muted font-medium">
            {t(
              'Kumpulan proyek aplikasi dan website, termasuk Dapur Kuliner Pak Ndut serta aplikasi dan website SMP Negeri 1 Loceret.',
              'A collection of app and website projects, including Pak Ndut Culinary Kitchen and the SMP Negeri 1 Loceret app and website.'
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

  // Ganti otomatis tiap 10 detik, bolak-balik agar tidak meloncat dari akhir ke awal
  const direction = useRef<1 | -1>(1);
  const [drag, setDrag] = useState(0); // geseran jari, dalam satuan kartu
  const isDragging = drag !== 0;

  useEffect(() => {
    if (list.length < 2 || preview || isDragging) return;

    const timer = window.setTimeout(() => {
      if (current >= list.length - 1) direction.current = -1;
      else if (current <= 0) direction.current = 1;
      setActive(current + direction.current);
    }, 10000);

    return () => window.clearTimeout(timer);
  }, [current, list.length, preview, isDragging]);

  // Pop-up gambar: tutup dengan Esc dan kunci scroll halaman
  useEffect(() => {
    if (!preview) return;
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setPreview(null);
    document.addEventListener('keydown', onKey);
    document.body.style.overflow = 'hidden';
    return () => {
      document.removeEventListener('keydown', onKey);
      document.body.style.overflow = '';
    };
  }, [preview]);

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
            if (!swiped.current) return;
            // Kartu mengikuti jari; di ujung daftar terasa tertahan
            let next = info.offset.x / 220;
            if ((current === 0 && next > 0) || (current === list.length - 1 && next < 0)) next *= 0.3;
            setDrag(next);
          }}
          onPanEnd={(_, info) => {
            setDrag(0);
            if (!swiped.current) return;
            // Geseran cepat bisa melompati beberapa kartu
            const distance = info.offset.x + info.velocity.x * 0.15;
            if (Math.abs(distance) < 50) return;
            const steps = Math.max(1, Math.round(Math.abs(distance) / 220));
            const target = current + (distance < 0 ? steps : -steps);
            setActive(Math.min(Math.max(target, 0), list.length - 1));
          }}
          style={{ ...tilt.style, touchAction: 'pan-y' }}
        >
          <div className="relative h-[330px] min-[360px]:h-[350px] sm:h-[440px]" style={{ perspective: '1400px' }}>
            {list.map((d, i) => {
              const offset = isShown ? i - current + drag : 0; // 0 = tengah, negatif = kiri, positif = kanan
              const abs = Math.abs(i - current + drag);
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
                  className={`group absolute top-0 left-1/2 w-[min(72vw,14rem)] sm:w-72 ease-[cubic-bezier(0.34,1.3,0.64,1)] ${
                    isDragging ? 'transition-none' : 'transition-all duration-700'
                  }`}
                  style={{
                    transform: `translateX(${-50 + offset * 78}%) translateY(${isShown ? abs * 14 : 120}px) rotateY(${offset * -30}deg) rotate(${offset * 4}deg) scale(${isCenter ? 1 : 0.84})`,
                    zIndex: 10 - Math.round(abs),
                    opacity: !isShown || abs > 2.5 ? 0 : Math.max(0, 1 - abs * 0.3),
                    pointerEvents: abs > 2.5 ? 'none' : 'auto',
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
      {createPortal(
      <AnimatePresence>
        {preview && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setPreview(null)}
            className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-black/85 backdrop-blur-sm cursor-pointer"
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
      </AnimatePresence>,
        document.body,
      )}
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
function SkillCard({
  group,
  index,
  onSelect,
}: {
  group: SkillGroup;
  index: number;
  onSelect: (next: SkillSelection) => void;
}) {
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
                  <motion.button
                    key={skill}
                    type="button"
                    aria-haspopup="dialog"
                    onClick={(e) => {
                      // Titik awal animasi: tengah pill yang diklik
                      const box = e.currentTarget.getBoundingClientRect();
                      onSelect({ name: skill, x: box.left + box.width / 2, y: box.top + box.height / 2 });
                    }}
                    variants={CHIP}
                    whileHover={{ scale: 1.12, rotate: -4 }}
                    whileTap={{ scale: 0.9 }}
                    className="inline-flex cursor-pointer items-center gap-2 rounded-full border border-gray-200 bg-gray-50 px-3.5 py-1.5 text-sm font-medium text-dark/75 transition-colors duration-200 hover:border-accent hover:bg-accent hover:text-dark"
                  >
                    {logo && <img src={logo} alt="" aria-hidden="true" className="h-5 w-5 shrink-0 object-contain" />}
                    {skill}
                  </motion.button>
                );
              })}
            </div>
          </div>
        </div>
      </motion.div>
    </motion.div>
  );
}

// Cahaya sore di bawah Skills. Warna SUNSET_TOP = warna awal langit kucing,
// jadi gradasinya menyambung mulus ke area kucing.
const SUNSET_TOP = '#ffe6c4';
const CAT_H = 'clamp(280px, 33vw, 440px)'; // tinggi area kucing
const GLOW_H = 'clamp(320px, 36vw, 520px)'; // seberapa tinggi oranye naik ke atas area kucing

// Semua keahlian berurutan, untuk tombol sebelumnya/berikutnya di pop-up
const ALL_SKILLS = SKILL_GROUPS.flatMap((group) =>
  group.skills.map((name) => ({ name, logo: group.skillLogos?.[name] })),
);

export function Skills() {
  const { t } = useLanguage();
  const [selectedSkill, setSelectedSkill] = useState<SkillSelection | null>(null);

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
          <p className="mt-3 text-sm font-bold text-primary">
            {t('Klik nama keahlian untuk melihat penjelasannya.', 'Click a skill to read about it.')}
          </p>
        </div>

        {/* ---------- Grid kartu: 1 kolom di HP, 2 di tablet, 4 di desktop ---------- */}
        <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 xl:grid-cols-4">
          {SKILL_GROUPS.map((group, index) => (
            <SkillCard key={group.skills[0]} group={group} index={index} onSelect={setSelectedSkill} />
          ))}
        </div>
      </div>

      {/* Panggung Padang Rumput Kucing (langit sore oranye): Full-Bleed dari tepi ke tepi layar */}
      <div className="relative w-full mt-16 md:mt-24 z-10">
        <Suspense fallback={null}>
          <InteractivePixelCat topColor={SUNSET_TOP} height={CAT_H} />
        </Suspense>
      </div>

      <SkillModal
        selected={selectedSkill}
        skills={ALL_SKILLS}
        onSelect={setSelectedSkill}
        onClose={() => setSelectedSkill(null)}
      />
    </section>
    </MotionConfig>
  );
}