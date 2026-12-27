// ============================================================
// IMPORT
// ============================================================
import { useRef, useState } from 'react';
import {
  motion,
  MotionConfig,
  useInView,
  useMotionTemplate,
  useMotionValue,
  useReducedMotion,
  useScroll,
  useSpring,
  useTransform,
} from 'motion/react';
import { Code, PenTool, Server, Zap, Sparkles, GraduationCap } from 'lucide-react';

import { APP_CONFIG } from '../appConfig';
import { APP_CONFIG_EN } from '../appConfigEn';
import { useLanguage } from '../contexts/LanguageContext';

// ============================================================
// KOMPONEN KECIL: JUDUL SECTION
// Dipakai oleh section Experience dan Education
// ============================================================
function SectionTitle({ children, className }: { children: string; className: string }) {
  return (
    <div className="text-center mb-20">
      <motion.h2
        aria-label={children}
        initial="hidden"
        whileInView="show"
        viewport={{ once: true, amount: 0.6 }}
        transition={{ staggerChildren: 0.05 }}
        className={`font-black text-4xl md:text-5xl lg:text-7xl tracking-tighter leading-none ${className}`}
      >
        {/* Huruf berputar naik satu per satu */}
        {children.split('').map((letter, i) => (
          <motion.span
            key={i}
            aria-hidden="true"
            className="inline-block"
            variants={{
              hidden: { opacity: 0, y: 50, rotateX: -90 },
              show: { opacity: 1, y: 0, rotateX: 0, transition: { type: 'spring', stiffness: 220, damping: 14 } },
            }}
          >
            {letter}
          </motion.span>
        ))}
      </motion.h2>

      {/* Garis aksen yang melebar */}
      <motion.div
        aria-hidden="true"
        initial={{ scaleX: 0 }}
        whileInView={{ scaleX: 1 }}
        viewport={{ once: true }}
        transition={{ duration: 0.8, delay: 0.5, ease: [0.16, 1, 0.3, 1] }}
        className="mx-auto mt-5 h-1.5 w-28 rounded-full bg-accent"
      />
    </div>
  );
}

