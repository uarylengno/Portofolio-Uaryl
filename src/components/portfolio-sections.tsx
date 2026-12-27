// ============================================================
// IMPORT
// ============================================================
import { useEffect, useRef, useState } from 'react';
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
const LABEL_CLASS = 'text-sm font-bold tracking-wider text-muted uppercase';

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
    <motion.div variants={CARD} className="flex" style={{ transformPerspective: 1000 }}>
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

// Ledakan konfeti untuk sertifikat juara
function Confetti() {
  const colors = ['#c6ff00', '#38bdf8', '#f472b6', '#fbbf24', '#ffffff'];

  return (
    <div aria-hidden="true" className="pointer-events-none absolute left-1/2 top-1/2 z-20">
      {Array.from({ length: 40 }, (_, i) => {
        const angle = (i / 40) * Math.PI * 2;
        const distance = 180 + (i % 5) * 55;
        return (
          <motion.span
            key={i}
            className="absolute h-3 w-2 rounded-sm"
            style={{ backgroundColor: colors[i % colors.length] }}
            initial={{ x: 0, y: 0, opacity: 1, rotate: 0 }}
            animate={{
              x: Math.cos(angle) * distance,
              y: [0, Math.sin(angle) * distance, Math.sin(angle) * distance + 160],
              opacity: [1, 1, 0],
              rotate: 360 + i * 30,
            }}
            transition={{ duration: 1.6, ease: 'easeOut', delay: 0.25 }}
          />
        );
      })}
    </div>
  );
}

