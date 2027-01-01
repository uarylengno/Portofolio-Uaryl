// ============================================================
// IMPORT
// ============================================================
import { useState, useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
import { motion, AnimatePresence, MotionConfig } from 'motion/react';
import { Menu, X, Globe, UserCog, Moon, Sun, ArrowUp } from 'lucide-react';

import { APP_CONFIG } from '../appConfig';
import { APP_CONFIG_EN } from '../appConfigEn';
import { useLanguage } from '../contexts/LanguageContext';
import FlyingRocket, { createMask } from './FlyingRocket';

// ============================================================
// ANIMASI TAMBAHAN (CSS)
// ============================================================
const FX_CSS = `
.fx-shine { position: relative; overflow: hidden; }
.fx-shine::after {
  content: ''; position: absolute; top: 0; bottom: 0; width: 40%; left: -60%;
  background: linear-gradient(100deg, transparent, rgba(255,255,255,.75), transparent);
  transform: skewX(-20deg); animation: fx-shine 3.2s ease-in-out infinite;
}
@keyframes fx-shine { 0%, 55% { left: -60%; } 100% { left: 130%; } }
.fx-star { animation: fx-star 3s ease-in-out infinite; }
@keyframes fx-star { 0%, 100% { opacity: .15; transform: scale(.6); } 50% { opacity: .9; transform: scale(1.2); } }
.fx-flame { transform-box: fill-box; transform-origin: right center; animation: fx-flame .11s ease-in-out infinite alternate; }
@keyframes fx-flame { from { transform: scale(.82, .9); opacity: .85; } to { transform: scale(1.12, 1.06); opacity: 1; } }
@media (prefers-reduced-motion: reduce) {
  .fx-shine::after, .fx-star { animation: none; }
}
`;

// Teks yang hurufnya melompat bergelombang saat di-hover
const waveLetter = {
  rest: { y: 0 },
  hover: (i: number) => ({ y: [0, -6, 0], transition: { delay: i * 0.035, duration: 0.4 } }),
};

function WaveText({ text }: { text: string }) {
  return (
    <span aria-label={text} className="inline-flex">
      {text.split('').map((char, i) => (
        <motion.span key={i} custom={i} variants={waveLetter} aria-hidden="true" className="inline-block whitespace-pre">
          {char}
        </motion.span>
      ))}
    </span>
  );
}

// Daftar item yang muncul bergantian
const stagger = { hidden: {}, show: { transition: { staggerChildren: 0.06, delayChildren: 0.1 } } };
const rise = {
  hidden: { opacity: 0, y: 18 },
  show: { opacity: 1, y: 0, transition: { type: 'spring' as const, stiffness: 260, damping: 22 } },
};

// Ikon matahari/bulan yang berputar saat tema berganti
function ThemeIcon({ theme }: { theme: 'light' | 'night' }) {
  const Icon = theme === 'night' ? Sun : Moon;
  return (
    <motion.span
      key={theme}
      initial={{ rotate: -120, scale: 0 }}
      animate={{ rotate: 0, scale: 1 }}
      transition={{ type: 'spring', stiffness: 220, damping: 14 }}
      className="inline-flex"
    >
      <Icon size={18} className="text-primary" />
    </motion.span>
  );
}

// ============================================================
// KOMPONEN KECIL: MENU TAMBAHAN DI NAVBAR DESKTOP
// Ikon tiga garis -> dropdown berisi ganti bahasa & masuk admin
// ============================================================
function MoreMenu({
  textColor,
  theme,
  onToggleTheme,
}: {
  textColor: string;
  theme: 'light' | 'night';
  onToggleTheme: () => void;
}) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const { language, setLanguage } = useLanguage();

  // Tutup dropdown jika klik di luar atau tekan Esc
  useEffect(() => {
    const onClick = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setOpen(false);
    document.addEventListener('mousedown', onClick);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onClick);
      document.removeEventListener('keydown', onKey);
    };
  }, []);

  const itemClass =
    'w-full flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-bold text-dark hover:bg-background transition-colors text-left';

  return (
    <div ref={ref} className="relative">
      {/* Tombol: tiga garis berputar menjadi X */}
      <motion.button
        onClick={() => setOpen(!open)}
        aria-label="More"
        aria-expanded={open}
        animate={{ rotate: open ? 180 : 0 }}
        whileHover={{ scale: 1.15 }}
        whileTap={{ scale: 0.85 }}
        className={`flex items-center hover:text-accent transition-colors ${textColor}`}
      >
        {open ? <X size={26} /> : <Menu size={26} />}
      </motion.button>

      {/* Dropdown */}
      <AnimatePresence>
        {open && (
          <motion.div
            variants={stagger}
            initial="hidden"
            animate="show"
            exit={{ opacity: 0, scale: 0.85, y: -8, transition: { duration: 0.15 } }}
            style={{ transformOrigin: 'top right' }}
            className="absolute right-0 top-full mt-4 w-56 bg-surface-white rounded-2xl shadow-2xl border border-gray-100 p-2"
          >
            {/* Ganti bahasa (menampilkan bahasa tujuan) */}
            <motion.button
              variants={rise}
              whileHover={{ x: 6 }}
              onClick={() => { setLanguage(language === 'id' ? 'en' : 'id'); setOpen(false); }}
              className={itemClass}
            >
              <Globe size={18} className="text-primary" />
              {language === 'id' ? 'English' : 'Bahasa Indonesia'}
            </motion.button>

            <motion.button
              variants={rise}
              whileHover={{ x: 6 }}
              onClick={() => { onToggleTheme(); setOpen(false); }}
              className={itemClass}
              aria-pressed={theme === 'night'}
            >
              <ThemeIcon theme={theme} />
              {theme === 'night'
                ? language === 'id' ? 'Mode terang' : 'Light mode'
                : language === 'id' ? 'Mode malam' : 'Night mode'}
            </motion.button>

            {/* Masuk admin (#admin ditangani di main.tsx) */}
            <motion.a variants={rise} whileHover={{ x: 6 }} href="#admin" onClick={() => setOpen(false)} className={itemClass}>
              <UserCog size={18} className="text-primary" />
              Admin
            </motion.a>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

// ============================================================
// NAVBAR
// ============================================================
// Halaman yang dilintasi roket (#awards = Certificates).
// Contact Me dan footer dilintasi roket milik footer.
const ROCKET_SECTIONS = [
  '.hero-section', '#about', '#projects', '#experience', '#education',
  '#designs', '#skills', '#awards', '#services',
];

export function Navbar({
  theme,
  onToggleTheme,
}: {
  theme: 'light' | 'night';
  onToggleTheme: () => void;
}) {
  const [isOpen, setIsOpen] = useState(false);       // menu mobile terbuka/tertutup
  const [isScrolled, setIsScrolled] = useState(false); // true jika halaman sudah di-scroll
  const [active, setActive] = useState('');          // section yang sedang dilihat
  const [hovered, setHovered] = useState<string | null>(null);
  const { language, setLanguage, t } = useLanguage();

  // Pantau scroll: ubah tampilan navbar & tandai menu yang aktif
  useEffect(() => {
    const handleScroll = () => {
      setIsScrolled(window.scrollY > 50);
      let current = '';
      ['#about', '#skills', '#projects', '#experience', '#education', '#awards', '#contact'].forEach((href) => {
        const el = document.querySelector(href);
        if (el && el.getBoundingClientRect().top <= 160) current = href;
      });
      setActive(current);
    };
    handleScroll();
    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  // Kunci scroll halaman saat menu mobile terbuka
  useEffect(() => {
    document.body.style.overflow = isOpen ? 'hidden' : '';
    return () => { document.body.style.overflow = ''; };
  }, [isOpen]);

  // Daftar menu (href harus sama dengan id section di halaman)
  const navLinks = [
    { label: t('TENTANG', 'ABOUT'), href: '#about' },
    { label: t('KEAHLIAN', 'SKILLS'), href: '#skills' },
    { label: t('PROYEK', 'PROJECTS'), href: '#projects' },
    { label: t('PENGALAMAN', 'EXPERIENCE'), href: '#experience' },
    { label: t('PENDIDIKAN', 'EDUCATION'), href: '#education' },
    { label: t('PENGHARGAAN', 'AWARDS'), href: '#awards' },
  ];

  // Warna teks mengikuti posisi scroll (putih di atas, gelap setelah scroll)
  const textColor = isScrolled ? 'text-dark' : 'text-surface-white drop-shadow-[0_2px_4px_rgba(0,18,48,0.5)]';
  const darkLogo = isScrolled || isOpen;
  const background = isOpen
    ? 'bg-transparent py-4'
    : isScrolled
      ? 'bg-surface-white/90 backdrop-blur-md py-3 shadow-lg'
      : 'bg-gradient-to-b from-blue-950/40 via-blue-950/15 to-transparent py-6';

  return (
    <MotionConfig reducedMotion="user">
      <style>{FX_CSS}</style>
      <FlyingRocket sections={ROCKET_SECTIONS} />
      <motion.nav
        initial={{ y: -100 }}
        animate={{ y: 0 }}
        transition={{ type: 'spring', stiffness: 120, damping: 18 }}
        className={`fixed top-0 w-full z-50 transition-all duration-500 ${background}`}
      >
        <div className="max-w-7xl mx-auto px-6 flex justify-between items-center">
          {/* ---------- Logo ---------- */}
          <motion.a href="#" initial="rest" whileHover="hover" animate="rest" className="flex flex-col">
            <span className={`font-black text-xl leading-none tracking-tight ${darkLogo ? 'text-primary' : 'text-surface-white'}`}>
              <WaveText text="ARIL ENGNO" />
            </span>
            <span className={`text-xs font-bold tracking-widest ${darkLogo ? 'text-dark' : 'text-accent'}`}>
              <WaveText text="CREATIVE" />
            </span>
          </motion.a>

          {/* ---------- Menu Desktop ---------- */}
          <div className="hidden xl:flex items-center space-x-2">
            <motion.div variants={stagger} initial="hidden" animate="show" className="flex" onMouseLeave={() => setHovered(null)}>
              {navLinks.map((item) => {
                const lit = (hovered ?? active) === item.href;
                return (
                  <motion.a
                    key={item.href}
                    variants={rise}
                    href={item.href}
                    onMouseEnter={() => setHovered(item.href)}
                    aria-current={active === item.href ? 'true' : undefined}
                    className={`relative px-3 py-2 text-sm font-bold tracking-wider transition-colors ${lit ? 'text-dark' : textColor}`}
                  >
                    {/* Pil yang meluncur mengikuti kursor / section aktif */}
                    {lit && (
                      <motion.span
                        layoutId="nav-pill"
                        className="absolute inset-0 rounded-full bg-accent shadow-md"
                        transition={{ type: 'spring', stiffness: 380, damping: 30 }}
                      />
                    )}
                    <span className="relative">{item.label}</span>
                  </motion.a>
                );
              })}
            </motion.div>

            {/* Tombol menuju bagian kontak */}
            <motion.a
              href="#contact"
              whileHover={{ scale: 1.08, y: -2 }}
              whileTap={{ scale: 0.95 }}
              className="fx-shine bg-accent text-dark px-6 py-2 rounded-full font-bold text-sm tracking-wider shadow-md !mx-4"
            >
              {t('KONTAK', 'CONTACT')}
            </motion.a>

            {/* Ikon tiga garis: bahasa & admin */}
            <MoreMenu textColor={textColor} theme={theme} onToggleTheme={onToggleTheme} />
          </div>

          {/* ---------- Tombol Mobile (hanya hamburger) ---------- */}
          <div className="xl:hidden flex items-center">
            <motion.button
              onClick={() => setIsOpen(!isOpen)}
              aria-label="Toggle menu"
              aria-expanded={isOpen}
              whileTap={{ scale: 0.8 }}
              animate={{ rotate: isOpen ? 180 : 0 }}
            >
              {isOpen ? (
                <X size={28} className="text-dark" />
              ) : (
                <Menu size={28} className={isScrolled ? 'text-dark' : 'text-surface-white'} />
              )}
            </motion.button>
          </div>
        </div>

      </motion.nav>

      {/* ---------- Menu Mobile (layar penuh, terbuka melingkar) ---------- */}
      <AnimatePresence>
        {isOpen && (
          <motion.div
            initial={{ clipPath: 'circle(0% at calc(100% - 38px) 38px)' }}
            animate={{ clipPath: 'circle(150% at calc(100% - 38px) 38px)' }}
            exit={{ clipPath: 'circle(0% at calc(100% - 38px) 38px)' }}
            transition={{ duration: 0.55, ease: [0.65, 0, 0.35, 1] }}
            className="xl:hidden fixed inset-0 bg-surface-white z-40 overflow-y-auto"
          >
            <motion.div
              variants={stagger}
              initial="hidden"
              animate="show"
              className="min-h-full flex flex-col justify-center items-center pt-24 pb-10 space-y-6"
            >
              {/* Link menu: menu menutup otomatis setelah diklik */}
              {navLinks.map((item) => (
                <motion.a
                  key={item.href}
                  variants={rise}
                  whileTap={{ scale: 0.9 }}
                  href={item.href}
                  onClick={() => setIsOpen(false)}
                  className={`text-2xl sm:text-4xl font-black tracking-tighter hover:text-primary transition-colors ${
                    active === item.href ? 'text-primary' : 'text-dark'
                  }`}
                >
                  {item.label}
                </motion.a>
              ))}

              {/* Tombol menuju bagian kontak */}
              <motion.a
                variants={rise}
                href="#contact"
                onClick={() => setIsOpen(false)}
                className="fx-shine bg-primary text-surface-white px-8 py-4 rounded-full font-bold text-xl tracking-wider"
              >
                {t('KONTAK', 'CONTACT')}
              </motion.a>

              {/* Ganti bahasa & masuk admin */}
              <motion.div variants={rise} className="flex flex-wrap items-center justify-center gap-3 pt-2">
                <button
                  onClick={() => setLanguage(language === 'id' ? 'en' : 'id')}
                  className="flex items-center gap-2 px-5 py-3 rounded-full bg-background text-dark font-bold text-sm"
                >
                  <Globe size={18} className="text-primary" />
                  {language === 'id' ? 'English' : 'Bahasa Indonesia'}
                </button>
                <a
                  href="#admin"
                  onClick={() => setIsOpen(false)}
                  className="flex items-center gap-2 px-5 py-3 rounded-full bg-background text-dark font-bold text-sm"
                >
                  <UserCog size={18} className="text-primary" />
                  Admin
                </a>
                <button
                  onClick={() => { onToggleTheme(); setIsOpen(false); }}
                  className="flex items-center gap-2 px-5 py-3 rounded-full bg-background text-dark font-bold text-sm"
                  aria-pressed={theme === 'night'}
                >
                  <ThemeIcon theme={theme} />
                  {theme === 'night'
                    ? language === 'id' ? 'Mode terang' : 'Light mode'
                    : language === 'id' ? 'Mode malam' : 'Night mode'}
                </button>
              </motion.div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </MotionConfig>
  );
}

// ============================================================
// ROKET MELINTAS (tembus dari Contact Me ke footer)
// ============================================================
let crashPlayed = false; // adegan tabrakan hanya sekali tiap halaman dibuka

function RocketFlyby() {
  const wrapRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const rocketRef = useRef<HTMLDivElement>(null);
  const [popup, setPopup] = useState(false); // pop-up 404 setelah tabrakan
  const closeRef = useRef(() => {});

  useEffect(() => {
    const wrap = wrapRef.current;
    const canvas = canvasRef.current;
    const rocket = rocketRef.current;
    const ctx = canvas?.getContext('2d');
    const svg = rocket?.querySelector('svg');
    const footer = wrap?.parentElement;
    if (!wrap || !canvas || !rocket || !ctx || !svg || !footer) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

    // Area terbang diperluas ke atas sampai menutupi section Contact Me
    const contact = document.getElementById('contact');
    let seam = 0; // posisi batas Contact Me dengan footer

    // Gambar roket (tanpa api) untuk dipotong menjadi serpihan
    const clone = svg.cloneNode(true) as SVGSVGElement;
    clone.querySelectorAll('[data-flame]').forEach((el) => el.remove());
    clone.setAttribute('width', '600');
    clone.setAttribute('height', '240');
    const sprite = new Image();
    sprite.src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(new XMLSerializer().serializeToString(clone))}`;


    // Potong roket menjadi serpihan bergerigi (dibuat sekali saja)
    type Piece = { img: HTMLCanvasElement; cx: number; cy: number };
    let pieces: Piece[] = [];
    sprite.onload = () => {
      const xs = [0, 52, 76, 100, 122, 144, 168, 200];
      const grid = xs.map((x, i) =>
        [0, 40, 80].map((y, j) => [
          x + (i > 0 && i < 7 ? Math.random() * 16 - 8 : 0),
          y + (j === 1 ? Math.random() * 14 - 7 : 0),
        ]),
      );
      const polys: number[][][] = [];
      for (let i = 0; i < 7; i++) {
        for (let j = 0; j < 2; j++) {
          const [a, b, c, d] = [grid[i][j], grid[i + 1][j], grid[i + 1][j + 1], grid[i][j + 1]];
          if ((i + j) % 2) polys.push([a, b, c], [a, c, d]);
          else polys.push([a, b, c, d]);
        }
      }
      pieces = polys.map((poly) => {
        const img = document.createElement('canvas');
        img.width = 600;
        img.height = 240;
        const g = img.getContext('2d')!;
        g.scale(3, 3);
        g.beginPath();
        poly.forEach(([x, y]) => g.lineTo(x, y));
        g.closePath();
        g.save();
        g.clip();
        g.drawImage(sprite, 0, 0, 200, 80);
        g.restore();
        // Tepi sobekan: hangus dan logam menyala
        g.globalCompositeOperation = 'source-atop';
        g.strokeStyle = 'rgba(25, 15, 10, .75)';
        g.lineWidth = 6;
        g.stroke();
        g.strokeStyle = '#ffb45a';
        g.lineWidth = 1.2;
        g.stroke();
        return {
          img,
          cx: poly.reduce((sum, p) => sum + p[0], 0) / poly.length,
          cy: poly.reduce((sum, p) => sum + p[1], 0) / poly.length,
        };
      });
    };

    type Point = { x: number; y: number };
    type Bit = Point & { vx: number; vy: number; age: number; life: number; size: number; kind: 'smoke' | 'spark' | 'fire' };
    type Shard = Point & Piece & { vx: number; vy: number; rot: number; spin: number; tumble: number; turn: number };
    type Astro = Point & { vx: number; vy: number; age: number; swing: number; spin: number; puff: number; puffSpeed: number; lean: number; leanSpeed: number; joint: number[]; speed: number[]; help: number; caught: number; th: number; cx: number; cy: number; cvx: number; cvy: number };
    let astro: Astro | null = null;
    let booms: (Point & { at: number })[] = [];

    let bits: Bit[] = [];
    let shards: Shard[] = [];
    let route: Point[] = [];
    let w = 0, h = 0, size = 0, frame = 0, last = 0;
    let time = 0, duration = 5, wait = 1.8, blast = 99;
    let flying = false;
    const pos = { x: 0, y: 0, angle: 0, vx: 0, vy: 0 };
    const rand = (a: number, b: number) => a + Math.random() * (b - a);

    // Titik acak di luar salah satu sisi: 0 kiri, 1 kanan, 2 atas, 3 bawah
    const edge = (side: number): Point => {
      if (side < 2) return { x: side === 0 ? -size : w + size, y: rand(0.1, 0.9) * h };
      return { x: rand(0.1, 0.9) * w, y: side === 2 ? -size : h + size };
    };

    const launch = () => {
      if (seam > 0) {
        // Dari atas ke bawah atau sebaliknya, supaya selalu melewati kedua halaman
        const down = Math.random() < 0.5;
        route = [edge(down ? 2 : 3), { x: rand(0.2, 0.8) * w, y: seam + rand(-150, 150) }, edge(down ? 3 : 2)];
      } else {
        const from = Math.floor(Math.random() * 4);
        const to = (from + 1 + Math.floor(Math.random() * 3)) % 4;
        route = [edge(from), { x: rand(0.2, 0.8) * w, y: rand(0.1, 0.9) * h }, edge(to)];
      }
      duration = rand(4, 6.5);
      time = 0;
      flying = true;
    };

    const add = (kind: Bit['kind'], x: number, y: number, vx: number, vy: number, life: number, r: number) =>
      bits.push({ kind, x, y, vx, vy, life, size: r, age: 0 });

    const explode = () => {
      flying = false;
      rocket.style.opacity = '0';
      footer.style.cursor = '';
      blast = 0;
      wait = rand(15, 25); // jeda (detik) sebelum roket melintas lagi

      const cos = Math.cos(pos.angle), sin = Math.sin(pos.angle);
      const flip = cos < 0 ? -1 : 1;
      const scale = size / 200;
      shards = pieces.map((piece) => {
        const lx = (piece.cx - 100) * scale, ly = (piece.cy - 40) * scale * flip;
        const ox = lx * cos - ly * sin, oy = lx * sin + ly * cos;
        const dir = Math.atan2(oy, ox) + rand(-0.5, 0.5);
        const speed = rand(80, 380);
        return {
          ...piece,
          x: pos.x + ox, y: pos.y + oy,
          vx: pos.vx * 0.45 + Math.cos(dir) * speed,
          vy: pos.vy * 0.45 + Math.sin(dir) * speed - 50,
          rot: pos.angle, spin: rand(-11, 11), tumble: rand(3, 10), turn: 0,
        };
      });

      burst(pos.x, pos.y, 1);
      // Ledakan susulan dari tangki bahan bakar
      booms = [0.14, 0.3].map((at) => ({ at, x: pos.x + rand(-0.3, 0.3) * size, y: pos.y + rand(-0.2, 0.2) * size }));
      // Astronot terlontar ke atas
      astro = {
        x: Math.min(Math.max(pos.x, size * 0.5), w - size * 0.5),
        y: pos.y,
        vx: rand(-40, 40), vy: -190, age: 0, swing: 0, puff: 0, puffSpeed: 0, lean: 0, leanSpeed: 0, help: 99, caught: -1, th: 0, cx: 0, cy: 0, cvx: 0, cvy: 0, joint: Array(9).fill(0), speed: Array(9).fill(0), spin: rand(4, 6) * (Math.random() < 0.5 ? -1 : 1),
      };
    };

    const burst = (x: number, y: number, power: number) => {
      for (let i = 0; i < 190 * power; i++) {
        const dir = rand(0, Math.PI * 2);
        const kind = i < 55 * power ? 'fire' : i < 90 * power ? 'smoke' : 'spark';
        const speed = kind === 'spark' ? rand(120, 650) : rand(10, kind === 'fire' ? 190 : 80);
        const r = kind === 'spark' ? rand(0.8, 2.6) : size * rand(0.05, 0.13) * power;
        const life = kind === 'smoke' ? rand(2, 3.6) : rand(0.45, 1.3);
        add(kind, x, y, Math.cos(dir) * speed, Math.sin(dir) * speed, life, r);
      }
    };

    const glow = (x: number, y: number, r: number, color: string, alpha: number) => {
      const g = ctx.createRadialGradient(x, y, 0, x, y, r);
      g.addColorStop(0, `rgba(${color}, ${alpha})`);
      g.addColorStop(1, `rgba(${color}, 0)`);
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.fill();
    };

    // Tekstur anyaman kain parasut
    const weave = document.createElement('canvas');
    weave.width = weave.height = 48;
    const wg = weave.getContext('2d')!;
    for (let x = 0; x < 48; x += 2) {
      for (let y = 0; y < 48; y += 2) {
        wg.fillStyle = Math.random() < 0.5 ? `rgba(0,0,0,${rand(0, 0.22)})` : `rgba(255,255,255,${rand(0, 0.2)})`;
        wg.fillRect(x, y, 2, 2);
      }
    }
    wg.fillStyle = 'rgba(0,0,0,.18)';
    for (let i = 0; i < 48; i += 12) {
      wg.fillRect(i, 0, 0.7, 48);
      wg.fillRect(0, i, 48, 0.7);
    }
    const fabric = ctx.createPattern(weave, 'repeat')!;

    // Parasut digambar per panel. t = waktu, puff = tingkat mengembang (0 sampai 1)
    const drawChute = (t: number, puff: number) => {
      const N = 8;
      const wide = 92 * (0.14 + 0.86 * puff);
      const top = -26 - (178 - 40 * Math.max(0, 1 - puff));
      const base = -118 - 14 * Math.max(0, 1 - puff);
      const turn = Math.sin(t * 0.6) * 0.16; // parasut berputar pelan (kesan 3D)
      const flutter = 1.8 + 6 * Math.max(0, 1 - puff);

      // Titik-titik tepi bawah yang berkibar
      const rim = Array.from({ length: N + 1 }, (_, i) => {
        const phi = -Math.PI / 2 + (i * Math.PI) / N + (i > 0 && i < N ? turn : 0);
        const gust = 1 + Math.sin(t * 2.3 + i * 0.9) * 0.035;
        return {
          x: Math.sin(phi) * wide * gust,
          y: base + Math.cos(phi) * 15 * puff + Math.sin(t * 8 + i * 1.8) * flutter,
        };
      });

      // Sisi dalam parasut yang gelap (terlihat dari bawah)
      ctx.beginPath();
      ctx.moveTo(rim[0].x, rim[0].y);
      ctx.quadraticCurveTo(0, base - 46 * puff, rim[N].x, rim[N].y);
      for (let i = N; i > 0; i--) {
        ctx.quadraticCurveTo((rim[i].x + rim[i - 1].x) / 2, (rim[i].y + rim[i - 1].y) / 2 - 8, rim[i - 1].x, rim[i - 1].y);
      }
      ctx.fillStyle = '#4a0d14';
      ctx.fill();

      // Tali melengkung mengikuti angin
      ctx.lineWidth = 1.3;
      ctx.strokeStyle = 'rgba(225, 230, 240, .85)';
      rim.forEach((r, i) => {
        const ax = i <= N / 2 ? -18 : 18;
        const sag = Math.sin(t * 3 + i) * 3 + (i - N / 2) * 1.2;
        ctx.beginPath();
        ctx.moveTo(r.x, r.y);
        ctx.quadraticCurveTo((r.x + ax) / 2 + sag, (r.y - 26) / 2 + 4, ax, -26);
        ctx.stroke();
      });
      ctx.beginPath();
      ctx.moveTo(-18, -26);
      ctx.lineTo(-14, -10);
      ctx.moveTo(18, -26);
      ctx.lineTo(14, -10);
      ctx.lineWidth = 3;
      ctx.strokeStyle = '#3a4150';
      ctx.stroke();

      const side = (p: { x: number; y: number }, back: boolean) => {
        const c1x = p.x * 0.6, c1y = top, c2x = p.x * 1.04, c2y = top + (p.y - top) * 0.45;
        if (back) ctx.bezierCurveTo(c2x, c2y, c1x, c1y, 0, top);
        else ctx.bezierCurveTo(c1x, c1y, c2x, c2y, p.x, p.y);
      };
      const dome = new Path2D();
      for (let i = 0; i < N; i++) {
        const a = rim[i], b = rim[i + 1];
        const mx = (a.x + b.x) / 2;
        const my = (a.y + b.y) / 2 - (7 + Math.sin(t * 5 + i * 2) * 2) * puff; // lekukan antar tali
        ctx.beginPath();
        ctx.moveTo(0, top);
        side(a, false);
        ctx.quadraticCurveTo(mx, my, b.x, b.y);
        side(b, true);
        // Gradasi membuat tiap panel tampak menggembung
        const g = ctx.createLinearGradient(a.x, a.y, b.x + 0.1, b.y);
        const [dark, mid, light] = i % 2 ? ['#8b93a3', '#e3e7ee', '#ffffff'] : ['#7c0f19', '#d92d2d', '#ff6b52'];
        g.addColorStop(0, dark);
        g.addColorStop(0.45, light);
        g.addColorStop(0.7, mid);
        g.addColorStop(1, dark);
        ctx.fillStyle = g;
        ctx.fill();
        dome.addPath(new Path2D(`M0 ${top}C${a.x * 0.6} ${top} ${a.x * 1.04} ${top + (a.y - top) * 0.45} ${a.x} ${a.y}Q${mx} ${my} ${b.x} ${b.y}C${b.x * 1.04} ${top + (b.y - top) * 0.45} ${b.x * 0.6} ${top} 0 ${top}Z`));
        // Jahitan
        ctx.beginPath();
        ctx.moveTo(0, top);
        side(a, false);
        ctx.strokeStyle = 'rgba(40, 8, 12, .5)';
        ctx.lineWidth = 0.9;
        ctx.stroke();
      }

      ctx.save();
      ctx.clip(dome);
      ctx.fillStyle = fabric;
      ctx.fillRect(-110, top - 10, 220, base - top + 50);
      // Cahaya dari kiri atas, bayangan di kanan bawah
      const shade = ctx.createRadialGradient(-wide * 0.4, top + 20, 4, 0, top + 40, wide * 1.35 + 20);
      shade.addColorStop(0, 'rgba(255,255,255,.35)');
      shade.addColorStop(0.45, 'rgba(255,255,255,0)');
      shade.addColorStop(1, 'rgba(10,0,25,.55)');
      ctx.fillStyle = shade;
      ctx.fillRect(-110, top - 10, 220, base - top + 50);
      // Kerutan kain yang bergerak
      ctx.lineWidth = 2.5;
      for (let i = 0; i < 7; i++) {
        const x = rim[i + 1].x * 0.82 + Math.sin(t * 4 + i * 2.4) * 3;
        const y = rim[i + 1].y - 10;
        ctx.strokeStyle = i % 2 ? 'rgba(255,255,255,.22)' : 'rgba(30,0,10,.22)';
        ctx.beginPath();
        ctx.moveTo(x, y);
        ctx.quadraticCurveTo(x * 0.92, y - 14, x * 0.72, y - 24 - Math.sin(t * 3 + i) * 6);
        ctx.stroke();
      }
      ctx.restore();

      // Lubang udara di puncak
      ctx.fillStyle = '#3a0a10';
      ctx.beginPath();
      ctx.ellipse(0, top + 4, 9 * puff, 3 * puff, 0, 0, Math.PI * 2);
      ctx.fill();
    };

    // Bentuk kapsul meruncing dengan bayangan silinder dan tekstur kain
    const part = (x1: number, y1: number, x2: number, y2: number, w1: number, w2: number) => {
      const dir = Math.atan2(y2 - y1, x2 - x1);
      const nx = -Math.sin(dir), ny = Math.cos(dir);
      const r = Math.max(w1, w2) / 2;
      const shape = new Path2D();
      shape.arc(x1, y1, w1 / 2, dir + Math.PI / 2, dir - Math.PI / 2);
      shape.arc(x2, y2, w2 / 2, dir - Math.PI / 2, dir + Math.PI / 2);
      shape.closePath();
      const g = ctx.createLinearGradient(x1 - nx * r, y1 - ny * r, x1 + nx * r, y1 + ny * r);
      g.addColorStop(0, '#8d97a8');
      g.addColorStop(0.35, '#ffffff');
      g.addColorStop(0.65, '#dde2ea');
      g.addColorStop(1, '#6f798b');
      ctx.fillStyle = g;
      ctx.fill(shape);
      ctx.fillStyle = fabric;
      ctx.fill(shape);
      ctx.strokeStyle = 'rgba(52, 60, 76, .75)';
      ctx.lineWidth = 0.9;
      ctx.stroke(shape);
      // Lipatan kain di dekat sendi
      ctx.strokeStyle = 'rgba(70, 80, 100, .45)';
      for (const k of [0.16, 0.76, 0.88]) {
        const w = (w1 + (w2 - w1) * k) * 0.42;
        const x = x1 + (x2 - x1) * k, y = y1 + (y2 - y1) * k;
        ctx.beginPath();
        ctx.moveTo(x - nx * w, y - ny * w);
        ctx.quadraticCurveTo(x + Math.cos(dir) * 3, y + Math.sin(dir) * 3, x + nx * w, y + ny * w);
        ctx.stroke();
      }
    };

    const box = (x: number, y: number, w: number, h: number, r: number, color: string | CanvasGradient) => {
      ctx.beginPath();
      ctx.roundRect(x, y, w, h, r);
      ctx.fillStyle = color;
      ctx.fill();
    };

    // Tangan atau kaki: dua ruas. Sudut 0 = lurus ke bawah
    const limb = (x: number, y: number, a1: number, a2: number, leg: boolean, side: number) => {
      const len = leg ? 22 : 19;
      const mx = x + Math.sin(a1) * len, my = y + Math.cos(a1) * len;
      const ex = mx + Math.sin(a2) * len, ey = my + Math.cos(a2) * len;
      const w = leg ? 17 : 13;
      part(x, y, mx, my, w, w * 0.82);
      part(mx, my, ex, ey, w * 0.84, w * 0.68);
      ctx.save();
      ctx.translate(ex, ey);
      ctx.rotate(-a2);
      box(-w * 0.4, -3, w * 0.8, 4, 1.5, '#c9771a'); // cincin penyambung
      if (leg) {
        box(-6 + side * 2, 0, 13, 11, 4, '#4b5468');
        box(-7 + side * 3, 8, 15, 5, 2, '#1f2532'); // sol sepatu
      } else {
        box(-5, 0, 10, 10, 4, '#4b5468');
        box(side * 3 - 2.5, 1, 5, 7, 2.5, '#6b7488'); // ibu jari
      }
      ctx.restore();
    };

    // Badan astronot. j = sudut sendi (4 kaki, 4 tangan, 1 kepala)
    const drawAstronaut = (j: number[], t: number) => {
      const breath = 1 + Math.sin(t * 2.6) * 0.02;

      // Ransel oksigen
      const pack = ctx.createLinearGradient(-27, 0, 27, 0);
      pack.addColorStop(0, '#5d6678');
      pack.addColorStop(0.4, '#c5ccd8');
      pack.addColorStop(1, '#4d566a');
      box(-26, -22, 52, 48, 10, pack);
      box(-23, -18, 7, 38, 3.5, '#8d97a8');
      box(16, -18, 7, 38, 3.5, '#8d97a8');

      limb(-9, 22, j[0], j[1], true, -1);
      limb(9, 22, j[2], j[3], true, 1);

      ctx.save();
      ctx.scale(breath, 1);
      part(0, -8, 0, 20, 39, 30); // badan
      box(-15, 17, 30, 7, 3, '#59627a'); // sabuk
      box(-4, 17, 8, 7, 2, '#e8a02c');
      // Tali harness
      ctx.strokeStyle = '#c9771a';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(-14, -18);
      ctx.quadraticCurveTo(-10, 2, -3, 18);
      ctx.moveTo(14, -18);
      ctx.quadraticCurveTo(10, 2, 3, 18);
      ctx.stroke();
      // Panel kontrol dengan lampu berkedip
      box(-11, -6, 22, 15, 3, '#333b4d');
      box(-8, -3, 9, 4, 1, '#38bdf8');
      [['#ff5a45', 5, 0], ['#4ade80', 5, 2]].forEach(([color, x, phase]) => {
        ctx.globalAlpha = 0.45 + 0.55 * Math.abs(Math.sin(t * 4 + (phase as number)));
        box((x as number) - 2, phase ? 3 : -3, 4, 4, 2, color as string);
      });
      ctx.globalAlpha = 1;
      box(-17, -10, 7, 5, 1, '#1d4ed8'); // emblem
      ctx.restore();

      // Helm bergerak sendiri mengikuti kepala
      ctx.save();
      ctx.translate(0, -18);
      ctx.rotate(j[8]);
      box(-13, -5, 26, 8, 4, '#7d879a');
      const shell = ctx.createRadialGradient(-9, -30, 3, 0, -21, 27);
      shell.addColorStop(0, '#ffffff');
      shell.addColorStop(0.6, '#d7dde7');
      shell.addColorStop(1, '#69748a');
      ctx.beginPath();
      ctx.arc(0, -22, 23, 0, Math.PI * 2);
      ctx.fillStyle = shell;
      ctx.fill();
      box(-26, -27, 6, 13, 3, '#59627a');
      box(20, -27, 6, 13, 3, '#59627a');
      // Kaca helm emas dengan pantulan
      const look = j[8] * 6;
      const visor = ctx.createLinearGradient(-16, -36, 16, -8);
      visor.addColorStop(0, '#ffe9a0');
      visor.addColorStop(0.35, '#e08a1a');
      visor.addColorStop(0.7, '#3d220c');
      visor.addColorStop(1, '#b96a16');
      ctx.beginPath();
      ctx.ellipse(look * 0.4, -21, 17.5, 14.5, 0, 0, Math.PI * 2);
      ctx.fillStyle = visor;
      ctx.fill();
      ctx.lineWidth = 2.5;
      ctx.strokeStyle = '#59627a';
      ctx.stroke();
      ctx.lineCap = 'round';
      ctx.strokeStyle = 'rgba(255,255,255,.85)';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.ellipse(look * 0.4, -21, 12, 10, 0, Math.PI * 1.1, Math.PI * 1.45);
      ctx.stroke();
      ctx.restore();

      limb(-17, -11, j[4], j[5], false, 1);
      limb(17, -11, j[6], j[7], false, -1);
    };

    // Gelembung teks
    const drawBubble = (x: number, y: number, age: number) => {
      const grow = Math.min(1, age / 0.35);
      const scale = 1 + 2.7 * Math.pow(grow - 1, 3) + 1.7 * Math.pow(grow - 1, 2);
      const bx = Math.min(Math.max(x + 40, 48), w - 48);
      const by = Math.max(y - 58, 22) + Math.sin(age * 5) * 2;
      ctx.save();
      ctx.globalAlpha = Math.min(1, (2.5 - age) * 3);
      ctx.translate(bx, by);
      ctx.scale(scale, scale);
      ctx.shadowColor = 'rgba(0,0,0,.35)';
      ctx.shadowBlur = 10;
      box(-42, -17, 84, 32, 16, '#ffffff');
      ctx.shadowBlur = 0;
      ctx.beginPath();
      ctx.moveTo(-24, 12);
      ctx.lineTo((x - bx) * 0.5, Math.min(34, (y - by) * 0.6));
      ctx.lineTo(-6, 13);
      ctx.fill();
      ctx.fillStyle = '#b91c1c';
      ctx.font = '800 15px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('Tolong!', 0, 0);
      ctx.restore();
    };

    // ---------- Adegan tabrakan: teks footer hancur ----------
    type Letter = Point & {
      char: string; font: string; color: string; fw: number; fh: number; cut: number;
      vx: number; vy: number; rot: number; spin: number; delay: number;
      hx: number; hy: number; th: number; level: number; caught: number; back: number; depth: number; arrow?: string;
      from: { x: number; y: number; vx: number; vy: number; rot: number; depth: number; dur: number; at: number } | null;
    };
    let letters: Letter[] = [];
    let hidden: HTMLElement[] = [];
    let crashing = false;
    let wreck = -1; // detik sejak tabrakan, -1 = tidak ada

    const nameVisible = () => {
      const r = footer.querySelector('span.font-black')?.getBoundingClientRect();
      return !!r && r.top > 0 && r.bottom < window.innerHeight;
    };

    const restore = () => {
      hidden.forEach((el) => {
        el.style.visibility = '';
        el.animate([{ opacity: 0.6 }, { opacity: 1 }], 400);
      });
      hidden = [];
      letters = [];
      wreck = -1;
      alerted = false;
      closeRef.current();
    };

    const startCrash = () => {
      const r = footer.querySelector('span.font-black')!.getBoundingClientRect();
      const area = wrap.getBoundingClientRect();
      const target = { x: r.left - area.left + r.width / 2, y: r.top - area.top + r.height / 2 };
      route = [{ x: w + size, y: -size * 0.3 }, { x: w * 0.55, y: target.y - h * 0.35 }, target];
      duration = 2.6;
      time = 0;
      flying = true;
      crashing = true;
      crashPlayed = true;
      pos.x = route[0].x;
      pos.y = route[0].y;
    };

    // Ambil posisi setiap huruf lalu lemparkan dari titik tabrakan
    const shatter = () => {
      const area = wrap.getBoundingClientRect();
      const walker = document.createTreeWalker(footer, NodeFilter.SHOW_TEXT);
      const range = document.createRange();
      const found = new Set<HTMLElement>();
      for (let node = walker.nextNode(); node; node = walker.nextNode()) {
        const parent = node.parentElement!;
        if (parent.closest('style') || wrap.contains(parent)) continue;
        const style = getComputedStyle(parent);
        const text = node.textContent ?? '';
        for (let i = 0; i < text.length; i++) {
          if (!text[i].trim()) continue;
          range.setStart(node, i);
          range.setEnd(node, i + 1);
          const r = range.getBoundingClientRect();
          if (!r.width) continue;
          const x = r.left - area.left + r.width / 2, y = r.top - area.top + r.height / 2;
          const dist = Math.hypot(x - pos.x, y - pos.y);
          const dir = Math.atan2(y - pos.y, x - pos.x) + rand(-0.5, 0.5);
          const force = Math.max(120, 620 - dist * 0.7) * rand(0.6, 1.3);
          const big = parseFloat(style.fontSize) >= 18;
          // Huruf besar terbelah dua
          (big ? [1, -1] : [0]).forEach((cut) => {
            letters.push({
              char: text[i], color: style.color, fw: r.width, fh: r.height, cut,
              font: `${style.fontWeight} ${style.fontSize} ${style.fontFamily}`,
              x, y, hx: x, hy: y,
              th: rand(0, Math.PI * 2), level: rand(0.08, 0.95), caught: -1, back: (x / w) * 1.2 + rand(0, 0.3), depth: 0, from: null, // pulang bergelombang dari kiri ke kanan
              vx: Math.cos(dir) * force + cut * rand(20, 90),
              vy: Math.sin(dir) * force - rand(80, 300),
              rot: 0, spin: rand(-12, 12),
              delay: dist / 1500, // gelombang kejut merambat
            });
          });
        }
        found.add((parent.closest('a, p') as HTMLElement | null) ?? parent);
      }
      // Tombol panah ke atas pecah jadi dua
      const up = footer.querySelector('button');
      if (up) {
        const r = up.getBoundingClientRect();
        const style = getComputedStyle(up);
        const x = r.left - area.left + r.width / 2, y = r.top - area.top + r.height / 2;
        const dir = Math.atan2(y - pos.y, x - pos.x);
        for (const cut of [1, -1]) {
          letters.push({
            char: '', font: '', color: style.backgroundColor, arrow: style.color,
            fw: r.width, fh: r.height, cut,
            x, y, hx: x, hy: y,
            vx: Math.cos(dir) * 260 + cut * 90, vy: Math.sin(dir) * 260 - rand(200, 320),
            rot: 0, spin: cut * rand(5, 9), delay: Math.hypot(x - pos.x, y - pos.y) / 1500,
            th: rand(0, Math.PI * 2), level: rand(0.2, 0.8), caught: -1,
            back: (x / w) * 1.2, depth: 0, from: null,
          });
        }
        found.add(up);
      }
      hidden = [...found];
      wreck = 0;
      footer.animate(
        Array.from({ length: 46 }, (_, i) => {
          const power = Math.pow(1 - i / 45, 2); // getaran mereda alami
          const x = Math.sin(i * 2.3) * 18 * power + rand(-5, 5) * power;
          const y = Math.cos(i * 3.1) * 14 * power + rand(-5, 5) * power;
          return { transform: `translate(${x}px, ${y}px) rotate(${Math.sin(i * 1.7) * 0.7 * power}deg)` };
        }),
        1600,
      );
    };

    // Waktu adegan (detik sejak tabrakan)
    const STORM = 3.5;  // tornado datang
    const FLING = 8.5;  // teks dihempaskan kembali
    const DONE = 16;    // teks asli tampil lagi

    const ALERT = 1.8; // layar putih + pop-up 404 (adegan menunggu sampai ditutup)
    let alerted = false, waiting = false, waited = 0;
    closeRef.current = () => {
      waiting = false;
      setPopup(false);
    };

    // Tekstur gumpalan debu (dibuat sekali)
    const cloud = document.createElement('canvas');
    cloud.width = cloud.height = 128;
    const cg = cloud.getContext('2d')!;
    for (let i = 0; i < 90; i++) {
      const a = rand(0, Math.PI * 2), d = rand(0, 42);
      const x = 64 + Math.cos(a) * d, y = 64 + Math.sin(a) * d, r = rand(5, 20);
      const tone = Math.round(rand(35, 160)); // debu gelap
      const g = cg.createRadialGradient(x, y, 0, x, y, r);
      g.addColorStop(0, `rgba(${tone}, ${tone}, ${tone + 14}, .3)`);
      g.addColorStop(1, `rgba(${tone}, ${tone}, ${tone + 14}, 0)`);
      cg.fillStyle = g;
      cg.fillRect(x - r, y - r, r * 2, r * 2);
    }
    const puff = (x: number, y: number, rw: number, rh: number, rot: number, alpha: number) => {
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.translate(x, y);
      ctx.rotate(rot);
      ctx.drawImage(cloud, -rw, -rh, rw * 2, rh * 2);
      ctx.restore();
    };

    // Batu dan serpihan yang ikut berputar
    const debris = Array.from({ length: 110 }, (_, i) => ({
      u: Math.random(), a: rand(0, Math.PI * 2), reach: rand(0.7, 1.35), rise: rand(0.08, 0.35),
      size: i < 18 ? rand(3, 6) : rand(0.7, 2.2), spin: rand(-9, 9),
      color: ['#8a7f73', '#b9b2a8', '#5b5650', '#d6d3cd', '#ffb45a'][i % 5],
    }));

    // Jalur tornado: masuk dari kiri, berkeliaran, lalu pergi ke kanan
    const smooth = (n: number) => {
      const c = Math.min(1, Math.max(0, n));
      return c * c * (3 - 2 * c);
    };
    const pathX = (at: number): number => {
      if (at > FLING) {
        // Sapuan pulang: kanan ke kiri sambil menaruh teks
        const from = pathX(FLING);
        return from + (-140 - from) * smooth((at - FLING) / 4.6);
      }
      // Sapuan angkut: kiri sampai ujung kanan agar semua teks terbawa
      const n = Math.min(1, Math.max(0, (at - STORM) / (FLING - STORM)));
      const wobble = Math.sin((at - STORM) * 3.1) * 18 * Math.sin(n * Math.PI);
      return -120 + (w + 100) * (n * 0.6 + smooth(n) * 0.4) + wobble;
    };
    const storm = () => {
      const enter = Math.min(1, Math.max(0, (wreck - STORM) / 1.2));
      const leave = Math.max(0, (wreck - FLING - 4.6) / 0.9); // memudar setelah sapuan
      return {
        x: pathX(wreck),
        power: enter * Math.max(0, 1 - leave),
        H: (h - seam) * 0.76, // tinggi footer saja, tidak naik ke Contact Me
        wide: Math.min(130, w * 0.28) * (1 + Math.sin(wreck * 2.4) * 0.07),
      };
    };
    // Ekor bagian atas tertinggal dari dasarnya, seperti tornado asli
    const axis = (x: number, u: number) =>
      x - (pathX(wreck) - pathX(wreck - 0.45)) * u * u +
      Math.sin(wreck * 2.2 - u * 4.5) * 24 * u + Math.sin(wreck * 6 - u * 11) * 5;
    const radius = (wide: number, u: number) => 8 + wide * Math.pow(u, 1.6);

    const drawFunnel = (front: boolean) => {
      const t = storm();
      if (t.power <= 0) return;
      const ground = h - 8;

      // Badan corong: gumpalan debu yang berputar di permukaannya
      for (let i = 0; i < 26; i++) {
        const u = i / 25;
        const r = radius(t.wide, u);
        const x = axis(t.x, u), y = ground - u * t.H;
        if (!front) {
          // Inti corong pekat
          puff(x, y, r * 1.15, 12 + u * 20, 0, 0.8 * t.power);
          ctx.fillStyle = `rgba(8, 9, 14, ${0.2 * t.power})`;
          ctx.beginPath();
          ctx.ellipse(x, y, r * 0.7, t.H / 34, 0, 0, Math.PI * 2);
          ctx.fill();
        }
        for (let k = 0; k < 5; k++) {
          const a = wreck * (10 - u * 5) + i * 0.75 + k * 1.2566;
          const near = Math.sin(a);
          if ((near > 0) !== front) continue;
          puff(x + Math.cos(a) * r, y + near * r * 0.2,
            10 + r * 0.45, 7 + u * 13, Math.cos(a) * 0.35,
            (front ? 0.3 + near * 0.25 : 0.3) * t.power);
        }
        // Garis pusaran angin
        const a = (wreck * (11 - u * 5) + i * 2.4) % (Math.PI * 2);
        if ((Math.sin(a + 0.8) > 0) === front) {
          ctx.strokeStyle = `rgba(190, 200, 215, ${0.28 * t.power})`;
          ctx.lineWidth = 0.8 + u * 1.8;
          ctx.beginPath();
          ctx.ellipse(x, y, r * 1.05, r * 0.22, Math.sin(wreck * 2 + i) * 0.1, a, a + 1.6);
          ctx.stroke();
        }
      }

      // Batu dan serpihan
      debris.forEach((d) => {
        const u = (d.u + wreck * d.rise) % 1;
        const a = d.a + wreck * (9 - u * 4.5) / d.reach;
        if ((Math.sin(a) > 0) !== front) return;
        const r = radius(t.wide, u) * d.reach + 4;
        const scale = 1 + Math.sin(a) * 0.3;
        ctx.save();
        ctx.translate(axis(t.x, u) + Math.cos(a) * r, ground - u * t.H + Math.sin(a) * r * 0.25);
        ctx.rotate(wreck * d.spin);
        ctx.scale(scale, scale);
        ctx.globalAlpha = t.power * Math.min(1, (1 - u) * 5);
        ctx.fillStyle = d.color;
        ctx.beginPath();
        ctx.moveTo(-d.size, -d.size * 0.4);
        ctx.lineTo(d.size * 0.3, -d.size);
        ctx.lineTo(d.size, d.size * 0.3);
        ctx.lineTo(-d.size * 0.3, d.size * 0.8);
        ctx.fill();
        ctx.restore();
      });

      // Debu yang terseret di permukaan tanah
      for (let i = 0; i < 10; i++) {
        const a = wreck * 6 + i * 0.63;
        if ((Math.sin(a) > 0) !== front) continue;
        const r = 28 + (i % 4) * 18 + Math.sin(wreck * 3 + i) * 8;
        puff(t.x + Math.cos(a) * r, ground - 6 + Math.sin(a) * r * 0.2, 30, 15, a, 0.6 * t.power);
      }
    };

    const drawLetter = (l: Letter) => {
      ctx.save();
      ctx.translate(l.x, l.y);
      ctx.rotate(l.rot);
      ctx.scale(1 + l.depth * 0.3, 1 + l.depth * 0.3); // efek jauh-dekat
      if (l.cut) {
        const e = l.fh * 0.7;
        ctx.beginPath();
        ctx.moveTo(-l.fw, -l.fh * 0.12);
        ctx.lineTo(-l.fw * 0.1, l.fh * 0.14);
        ctx.lineTo(l.fw, -l.fh * 0.08);
        ctx.lineTo(l.fw, -e * l.cut);
        ctx.lineTo(-l.fw, -e * l.cut);
        ctx.clip();
      }
      ctx.font = l.font;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = l.color;
      if (l.arrow) {
        ctx.beginPath();
        ctx.arc(0, 0, l.fw / 2, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = l.arrow;
        ctx.lineWidth = 2;
        ctx.lineCap = 'round';
        ctx.lineJoin = 'round';
        ctx.beginPath(); // ikon panah
        ctx.moveTo(0, 7);
        ctx.lineTo(0, -7);
        ctx.moveTo(-6, -1);
        ctx.lineTo(0, -7);
        ctx.lineTo(6, -1);
        ctx.stroke();
      }
      ctx.shadowColor = `rgba(255, 110, 20, ${Math.max(0, 1 - wreck / 3)})`; // tepi membara
      ctx.shadowBlur = wreck < 3 ? 8 : 0;
      ctx.fillText(l.char, 0, 0);
      ctx.restore();
    };

    // Ledakan besar saat menabrak: bola api bergulung dan debu tanah
    const drawImpact = () => {
      const age = wreck;
      const { x, y } = pos;
      ctx.save();
      // Kolom api dan asap naik membentuk jamur
      if (age < 1.6 && !waiting) {
        const rise = age * size * 0.9;
        for (let i = 0; i < 3; i++) {
          add('fire', x + rand(-0.3, 0.3) * size, y - rise * rand(0.3, 1),
            rand(-70, 70), rand(-90, -20), rand(0.5, 1), size * rand(0.08, 0.18) * (1 - age / 2.4));
        }
        add('smoke', x + rand(-0.6, 0.6) * size, y - rise, rand(-55, 55), rand(-60, -15), rand(2, 3.2), size * 0.14);
      }
      ctx.globalCompositeOperation = 'lighter';
      // Kilatan putih sesaat
      if (age < 0.35) {
        const a = 1 - age / 0.35;
        ctx.fillStyle = `rgba(255, 225, 170, ${0.5 * a * a})`;
        ctx.fillRect(-20, -20, w + 40, h + 40);
      }
      // Inti bola api dengan tepi tidak beraturan
      if (age < 1.1) {
        const k = 1 - age / 1.1;
        const grow = size * (0.4 + 1.3 * (1 - Math.pow(k, 3)));
        glow(x, y, grow * 1.5, '255, 110, 20', 0.7 * k);
        for (let i = 0; i < 16; i++) {
          const dir = i * 2.4 + Math.sin(age * 3 + i) * 0.3;
          const reach = grow * (0.2 + ((i * 37) % 10) / 16);
          stamp(flames[age < 0.3 ? i % 2 : 1 + (i % 2)], x + Math.cos(dir) * reach, y + Math.sin(dir) * reach * 0.8 - age * 40,
            grow * (0.4 + ((i * 13) % 5) / 14), dir + age * (i % 2 ? 2 : -2), k * 1.2);
        }
        glow(x, y, grow * 0.6, '255, 255, 235', k);
      }
      ctx.restore();
      // Debu tanah tersapu ke dua arah
      if (age > 0.15 && age < 0.6 && !waiting) {
        for (const side of [-1, 1]) {
          add('smoke', x + side * (age - 0.15) * w * 0.6, h - 10, side * rand(90, 200), rand(-40, -5), rand(1.2, 2), size * 0.1);
        }
      }
    };

    const drawWreck = (dt: number) => {
      wreck += dt;
      if (!alerted && wreck >= ALERT) {
        alerted = true;
        waiting = true;
        waited = 0;
        setPopup(true);
      }
      if (waiting) {
        wreck = ALERT;
        if ((waited += dt) > 8) closeRef.current(); // tertutup sendiri
      }
      hidden.forEach((el) => (el.style.visibility = 'hidden'));
      const fade = Math.max(0, Math.min(1, 6 - wreck));
      glow(pos.x, pos.y, size * 1.3, '0, 0, 0', 0.65 * fade); // jelaga hangus
      if (wreck < 4.5 && Math.random() < 0.7) {
        const x = pos.x + rand(-size, size) * 0.7, y = pos.y + rand(-15, 25);
        add('fire', x, y, rand(-8, 8), rand(-50, -20), rand(0.4, 0.9), size * rand(0.04, 0.09));
        add('smoke', x, y - 10, rand(-8, 8), -35, rand(1.5, 2.5), size * 0.07);
      }

      const t = storm();
      for (const l of letters) {
        if (wreck < l.delay) continue;
        if (l.from || (wreck > FLING + 0.3 && (t.x <= l.hx + 15 - l.back * 25 || wreck > FLING + 4.6))) {
          // Lepas dari pusaran: momentum terbawa, lalu melayang turun ke tempatnya
          const cap = (v: number) => Math.max(-450, Math.min(450, v));
          const f = (l.from ??= {
            x: l.x, y: l.y, vx: cap(l.vx), vy: cap(l.vy), rot: l.rot, depth: l.depth,
            dur: rand(1.6, 2.1), at: wreck,
          });
          const age = wreck - f.at;
          const n = Math.min(1, age / f.dur);
          const n2 = n * n, n3 = n2 * n;
          // Kurva Hermite: kecepatan awal tersambung, melambat halus saat mendarat
          const start = 2 * n3 - 3 * n2 + 1, push = (n3 - 2 * n2 + n) * f.dur * 0.7;
          const end = -2 * n3 + 3 * n2, settle = (n3 - n2) * f.dur;
          // Masih terbawa pusaran angin: berputar spiral yang makin mengecil
          const sway = Math.sin(n * Math.PI) * (1 - n * 0.6);
          const swirl = l.th + n * 10;
          const pull = Math.max(-90, Math.min(90, (t.x - l.hx) * 0.45)) * sway * t.power; // tertarik ke arah tornado
          l.x = start * f.x + push * f.vx + end * l.hx + pull + Math.cos(swirl) * 48 * sway;
          l.y = start * f.y + push * f.vy + end * l.hy + settle * 45 + Math.sin(swirl) * 24 * sway - 45 * sway;
          l.depth = Math.sin(swirl) * sway;
          const upright = Math.round(f.rot / (Math.PI * 2)) * Math.PI * 2;
          const ease = smooth(n);
          l.rot = f.rot + (upright - f.rot) * ease + Math.sin(n * 11 + l.th) * sway * 0.7;
          // Pantulan kecil saat mendarat
          const landed = age - f.dur;
          if (landed > 0) l.y -= Math.abs(Math.sin(landed * 16)) * 4 * Math.exp(-landed * 8);
          continue;
        } else {
          // Tersedot ketika tornado mendekat
          if (l.caught < 0 && t.power > 0.2 && l.x < t.x + t.wide * 0.6) l.caught = wreck; // semua yang dilewati ikut terbawa
          if (l.caught >= 0) {
            const grip = Math.min(1, (wreck - l.caught) / 1.2);
            l.th += (7.5 - l.level * 3.5) * dt;
            const u = Math.min(1, l.level * grip + 0.03);
            const r = radius(t.wide, u) * (0.85 + l.level * 0.4);
            const tx = axis(t.x, u) + Math.cos(l.th) * r;
            const ty = h - 8 - u * t.H + Math.sin(l.th) * r * 0.25;
            l.vx += ((tx - l.x) * (8 + 45 * grip) - l.vx * 7) * dt;
            l.vy += ((ty - l.y) * (8 + 45 * grip) - l.vy * 7) * dt;
            l.spin += (6 - l.spin) * dt;
            l.depth = Math.sin(l.th) * grip;
          } else {
            l.vy += 700 * dt;
            l.vx *= 1 - 0.5 * dt;
          }
        }
        l.x += l.vx * dt;
        l.y += l.vy * dt;
        l.rot += l.spin * dt;
        const floor = h - 6 - l.fh * 0.2;
        if (l.caught < 0 && wreck < FLING && l.y > floor) { // memantul lalu diam
          l.y = floor;
          l.vy *= -0.35;
          l.vx *= 0.7;
          l.spin *= 0.6;
        }
        if (l.caught < 0 && wreck < FLING && (l.x < 4 || l.x > w - 4)) {
          l.x = Math.min(Math.max(l.x, 4), w - 4);
          l.vx *= -0.5;
        }
      }

      drawFunnel(false);
      letters.filter((l) => l.depth <= 0).forEach(drawLetter);
      drawFunnel(true);
      letters.filter((l) => l.depth > 0).forEach(drawLetter);
      if (wreck > DONE) restore();
    };

    // Tekstur api & asap bergolak: ratusan gumpalan acak, dibuat sekali
    const makeBlob = (colors: string[], dots: number) => {
      const img = document.createElement('canvas');
      img.width = img.height = 128;
      const g = img.getContext('2d')!;
      for (let i = 0; i < dots; i++) {
        const a = rand(0, Math.PI * 2), d = Math.sqrt(Math.random()) * 46;
        const x = 64 + Math.cos(a) * d, y = 64 + Math.sin(a) * d;
        const r = rand(3, 17) * (1 - d / 90);
        const color = colors[Math.floor(Math.random() * colors.length)];
        const fill = g.createRadialGradient(x, y, 0, x, y, r);
        fill.addColorStop(0, `rgba(${color}, ${rand(0.3, 0.75)})`);
        fill.addColorStop(1, `rgba(${color}, 0)`);
        g.fillStyle = fill;
        g.fillRect(x - r, y - r, r * 2, r * 2);
      }
      return img;
    };
    // Urutan suhu: putih panas, jingga, merah, lalu jelaga
    const flames = [
      makeBlob(['255,255,235', '255,230,140', '255,180,60'], 170),
      makeBlob(['255,205,80', '255,125,20', '200,60,10'], 170),
      makeBlob(['225,80,20', '140,30,10', '60,20,15'], 160),
      makeBlob(['55,45,42', '25,22,22', '95,80,72'], 160),
    ];
    const smokes = [
      makeBlob(['45,42,42', '80,74,70', '125,115,105'], 190), // asap ledakan
      makeBlob(['165,175,190', '205,212,224', '130,140,158'], 150), // asap roket
    ];
    const stamp = (img: HTMLCanvasElement, x: number, y: number, r: number, rot: number, alpha: number) => {
      if (alpha <= 0 || r <= 0) return;
      ctx.save();
      ctx.globalAlpha = Math.min(1, alpha);
      ctx.translate(x, y);
      ctx.rotate(rot);
      ctx.drawImage(img, -r, -r, r * 2, r * 2);
      ctx.restore();
    };

    const mask = createMask(wrap, () => [contact, footer]);

    const tick = (now: number) => {
      // Saat melintas biasa roket ada di belakang objek; saat adegan tabrakan tidak
      if (wreck < 0 && !crashing) mask.apply([{ l: 0, t: 0, r: w, b: h }], now);
      else mask.clear();
      const dt = Math.min((now - last) / 1000, 0.05);
      last = now;
      blast += dt;

      if (flying) {
        time += dt;
        const u = time / duration;
        const k = 0.35 * u + 0.65 * u * u; // makin lama makin cepat
        const q = 1 - k;
        const [a, b, c] = route;
        const x = q * q * a.x + 2 * q * k * b.x + k * k * c.x;
        const y = q * q * a.y + 2 * q * k * b.y + k * k * c.y;
        pos.vx = (x - pos.x) / Math.max(dt, 0.001);
        pos.vy = (y - pos.y) / Math.max(dt, 0.001);
        pos.angle = Math.atan2(q * (b.y - a.y) + k * (c.y - b.y), q * (b.x - a.x) + k * (c.x - b.x));
        pos.x = x;
        pos.y = y;

        const cos = Math.cos(pos.angle), sin = Math.sin(pos.angle);
        rocket.style.opacity = '1';
        // Dibalik saat terbang ke kiri agar pencahayaan tetap dari atas
        rocket.style.transform = `translate(${x - size / 2}px, ${y - size * 0.2 + Math.sin(now / 23) * 0.8}px) rotate(${pos.angle}rad) scaleY(${cos < 0 ? -1 : 1})`;

        for (let i = 0; i < 5; i++) {
          const back = size * 0.3 + rand(0, 14);
          const spark = i === 0;
          const speed = spark ? 220 : 70;
          add(spark ? 'spark' : 'smoke', x - cos * back, y - sin * back,
            -cos * speed + rand(-20, 20), -sin * speed + rand(-20, 20),
            spark ? 0.5 : rand(1.1, 1.9), spark ? 1.6 : size * rand(0.025, 0.05));
        }
        if (u >= 1 && crashing) {
          crashing = false;
          explode();
          burst(pos.x, pos.y, 2.2);
          // Pecahan logam membara terlempar jauh
          for (let i = 0; i < 40; i++) {
            const dir = rand(0, Math.PI * 2), speed = rand(300, 800);
            add('spark', pos.x, pos.y, Math.cos(dir) * speed, Math.sin(dir) * speed - 150, rand(1, 2), rand(2.5, 4.5));
          }
          booms = [0.1, 0.22, 0.4, 0.65].map((at) => ({ at, x: pos.x + rand(-1, 1) * size, y: pos.y + rand(-0.4, 0.4) * size }));
          shatter();
        } else if (u >= 1) {
          flying = false;
          wait = rand(15, 25); // jeda (detik) sebelum roket melintas lagi
          rocket.style.opacity = '0';
          footer.style.cursor = '';
        }
      } else {
        if (!astro) wait -= dt;
        if (wait <= 0 && pieces.length && wreck < 0) {
          shards = [];
          if (!crashPlayed && nameVisible()) {
            startCrash(); // adegan tabrakan menunggu sampai nama terlihat
          } else {
            launch();
            pos.x = route[0].x;
            pos.y = route[0].y;
          }
        }
      }

      ctx.clearRect(0, 0, w, h);
      ctx.save();
      // Layar bergetar sesaat setelah ledakan
      const quake = Math.max(0, 1 - blast / 0.45) * 7;
      ctx.translate(rand(-quake, quake), rand(-quake, quake));

      if (wreck >= 0) drawWreck(dt);

      bits = bits.filter((s) => (s.age += dt) < s.life);
      for (const s of bits) {
        s.x += s.vx * dt;
        s.y += s.vy * dt;
        s.vx *= 0.96;
        s.vy = s.vy * 0.96 + (s.kind === 'spark' ? 5 : -0.6);
        const t = s.age / s.life;
        ctx.globalCompositeOperation = s.kind === 'smoke' ? 'source-over' : 'lighter';
        if (s.kind === 'spark') {
          ctx.strokeStyle = `rgba(255, ${220 - t * 160}, 90, ${1 - t})`;
          ctx.lineWidth = s.size;
          ctx.beginPath();
          ctx.moveTo(s.x, s.y);
          ctx.lineTo(s.x - s.vx * 0.03, s.y - s.vy * 0.03);
          ctx.stroke();
        } else {
          // Setiap gumpalan punya arah putar sendiri dan terombang-ambing turbulensi
          const seed = s.life * 137;
          const rot = seed + s.age * (seed % 2 > 1 ? 1.4 : -1.4);
          s.vx += Math.sin(s.y * 0.05 + seed + s.age * 4) * 70 * dt;
          s.vy += Math.cos(s.x * 0.05 + seed) * 40 * dt;
          if (s.kind === 'fire') {
            // Perpindahan warna mulus mengikuti pendinginan
            const heat = Math.min(2.999, t * 3.4);
            const n = Math.floor(heat), mix = heat - n;
            const r = s.size * (1 + t * 2.6);
            const fade = Math.min(1, (1 - t) * 1.8);
            ctx.globalCompositeOperation = n < 2 ? 'lighter' : 'source-over';
            stamp(flames[n], s.x, s.y, r, rot, fade * (1 - mix));
            stamp(flames[n + 1], s.x, s.y, r, rot, fade * mix);
          } else {
            const dirty = blast < 4;
            stamp(smokes[dirty ? 0 : 1], s.x, s.y, s.size * (1.3 + t * 4), rot,
              (dirty ? 0.7 : 0.42) * (1 - t) * Math.min(1, s.age * 8));
          }
        }
      }

      // Kilatan ledakan
      ctx.globalCompositeOperation = 'lighter';
      if (blast < 0.3) glow(pos.x, pos.y, size * (0.6 + blast * 5), '255, 235, 180', 1 - blast / 0.3);
      ctx.globalCompositeOperation = 'source-over';

      booms = booms.filter((b) => {
        if (blast < b.at) return true;
        burst(b.x, b.y, 0.45);
        glow(b.x, b.y, size * 0.7, '255, 220, 150', 0.9);
        return false;
      });

      if (wreck >= 0 && wreck < 1.7) drawImpact();

      // Serpihan: melambat oleh udara, jatuh, berjungkir, dan masih terbakar
      const alpha = Math.max(0, Math.min(1, (3.4 - blast) / 1));
      if (alpha > 0) {
        const flip = Math.cos(pos.angle) < 0 ? -1 : 1;
        const scale = size / 200;
        for (const s of shards) {
          s.vx *= 1 - 0.9 * dt;
          s.vy = s.vy * (1 - 0.9 * dt) + 380 * dt;
          s.x += s.vx * dt;
          s.y += s.vy * dt;
          s.rot += s.spin * dt;
          s.turn += s.tumble * dt;
          if (blast < 1.4 && Math.random() < 0.6) add('fire', s.x, s.y, 0, -20, 0.35, size * 0.028);
          if (Math.random() < 0.25) add('smoke', s.x, s.y, 0, -12, 1.4, size * 0.025);
          ctx.save();
          ctx.globalAlpha = alpha;
          ctx.translate(s.x, s.y);
          ctx.rotate(s.rot);
          ctx.scale(scale, scale * flip * Math.cos(s.turn)); // efek berputar 3D
          ctx.drawImage(s.img, -s.cx, -s.cy, 200, 80);
          ctx.restore();
        }
      }

      // Astronot: terlontar, parasut mengembang, lalu turun sambil berayun
      if (astro) {
        const a = astro;
        a.age += dt;
        const open = Math.min(1, Math.max(0, (a.age - 0.8) / 0.7));
        const tw = wreck >= 0 ? storm() : null;
        // Tersedot saat tornado mendekat
        if (tw && a.caught === -1 && wreck < FLING && tw.power > 0.2 && Math.abs(a.x - tw.x) < tw.wide * 1.2) {
          a.caught = wreck;
          a.th = a.x < tw.x ? Math.PI : 0;
          a.cx = a.x;
          a.cy = a.y - size * 0.4;
          a.cvx = a.vx;
          a.cvy = a.vy;
          a.help = 0;
        }
        const held = !!tw && a.caught >= 0 && wreck < FLING;
        let depth = 0;
        if (tw && held) {
          const grip = Math.min(1, (wreck - a.caught) / 1.6);
          a.th += (1.6 + 2 * grip) * dt; // makin lama makin kencang
          const u = 0.6 + Math.sin((wreck - a.caught) * 1.3) * 0.14;
          const r = radius(tw.wide, u) * 1.2;
          // Parasut ringan: terseret angin lebih dulu, plus hentakan turbulensi
          const tx = axis(tw.x, u) + Math.cos(a.th) * r + Math.sin(wreck * 7.3) * 7;
          const ty = h - 8 - u * tw.H + Math.sin(a.th) * r * 0.25 + Math.sin(wreck * 5.1) * 6;
          a.cvx += ((tx - a.cx) * (4 + 20 * grip) - a.cvx * 5) * dt;
          a.cvy += ((ty - a.cy) * (4 + 20 * grip) - a.cvy * 5) * dt;
          a.cx += a.cvx * dt;
          a.cy += a.cvy * dt;
          // Astronot menggantung di tali: kena gravitasi dan terlempar ke luar pusaran
          a.vx += ((a.cx - axis(tw.x, u)) * 5 * grip - a.vx * 1.6) * dt;
          a.vy += (520 - a.vy * 1.6) * dt;
          a.x += a.vx * dt;
          a.y += a.vy * dt;
          const rope = size * 0.42;
          const dx = a.x - a.cx, dy = a.y - a.cy;
          const d = Math.hypot(dx, dy) || 1;
          if (d > rope) { // tali menegang
            const nx = dx / d, ny = dy / d;
            a.x = a.cx + nx * rope;
            a.y = a.cy + ny * rope;
            const out = (a.vx - a.cvx) * nx + (a.vy - a.cvy) * ny;
            if (out > 0) {
              a.vx -= out * nx;
              a.vy -= out * ny;
            }
          }
          // Badan mengikuti arah tali secara halus
          const aim = Math.atan2(a.cx - a.x, a.y - a.cy) - a.swing;
          const turn = Math.atan2(Math.sin(aim), Math.cos(aim)) * Math.min(1, dt * 7);
          a.swing += turn;
          a.spin = turn / Math.max(dt, 0.001);
          a.help = Math.min(a.help, 2); // terus panik
          depth = Math.sin(a.th) * grip;
          if (Math.random() < 0.3) add('smoke', a.x, a.y, -a.vx * 0.2, -a.vy * 0.2, 0.8, size * 0.035);
        } else {
          // Terhempas keluar dari tornado
          if (a.caught >= 0) {
            a.caught = -2;
            a.vx = a.vx * 0.8 + (a.x < w * 0.5 ? 1 : -1) * 90;
            a.vy = Math.min(a.vy, 0) - 110;
            a.spin = Math.max(-4, Math.min(4, a.spin));
          }
          if (open > 0) {
            a.vy += (42 - a.vy) * Math.min(1, dt * 3 * open);
            a.vx *= 1 - dt * 0.6;
          } else {
            a.vy += 260 * dt;
          }
          a.x += (a.vx + Math.sin(a.age * 0.9) * 14 * open) * dt;
          a.y += (a.vy + Math.sin(a.age * 2.6) * 7 * open) * dt; // naik-turun halus

          // Memantul di tepi footer
          if (a.x < size * 0.3 || a.x > w - size * 0.3) {
            a.x = Math.min(Math.max(a.x, size * 0.3), w - size * 0.3);
            a.vx *= -0.6;
          }
          // Menunggu di atas lantai selama adegan tornado
          if (wreck >= 0 && wreck < FLING && a.y > h - size * 0.4) {
            a.y = h - size * 0.4;
            a.vy = 0;
          }
        }

        // Pegas: parasut mengembang dengan hentakan lalu memantul
        // Di dalam tornado parasut sesekali kempis diterpa angin lalu mengembang lagi
        const gust = Math.max(0, Math.sin(a.age * 2.3)) ** 6;
        const inflate = held ? 0.88 - gust * 0.45 + Math.sin(a.age * 9) * 0.06 : open > 0 ? 1 : 0;
        a.puffSpeed += (inflate - a.puff) * 55 * dt - a.puffSpeed * 5.5 * dt;
        a.puff += a.puffSpeed * dt;
        // Parasut punya ayunan sendiri, sedikit terlambat dari badan
        a.leanSpeed += (-a.spin * 0.35 + Math.sin(a.age * 1.1) * 0.12 - a.lean) * 14 * dt - a.leanSpeed * 2.2 * dt;
        a.lean += a.leanSpeed * dt;

        const unit = (size / 200) * 0.5 * (1 + depth * 0.22); // ukuran astronot (lebih kecil dari roket)

        // Ayunan bandul: berputar saat jatuh bebas, lalu teredam setelah parasut terbuka
        if (open > 0 && !held) {
          a.swing = Math.atan2(Math.sin(a.swing), Math.cos(a.swing));
          const wind = Math.sin(a.age * 1.3) * 0.9 + Math.sin(a.age * 2.9) * 0.4;
          a.spin += (-7 * open * a.swing - (0.4 + open) * a.spin + wind) * dt;
        }
        a.swing += a.spin * dt;

        ctx.save();
        ctx.translate(a.x, a.y);
        ctx.rotate(a.swing * 0.6);
        ctx.scale(unit, unit);
        // Titik (0, 0) berada di dada astronot
        if (open > 0) {
          ctx.save();
          ctx.translate(0, -26);
          ctx.rotate(a.lean * 0.5);
          ctx.translate(0, 26);
          drawChute(a.age, Math.max(0, a.puff));
          ctx.restore();
        }
        // Badan sedikit tertinggal dari parasut
        ctx.rotate(a.swing * 0.4);

        // Setiap sendi memakai pegas sehingga gerakannya lentur, tidak patah-patah
        const fall = held ? 1 : 1 - open; // 1 = meronta, 0 = tenang
        a.help += dt;
        const panic = a.help < 2.5 ? 1 : 0;
        const wild = Math.max(fall, panic * 0.8);
        const lag = Math.max(-0.5, Math.min(0.5, -a.spin * 0.25));
        const move = (i: number, target: number, stiff: number) => {
          a.speed[i] += ((target - a.joint[i]) * stiff - a.speed[i] * Math.sqrt(stiff) * 0.9) * dt;
          a.joint[i] += a.speed[i] * dt;
        };
        [-1, 1].forEach((side, n) => {
          const beat = a.age * (2 + wild * 6) + side * 1.4;
          const thigh = side * (0.1 + wild * 0.35) + lag + Math.sin(beat) * (0.18 + wild * 0.45) + Math.sin(beat * 0.37) * 0.08;
          if (!held) {
            move(n * 2, thigh, 55);
            move(n * 2 + 1, a.joint[n * 2] * 0.7 + Math.sin(beat - 1.2) * (0.3 + wild * 0.4), 30);
          }
          const flail = a.age * 10 + side * 2;
          let upper = 1.9 + Math.sin(a.age * 1.7 + side) * 0.14 + fall * (Math.sin(flail) * 0.9 - 0.3);
          let fore = 3.4 + Math.sin(a.age * 2.3 + side) * 0.18 + fall * (Math.sin(flail - 1) * 1.1 - 0.8);
          if (panic) {
            upper = 2.1 + Math.sin(flail * 1.2) * 0.55;
            fore = 2.9 + Math.sin(flail * 1.2 - 1.1) * 0.8;
          }
          let stream = 0;
          if (held) {
            // Anggota tubuh terseret berlawanan arah gerak, sambil meraih-raih
            const wind = Math.atan2(-a.vx, -a.vy) + a.swing;
            stream = Math.max(-1, Math.min(1, Math.atan2(Math.sin(wind), Math.cos(wind)))) * Math.min(1, Math.hypot(a.vx, a.vy) / 220);
            const reach = a.age * 4.2 + side * 2.2;
            upper = 2.1 + Math.sin(reach) * 0.45 + Math.sin(reach * 2.3) * 0.12;
            fore = 2.7 + Math.sin(reach - 1) * 0.6;
            const kick = a.age * 3.4 + side * 1.7;
            move(n * 2, side * 0.18 + stream * 0.8 + Math.sin(kick) * 0.4, 28);
            move(n * 2 + 1, side * 0.1 + stream * 1.1 + Math.sin(kick - 1.3) * 0.55, 18);
          }
          move(4 + n * 2, side * upper + stream * 0.5, held ? 35 : 75);
          move(5 + n * 2, side * fore + stream * 0.7, held ? 22 : 45);
        });
        move(8, -a.swing * 0.35 + Math.sin(a.age * 0.8) * 0.16 + panic * Math.sin(a.age * 12) * 0.2, 40);

        drawAstronaut(a.joint, a.age);
        ctx.restore();

        if (depth < 0) drawFunnel(true); // astronot berada di belakang pusaran
        if (a.help < 2.5) drawBubble(a.x, a.y, a.help);
        if (a.age > 2 && a.y > h + size && !held) astro = null;
      }
      ctx.restore();
      frame = requestAnimationFrame(tick);
    };

    // Klik dideteksi di footer agar tetap kena walau roket ada di belakang teks
    const isHit = (e: PointerEvent) => {
      const box = wrap.getBoundingClientRect();
      const dx = e.clientX - box.left - pos.x, dy = e.clientY - box.top - pos.y;
      const along = dx * Math.cos(pos.angle) + dy * Math.sin(pos.angle);
      const across = dy * Math.cos(pos.angle) - dx * Math.sin(pos.angle);
      return flying && !crashing && Math.abs(along) < size * 0.6 && Math.abs(across) < size * 0.35;
    };
    const onAstro = (e: PointerEvent) => {
      if (!astro) return false;
      const area = wrap.getBoundingClientRect();
      return Math.hypot(e.clientX - area.left - astro.x, e.clientY - area.top - astro.y) < Math.max(30, size * 0.3);
    };
    const onDown = (e: PointerEvent) => {
      if ((e.target as Element).closest('a, button, input, textarea, label')) return;
      if (astro && onAstro(e)) astro.help = 0;
      else if (isHit(e)) explode();
    };
    const onMove = (e: PointerEvent) => {
      (e.currentTarget as HTMLElement).style.cursor = onAstro(e) ? 'pointer' : isHit(e) ? 'crosshair' : '';
    };

    const resize = () => {
      const dpr = window.devicePixelRatio || 1;
      seam = contact ? Math.max(0, footer.getBoundingClientRect().top - contact.getBoundingClientRect().top) : 0;
      wrap.style.top = `${-seam}px`;
      w = wrap.clientWidth;
      h = wrap.clientHeight;
      size = w < 640 ? 80 : 120; // ukuran roket
      canvas.width = w * dpr;
      canvas.height = h * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      rocket.style.width = `${size}px`;
    };

    resize();
    const sizer = new ResizeObserver(() => {
      resize();
      if (wreck >= 0) restore();
    });
    sizer.observe(wrap);
    if (contact) sizer.observe(contact);
    // Animasi hanya berjalan saat footer terlihat (hemat baterai)
    const viewer = new IntersectionObserver(([entry]) => {
      cancelAnimationFrame(frame);
      if (entry.isIntersecting) {
        last = performance.now();
        frame = requestAnimationFrame(tick);
      }
    });
    viewer.observe(wrap);
    const areas = contact ? [footer, contact] : [footer];
    areas.forEach((el) => {
      el.addEventListener('pointerdown', onDown);
      el.addEventListener('pointermove', onMove);
    });

    return () => {
      cancelAnimationFrame(frame);
      sizer.disconnect();
      viewer.disconnect();
      areas.forEach((el) => {
        el.removeEventListener('pointerdown', onDown);
        el.removeEventListener('pointermove', onMove);
        el.style.cursor = '';
      });
      hidden.forEach((el) => (el.style.visibility = ''));
      if (crashing) crashPlayed = false;
      setPopup(false);
    };
  }, []);

  return (
    <div ref={wrapRef} aria-hidden="true" className="absolute inset-0 overflow-hidden pointer-events-none">
      <canvas ref={canvasRef} className="absolute inset-0 h-full w-full" />
      {createPortal(
        <AnimatePresence>
          {popup && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0, transition: { duration: 0.6 } }}
              transition={{ duration: 0.45 }}
              className="pointer-events-auto fixed inset-0 z-[100] flex items-center justify-center p-6"
              style={{ backgroundColor: '#ffffff' }}
            >
              <motion.div
                role="alertdialog"
                aria-label="404 Not Found"
                initial={{ scale: 0.6, y: 40, opacity: 0 }}
                animate={{ scale: 1, y: 0, opacity: 1, x: [0, -12, 10, -7, 4, 0] }}
                transition={{ delay: 0.25 }}
                exit={{ scale: 0.8, opacity: 0 }}
                className="w-full max-w-sm overflow-hidden rounded-2xl border border-slate-200 bg-white text-center text-slate-800 shadow-2xl"
              >
                <div className="flex gap-2 bg-slate-200 px-4 py-3">
                  <span className="h-3 w-3 rounded-full bg-red-500" />
                  <span className="h-3 w-3 rounded-full bg-yellow-400" />
                  <span className="h-3 w-3 rounded-full bg-green-500" />
                </div>
                <div className="px-6 py-7">
                  <p className="text-6xl font-black text-red-600">404</p>
                  <p className="mt-1 text-lg font-bold">Not Found</p>
                  <p className="mt-3 text-sm text-slate-600">
                    Website tidak bisa dijangkau karena terjadi tabrakan astronot.
                  </p>
                  <button
                    onClick={() => closeRef.current()}
                    className="mt-5 rounded-full bg-slate-900 px-6 py-2.5 text-sm font-bold text-white"
                  >
                    Perbaiki website
                  </button>
                </div>
              </motion.div>
            </motion.div>
          )}
        </AnimatePresence>,
        document.body,
      )}
      <div ref={rocketRef} className="absolute left-0 top-0 opacity-0" style={{ transformOrigin: '50% 50%' }}>
        <svg viewBox="0 0 200 80" className="block w-full">
          <defs>
            <linearGradient id="rk-metal" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0" stopColor="#8b95a5" />
              <stop offset=".28" stopColor="#ffffff" />
              <stop offset=".65" stopColor="#c3cad5" />
              <stop offset="1" stopColor="#4b5565" />
            </linearGradient>
            <linearGradient id="rk-red" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0" stopColor="#ff8a75" />
              <stop offset=".45" stopColor="#dc2f2f" />
              <stop offset="1" stopColor="#6d0f18" />
            </linearGradient>
            <linearGradient id="rk-fire" x1="1" y1="0" x2="0" y2="0">
              <stop offset="0" stopColor="#fff7c2" />
              <stop offset=".35" stopColor="#ffb020" />
              <stop offset="1" stopColor="#ff3d00" stopOpacity="0" />
            </linearGradient>
            <radialGradient id="rk-glass" cx=".35" cy=".3" r=".8">
              <stop offset="0" stopColor="#e0f7ff" />
              <stop offset=".45" stopColor="#38a9e0" />
              <stop offset="1" stopColor="#06274a" />
            </radialGradient>
            {/* Tekstur bintik logam */}
            <filter id="rk-grain">
              <feTurbulence type="fractalNoise" baseFrequency=".9" numOctaves="3" result="n" />
              <feColorMatrix in="n" type="saturate" values="0" result="g" />
              <feBlend in="SourceGraphic" in2="g" mode="multiply" result="b" />
              <feComposite in="b" in2="SourceGraphic" operator="in" />
            </filter>
          </defs>

          {/* Api */}
          <path data-flame className="fx-flame" d="M50 29C34 26 16 34 0 40C16 46 34 54 50 51Z" fill="url(#rk-fire)" />
          <path data-flame className="fx-flame" style={{ animationDelay: '.05s' }} d="M50 34C40 33 30 37 22 40C30 43 40 47 50 46Z" fill="#fffbe6" />

          {/* Nozzle */}
          <path d="M60 30L48 27V53L60 50Z" fill="#3a4150" stroke="#9aa4b5" />

          {/* Sirip, badan, dan hidung */}
          <path d="M84 27L58 6H50L62 31ZM84 53L58 74H50L62 49Z" fill="url(#rk-red)" />
          <g filter="url(#rk-grain)">
            <path d="M58 27C90 20 130 20 158 26V54C130 60 90 60 58 53Z" fill="url(#rk-metal)" />
          </g>
          <path d="M158 26C176 29 190 35 196 40C190 45 176 51 158 54Z" fill="url(#rk-red)" />
          <path d="M82 40H54" stroke="#8f1620" strokeWidth="4" strokeLinecap="round" />

          {/* Garis panel dan paku keling */}
          <path d="M74 24.500V55.500M140 24V56M158 26V54" stroke="#5b6576" strokeWidth=".8" fill="none" />
          {[28, 34, 40, 46, 52].map((cy) => (
            <g key={cy} fill="#4b5565">
              <circle cx="78" cy={cy} r=".9" />
              <circle cx="144" cy={cy} r=".9" />
            </g>
          ))}

          {/* Jendela */}
          <circle cx="118" cy="40" r="11" fill="#7d8798" />
          <circle cx="118" cy="40" r="8" fill="url(#rk-glass)" />
          <ellipse cx="115" cy="36" rx="3.500" ry="2" fill="#fff" opacity=".8" />
        </svg>
      </div>
    </div>
  );
}

// ============================================================
// FOOTER
// ============================================================
export function Footer() {
  const { language, t } = useLanguage();
  const config = language === 'id' ? APP_CONFIG : APP_CONFIG_EN;

  // Menu cepat di footer
  const footerLinks = [
    { label: t('TENTANG', 'ABOUT'), href: '#about' },
    { label: t('KEAHLIAN', 'SKILLS'), href: '#skills' },
    { label: t('PROYEK', 'PROJECTS'), href: '#projects' },
    { label: t('KONTAK', 'CONTACT'), href: '#contact' },
  ];

  // Link sosial media (link-nya diambil dari appConfig.ts & appConfigEn.ts)
  const socialLinks = [
    { label: 'WhatsApp', href: config.contact.whatsapp, hover: 'hover:bg-green-500' },
    { label: 'Instagram', href: config.contact.instagram, hover: 'hover:bg-pink-500' },
    { label: 'LinkedIn', href: config.contact.linkedin, hover: 'hover:bg-blue-600' },
    { label: 'YouTube', href: config.contact.youtube, hover: 'hover:bg-red-600' },
  ];

  return (
    <MotionConfig reducedMotion="user">
      <footer className="bg-dark text-surface-white py-16 px-6 relative overflow-x-clip">
        <style>{FX_CSS}</style>

        {/* ---------- Roket melintas ---------- */}
        <RocketFlyby />

        {/* ---------- Bintang berkelip ---------- */}
        <div aria-hidden="true" className="absolute inset-0 pointer-events-none">
          {Array.from({ length: 28 }, (_, i) => (
            <span
              key={i}
              className="fx-star absolute h-1 w-1 rounded-full bg-surface-white"
              style={{ left: `${(i * 37 + 11) % 100}%`, top: `${(i * 53 + 23) % 100}%`, animationDelay: `${(i % 7) * 0.45}s` }}
            />
          ))}
        </div>

        <motion.div
          variants={stagger}
          initial="hidden"
          whileInView="show"
          viewport={{ once: true, amount: 0.3 }}
          className="max-w-7xl mx-auto relative z-10 flex flex-col md:flex-row justify-between items-start md:items-center"
        >
          {/* ---------- Kiri: nama & peran ---------- */}
          <motion.div initial="rest" whileHover="hover" className="mb-8 md:mb-0">
            <motion.div variants={rise} className="flex flex-col mb-4">
              <span className="font-black text-3xl md:text-4xl leading-tight tracking-tight text-surface-white flex flex-wrap gap-x-3">
                {config.personal.name.split(' ').map((word, i) => <WaveText key={i} text={word} />)}
              </span>
              <span className="text-sm font-bold tracking-widest text-accent">{config.personal.role}</span>
            </motion.div>
          </motion.div>

          {/* ---------- Kanan: menu & sosial media ---------- */}
          <div className="flex flex-col space-y-4 md:items-end">
            {/* Menu cepat dengan garis bawah memanjang */}
            <div className="flex flex-wrap gap-x-6 gap-y-3 text-sm font-bold tracking-wider mb-4">
              {footerLinks.map((item) => (
                <motion.a
                  key={item.href}
                  variants={rise}
                  href={item.href}
                  className="relative py-1 hover:text-accent transition-colors after:absolute after:left-0 after:bottom-0 after:h-0.5 after:w-full after:origin-left after:scale-x-0 after:bg-accent after:transition-transform after:duration-300 hover:after:scale-x-100"
                >
                  {item.label}
                </motion.a>
              ))}
            </div>

            {/* Sosial media */}
            <div className="flex flex-wrap gap-3 md:justify-end">
              {socialLinks.map((item) => (
                <motion.a
                  key={item.label}
                  variants={rise}
                  whileHover={{ y: -6, rotate: -3, scale: 1.06 }}
                  whileTap={{ scale: 0.92 }}
                  href={item.href}
                  target="_blank"
                  rel="noreferrer"
                  className={`px-4 py-2 rounded-full border border-surface-white/20 text-sm font-bold text-muted hover:text-white hover:border-transparent transition-colors ${item.hover}`}
                >
                  {item.label}
                </motion.a>
              ))}
            </div>
          </div>
        </motion.div>

        {/* ---------- Baris hak cipta ---------- */}
        <div className="max-w-7xl mx-auto relative z-10 mt-16 pt-8 border-t border-surface-white/10 text-muted text-xs flex flex-row gap-3 justify-between items-center">
          <p>
            &copy; {new Date().getFullYear()} {config.personal.name}.{' '}
            {t('Seluruh hak cipta dilindungi.', 'All rights reserved.')}
          </p>
          <motion.button
            onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
            aria-label={t('Kembali ke atas', 'Back to top')}
            animate={{ y: [0, -7, 0] }}
            transition={{ duration: 1.8, repeat: Infinity, ease: 'easeInOut' }}
            whileHover={{ scale: 1.15 }}
            className="shrink-0 p-3 rounded-full bg-accent text-dark shadow-lg"
          >
            <ArrowUp size={18} />
          </motion.button>
        </div>
      </footer>
    </MotionConfig>
  );
}