// ============================================================
// SECTION 1: SKILLS
// ============================================================
export function Skills() {
  const { language, t } = useLanguage();
  const config = language === 'id' ? APP_CONFIG : APP_CONFIG_EN;

  // Kategori keahlian. Data skill diambil dari appConfig
  const skillCategories = [
    { id: 'programming', title: 'PROGRAMMING', icon: <Code size={24} />, data: config.skills.programming },
    { id: 'design', title: 'DESIGN', icon: <PenTool size={24} />, data: config.skills.design },
    { id: 'it', title: 'IT & INFRA', icon: <Server size={24} />, data: config.skills.it },
    { id: 'other', title: 'OTHER SKILLS', icon: <Zap size={24} />, data: config.skills.other },
  ];

  return (
    <section id="skills" className="py-20 md:py-32 px-6 bg-dark text-surface-white">
      <div className="max-w-7xl mx-auto">
        {/* Judul & deskripsi section */}
        <div className="text-center mb-20">
          <h2 className="font-black text-4xl md:text-5xl lg:text-7xl tracking-tighter leading-none mb-6">
            SKILLS
          </h2>
          <p className="text-xl text-surface-white/60 font-medium max-w-2xl mx-auto">
            {t(
              'Bidang dan perangkat yang saya gunakan atau pelajari melalui proyek aplikasi, website, dan desain.',
              'Areas and tools I use or study through app, website, and design projects.'
            )}
          </p>
        </div>

        {/* Grid kartu kategori */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-8">
          {skillCategories.map((cat) => (
            <div
              key={cat.id}
              className="bg-surface-white/5 border border-surface-white/10 rounded-3xl p-8 hover:bg-surface-white/10 transition-colors"
            >
              {/* Ikon kategori */}
              <div className="w-14 h-14 bg-primary text-surface-white rounded-2xl flex items-center justify-center mb-8">
                {cat.icon}
              </div>

              {/* Nama kategori */}
              <h3 className="text-xl font-black tracking-tight mb-6">{cat.title}</h3>

              {/* Daftar skill (titik hijau dibuat lewat before:) */}
              <ul className="space-y-3">
                {cat.data.map((skill) => (
                  <li
                    key={skill}
                    className="font-medium text-surface-white/80 flex items-center before:content-[''] before:w-1.5 before:h-1.5 before:bg-accent before:rounded-full before:mr-3"
                  >
                    {skill}
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

// ============================================================
// SECTION 2: EXPERIENCE
// ============================================================

// Tema warna kartu pengalaman. Dipakai bergantian: kartu 1, 2, 3, lalu ulang dari awal
const EXPERIENCE_THEMES = [
  {
    // Kartu hijau
    bg: 'bg-accent',
    title: 'text-dark',
    company: 'text-primary',
    desc: 'text-dark/80',
    pill: 'bg-white/50 text-dark border-dark/10',
  },
  {
    // Kartu putih
    bg: 'bg-surface-white',
    title: 'text-dark',
    company: 'text-primary',
    desc: 'text-dark/70',
    pill: 'bg-gray-50 text-dark border-gray-200',
  },
  {
    // Kartu gelap
    bg: 'bg-dark',
    title: 'text-surface-white',
    company: 'text-accent',
    desc: 'text-surface-white/80',
    pill: 'bg-white/10 text-surface-white border-white/20',
  },
];

// Satu kartu pengalaman berbentuk folder
function ExperienceCard({
  exp,
  index,
}: {
  exp: { role: string; company: string; year: string; description: string };
  index: number;
}) {
  // Pilih tema sesuai urutan kartu
  const theme = EXPERIENCE_THEMES[index % EXPERIENCE_THEMES.length];
  const isLeft = index % 2 === 0;
  const reduceMotion = useReducedMotion();

  // Posisi mouse di dalam kartu, untuk efek 3D dan sorotan cahaya
  const pointerX = useMotionValue(0.5);
  const pointerY = useMotionValue(0.5);
  const rotateX = useSpring(useTransform(pointerY, [0, 1], [7, -7]), { stiffness: 160, damping: 18 });
  const rotateY = useSpring(useTransform(pointerX, [0, 1], [-7, 7]), { stiffness: 160, damping: 18 });
  const lightX = useTransform(pointerX, (v) => `${v * 100}%`);
  const lightY = useTransform(pointerY, (v) => `${v * 100}%`);
  const spotlight = useMotionTemplate`radial-gradient(260px circle at ${lightX} ${lightY}, rgba(255,255,255,0.35), transparent 70%)`;

  const handlePointerMove = (event: React.PointerEvent<HTMLDivElement>) => {
    if (reduceMotion || event.pointerType !== 'mouse') return;
    const box = event.currentTarget.getBoundingClientRect();
    pointerX.set((event.clientX - box.left) / box.width);
    pointerY.set((event.clientY - box.top) / box.height);
  };

  const resetPointer = () => {
    pointerX.set(0.5);
    pointerY.set(0.5);
  };

  return (
    // Kartu "bangkit" secara 3D saat masuk layar
    <motion.div
      initial={{ opacity: 0, y: 90, x: isLeft ? -60 : 60, rotate: isLeft ? -8 : 8, scale: 0.85 }}
      whileInView={{ opacity: 1, y: 0, x: 0, rotate: 0, scale: 1 }}
      viewport={{ once: true, amount: 0.2 }}
      transition={{ type: 'spring', stiffness: 80, damping: 13, delay: (index % 2) * 0.15 }}
      className="relative h-full"
    >
      <motion.div
        onPointerMove={handlePointerMove}
        onPointerLeave={resetPointer}
        whileHover="hover"
        variants={{ hover: { y: -10, transition: { duration: 0.3 } } }}
        style={{ rotateX, rotateY, transformPerspective: 900 }}
        className="relative h-full"
      >
        {/* Kertas yang mengintip keluar dari folder saat disorot */}
        <motion.div
          aria-hidden="true"
          variants={{ hover: { y: -26, rotate: isLeft ? -4 : 4 } }}
          transition={{ type: 'spring', stiffness: 260, damping: 16 }}
          className="absolute right-6 top-2 h-24 w-2/5 rounded-xl border border-gray-200 bg-white p-3 shadow-md"
        >
          <span className="mb-2 block h-1.5 w-3/4 rounded-full bg-gray-200" />
          <span className="block h-1.5 w-1/2 rounded-full bg-gray-200" />
        </motion.div>

        {/* Tab folder */}
        <motion.div
          aria-hidden="true"
          variants={{ hover: { scaleX: 1.15 } }}
          className={`absolute -top-4 left-0 h-10 w-32 origin-left rounded-t-xl ${theme.bg}`}
        />

        {/* Badan folder */}
        <div
          className={`relative z-10 flex h-full flex-col overflow-hidden rounded-3xl rounded-tl-none border border-white/10 p-8 shadow-lg ${theme.bg}`}
        >
          <motion.div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 opacity-0"
            variants={{ hover: { opacity: 1 } }}
            style={{ background: spotlight }}
          />

          {/* Nomor urut besar di latar */}
          <motion.span
            aria-hidden="true"
            variants={{ hover: { scale: 1.15, rotate: -8 } }}
            className={`pointer-events-none absolute -bottom-6 right-3 text-8xl font-black italic opacity-10 ${theme.title}`}
          >
            {String(index + 1).padStart(2, '0')}
          </motion.span>

          <div className="relative mb-4 flex flex-col gap-4 md:flex-row md:items-start md:justify-between">
            <div>
              <h4 className={`break-words text-xl font-black tracking-tight sm:text-2xl ${theme.title}`}>{exp.role}</h4>
              <p className={`mt-1 font-bold ${theme.company}`}>{exp.company}</p>
            </div>
            {/* Tahun muncul seperti dicap */}
            <motion.div
              initial={{ opacity: 0, scale: 2.4, rotate: -18 }}
              whileInView={{ opacity: 1, scale: 1, rotate: 0 }}
              viewport={{ once: true }}
              transition={{ type: 'spring', stiffness: 300, damping: 15, delay: 0.55 }}
              className={`${theme.pill} inline-block max-w-full self-start whitespace-nowrap rounded-full border px-3 py-1.5 text-xs font-bold shadow-sm sm:px-4 sm:text-sm`}
            >
              {exp.year}
            </motion.div>
          </div>

          <motion.p
            initial={{ opacity: 0, y: 18, filter: 'blur(8px)' }}
            whileInView={{ opacity: 1, y: 0, filter: 'blur(0px)' }}
            viewport={{ once: true }}
            transition={{ duration: 0.7, delay: 0.4 }}
            className={`relative mt-auto font-medium leading-relaxed ${theme.desc}`}
          >
            {exp.description}
          </motion.p>
        </div>
      </motion.div>
    </motion.div>
  );
}

// Teks raksasa yang bergeser mengikuti scroll
function ScrollingWords({ text }: { text: string }) {
  const ref = useRef<HTMLDivElement>(null);
  const reduceMotion = useReducedMotion();
  const { scrollYProgress } = useScroll({ target: ref, offset: ['start end', 'end start'] });
  const x = useTransform(scrollYProgress, [0, 1], ['0%', '-35%']);

  return (
    <div ref={ref} aria-hidden="true" className="pointer-events-none absolute inset-x-0 top-6 -z-10 overflow-hidden">
      <motion.p
        style={{ x: reduceMotion ? 0 : x }}
        className="w-max whitespace-nowrap text-8xl font-black italic tracking-tighter text-white/10 md:text-[10rem]"
      >
        {`${text} • `.repeat(5)}
      </motion.p>
    </div>
  );
}

export function Experience() {
  const { language } = useLanguage();
  const config = language === 'id' ? APP_CONFIG : APP_CONFIG_EN;

  return (
    <MotionConfig reducedMotion="user">
    <section id="experience" className="relative isolate overflow-hidden py-20 md:py-32 px-6 bg-primary">
      <motion.div
        aria-hidden="true"
        className="pointer-events-none absolute -left-32 top-1/4 h-80 w-80 rounded-full bg-accent/20 blur-3xl"
        animate={{ x: [0, 50, 0], y: [0, -28, 0], scale: [1, 1.2, 1] }}
        transition={{ duration: 14, repeat: Infinity, ease: 'easeInOut' }}
      />
      <motion.div
        aria-hidden="true"
        className="pointer-events-none absolute -right-32 bottom-0 h-96 w-96 rounded-full bg-white/10 blur-3xl"
        animate={{ x: [0, -42, 0], y: [0, 32, 0], scale: [1, 1.15, 1] }}
        transition={{ duration: 16, repeat: Infinity, ease: 'easeInOut' }}
      />
      <ScrollingWords text="EXPERIENCE" />
      <div className="relative mx-auto max-w-4xl">
        <SectionTitle className="text-surface-white">EXPERIENCE</SectionTitle>

        {/* Grid kartu pengalaman: 1 kolom di HP, 2 kolom di layar lebar */}
        <div className="grid grid-cols-1 gap-12 md:grid-cols-2 md:gap-x-8">
          {config.experience.map((exp, i) => (
            <ExperienceCard key={i} exp={exp} index={i} />
          ))}
        </div>
      </div>
    </section>
    </MotionConfig>
  );
}

// ============================================================
// ============================================================
// SECTION 3: EDUCATION
// ============================================================

// Logo sekolah dengan animasi hover interaktif
function SchoolLogo({ src, name, index }: { src?: string; name: string; index: number }) {
  const [failed, setFailed] = useState(false);
  const transparentLogo = src === '/assets/images/smk.webp' || src === '/assets/images/smp.webp';

  // Cadangan: kotak biru dengan huruf awal sekolah
  if (!src || failed) {
    return (
      <motion.div
        whileHover={{ scale: 1.1, rotate: index % 2 === 0 ? 3 : -3 }}
        transition={{ type: 'spring', stiffness: 380, damping: 16 }}
        className="w-16 h-16 md:w-20 md:h-20 rounded-2xl bg-primary text-surface-white font-black text-2xl md:text-3xl flex items-center justify-center shrink-0 shadow-sm"
      >
        {name.trim().charAt(0).toUpperCase()}
      </motion.div>
    );
  }

  return (
    <motion.div
      whileHover={{ scale: 1.1, rotate: index % 2 === 0 ? 3 : -3 }}
      transition={{ type: 'spring', stiffness: 380, damping: 16 }}
      className={`w-16 h-16 md:w-20 md:h-20 rounded-2xl flex items-center justify-center shrink-0 transition-all duration-300 relative overflow-hidden ${
        transparentLogo
          ? ''
          : 'bg-surface-white border border-gray-200/80 shadow-xs group-hover:border-primary/40 group-hover:shadow-md p-2.5'
      }`}
    >
      {!transparentLogo && (
        <div className="absolute inset-0 bg-gradient-to-tr from-white/0 via-white/40 to-white/0 opacity-0 group-hover:opacity-100 transition-opacity duration-500 pointer-events-none" />
      )}
      <img
        src={src}
        alt={`Logo ${name}`}
        onError={() => setFailed(true)}
        loading="lazy"
        className="max-w-full max-h-full object-contain relative z-10"
      />
    </motion.div>
  );
}

// Satu item pendidikan di timeline dengan animasi stagger & interaktif
function EducationItem({
  edu,
  index,
}: {
  edu: { school: string; major?: string; achievements?: string; year?: string; logo?: string };
  index: number;
}) {
  const isCurrent =
    index === 0 ||
    edu.year?.toLowerCase().includes('sekarang') ||
    edu.year?.toLowerCase().includes('present');

  // Titik "menyala" saat garis timeline sampai di item ini
  const dotRef = useRef<HTMLDivElement>(null);
  const reached = useInView(dotRef, { once: true, margin: '0px 0px -35% 0px' });

  return (
    <div className="relative flex items-start group">
      {/* Titik penanda di garis timeline */}
      <div ref={dotRef} className="absolute left-4 top-2 z-10 h-10 w-10 -translate-x-1/2 sm:left-5 md:left-8">
        {/* gelombang sekali saat titik menyala */}
        {reached && (
          <motion.span
            aria-hidden="true"
            initial={{ scale: 1, opacity: 0.7 }}
            animate={{ scale: 2.6, opacity: 0 }}
            transition={{ duration: 0.9, ease: 'easeOut' }}
            className="absolute inset-0 rounded-full border-2 border-primary"
          />
        )}
        <motion.div
          animate={reached ? { scale: [0.6, 1.3, 1], rotate: [0, 180, 360] } : { scale: 0.6 }}
          transition={{ duration: 0.7 }}
          className={`flex h-full w-full items-center justify-center rounded-full border-4 border-background shadow-md transition-colors duration-500 ${
            reached ? 'bg-primary text-surface-white' : 'bg-surface-white text-gray-300'
          }`}
        >
          {isCurrent ? <Sparkles size={16} /> : <span className="h-3 w-3 rounded-full bg-current" />}
        </motion.div>
      </div>

      {/* Kartu isi pendidikan dengan stagger reveal & hover elevation */}
      <div className="pl-12 sm:pl-14 md:pl-20 w-full">
        <motion.div
          initial={{ opacity: 0, x: 90, rotateY: -35, scale: 0.92 }}
          whileInView={{ opacity: 1, x: 0, rotateY: 0, scale: 1 }}
          viewport={{ once: true, amount: 0.2 }}
          transition={{ type: 'spring', stiffness: 80, damping: 15 }}
          whileHover={{ y: -6, scale: 1.012, transition: { duration: 0.25 } }}
          style={{ transformPerspective: 1000 }}
          className="bg-background p-4 sm:p-8 md:p-10 rounded-[1.5rem] sm:rounded-[2rem] border border-gray-100 flex flex-col md:flex-row justify-between md:items-center gap-5 sm:gap-6 shadow-xs hover:shadow-2xl hover:shadow-primary/10 hover:border-primary/30 transition-[box-shadow,border-color] duration-300 relative overflow-hidden"
        >
          {/* Efek glowing ambient di sudut kartu saat di-hover */}
          <div className="pointer-events-none absolute -right-20 -top-20 w-52 h-52 rounded-full bg-primary/5 blur-3xl group-hover:bg-primary/15 transition-all duration-500" />

          {/* Kilau yang menyapu kartu saat di-hover */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-y-0 -left-1/2 w-1/3 -skew-x-12 bg-gradient-to-r from-transparent via-primary/10 to-transparent transition-all duration-700 group-hover:left-[130%]"
          />

          {/* Kiri: logo + sekolah, jurusan, prestasi */}
          <div className="flex flex-col min-[400px]:flex-row items-start gap-4 sm:gap-5 min-w-0 relative z-10">
            <SchoolLogo src={edu.logo} name={edu.school} index={index} />

            <div className="min-w-0">
              <h4 className="font-black text-xl sm:text-2xl md:text-3xl text-dark tracking-tight mb-2 break-words group-hover:text-primary transition-colors duration-300">
                {edu.school}
              </h4>

              {/* Jurusan (hanya tampil jika ada) */}
              {edu.major && (
                <p className="text-lg sm:text-xl text-primary font-bold mb-4 break-words">
                  {edu.major}
                </p>
              )}

              {/* Prestasi / Organisasi dengan animasi hover halus */}
              {edu.achievements && (
                <motion.p
                  whileHover={{ scale: 1.02, x: 3 }}
                  className="text-muted font-medium bg-surface-white inline-flex items-center gap-2 max-w-full break-words px-3 sm:px-4 py-2 rounded-2xl sm:rounded-full border border-gray-200 text-xs sm:text-sm shadow-xs group-hover:border-primary/20 transition-all duration-300"
                >
                  <Sparkles size={13} className="text-primary shrink-0" />
                  <span>{edu.achievements}</span>
                </motion.p>
              )}
            </div>
          </div>

          {/* Kanan: tag tahun dengan animasi scale & status aktif */}
          <motion.div
            whileHover={{ scale: 1.08 }}
            className="md:text-right shrink-0 relative z-10"
          >
            <div
              className={`inline-flex items-center gap-2 px-5 py-2 rounded-full font-bold text-xs sm:text-sm tracking-wider shadow-sm transition-all duration-300 ${
                isCurrent
                  ? 'bg-dark text-surface-white group-hover:bg-primary'
                  : 'bg-dark text-surface-white group-hover:bg-primary/90'
              }`}
            >
              {isCurrent && (
                <span className="relative flex h-2 w-2">
                  <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75" />
                  <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500" />
                </span>
              )}
              <span>{edu.year || '-'}</span>
            </div>
          </motion.div>
        </motion.div>
      </div>
    </div>
  );
}

export function Education() {
  const { language } = useLanguage();
  const config = language === 'id' ? APP_CONFIG : APP_CONFIG_EN;

  // Garis timeline terisi mengikuti scroll
  const timelineRef = useRef<HTMLDivElement>(null);
  const { scrollYProgress } = useScroll({ target: timelineRef, offset: ['start 65%', 'end 65%'] });
  const progress = useSpring(scrollYProgress, { stiffness: 90, damping: 22 });
  const capTop = useTransform(progress, [0, 1], ['0%', '100%']);

  return (
    <MotionConfig reducedMotion="user">
    <section id="education" className="relative isolate overflow-hidden py-20 md:py-32 px-4 sm:px-6 bg-surface-white border-t border-gray-100">
      {/* Background ambient orbs beranimasi */}
      <motion.div
        aria-hidden="true"
        className="pointer-events-none absolute -left-28 top-16 h-80 w-80 rounded-full bg-primary/5 blur-3xl"
        animate={{ x: [0, 40, 0], y: [0, 30, 0], scale: [1, 1.15, 1] }}
        transition={{ duration: 15, repeat: Infinity, ease: 'easeInOut' }}
      />
      <motion.div
        aria-hidden="true"
        className="pointer-events-none absolute -right-28 bottom-12 h-96 w-96 rounded-full bg-accent/10 blur-3xl"
        animate={{ x: [0, -35, 0], y: [0, -25, 0], scale: [1, 1.1, 1] }}
        transition={{ duration: 17, repeat: Infinity, ease: 'easeInOut' }}
      />

      <div className="relative max-w-4xl mx-auto z-10">
        <SectionTitle className="text-dark">EDUCATION</SectionTitle>

        {/* Timeline dengan garis vertikal netral */}
        <div ref={timelineRef} className="space-y-8 relative">
          <div className="absolute left-4 sm:left-5 md:left-8 top-4 bottom-4 w-1 -translate-x-1/2 bg-gray-200/70 rounded-full" />

          {/* Garis berwarna yang mengisi sesuai scroll */}
          <motion.div
            aria-hidden="true"
            style={{ scaleY: progress }}
            className="absolute bottom-4 left-4 top-4 -ml-0.5 w-1 origin-top rounded-full bg-gradient-to-b from-primary to-accent sm:left-5 md:left-8"
          />

          {/* Topi wisuda yang berjalan di ujung garis */}
          <div aria-hidden="true" className="pointer-events-none absolute bottom-4 left-4 top-4 z-20 sm:left-5 md:left-8">
            <motion.div style={{ top: capTop }} className="absolute left-0">
              <div className="flex h-8 w-8 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full bg-dark text-accent shadow-lg">
                <GraduationCap size={17} />
              </div>
            </motion.div>
          </div>

          {config.education.map((edu, i) => (
            <EducationItem key={i} edu={edu} index={i} />
          ))}
        </div>
      </div>
    </section>
    </MotionConfig>
  );
}