// Popup detail sertifikat (muncul saat kartu sertifikat diklik)
function CertificateModal({
  cert,
  onClose,
}: {
  cert: Certificate | null;
  onClose: () => void;
}) {
  const reduceMotion = useReducedMotion();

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
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={onClose}
          className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-black/80 backdrop-blur-md cursor-pointer overflow-hidden"
        >
          {!reduceMotion && cert.rank && <Confetti />}

          {/* Kotak popup: klik di dalam tidak menutup */}
          <motion.div
            role="dialog"
            aria-modal="true"
            aria-label={cert.title}
            initial={{ opacity: 0, rotateY: -100, scale: 0.6 }}
            animate={{ opacity: 1, rotateY: 0, scale: 1 }}
            exit={{ opacity: 0, rotateY: 70, scale: 0.7 }}
            transition={{ type: 'spring', stiffness: 110, damping: 16 }}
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
            {cert.image ? (
              <div className="h-[38svh] sm:h-[55vh] min-h-0 bg-gray-100 flex items-center justify-center">
                <motion.img
                  initial={{ scale: 1.25, filter: 'blur(14px)' }}
                  animate={{ scale: 1, filter: 'blur(0px)' }}
                  transition={{ duration: 0.7, delay: 0.2 }}
                  src={cert.image}
                  alt={cert.title}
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
              transition={{ delay: 0.35 }}
              className="p-4 sm:p-6 md:p-8 shrink-0 bg-white border-t border-gray-100 text-left"
            >
              {/* Badge peringkat (hanya tampil jika ada) */}
              {cert.rank && (
                <div className="inline-block bg-accent/20 text-dark px-3 py-1 rounded-full text-sm font-bold mb-3">
                  {cert.rank}
                </div>
              )}
              <h3 className="break-words text-xl sm:text-2xl md:text-3xl font-black text-dark tracking-tight mb-2">
                {cert.competition || cert.title}
              </h3>
              <p className="text-muted font-medium text-lg">
                {cert.competition ? cert.title : cert.issuer}
              </p>
            </motion.div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

export function Certificates() {
  const { language, t } = useLanguage();
  const config = language === 'id' ? APP_CONFIG : APP_CONFIG_EN;
  const certs: Certificate[] = config.certificates;
  const certificateCategories: { id: CertificateCategory; label: string }[] = [
    { id: 'achievement', label: t('Sertifikat Prestasi', 'Achievement Certificates') },
    { id: 'non-achievement', label: t('Sertifikat Partisipasi', 'Participation Certificates') },
    { id: 'committee', label: t('Sertifikat Kepanitiaan', 'Committee Certificates') },
  ];

  // Sertifikat yang sedang dibuka di popup (null = popup tertutup)
  const [selectedCert, setSelectedCert] = useState<Certificate | null>(null);
  const [activeCategory, setActiveCategory] = useState<CertificateCategory>('achievement');

  const activeCertificates = certs.filter((cert) => getCategory(cert) === activeCategory);

  return (
    <MotionConfig reducedMotion="user">
      <section id="awards" className="relative py-20 md:py-32 px-6 bg-dark text-surface-white overflow-hidden">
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
          <div className="mb-16 max-w-3xl">
            <motion.h2
              aria-label="CERTIFICATES"
              variants={TITLE}
              initial="hidden"
              whileInView="show"
              viewport={{ once: true }}
              className="font-black text-3xl sm:text-4xl md:text-5xl lg:text-7xl tracking-tighter leading-none mb-6 flex overflow-hidden pb-2"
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
              className="text-surface-white/60 text-lg font-medium max-w-xl"
            >
              {t(
                'Bukti dedikasi dan pengembangan diri berkelanjutan di bidang teknologi dan desain. Klik sertifikat untuk melihat detail.',
                'Proof of dedication and continuous self-development in technology and design. Click on a certificate to view details.'
              )}
            </motion.p>
          </div>

          {/* ---------- Pilihan kategori sertifikat ---------- */}
          <div
            className="flex flex-wrap gap-3 mb-8"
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
                  className={`relative rounded-full bg-surface-white/10 px-5 py-2.5 text-sm font-bold transition-colors ${
                    isActive ? 'text-dark' : 'text-surface-white/80 hover:bg-surface-white/20'
                  }`}
                >
                  {isActive && (
                    <motion.span
                      layoutId="certificate-tab"
                      transition={{ type: 'spring', stiffness: 350, damping: 28 }}
                      className="absolute inset-0 rounded-full bg-accent"
                    />
                  )}
                  <span className="relative">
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
                className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6"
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
                className="text-surface-white/50 text-sm"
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
  { src: '/assets/images/dapurkuliner.webp', position: '50% 44%' },
  { src: '/assets/images/ndut1.webp', position: '50% 48%' },
  { src: '/assets/images/ndut2.webp', position: '50% 52%' },
  { src: '/assets/images/tempe.webp', position: '50% 48%' },
  { src: '/assets/images/lotusposter.webp', position: '50% 68%' },
  { src: '/assets/images/lotusposter.webp', position: '50% 48%' },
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

const PIN_OFFSET = 16; // jarak paku dari tepi atas kartu

// Tiga kartu baris atas (sama persis untuk 5 maupun 6 layanan)
const TOP_SPOTS: PinSpot[] = [
  { x: 133, y: 72, rotate: -10, anchor: 0.56 },
  { x: 367, y: 130, rotate: -7, anchor: 0.5 },
  { x: 633, y: 110, rotate: 9, anchor: 0.66 },
];
const TOP_ROPES = [
  'M133 72 C 205 15, 310 45, 367 130',
  'M367 130 C 425 25, 560 30, 633 110',
];

// Desktop, 5 layanan (persis seperti gambar referensi)
const DESKTOP_FIVE: Board = {
  width: 700,
  height: 630,
  cardWidth: 182,
  cardHeight: 240,
  spots: [
    ...TOP_SPOTS,
    { x: 164, y: 360, rotate: -10, anchor: 0.38 }, // kiri bawah
    { x: 549, y: 382, rotate: 8, anchor: 0.68 }, // kanan bawah
  ],
  ropes: [
    ...TOP_ROPES,
    'M633 110 C 530 175, 435 305, 549 382',
    'M549 382 C 440 315, 280 318, 164 360',
  ],
};

// Desktop, 6 layanan
const DESKTOP_SIX: Board = {
  ...DESKTOP_FIVE,
  spots: [
    ...TOP_SPOTS,
    { x: 128, y: 362, rotate: -9, anchor: 0.45 },
    { x: 362, y: 388, rotate: 4, anchor: 0.5 },
    { x: 595, y: 372, rotate: 8, anchor: 0.62 },
  ],
  ropes: [
    ...TOP_ROPES,
    'M633 110 C 530 180, 500 310, 595 372',
    'M595 372 C 530 310, 430 320, 362 388',
    'M362 388 C 300 315, 200 305, 128 362',
  ],
};

// HP: kartu disusun zig-zag ke bawah, tali melengkung di sisi yang kosong
function makeMobileBoard(count: number): Board {
  const spots: PinSpot[] = Array.from({ length: count }, (_, i) => ({
    x: i % 2 === 0 ? 135 : 265,
    y: 36 + i * 305,
    rotate: i % 2 === 0 ? -5 : 5,
    anchor: 0.5,
  }));

  const ropes = spots.slice(1).map((to, i) => {
    const from = spots[i];
    const side = from.x < to.x ? 390 : 10;
    return `M${from.x} ${from.y} C ${side} ${from.y + 10}, ${side} ${to.y - 90}, ${to.x} ${to.y}`;
  });

  return {
    width: 400,
    height: count * 305 + 20,
    cardWidth: 230,
    cardHeight: 282,
    spots,
    ropes,
  };
}

type ServiceItem = { title: string; description: string };

// Paku biru
function PushPin() {
  return (
    <svg viewBox="0 0 40 48" className="h-full w-full overflow-visible drop-shadow-md">
      {/* jarum */}
      <path d="M22 28 L13 45" stroke="#94a3b8" strokeWidth="2.5" strokeLinecap="round" />
      <g transform="rotate(30 22 18)">
        <ellipse cx="22" cy="28" rx="13" ry="5" fill="#0a45c4" />
        <path d="M16 12 H28 L30 27 H14 Z" fill="#1d6bff" />
        <ellipse cx="22" cy="11" rx="11" ry="6" fill="#4c93ff" />
        <ellipse cx="19" cy="9.5" rx="4" ry="2" fill="#ffffff" opacity="0.65" />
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
      style={{ aspectRatio: `${board.width} / ${board.height}`, containerType: 'inline-size' }}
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
            className="group absolute outline-none"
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
              animate={isVisible && !reduceMotion ? { rotate: [0, 1.6, 0, -1.6, 0] } : undefined}
              transition={{ duration: 5 + (i % 3), repeat: Infinity, ease: 'easeInOut', delay: 1.5 + i * 0.3 }}
              className="flex h-full w-full flex-col bg-[#0757f3] shadow-[0_18px_28px_-12px_rgba(15,23,42,0.5)] group-focus-visible:ring-4 group-focus-visible:ring-sky-300"
              style={{
                padding: fluid(9),
                borderRadius: fluid(18),
                transformOrigin: `${spot.anchor * 100}% ${(PIN_OFFSET / board.cardHeight) * 100}%`,
              }}
            >
              <div className="relative min-h-0 flex-1 overflow-hidden bg-white" style={{ borderRadius: fluid(11) }}>
                <img
                  src={art.src}
                  alt=""
                  loading="lazy"
                  decoding="async"
                  className="absolute inset-0 h-full w-full object-cover"
                  style={{ objectPosition: art.position }}
                />
                {/* Deskripsi muncul saat disorot / diketuk */}
                <div
                  className="absolute inset-0 flex items-center justify-center bg-[#0757f3]/95 text-center text-white opacity-0 transition-opacity duration-300 group-hover:opacity-100 group-focus:opacity-100"
                  style={{ padding: fluid(10) }}
                >
                  <p className="font-medium leading-snug" style={{ fontSize: fluid(board.width > 500 ? 11 : 14) }}>
                    {service.description}
                  </p>
                </div>
              </div>

              <h3
                className="flex items-center justify-center text-center font-black italic leading-tight tracking-tight text-white"
                style={{
                  fontSize: fluid(board.width > 500 ? 15 : 19),
                  height: fluid(board.width > 500 ? 48 : 56),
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
        className="pointer-events-none absolute inset-0 z-20 h-full w-full overflow-visible"
        fill="none"
      >
        {board.ropes.map((d, i) => (
          <g key={d}>
            {/* tali digambar dari paku ke paku */}
            <motion.path
              d={d}
              stroke="#111827"
              strokeWidth="2"
              strokeLinecap="round"
              initial={{ pathLength: 0, opacity: 0 }}
              animate={isVisible ? { pathLength: 1, opacity: 1 } : undefined}
              transition={{
                pathLength: { duration: 0.7, delay: 0.9 + i * 0.6, ease: 'easeInOut' },
                opacity: { duration: 0.01, delay: 0.9 + i * 0.6 },
              }}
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
        const size = board.width > 500 ? 40 : 46;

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
      className="relative isolate overflow-hidden bg-background px-5 py-20 text-dark sm:px-6 md:py-28"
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
      <div className="relative mx-auto max-w-5xl">
        <motion.h2
          initial={{ opacity: 0, y: 24 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.5 }}
          transition={{ duration: 0.65, ease: 'easeOut' }}
          id="services-heading"
          className="mb-8 text-center text-5xl font-black italic leading-none tracking-[-0.06em] text-dark sm:text-6xl md:mb-10 md:text-8xl"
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

// Latar bergerak: cahaya, lintasan putus-putus, dan pesawat kertas
function ContactBackground() {
  const reduceMotion = useReducedMotion();
  const flightPath = 'M -80 620 C 220 420, 380 760, 620 430 S 900 40, 1280 120';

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

      <svg viewBox="0 0 1200 800" preserveAspectRatio="xMidYMid slice" className="absolute inset-0 h-full w-full" fill="none">
        <motion.path
          d={flightPath}
          stroke="white"
          strokeOpacity="0.25"
          strokeWidth="2"
          strokeDasharray="8 12"
          animate={reduceMotion ? undefined : { strokeDashoffset: [0, -200] }}
          transition={{ duration: 8, repeat: Infinity, ease: 'linear' }}
        />
        {!reduceMotion && (
          <path d="M22 0 L-16 -15 L-7 0 L-16 15 Z" fill="white" opacity="0.85">
            <animateMotion path={flightPath} dur="9s" repeatCount="indefinite" rotate="auto" />
          </path>
        )}
      </svg>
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
        className="relative isolate overflow-hidden py-20 md:py-32 px-6 bg-primary text-surface-white"
      >
        <ContactBackground />

        <div className="max-w-7xl mx-auto grid grid-cols-1 lg:grid-cols-2 gap-16">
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