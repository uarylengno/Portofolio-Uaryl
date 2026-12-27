// ============================================================
// IMPORT
// ============================================================
import { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence, MotionConfig, useScroll, useSpring } from 'motion/react';
import { Menu, X, Globe, UserCog, Moon, Sun, ArrowUp } from 'lucide-react';

import { APP_CONFIG } from '../appConfig';
import { APP_CONFIG_EN } from '../appConfigEn';
import { useLanguage } from '../contexts/LanguageContext';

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
.fx-wave { animation: fx-wave linear infinite; }
@keyframes fx-wave { to { transform: translateX(-50%); } }
.fx-star { animation: fx-star 3s ease-in-out infinite; }
@keyframes fx-star { 0%, 100% { opacity: .15; transform: scale(.6); } 50% { opacity: .9; transform: scale(1.2); } }
@media (prefers-reduced-motion: reduce) {
  .fx-shine::after, .fx-wave, .fx-star { animation: none; }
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

  // Garis progres scroll di bawah navbar
  const { scrollYProgress } = useScroll();
  const progress = useSpring(scrollYProgress, { stiffness: 120, damping: 25 });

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

        {/* Garis progres */}
        <motion.div
          aria-hidden="true"
          style={{ scaleX: progress }}
          className="absolute bottom-0 left-0 h-1 w-full origin-left bg-gradient-to-r from-primary via-accent to-primary"
        />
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
      <footer className="bg-dark text-surface-white pt-28 pb-16 px-6 relative overflow-hidden">
        <style>{FX_CSS}</style>

        {/* ---------- Ombak bergerak di tepi atas ---------- */}
        <div aria-hidden="true" className="absolute inset-x-0 top-0 h-16 text-accent pointer-events-none">
          {[
            { speed: 14, opacity: 0.12, top: 8 },
            { speed: 9, opacity: 0.2, top: 0 },
          ].map((wave) => (
            <svg
              key={wave.speed}
              className="fx-wave absolute left-0 h-16 w-[200%]"
              style={{ animationDuration: `${wave.speed}s`, opacity: wave.opacity, top: wave.top }}
              viewBox="0 0 2880 64"
              preserveAspectRatio="none"
              fill="currentColor"
            >
              <path d="M0 0H2880V28C2640 64 2400 64 2160 28S1680 -8 1440 28S960 64 720 28S240 -8 0 28Z" />
            </svg>
          ))}
        </div>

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