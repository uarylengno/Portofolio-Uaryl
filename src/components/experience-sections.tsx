// ============================================================
// IMPORT
// ============================================================
import { useEffect, useId, useLayoutEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  motion,
  AnimatePresence,
  MotionConfig,
  useInView,
  useMotionTemplate,
  useMotionValue,
  useReducedMotion,
  useScroll,
  useSpring,
  useTransform,
} from 'motion/react';
import { Code, PenTool, Server, Zap, Sparkles, GraduationCap, X, ChevronLeft, ChevronRight, BookOpen, Sprout, Users, Palette, Monitor, Wrench, Camera, Rocket, Compass, Star, type LucideIcon } from 'lucide-react';

import { APP_CONFIG } from '../appConfig';
import { APP_CONFIG_EN } from '../appConfigEn';
import { useLanguage } from '../contexts/LanguageContext';

// ============================================================
// KOMPONEN KECIL: JUDUL SECTION
// Dipakai oleh section Experience dan Education
// ============================================================
function SectionTitle({ children, className }: { children: string; className: string }) {
  return (
    <div className="mb-10 text-center md:mb-20">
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
    <section id="skills" className="py-14 md:py-32 px-5 md:px-6 bg-dark text-surface-white [overflow-wrap:anywhere]">
      <div className="max-w-7xl mx-auto">
        {/* Judul & deskripsi section */}
        <div className="mb-10 text-center md:mb-20">
          <h2 className="font-black text-4xl md:text-5xl lg:text-7xl tracking-tighter leading-none mb-6">
            SKILLS
          </h2>
          <p className="mx-auto max-w-2xl text-base font-medium text-surface-white/60 md:text-xl">
            {t(
              'Bidang dan perangkat yang saya gunakan atau pelajari melalui proyek aplikasi, website, dan desain.',
              'Areas and tools I use or study through app, website, and design projects.'
            )}
          </p>
        </div>

        {/* Grid kartu kategori */}
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 md:gap-8 lg:grid-cols-4">
          {skillCategories.map((cat, c) => (
            <motion.div
              key={cat.id}
              // kartu bangkit bergantian saat masuk layar, terangkat saat disorot
              initial={{ opacity: 0, y: 60, rotateX: -30 }}
              whileInView={{ opacity: 1, y: 0, rotateX: 0 }}
              viewport={{ once: true, amount: 0.2 }}
              transition={{ type: 'spring', stiffness: 110, damping: 15, delay: c * 0.12 }}
              whileHover={{ y: -8, transition: { duration: 0.25 } }}
              style={{ transformPerspective: 900 }}
              className="bg-surface-white/5 border border-surface-white/10 rounded-3xl p-5 md:p-8 hover:bg-surface-white/10 transition-colors"
            >
              {/* Ikon dan nama kategori: sebaris di HP, bertumpuk di layar lebar */}
              <div className="mb-4 flex items-center gap-3 md:mb-6 md:block">
                <motion.div
                  initial={{ scale: 0, rotate: -120 }}
                  whileInView={{ scale: 1, rotate: 0 }}
                  viewport={{ once: true }}
                  transition={{ type: 'spring', stiffness: 260, damping: 14, delay: 0.25 + c * 0.12 }}
                  className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-primary text-surface-white md:mb-8 md:h-14 md:w-14"
                >
                  {cat.icon}
                </motion.div>
                <h3 className="text-lg font-black tracking-tight md:text-xl">{cat.title}</h3>
              </div>

              {/* Daftar skill (titik hijau dibuat lewat before:) */}
              <ul className="flex flex-wrap gap-2 md:block md:space-y-3">
                {cat.data.map((skill, n) => (
                  <motion.li
                    key={skill}
                    initial={{ opacity: 0, x: -16 }}
                    whileInView={{ opacity: 1, x: 0 }}
                    viewport={{ once: true }}
                    transition={{ duration: 0.35, delay: 0.35 + c * 0.12 + n * 0.06 }}
                    className="flex items-center rounded-full bg-surface-white/10 px-3 py-1.5 text-sm font-medium text-surface-white/80 md:rounded-none md:bg-transparent md:p-0 md:text-base before:content-[''] before:w-1.5 before:h-1.5 before:bg-accent before:rounded-full before:mr-2 md:before:mr-3"
                  >
                    {skill}
                  </motion.li>
                ))}
              </ul>
            </motion.div>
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

// ---------- Detail pengalaman: berkas di dalam map ----------
const FOLDER_SOUND = true; // ubah ke false jika tidak ingin ada suara kertas

type ExperienceData = {
  role: string;
  company: string;
  year: string;
  description: string;
  tasks?: string[]; // opsional, bisa diisi di appConfig
  skills?: string[]; // opsional
  photos?: string[]; // opsional, contoh: ['/assets/images/kegiatan1.webp']
};

// Isi tambahan untuk popup. Dicocokkan otomatis dengan jabatan / tempat (lihat "match").
// Ubah sesuai kegiatanmu yang sebenarnya. Data "tasks/skills/photos" di appConfig lebih diutamakan.
const EXPERIENCE_DETAILS: { match: RegExp; tasks: Pair[]; skills: Pair[]; photos: string[] }[] = [
  {
    match: /hmj|kominfo|pdd|publikasi/i,
    tasks: [
      ['Publikasi kegiatan himpunan', 'Publicising association activities'],
      ['Dekorasi acara', 'Event decoration'],
      ['Dokumentasi kegiatan', 'Activity documentation'],
    ],
    skills: [['Desain grafis', 'Graphic design'], ['Kerja tim', 'Teamwork'], ['Dokumentasi', 'Documentation']],
    photos: [],
  },
  {
    match: /osis|student council/i,
    tasks: [
      ['Ikut berkontribusi dalam kegiatan sekolah', 'Contributing to school activities'],
      ['Bekerja sama dengan anggota lain', 'Working with other members'],
      ['Menjalankan tanggung jawab yang diberikan', 'Carrying out assigned duties'],
    ],
    skills: [['Kerja sama', 'Teamwork'], ['Tanggung jawab', 'Responsibility'], ['Komunikasi', 'Communication']],
    photos: [],
  },
];

// Suara kertas berdesir (kind 'paper') atau bunyi cap (kind 'stamp')
function playFolderSound(kind: 'paper' | 'stamp') {
  if (!FOLDER_SOUND || !window.AudioContext) return;
  const audio = new AudioContext();
  const length = kind === 'paper' ? 0.32 : 0.16;
  const buffer = audio.createBuffer(1, Math.round(audio.sampleRate * length), audio.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < data.length; i++) {
    const k = i / data.length;
    const envelope = kind === 'paper' ? Math.sin(Math.PI * k) * (1 - k) : Math.pow(1 - k, 4);
    data[i] = (Math.random() * 2 - 1) * envelope;
  }
  const source = audio.createBufferSource();
  const filter = audio.createBiquadFilter();
  const gain = audio.createGain();
  source.buffer = buffer;
  filter.type = kind === 'paper' ? 'bandpass' : 'lowpass';
  filter.frequency.value = kind === 'paper' ? 2600 : 320;
  gain.gain.value = kind === 'paper' ? 0.28 : 0.9;
  source.connect(filter);
  filter.connect(gain);
  gain.connect(audio.destination);
  source.onended = () => audio.close();
  source.start();
}

const FOLDER_PAPER = 'linear-gradient(#fffdf6, #f6f0df)';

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

function ExperienceModal({
  exp,
  index,
  origin,
  onClosed,
}: {
  exp: ExperienceData;
  index: number;
  origin: HTMLElement; // kartu yang diklik: map terbang dari sini dan kembali ke sini
  onClosed: () => void;
}) {
  const { t } = useLanguage();
  const reduceMotion = useReducedMotion();
  const theme = EXPERIENCE_THEMES[index % EXPERIENCE_THEMES.length];
  const detail = EXPERIENCE_DETAILS.find((d) => d.match.test(`${exp.role} ${exp.company}`));
  const tasks = exp.tasks ?? detail?.tasks.map((pair) => t(...pair)) ?? [];
  const skills = exp.skills ?? detail?.skills.map((pair) => t(...pair)) ?? [];
  const photos = exp.photos ?? detail?.photos ?? [];
  const number = String(index + 1).padStart(2, '0');

  const backdropRef = useRef<HTMLDivElement>(null);
  const folderRef = useRef<HTMLDivElement>(null);
  const flapRef = useRef<HTMLDivElement>(null);
  const sheetRef = useRef<HTMLDivElement>(null);
  const docRef = useRef<HTMLDivElement>(null);
  const dialogRef = useRef<HTMLDivElement>(null);
  const running = useRef<Animation[]>([]);
  const closing = useRef(false);
  const generation = useRef(0); // berubah tiap kali dipasang ulang, agar urutan lama berhenti

  // menjalankan satu gerakan dan menunggu sampai selesai
  const move = (element: HTMLElement | null, frames: Keyframe[], options: KeyframeAnimationOptions) => {
    if (!element) return Promise.resolve();
    const animation = element.animate(frames, { fill: 'both', ...options });
    running.current.push(animation);
    return animation.finished.then(
      () => undefined,
      () => undefined,
    );
  };

  // posisi map saat menempel di kartu asal
  const atCard = () => {
    const folder = folderRef.current!;
    const card = origin.getBoundingClientRect();
    const width = folder.offsetWidth;
    const height = folder.offsetHeight;
    const dx = card.left + card.width / 2 - window.innerWidth / 2;
    const dy = card.top + card.height / 2 - window.innerHeight / 2;
    return `translate(${dx}px, ${dy}px) scale(${card.width / width}, ${card.height / height})`;
  };

  // posisi lembar detail saat masih berupa kertas kecil yang keluar dari map
  const atSheet = () => {
    const doc = docRef.current!;
    const sheet = sheetRef.current!;
    const folder = folderRef.current!;
    const dy = -folder.offsetHeight * 0.62;
    return `translate(0px, ${dy}px) scale(${sheet.offsetWidth / doc.offsetWidth}, ${sheet.offsetHeight / doc.offsetHeight})`;
  };

  const revealContent = () => {
    const run = generation.current;
    const stale = () => generation.current !== run || closing.current;
    docRef.current?.querySelectorAll<HTMLElement>('[data-reveal]').forEach((element, i) => {
      move(element, [{ opacity: 0, transform: 'translateY(16px)' }, { opacity: 1, transform: 'none' }], {
        duration: 420,
        delay: 60 + i * 90,
        easing: 'cubic-bezier(0.2, 0.8, 0.2, 1)',
      });
    });
    const clip = docRef.current?.parentElement?.querySelector<HTMLElement>('[data-clip]') ?? null;
    move(clip, [{ opacity: 0, transform: 'translateY(-46px) rotate(-14deg)' }, { opacity: 1, transform: 'translateY(0) rotate(0deg)' }], {
      duration: 420,
      delay: 120,
      easing: 'cubic-bezier(0.3, 1.5, 0.5, 1)',
    });
    // cap menghantam kertas, lalu kertasnya sedikit tersentak
    const stamp = docRef.current?.querySelector<HTMLElement>('[data-stamp]') ?? null;
    move(
      stamp,
      [
        { opacity: 0, transform: 'scale(3.2) rotate(6deg)' },
        { opacity: 1, transform: 'scale(0.9) rotate(-13deg)', offset: 0.7 },
        { opacity: 0.92, transform: 'scale(1) rotate(-11deg)' },
      ],
      { duration: 380, delay: 520, easing: 'cubic-bezier(0.6, 0, 0.8, 0.4)' },
    ).then(() => {
      if (stale()) return;
      playFolderSound('stamp');
      move(dialogRef.current, [{ transform: 'translateY(0)' }, { transform: 'translateY(5px)' }, { transform: 'translateY(-2px)' }, { transform: 'translateY(0)' }], {
        duration: 220,
      });
    });
  };

  const open = async () => {
    const doc = docRef.current;
    if (!doc) return;
    const run = generation.current;
    const stale = () => generation.current !== run || closing.current;
    if (reduceMotion) {
      folderRef.current!.style.display = 'none';
      return;
    }
    origin.style.visibility = 'hidden';
    move(backdropRef.current, [{ opacity: 0 }, { opacity: 1 }], { duration: 400 });
    move(doc.parentElement, [{ opacity: 0 }, { opacity: 0 }], { duration: 1 });
    // 1. map terangkat dari halaman dan terbang ke tengah
    await move(
      folderRef.current,
      [
        { transform: atCard() },
        { transform: 'translate(0px, -26px) scale(1.06) rotate(-3deg) rotateX(6deg)', offset: 0.7 },
        { transform: 'translate(0px, 40px) scale(1) rotate(0deg) rotateX(12deg)' },
      ],
      { duration: 620, easing: 'cubic-bezier(0.3, 0.6, 0.2, 1)' },
    );
    if (stale()) return;
    // 2. sampul map dibuka, sedikit memantul
    playFolderSound('paper');
    await move(
      flapRef.current,
      [
        { transform: 'translateZ(14px) rotateX(0deg)' },
        { transform: 'translateZ(14px) rotateX(-66deg)', offset: 0.75 },
        { transform: 'translateZ(14px) rotateX(-57deg)' },
      ],
      { duration: 440, easing: 'cubic-bezier(0.4, 0.1, 0.3, 1)' },
    );
    if (stale()) return;
    // 3. kertas ditarik keluar
    await move(
      sheetRef.current,
      [{ transform: 'translateZ(6px) translateY(0)' }, { transform: `translateZ(6px) translateY(${-folderRef.current!.offsetHeight * 0.62}px)` }],
      { duration: 400, easing: 'cubic-bezier(0.45, 0, 0.25, 1)' },
    );
    if (stale()) return;
    // 4. kertas maju ke depan dan membesar, map turun
    playFolderSound('paper');
    move(sheetRef.current, [{ opacity: 1 }, { opacity: 0 }], { duration: 90 });
    move(doc.parentElement, [{ opacity: 0 }, { opacity: 1 }], { duration: 120 });
    move(folderRef.current, [{ opacity: 1 }, { opacity: 0, transform: 'translate(0px, 60vh) scale(0.9) rotate(5deg) rotateX(12deg)' }], {
      duration: 560,
      delay: 80,
      easing: 'cubic-bezier(0.5, 0, 0.75, 0.4)',
    });
    revealContent();
    await move(doc, [{ transform: atSheet() }, { transform: 'translate(0px, -12px) scale(1.015) rotate(0.6deg)', offset: 0.8 }, { transform: 'none' }], {
      duration: 560,
      easing: 'cubic-bezier(0.3, 0.7, 0.2, 1)',
    });
  };

  const close = async () => {
    if (closing.current) return;
    closing.current = true;
    const run = generation.current;
    const stale = () => generation.current !== run;
    const doc = docRef.current;
    if (reduceMotion || !doc || !folderRef.current) {
      onClosed();
      return;
    }
    // hentikan gerakan pembuka yang mungkin belum selesai
    running.current.forEach((animation) => animation.cancel());
    running.current = [];
    const height = folderRef.current.offsetHeight;
    const opened = 'translateZ(14px) rotateX(-57deg)';
    const resting = 'translate(0px, 40px) scale(1) rotate(0deg) rotateX(12deg)';
    move(flapRef.current, [{ transform: opened }, { transform: opened }], { duration: 1 });
    move(sheetRef.current, [{ opacity: 0 }, { opacity: 0 }], { duration: 1 });
    const clip = doc.parentElement?.querySelector<HTMLElement>('[data-clip]') ?? null;
    move(clip, [{ opacity: 1, transform: 'none' }, { opacity: 0, transform: 'translateY(-46px) rotate(-14deg)' }], { duration: 180 });
    playFolderSound('paper');
    move(folderRef.current, [{ opacity: 0, transform: 'translate(0px, 60vh) rotateX(12deg)' }, { opacity: 1, transform: resting }], {
      duration: 380,
      easing: 'cubic-bezier(0.2, 0.8, 0.2, 1)',
    });
    // lembar detail mengecil kembali menjadi kertas
    await move(doc, [{ transform: 'none' }, { transform: atSheet() }], { duration: 400, easing: 'cubic-bezier(0.5, 0, 0.3, 1)' });
    if (stale()) return;
    move(doc.parentElement, [{ opacity: 1 }, { opacity: 0 }], { duration: 80 });
    await move(
      sheetRef.current,
      [
        { opacity: 1, transform: `translateZ(6px) translateY(${-height * 0.62}px)` },
        { opacity: 1, transform: 'translateZ(6px) translateY(0)' },
      ],
      { duration: 300, easing: 'cubic-bezier(0.5, 0, 0.3, 1)' },
    );
    if (stale()) return;
    await move(flapRef.current, [{ transform: opened }, { transform: 'translateZ(14px) rotateX(0deg)' }], {
      duration: 300,
      easing: 'cubic-bezier(0.6, 0, 0.7, 1)',
    });
    if (stale()) return;
    move(backdropRef.current, [{ opacity: 1 }, { opacity: 0 }], { duration: 480 });
    await move(folderRef.current, [{ transform: resting }, { transform: atCard() }], {
      duration: 500,
      easing: 'cubic-bezier(0.5, 0, 0.2, 1)',
    });
    if (!stale()) onClosed();
  };

  // kunci scroll, jalankan pembukaan, dan kembalikan semuanya saat ditutup
  useLayoutEffect(() => {
    generation.current += 1;
    closing.current = false;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    dialogRef.current?.focus({ preventScroll: true });
    open();

    return () => {
      generation.current += 1;
      running.current.forEach((animation) => animation.cancel());
      running.current = [];
      document.body.style.overflow = previousOverflow;
      origin.style.visibility = '';
      origin.focus({ preventScroll: true });
    };
  }, []);

  const trapRef = useRef<HTMLDivElement>(null);
  useFocusTrap(trapRef, true);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && close();
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  });

  const heading = 'mb-2 text-xs font-black uppercase tracking-[0.2em] text-[#8a7a56]';

  return createPortal(
    <div
      ref={trapRef}
      role="dialog"
      aria-modal="true"
      aria-label={exp.role}
      className="fixed inset-0 z-[100] flex items-center justify-center overflow-hidden px-4 pb-4 pt-16 [overflow-wrap:anywhere] md:p-6"
      style={{ perspective: 1400 }}
      onClick={close}
    >
      <div ref={backdropRef} className="absolute inset-0" style={{ background: 'radial-gradient(circle at center, rgba(20,26,66,0.95), rgba(3,4,12,0.985) 80%)' }} />

      <button
        type="button"
        onClick={(e) => {
          e.stopPropagation();
          close();
        }}
        aria-label={t('Tutup', 'Close')}
        className="absolute right-4 top-3 z-30 rounded-full bg-white/15 p-2.5 text-white transition-colors hover:bg-white/30 md:top-4"
      >
        <X size={22} />
      </button>

      {/* lembar detail */}
      <div ref={dialogRef} tabIndex={-1} className="relative z-20 w-full max-w-xl outline-none" onClick={(e) => e.stopPropagation()}>
        <div className="relative">
          <svg data-clip aria-hidden="true" viewBox="0 0 24 60" className="pointer-events-none absolute -top-5 left-7 z-10 h-16 w-7 drop-shadow-md" fill="none">
            <path d="M7 16 V44 a6 6 0 0 0 12 0 V12 a9 9 0 0 0 -18 0 V42" stroke="#9aa3b2" strokeWidth="2.6" strokeLinecap="round" />
          </svg>
          <div
            ref={docRef}
            className="relative max-h-[calc(100svh-90px)] overflow-y-auto overflow-x-hidden rounded-xl px-6 pb-6 pt-10 text-left text-[#2b2416] shadow-[0_30px_70px_-20px_rgba(0,0,0,0.8)] md:max-h-[calc(100svh-60px)] md:px-10"
            style={{ backgroundImage: FOLDER_PAPER }}
          >
            <p data-reveal className="mb-3 border-b-2 border-dashed border-[#d6c492] pb-3 text-[11px] font-black uppercase tracking-[0.25em] text-[#8a7a56]">
              {t('Berkas pengalaman', 'Experience file')} · No. {number}
            </p>
            <h3 data-reveal className="[overflow-wrap:anywhere] text-2xl font-black leading-tight tracking-tight md:text-3xl">{exp.role}</h3>
            <div className="mb-5 mt-1 flex flex-wrap items-center justify-between gap-x-4 gap-y-3">
              <p data-reveal className="font-bold text-primary">{exp.company}</p>
              <span
                data-stamp
                className="ml-auto inline-block rounded-lg border-[3px] border-double border-red-700 px-4 py-1.5 text-sm font-black uppercase tracking-widest text-red-700 mix-blend-multiply"
                style={{ transform: 'rotate(-11deg)' }}
              >
                {exp.year}
              </span>
            </div>

            <div data-reveal>
              <h4 className={heading}>{t('Ringkasan', 'Summary')}</h4>
              <p className="text-base font-medium leading-7">{exp.description}</p>
            </div>

            {tasks.length > 0 && (
              <div data-reveal className="mt-6">
                <h4 className={heading}>{t('Yang aku kerjakan', 'What I do')}</h4>
                <ul className="space-y-2">
                  {tasks.map((task) => (
                    <li key={task} className="flex items-start gap-3 border-b border-[#e7dab5] pb-2 font-medium">
                      <svg aria-hidden="true" viewBox="0 0 16 16" className="mt-1 h-4 w-4 shrink-0" fill="none">
                        <rect x="1" y="1" width="14" height="14" rx="3" stroke="#b79b5a" strokeWidth="1.5" />
                        <path d="M4 8.5 7 11.5 12.5 4.5" stroke="#1e2a6b" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
                      </svg>
                      <span>{task}</span>
                    </li>
                  ))}
                </ul>
              </div>
            )}

            {skills.length > 0 && (
              <div data-reveal className="mt-6">
                <h4 className={heading}>{t('Kemampuan terasah', 'Skills sharpened')}</h4>
                <div className="flex flex-wrap gap-2">
                  {skills.map((skill) => (
                    <span key={skill} className="rounded-full border border-[#b79b5a] px-3 py-1 text-xs font-bold text-[#6b5520]">
                      {skill}
                    </span>
                  ))}
                </div>
              </div>
            )}

            {photos.length > 0 && (
              <div data-reveal className="mt-7 grid grid-cols-2 gap-4">
                {photos.map((photo, i) => (
                  <div key={photo} className={`bg-white p-1.5 pb-5 shadow-lg ${i % 2 ? 'rotate-2' : '-rotate-2'}`}>
                    <img src={photo} alt={`${exp.role} ${i + 1}`} className="aspect-[4/3] w-full object-cover" />
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* map yang terbang, terbuka, dan mengeluarkan kertas */}
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 z-10 flex items-center justify-center" style={{ perspective: 1400 }}>
        <div ref={folderRef} className="relative h-[200px] w-[290px] shrink-0 sm:h-[230px] sm:w-[340px]" style={{ transformStyle: 'preserve-3d' }}>
          {/* sisi belakang map beserta tabnya */}
          <div className="absolute inset-0" style={{ filter: 'brightness(0.72)' }}>
            <div className={`absolute -top-5 left-0 h-9 w-32 rounded-t-xl ${theme.bg}`} />
            <div className={`absolute inset-0 rounded-2xl rounded-tl-none ring-1 ring-white/30 ${theme.bg}`} />
          </div>
          {/* kertas lain yang ikut mengintip */}
          {[-3, 2.5].map((tilt) => (
            <div
              key={tilt}
              className="absolute inset-x-6 bottom-2 top-2 rounded-lg shadow"
              style={{ backgroundImage: FOLDER_PAPER, transform: `translateZ(3px) rotate(${tilt}deg)` }}
            />
          ))}
          {/* kertas utama */}
          <div
            ref={sheetRef}
            className="absolute inset-x-5 bottom-2 top-3 rounded-lg p-4 shadow-lg"
            style={{ backgroundImage: FOLDER_PAPER, transform: 'translateZ(6px)' }}
          >
            <span className="mb-3 block h-3 w-2/3 rounded bg-[#1e2a6b]/70" />
            {[100, 92, 96, 70].map((width) => (
              <span key={width} className="mb-2 block h-1.5 rounded bg-[#d6c492]" style={{ width: `${width}%` }} />
            ))}
          </div>
          {/* sampul depan map, berengsel di bawah */}
          <div ref={flapRef} className="absolute inset-x-0 bottom-0 top-8" style={{ transformOrigin: 'center bottom', transform: 'translateZ(14px)' }}>
            <div className={`flex h-full w-full flex-col justify-end overflow-hidden rounded-2xl p-5 shadow-[0_-6px_18px_rgba(0,0,0,0.25)] ring-1 ring-white/25 ${theme.bg}`}>
              <span className={`absolute right-4 top-2 text-5xl font-black italic opacity-15 ${theme.title}`}>{number}</span>
              <span className={`line-clamp-2 text-lg font-black leading-tight ${theme.title}`}>{exp.role}</span>
              <span className={`mt-1 truncate text-sm font-bold ${theme.company}`}>{exp.company}</span>
            </div>
          </div>
        </div>
      </div>
    </div>,
    document.body,
  );
}

// Satu kartu pengalaman berbentuk folder
function ExperienceCard({
  exp,
  index,
  onOpen,
  className = '',
}: {
  className?: string;
  exp: ExperienceData;
  index: number;
  onOpen: (card: HTMLElement) => void;
}) {
  const { t } = useLanguage();
  const cardRef = useRef<HTMLDivElement>(null);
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
      className={`relative h-full ${className}`}
    >
      <div
        ref={cardRef}
        role="button"
        tabIndex={0}
        aria-haspopup="dialog"
        aria-label={`${exp.role}, ${exp.company}`}
        onClick={() => {
          resetPointer();
          onOpen(cardRef.current!);
        }}
        onKeyDown={(e: React.KeyboardEvent) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            onOpen(cardRef.current!);
          }
        }}
        className="h-full cursor-pointer rounded-3xl outline-none focus-visible:ring-4 focus-visible:ring-accent/60"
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
          className={`relative z-10 flex h-full flex-col overflow-hidden rounded-3xl rounded-tl-none border border-white/10 p-6 shadow-lg md:p-8 ${theme.bg}`}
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
            className={`pointer-events-none absolute right-4 top-3 text-5xl font-black italic opacity-10 md:text-6xl ${theme.title}`}
          >
            {String(index + 1).padStart(2, '0')}
          </motion.span>

          <div className="relative mb-4 flex flex-col gap-4">
            <div className="pr-14 md:pr-16">
              <h4 className={`[overflow-wrap:anywhere] text-xl font-black tracking-tight sm:text-2xl ${theme.title}`}>{exp.role}</h4>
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

          {/* petunjuk bahwa map bisa dibuka */}
          <span className={`relative mt-5 flex w-fit items-center gap-1.5 text-xs font-black uppercase tracking-wider ${theme.title}`}>
            <BookOpen size={15} />
            {t('Buka berkas', 'Open file')}
            <ChevronRight size={15} />
          </span>
        </div>
      </motion.div>
      </div>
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
    <div ref={ref} aria-hidden="true" className="pointer-events-none absolute inset-x-0 top-1 -z-10 overflow-hidden md:top-6">
      <motion.p
        style={{ x: reduceMotion ? 0 : x }}
        className="w-max whitespace-nowrap text-7xl font-black italic tracking-tighter text-white/10 md:text-[10rem]"
      >
        {`${text} • `.repeat(5)}
      </motion.p>
    </div>
  );
}

export function Experience() {
  const { language } = useLanguage();
  const config = language === 'id' ? APP_CONFIG : APP_CONFIG_EN;

  // berkas yang sedang dibuka (null = tidak ada)
  const [opened, setOpened] = useState<{ index: number; card: HTMLElement } | null>(null);

  return (
    <MotionConfig reducedMotion="user">
    <section id="experience" className="relative isolate overflow-hidden py-14 md:py-32 px-5 md:px-6 bg-primary [overflow-wrap:anywhere]">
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
        <div className="grid grid-cols-1 gap-9 md:grid-cols-2 md:gap-x-8 md:gap-y-12">
          {config.experience.map((exp, i) => (
            <ExperienceCard
              key={i}
              exp={exp}
              index={i}
              onOpen={(card) => setOpened({ index: i, card })}
              className={
                i === config.experience.length - 1 && i % 2 === 0 ? 'md:col-span-2 md:mx-auto md:w-[calc(50%-1rem)]' : ''
              }
            />
          ))}
        </div>
      </div>

      {opened && config.experience[opened.index] && (
        <ExperienceModal
          exp={config.experience[opened.index]}
          index={opened.index}
          origin={opened.card}
          onClosed={() => setOpened(null)}
        />
      )}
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
        className="w-14 h-14 md:w-20 md:h-20 rounded-2xl bg-primary text-surface-white font-black text-2xl md:text-3xl flex items-center justify-center shrink-0 shadow-sm"
      >
        {name.trim().charAt(0).toUpperCase()}
      </motion.div>
    );
  }

  return (
    <motion.div
      whileHover={{ scale: 1.1, rotate: index % 2 === 0 ? 3 : -3 }}
      transition={{ type: 'spring', stiffness: 380, damping: 16 }}
      className={`w-14 h-14 md:w-20 md:h-20 rounded-2xl flex items-center justify-center shrink-0 transition-all duration-300 relative overflow-hidden ${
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

// ============================================================
// CERITA SEKOLAH
// Cerita dicocokkan otomatis dengan nama sekolah di appConfig (lihat "match"),
// jadi urutan sekolahnya bebas. Setiap teks ditulis: ['Indonesia', 'English']
// ============================================================
type Pair = [string, string];

type SchoolStory = {
  match: RegExp;
  headline: Pair;
  chapters: { icon: LucideIcon; title: Pair; points: Pair[]; paragraphs: Pair[] }[]; // points = subjudul tiap paragraf
  highlights: Pair[]; // label singkat di halaman judul
  lesson: Pair;
  photos: string[]; // contoh: ['/assets/images/kenangan1.webp']
};

const SCHOOL_STORIES: SchoolStory[] = [
  // ==================== SMP ====================
  {
    match: /smp|menengah pertama|junior high/i,
    headline: ['Di Sinilah Semuanya Bermula', 'Where It All Began'],
    chapters: [
      {
        icon: Sprout,
        title: ['Awal perjalanan', 'The beginning'],
        points: [['Masa yang berkesan', 'A memorable time'], ['Lingkungan baru', 'New surroundings']],
        paragraphs: [
          [
            'Perjalanan pendidikanku dimulai di SMP Negeri 3 Tanjunganom. Masa SMP menjadi salah satu bagian yang cukup berkesan dalam hidupku.',
            'My educational journey began at SMP Negeri 3 Tanjunganom. Junior high became one of the more memorable parts of my life.',
          ],
          [
            'Di sinilah aku mulai mengenal lingkungan pertemanan yang lebih luas, belajar beradaptasi, dan mendapatkan berbagai pengalaman baru.',
            'This is where I met a wider circle of friends, learned to adapt, and gained all kinds of new experiences.',
          ],
        ],
      },
      {
        icon: Users,
        title: ['Mengenal organisasi lewat OSIS', 'Discovering OSIS'],
        points: [['Mulai berorganisasi', 'Joining in'], ['Yang aku pelajari', 'What I learned'], ['Arti kerja sama', 'What teamwork means']],
        paragraphs: [
          [
            'Tidak hanya mengikuti kegiatan belajar mengajar, aku juga mulai mengenal dunia organisasi melalui kegiatan OSIS (Organisasi Siswa Intra Sekolah).',
            'Beyond classes, I also started to discover organisations through OSIS, the student council.',
          ],
          [
            'Keikutsertaanku menjadi pengalaman berharga karena aku belajar bekerja sama dengan orang lain, menjalankan tanggung jawab, berkomunikasi, dan ikut berkontribusi dalam kegiatan sekolah.',
            'Taking part was valuable because I learned to work with others, carry responsibility, communicate, and contribute to school activities.',
          ],
          [
            'Melalui OSIS, aku mulai memahami bahwa sebuah kegiatan tidak bisa berjalan hanya dengan satu orang. Dibutuhkan kerja sama, kekompakan, ide, dan tanggung jawab dari setiap anggota.',
            'Through OSIS I came to understand that no event runs on one person alone. It takes teamwork, unity, ideas, and responsibility from every member.',
          ],
        ],
      },
      {
        icon: Palette,
        title: ['Percikan pertama kreativitas', 'The first creative spark'],
        points: [['Suka dunia visual', 'Drawn to visuals'], ['Menjadi hobi', 'Becoming a hobby']],
        paragraphs: [
          [
            'Masa SMP juga menjadi awal perjalanan kreativitas dan ketertarikanku terhadap dunia visual. Aku mulai menyukai hal-hal yang berhubungan dengan desain dan tampilan visual.',
            'Junior high was also where my creativity and interest in the visual world began. I started to love anything to do with design.',
          ],
          [
            'Ketertarikan tersebut perlahan berkembang menjadi salah satu hobi yang terus aku tekuni hingga sekarang.',
            'That interest slowly grew into a hobby I still pursue today.',
          ],
        ],
      },
      {
        icon: Compass,
        title: ['Belajar beradaptasi', 'Learning to adapt'],
        points: [['Wajah-wajah baru', 'New faces'], ['Mengenal diri', 'Knowing myself']],
        paragraphs: [
          [
            'Masuk ke lingkungan yang lebih luas berarti bertemu banyak orang dengan sifat dan cara berpikir yang berbeda. Pelan-pelan aku belajar menyesuaikan diri, mendengarkan, dan menghargai perbedaan itu.',
            'Entering a wider world meant meeting people with different characters and ways of thinking. Little by little I learned to adjust, listen, and respect those differences.',
          ],
          [
            'Dari pergaulan dan kegiatan sehari-hari, aku mulai mengenali apa yang aku sukai dan apa yang masih perlu aku pelajari. Proses itu sederhana, tetapi sangat berarti buatku.',
            'Through friendships and daily activities I began to see what I enjoyed and what I still had to learn. A simple process, but it meant a lot to me.',
          ],
        ],
      },
      {
        icon: Star,
        title: ['Bekal yang terbawa', 'What I carried forward'],
        points: [['Tanggung jawab', 'Responsibility'], ['Keberanian', 'Courage'], ['Untuk langkah berikutnya', 'For the next step']],
        paragraphs: [
          [
            'Pengalaman di OSIS membuatku paham bahwa tugas sekecil apa pun tetap penting. Ketika satu orang menjalankan bagiannya dengan sungguh-sungguh, seluruh tim ikut terbantu.',
            'OSIS showed me that even the smallest task matters. When one person does their part properly, the whole team benefits.',
          ],
          [
            'Berorganisasi juga melatihku untuk lebih berani berkomunikasi dan ikut ambil bagian, bukan hanya menjadi penonton.',
            'Being in an organisation also trained me to speak up and take part instead of only watching.',
          ],
          [
            'Kerja sama, tanggung jawab, dan ketertarikan pada desain yang tumbuh di masa SMP kemudian ikut aku bawa ke jenjang berikutnya.',
            'The teamwork, responsibility, and love of design that grew in junior high came with me into the next stage.',
          ],
        ],
      },
    ],
    highlights: [['OSIS', 'Student Council'], ['Belajar beradaptasi', 'Learning to adapt'], ['Mulai suka desain', 'Discovering design']],
    lesson: [
      'Hal besar tidak dikerjakan sendirian.',
      'Big things are never done alone.',
    ],
    photos: [],
  },
  // ==================== SMK ====================
  {
    match: /smk|vocational/i,
    headline: ['Saat Teknologi Bertemu Kreativitas', 'When Technology Met Creativity'],
    chapters: [
      {
        icon: Monitor,
        title: ['Memilih jurusan TKJ', 'Choosing network engineering'],
        points: [['Babak baru', 'A new step'], ['Keputusan penting', 'A key decision'], ['Yang dipelajari', 'What I studied']],
        paragraphs: [
          [
            'Setelah menyelesaikan SMP, aku melanjutkan perjalanan ke SMK Negeri 1 Gondang Nganjuk dengan mengambil jurusan Teknik Komputer dan Jaringan (TKJ).',
            'After junior high, I went on to SMK Negeri 1 Gondang Nganjuk, majoring in Computer and Network Engineering (TKJ).',
          ],
          [
            'Keputusan memilih jurusan TKJ menjadi salah satu langkah penting dalam hidupku. Di sini, aku mulai mengenal dunia teknologi informasi lebih dalam.',
            'Choosing TKJ was one of the most important steps of my life. Here I got to know information technology much more deeply.',
          ],
          [
            'Aku belajar mengenai komputer, jaringan, perangkat keras, perangkat lunak, serta berbagai hal yang berkaitan dengan perkembangan teknologi.',
            'I learned about computers, networks, hardware, software, and many things related to how technology develops.',
          ],
        ],
      },
      {
        icon: Wrench,
        title: ['Belajar lewat praktik', 'Learning by doing'],
        points: [['Teori dan praktik', 'Theory and practice'], ['Kendala', 'Obstacles'], ['Hikmahnya', 'The takeaway']],
        paragraphs: [
          [
            'Pengalaman belajar di SMK terasa berbeda dibandingkan ketika masih SMP. Aku tidak hanya mempelajari teori di kelas, tetapi juga mendapat kesempatan praktik secara langsung.',
            'Studying at vocational school felt different from junior high. Besides theory in class, I got to practise hands-on.',
          ],
          [
            'Terkadang aku harus menghadapi berbagai kesulitan, mulai dari konfigurasi jaringan yang tidak berjalan, kesalahan saat praktik, hingga permasalahan teknis lainnya.',
            'Sometimes I ran into difficulties: network configurations that would not work, mistakes during practice, and other technical problems.',
          ],
          [
            'Namun, pengalaman tersebut mengajarkanku untuk lebih teliti, sabar, dan tidak mudah menyerah ketika menghadapi masalah.',
            'Still, those experiences taught me to be careful, patient, and not to give up easily when facing a problem.',
          ],
        ],
      },
      {
        icon: PenTool,
        title: ['Desain grafis makin berkembang', 'Design keeps growing'],
        points: [['Berkarya visual', 'Making visuals'], ['Makna desain', 'What design means'], ['Dua dunia', 'Two worlds']],
        paragraphs: [
          [
            'Selain bidang teknologi, ketertarikanku terhadap desain grafis juga semakin berkembang. Aku senang membuat berbagai karya visual, mengeksplorasi kombinasi warna, dan mengatur tata letak.',
            'Alongside technology, my interest in graphic design grew too. I enjoyed creating visual work, exploring colour combinations, and arranging layouts.',
          ],
          [
            'Bagiku, desain bukan hanya tentang membuat sesuatu terlihat menarik, tetapi juga bagaimana sebuah karya mampu menyampaikan pesan dengan baik.',
            'To me, design is not only about making something look good, but about how well a work delivers its message.',
          ],
          [
            'Dari sinilah aku mulai memahami bahwa teknologi dan kreativitas merupakan dua bidang yang bisa berjalan beriringan.',
            'This is where I began to understand that technology and creativity can go hand in hand.',
          ],
        ],
      },
      {
        icon: Compass,
        title: ['Cara berpikir baru', 'A new way of thinking'],
        points: [['Mencari penyebab', 'Finding the cause'], ['Tidak asal mencoba', 'No random guessing'], ['Bangkit lagi', 'Trying again']],
        paragraphs: [
          [
            'Menghadapi masalah teknis mengajarkanku bahwa setiap error punya penyebab. Tugasku bukan panik, melainkan memeriksa langkah demi langkah sampai menemukannya.',
            'Technical problems taught me that every error has a cause. My job is not to panic, but to check step by step until I find it.',
          ],
          [
            'Praktik membuatku terbiasa lebih teliti. Satu pengaturan yang terlewat saja bisa membuat semuanya tidak berjalan seperti seharusnya.',
            'Practice made me more careful. A single missed setting can stop everything from working as it should.',
          ],
          [
            'Ketika hasilnya belum sesuai, aku belajar untuk sabar, mencoba lagi, dan tidak mudah menyerah. Saat akhirnya berhasil, rasa puasnya sepadan dengan usahanya.',
            'When results fell short, I learned to be patient, try again, and not give up. When it finally worked, the satisfaction was worth the effort.',
          ],
        ],
      },
      {
        icon: Rocket,
        title: ['Bekal menuju kuliah', 'Ready for university'],
        points: [['Dua kemampuan', 'Two skills'], ['Fondasi', 'Foundation'], ['Langkah selanjutnya', 'Next step']],
        paragraphs: [
          [
            'Di masa SMK, dua hal tumbuh bersamaan dalam diriku: kemampuan teknis dari jurusan TKJ dan kepekaan visual dari desain grafis.',
            'At vocational school two things grew side by side in me: technical skill from TKJ and a visual eye from graphic design.',
          ],
          [
            'Pengetahuan tentang komputer dan jaringan menjadi fondasi yang membuatku ingin mendalami dunia teknologi informasi lebih jauh.',
            'Knowing computers and networks became the foundation that made me want to go deeper into information technology.',
          ],
          [
            'Aku menutup masa SMK dengan satu keyakinan: teknologi membantu sebuah ide bekerja, dan desain membantu ide itu tersampaikan.',
            'I finished vocational school with one belief: technology makes an idea work, and design helps it be understood.',
          ],
        ],
      },
    ],
    highlights: [['Jurusan TKJ', 'Network Engineering'], ['Praktik langsung', 'Hands-on practice'], ['Desain grafis', 'Graphic design']],
    lesson: [
      'Teknologi dan kreativitas bisa berjalan beriringan.',
      'Technology and creativity can go hand in hand.',
    ],
    photos: [],
  },
  // ==================== KULIAH ====================
  {
    match: /politeknik|polije|polytechnic|jember/i,
    headline: ['Babak Baru: Menjadi Mahasiswa', 'A New Chapter: University Life'],
    chapters: [
      {
        icon: GraduationCap,
        title: ['Menjadi mahasiswa', 'Becoming a university student'],
        points: [['Masuk Polije', 'Entering Polije'], ['Belajar mandiri', 'Growing independent']],
        paragraphs: [
          [
            'Setelah melewati perjalanan panjang di bangku sekolah, akhirnya aku mendapatkan kesempatan melanjutkan ke Politeknik Negeri Jember (Polije), D4 Teknik Informatika, PSDKU Nganjuk.',
            'After a long journey through school, I had the chance to continue to Politeknik Negeri Jember (Polije), Informatics Engineering (D4), Nganjuk campus.',
          ],
          [
            'Lingkungan perkuliahan mengajarkanku untuk lebih mandiri, mampu mengatur waktu, bertanggung jawab terhadap tugas, serta berinisiatif mengembangkan kemampuan diri.',
            'University life taught me to be independent, manage my time, be responsible for my work, and take the initiative to grow.',
          ],
        ],
      },
      {
        icon: Code,
        title: ['Ngoding dan proyek Lotus', 'Coding and the Lotus project'],
        points: [['Ilmu yang dipelajari', 'What I studied'], ['Proyek Lotus', 'The Lotus project'], ['Tantangan tim', 'Team challenges']],
        paragraphs: [
          [
            'Selama kuliah, aku mempelajari pemrograman, pengembangan aplikasi, pembuatan website, pengelolaan basis data, hingga berbagai teknologi yang digunakan dalam dunia industri.',
            'At university I studied programming, app development, web development, database management, and technologies used in industry.',
          ],
          [
            'Salah satu pengalaman berkesan adalah mengerjakan aplikasi dan website Lotus SMP Negeri 1 Loceret bersama teman-teman, menerapkan ilmu kuliah ke kebutuhan nyata.',
            'One memorable experience was building the Lotus app and website for SMP Negeri 1 Loceret with friends, applying our studies to a real need.',
          ],
          [
            'Tentu prosesnya tidak selalu mudah: pembagian tugas, komunikasi kelompok, penyelesaian fitur, hingga deadline. Dari situ aku belajar kerja sama tim, manajemen waktu, tanggung jawab, dan memecahkan masalah bersama.',
            'It was not always easy: splitting tasks, team communication, finishing features, and deadlines. That is where I learned teamwork, time management, responsibility, and solving problems together.',
          ],
        ],
      },
      {
        icon: Camera,
        title: ['HMJTI, Divisi PDD', 'The IT student association'],
        points: [['Bergabung', 'Joining'], ['Peranku', 'My role'], ['Lebih dari akademik', 'Beyond academics'], ['Pengalaman nyata', 'Real experience']],
        paragraphs: [
          [
            'Di bangku kuliah aku kembali tertarik berorganisasi, dan bergabung dengan Himpunan Mahasiswa Jurusan Teknologi Informasi (HMJTI) Politeknik Negeri Jember.',
            'At university I wanted to be in an organisation again, and joined the Information Technology Student Association (HMJTI).',
          ],
          [
            'Aku terlibat di Departemen Kominfo, khususnya Divisi PDD (Publikasi, Dekorasi, dan Dokumentasi), terutama dalam desain grafis, publikasi, dan dokumentasi.',
            'I served in the Communication and Information Department, in the Publication, Decoration, and Documentation Division, mostly on design, publicity, and documentation.',
          ],
          [
            'Aku belajar bahwa kemampuan akademik saja tidak cukup. Kita juga harus mampu berkomunikasi, bekerja sama, menghargai pendapat orang lain, mengelola waktu, dan menuntaskan tanggung jawab.',
            'I learned that academic skill alone is not enough. We also need to communicate, cooperate, respect other opinions, manage time, and follow through.',
          ],
          [
            'Berdiskusi, menyusun konsep, berkoordinasi, hingga menghadapi tantangan acara: banyak pengalaman yang tidak bisa didapat hanya dengan duduk di kelas. Aku juga mendapat teman dan relasi baru.',
            'Discussing, shaping concepts, coordinating, and handling event challenges: much of this cannot be learned just sitting in class. I also gained new friends and connections.',
          ],
        ],
      },
      {
        icon: Rocket,
        title: ['Aril Engno Creative', 'Aril Engno Creative'],
        points: [['Hobi utama', 'My passion'], ['Jenis karya', 'What I make'], ['Membangun brand', 'Building a brand'], ['Cerita di balik desain', 'Stories behind design']],
        paragraphs: [
          [
            'Selain teknologi dan organisasi, ada satu hal yang sangat aku sukai: desain grafis. Kreativitas adalah salah satu caraku mengekspresikan ide dan menyampaikan pesan.',
            'Besides technology and organisations, there is one thing I really love: graphic design. Creativity is one way I express ideas and deliver messages.',
          ],
          [
            'Aku senang membuat poster, infografis, materi publikasi, branding, serta desain media sosial. Ketertarikan itu berkembang menjadi kemampuan yang terus aku asah.',
            'I enjoy making posters, infographics, publicity material, branding, and social media designs. The interest grew into a skill I keep sharpening.',
          ],
          [
            'Aku membangun identitas kreatif lewat Aril Engno Creative, mengikuti kompetisi, dan mendapatkan sejumlah pencapaian yang memotivasiku untuk terus meningkatkan kualitas karya.',
            'I built my creative identity through Aril Engno Creative, entered competitions, and earned achievements that motivate me to keep improving.',
          ],
          [
            'Aku percaya setiap desain memiliki cerita. Dunia desain dan teknologi yang aku pelajari saling berhubungan erat, memberi ruang untuk terus berinovasi.',
            'I believe every design has a story. Design and the technology I study are closely linked, giving room to keep innovating.',
          ],
        ],
      },
      {
        icon: Compass,
        title: ['Belajar dari tantangan', 'Learning from challenges'],
        points: [['Dulu', 'Back then'], ['Berkembang', 'Growing'], ['Pelajaran', 'Lessons']],
        paragraphs: [
          [
            'Jika melihat kembali perjalanan dari SMP hingga menjadi mahasiswa, ada banyak perubahan dalam diriku. Dulu aku hanyalah siswa yang datang untuk belajar dan menyelesaikan tugas.',
            'Looking back from junior high to university, I have changed a lot. I used to be a student who simply came to study and finish assignments.',
          ],
          [
            'Seiring waktu, aku mulai berani mengambil tanggung jawab, mengikuti organisasi, mengembangkan kreativitas, dan mencoba berbagai hal baru.',
            'Over time I dared to take responsibility, join organisations, develop my creativity, and try new things.',
          ],
          [
            'Tidak semua berjalan sesuai harapan. Ada kalanya aku lelah dengan banyaknya tugas, kesulitan mengerjakan proyek, atau berbeda pendapat dalam organisasi. Namun setiap pengalaman punya pelajarannya.',
            'Not everything went as hoped. Sometimes I was tired from the workload, struggled with projects, or disagreed with others. Still, every experience has its lesson.',
          ],
        ],
      },
      {
        icon: Star,
        title: ['Harapan dan impian', 'Hopes and dreams'],
        points: [['Kemampuan', 'Skills'], ['Aril Engno Creative', 'Aril Engno Creative'], ['Arti kuliah', 'What university means'], ['Pribadi yang dituju', 'Who I want to be']],
        paragraphs: [
          [
            'Perjalananku masih panjang. Aku ingin terus mengembangkan kemampuan pemrograman, website, aplikasi, dan desain kreatif.',
            'My journey is still long. I want to keep developing in programming, websites, apps, and creative design.',
          ],
          [
            'Aku juga ingin mengembangkan Aril Engno Creative agar menjadi wadah kreatif yang lebih besar dan bermanfaat bagi banyak orang.',
            'I also want to grow Aril Engno Creative into a bigger creative space that benefits many people.',
          ],
          [
            'Bagiku, kuliah bukan sekadar mendapat gelar sarjana terapan, tetapi proses membangun karakter, memperluas wawasan, memperbanyak relasi, dan bersiap menghadapi dunia kerja serta kehidupan.',
            'To me, university is more than an applied degree. It is building character, widening horizons, making connections, and preparing for work and life.',
          ],
          [
            'Aku ingin menjadi pribadi yang kreatif, komunikatif, bertanggung jawab, dan mampu memberi kontribusi positif bagi lingkungan sekitar.',
            'I want to be creative, communicative, responsible, and able to contribute positively to those around me.',
          ],
        ],
      },
    ],
    highlights: [['Lotus SMPN 1 Loceret', 'Lotus project'], ['HMJTI Kominfo', 'HMJTI'], ['Aril Engno Creative', 'Aril Engno Creative']],
    lesson: [
      'Setiap orang punya proses dan waktunya masing-masing. Yang penting tetap mau belajar, berani mencoba, dan tidak berhenti berkembang.',
      'Everyone has their own process and timing. What matters is to keep learning, dare to try, and never stop growing.',
    ],
    photos: [],
  },
];

// Dipakai jika ada sekolah yang belum punya cerita
const EMPTY_STORY: SchoolStory = {
  match: /^$/,
  headline: ['Cerita segera hadir', 'Story coming soon'],
  chapters: [],
  highlights: [],
  lesson: ['', ''],
  photos: [],
};

type EducationData = { school: string; major?: string; achievements?: string; year?: string; logo?: string };

// ---------- Huruf buku (Google Fonts) ----------
const TITLE_FONT = "'Cinzel', 'Times New Roman', serif"; // judul
const BODY_FONT = "'Lora', Georgia, serif"; // isi cerita

function useBookFonts() {
  useEffect(() => {
    if (document.getElementById('book-fonts')) return;
    const link = document.createElement('link');
    link.id = 'book-fonts';
    link.rel = 'stylesheet';
    link.href =
      'https://fonts.googleapis.com/css2?family=Cinzel:wght@600;800&family=Lora:ital,wght@0,400;0,600;0,700;1,400&display=swap';
    document.head.appendChild(link);
  }, []);
}

// ---------- Tekstur buku (dibuat dengan SVG, tanpa file gambar) ----------
// butiran kertas/kulit digambar sekali ke canvas: jauh lebih ringan daripada filter SVG saat animasi
const grain = (frequency: number, opacity: number) => {
  const size = 180;
  const cells = Math.max(2, Math.round(size * Math.min(1, frequency)));
  const noise = document.createElement('canvas');
  noise.width = noise.height = cells;
  const source = noise.getContext('2d')!;
  const picture = source.createImageData(cells, cells);
  for (let i = 0; i < picture.data.length; i += 4) {
    const tone = 128 + (Math.random() - 0.5) * 190;
    picture.data[i] = picture.data[i + 1] = picture.data[i + 2] = tone;
    picture.data[i + 3] = Math.random() * opacity * 150;
  }
  source.putImageData(picture, 0, 0);
  const tile = document.createElement('canvas');
  tile.width = tile.height = size;
  tile.getContext('2d')!.drawImage(noise, 0, 0, size, size);
  return `url("${tile.toDataURL()}")`;
};

const PAPER = `${grain(0.8, 0.16)}, linear-gradient(#fdf8ea, #f6eed8)`;
const LEATHER = `${grain(0.55, 0.45)}, linear-gradient(135deg, #1e2a6b, #0d1238 60%, #19235c)`;
const pageEdges = (direction: string) =>
  `linear-gradient(${direction}, #19235c 0 3px, transparent 3px calc(100% - 3px), #19235c calc(100% - 3px)), repeating-linear-gradient(${direction}, #f4ead0 0 2px, #b7a57b 2px 3px)`;
const COVER_EDGE_SIDE = pageEdges('90deg');
const COVER_EDGE_FLAT = pageEdges('180deg');
const PAGE_TURN = { duration: 0.95, ease: [0.45, 0.05, 0.25, 1] } as const;

// Satu halaman kertas. side menentukan arah bayangan lipatan tengah buku
// mengecilkan isi sedikit demi sedikit sampai muat; hiasan disembunyikan jika ruangnya sempit
function fitPage(body: HTMLElement, start = 1) {
  const content = body.firstElementChild as HTMLElement | null;
  if (!content) return start;
  let zoom = start;
  content.style.zoom = String(zoom);
  // di layar pendek huruf tidak dikecilkan banyak: lebih baik digulir daripada tak terbaca
  const smallest = body.clientHeight < 300 ? 0.9 : 0.72;
  while (body.scrollHeight > body.clientHeight + 1 && zoom > smallest) {
    zoom -= 0.02;
    content.style.zoom = String(zoom);
  }
  content.querySelectorAll<HTMLElement>('[data-ornament]').forEach((ornament) => {
    ornament.style.visibility = ornament.clientHeight < 48 ? 'hidden' : 'visible';
  });
  return zoom;
}

function Paper({
  side,
  number,
  scale = 1,
  children,
}: {
  side: 'left' | 'right';
  number?: number;
  scale?: number; // ukuran huruf bersama untuk semua halaman bab
  children?: React.ReactNode;
}) {
  const bodyRef = useRef<HTMLDivElement>(null);

  useLayoutEffect(() => {
    const body = bodyRef.current;
    if (!body) return;
    const fit = () => {
      fitPage(body, scale);
    };
    fit();
    const observer = new ResizeObserver(fit);
    observer.observe(body);
    document.fonts?.ready.then(fit);
    return () => observer.disconnect();
  });

  return (
    <div
      className={`relative flex h-full w-full flex-col overflow-hidden text-[#2b2416] ${
        side === 'left' ? 'rounded-l-xl' : 'rounded-r-xl'
      }`}
      style={{ backgroundImage: PAPER, fontFamily: BODY_FONT }}
    >
      <div ref={bodyRef} data-page-body className="min-h-0 flex-1 overflow-y-auto px-6 pb-3 pt-8 sm:px-9">{children}</div>
      <p className={`shrink-0 px-8 pb-3 text-xs italic text-[#8a7a56] ${side === 'left' ? 'text-left' : 'text-right'}`}>
        {number ?? ''}
      </p>
      {/* bayangan lengkung di dekat jilidan */}
      <div
        aria-hidden="true"
        className={`pointer-events-none absolute inset-y-0 w-14 ${side === 'left' ? 'right-0' : 'left-0'}`}
        style={{
          background: `linear-gradient(${side === 'left' ? 'to left' : 'to right'}, rgba(60,40,10,0.32), rgba(60,40,10,0.08) 35%, transparent)`,
        }}
      />
    </div>
  );
}

// Sampul tebal yang membuka: kaku dan lurus seperti karton
function Sheet({
  from,
  to,
  front,
  back,
  half,
  delay = 0,
  onDone,
}: {
  from: number;
  to: number;
  front: React.ReactNode;
  back: React.ReactNode;
  half: boolean; // true = hanya selebar halaman kanan
  delay?: number;
  onDone: () => void;
}) {
  const shade = (
    <motion.div
      aria-hidden="true"
      initial={{ opacity: 0 }}
      animate={{ opacity: [0, 1, 0] }}
      transition={{ ...PAGE_TURN, delay }}
      className="pointer-events-none absolute inset-0"
      style={{ background: 'linear-gradient(to right, rgba(0,0,0,0.45), rgba(255,255,255,0.18) 45%, rgba(0,0,0,0.3))' }}
    />
  );

  return (
    <motion.div
      initial={{ rotateY: from }}
      animate={{ rotateY: to }}
      transition={{ ...PAGE_TURN, delay }}
      onAnimationComplete={onDone}
      className={`absolute inset-y-0 right-0 z-20 ${half ? 'w-1/2' : 'w-full'}`}
      style={{ transformOrigin: 'left center', transformStyle: 'preserve-3d' }}
    >
      <div
        className="absolute inset-0"
        style={{ transform: 'translateZ(13px)', backfaceVisibility: 'hidden', WebkitBackfaceVisibility: 'hidden' }}
      >
        {front}
        {shade}
      </div>
      <div
        className="absolute inset-0"
        style={{ transform: 'rotateY(180deg)', backfaceVisibility: 'hidden', WebkitBackfaceVisibility: 'hidden' }}
      >
        {half && <div className="absolute -inset-y-2 -left-2 right-0 rounded-l-xl" style={{ backgroundImage: LEATHER }} />}
        <div className="relative h-full w-full">{back}</div>
        {shade}
      </div>
      {/* sisi tebal sampul */}
      <div
        className="absolute inset-y-0"
        style={{ right: -6.5, width: 13, transform: 'translateZ(6.5px) rotateY(90deg)', background: COVER_EDGE_SIDE }}
      />
      <div
        className="absolute left-0 right-0"
        style={{ top: -6.5, height: 13, transform: 'translateZ(6.5px) rotateX(90deg)', background: COVER_EDGE_FLAT }}
      />
      <div
        className="absolute left-0 right-0"
        style={{ bottom: -6.5, height: 13, transform: 'translateZ(6.5px) rotateX(-90deg)', background: COVER_EDGE_FLAT }}
      />
    </motion.div>
  );
}

// ---------- Lembar kertas yang dilipat dari sudut bawah ----------
type Point = [number, number];

// memotong bidang dengan garis lipatan (keep = 1 sisi sudut, -1 sisi lainnya)
function cutPolygon(points: Point[], mx: number, my: number, nx: number, ny: number, keep: number) {
  const side = ([x, y]: Point) => keep * ((x - mx) * nx + (y - my) * ny);
  const result: Point[] = [];
  points.forEach((a, i) => {
    const b = points[(i + 1) % points.length];
    const da = side(a);
    const db = side(b);
    if (da >= 0) result.push(a);
    if (da * db < 0) {
      const u = da / (da - db);
      result.push([a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u]);
    }
  });
  return result;
}

const clipPath = (points: Point[]) =>
  points.length < 3 ? 'polygon(0 0, 0 0, 0 0)' : `polygon(${points.map(([x, y]) => `${x.toFixed(1)}px ${y.toFixed(1)}px`).join(', ')})`;

// from/to: 0 = lembar di halaman kanan, 1 = sudah pindah ke halaman kiri.
// Bagian yang terangkat digulung mengikuti silinder: dipotong menjadi beberapa pita,
// masing-masing dimiringkan sesuai posisinya pada lengkungan.
function FoldPage({
  front,
  back,
  from,
  to,
  duration,
  delay = 0,
  order,
  bands = 6,
  className,
  onDone,
}: {
  front: React.ReactNode;
  back: React.ReactNode;
  from: number;
  to: number;
  duration: number;
  delay?: number;
  order?: number; // urutan di tumpukan (0 = paling atas di halaman kiri)
  bands?: number;
  className: string;
  onDone?: () => void;
}) {
  const id = useId().replace(/:/g, '');
  const rootRef = useRef<HTMLDivElement>(null);
  const frontRef = useRef<HTMLDivElement>(null);
  const backRef = useRef<HTMLDivElement>(null);
  const bandRefs = useRef<(HTMLDivElement | null)[]>([]);
  const castRef = useRef<SVGSVGElement>(null);
  const underRef = useRef<SVGLinearGradientElement>(null);
  const done = useRef(onDone);
  done.current = onDone;

  useEffect(() => {
    let frame = 0;
    const start = performance.now();

    const draw = (now: number) => {
      const root = rootRef.current;
      const page = frontRef.current;
      const flap = backRef.current;
      const cast = castRef.current;
      if (!root || !page || !flap || !cast) return;

      const raw = Math.min(1, Math.max(0, ((now - start) / 1000 - delay) / duration));
      const eased = raw * raw * (3 - 2 * raw);
      const t = from + (to - from) * eased;
      const width = root.clientWidth;
      const height = root.clientHeight;
      if (order !== undefined) root.style.zIndex = String(t > 0.5 ? 20 - order : 10 + order);

      // posisi ujung sudut yang ditarik, melintasi halaman lewat jalur melengkung
      const px = width * Math.cos(Math.PI * t);
      const py = height - Math.sin(Math.PI * t) * height * 0.16;
      const length = Math.hypot(width - px, height - py);
      const sheet: Point[] = [[0, 0], [width, 0], [width, height], [0, height]];
      const hide = (element: HTMLElement | SVGElement | null) => {
        if (element) element.style.display = 'none';
      };
      const show = (element: HTMLElement | SVGElement) => {
        element.style.display = '';
      };

      if (length < 1) {
        page.style.clipPath = 'none';
        hide(flap);
        hide(cast);
        bandRefs.current.forEach(hide);
      } else {
        const mx = (width + px) / 2;
        const my = (height + py) / 2;
        const nx = (width - px) / length;
        const ny = (height - py) / length;
        const distance = (x: number, y: number) => (x - mx) * nx + (y - my) * ny;

        // jari-jari gulungan, dibatasi agar kertas tetap menempel di jilidan
        const spine = Math.max(distance(0, 0), distance(0, height));
        const radius = Math.max(
          0.01,
          Math.min(width * 0.13 * Math.sin(Math.PI * t), (length * 0.9) / Math.PI, (-spine * 2) / Math.PI),
        );
        const around = Math.PI * radius;
        const crease = -around / 2; // jarak awal gulungan dari garis tengah lipatan
        // memotong lembar di antara dua jarak dari garis lipatan
        const slice = (a: number, b: number) =>
          cutPolygon(cutPolygon(sheet, mx + nx * a, my + ny * a, nx, ny, 1), mx + nx * b, my + ny * b, nx, ny, -1);

        // pemetaan affine: titik berjarak d dipindah ke jarak (base + rate * d)
        const place = (element: HTMLElement, polygon: Point[], base: number, rate: number, isBack: boolean) => {
          const move = (x: number, y: number): Point => {
            const qx = isBack ? width - x : x;
            const d = distance(qx, y);
            const shift = base + rate * d - d;
            return [qx + shift * nx, y + shift * ny];
          };
          const origin = move(0, 0);
          const alongX = move(1, 0);
          const alongY = move(0, 1);
          show(element);
          element.style.transform = `matrix(${alongX[0] - origin[0]}, ${alongX[1] - origin[1]}, ${alongY[0] - origin[0]}, ${alongY[1] - origin[1]}, ${origin[0]}, ${origin[1]})`;
          element.style.clipPath = clipPath(isBack ? polygon.map(([x, y]) => [width - x, y]) : polygon);
        };

        page.style.clipPath = clipPath(slice(-1e5, crease));

        bandRefs.current.forEach((band, i) => {
          if (!band) return;
          const a = (around * i) / bands;
          const b = (around * (i + 1)) / bands;
          const isBack = i >= bands / 2;
          const from3d = radius * Math.sin(a / radius);
          const rate = (radius * Math.sin(b / radius) - from3d) / (b - a);
          const safe = Math.abs(rate) < 0.04 ? (rate < 0 ? -0.04 : 0.04) : rate;
          place(band, slice(crease + a - 0.7, crease + b + 0.7), crease + from3d - safe * (crease + a), safe, isBack);
          // terang di puncak gulungan, gelap saat permukaannya miring
          const angle = (a + b) / 2 / radius;
          const shade = band.lastElementChild as HTMLElement;
          const glow = isBack ? Math.max(0, -Math.cos(angle + 0.5)) : 0;
          shade.style.background = glow > 0.75 ? '#fff' : '#3c280a';
          shade.style.opacity = String(glow > 0.75 ? (glow - 0.75) * 1.2 : Math.sin(angle) * 0.22);
        });

        // bagian belakang yang sudah rata (pantulan terhadap garis lipatan)
        place(flap, slice(crease + around - 0.7, 1e5), 0, -1, true);

        gradientTo(underRef.current, mx + nx * crease, my + ny * crease, nx, ny, around + 40);
        show(cast);
        cast.style.clipPath = clipPath(slice(crease, 1e5));
        cast.style.opacity = String(Math.min(1, Math.sin(Math.PI * t) * 1.6));
      }

      if (raw < 1) frame = requestAnimationFrame(draw);
      else done.current?.();
    };

    const gradientTo = (element: SVGLinearGradientElement | null, x: number, y: number, dx: number, dy: number, length: number) => {
      element?.setAttribute('x1', String(x));
      element?.setAttribute('y1', String(y));
      element?.setAttribute('x2', String(x + dx * length));
      element?.setAttribute('y2', String(y + dy * length));
    };

    draw(start);
    return () => cancelAnimationFrame(frame);
  }, []);

  const hidden = { transformOrigin: '0 0', display: 'none' } as const;

  return (
    <div ref={rootRef} aria-hidden="true" className={`pointer-events-none ${className}`}>
      {/* bayangan lipatan pada halaman di bawahnya */}
      <svg ref={castRef} className="absolute inset-0 h-full w-full">
        <defs>
          <linearGradient ref={underRef} id={`${id}-under`} gradientUnits="userSpaceOnUse">
            <stop offset="0" stopColor="#2a1a05" stopOpacity="0.42" />
            <stop offset="1" stopColor="#2a1a05" stopOpacity="0" />
          </linearGradient>
        </defs>
        <rect width="100%" height="100%" fill={`url(#${id}-under)`} />
      </svg>
      {/* bagian halaman yang masih rata */}
      <div ref={frontRef} className="absolute inset-0">
        {front}
      </div>
      {/* gulungan kertas dan sisi belakangnya */}
      <div className="absolute inset-0">
        {Array.from({ length: bands }, (_, i) => (
          <div
            key={i}
            ref={(element) => {
              bandRefs.current[i] = element;
            }}
            className="absolute inset-0"
            style={hidden}
          >
            {i >= bands / 2 ? back : front}
            <div className="absolute inset-0" style={{ opacity: 0 }} />
          </div>
        ))}
        <div ref={backRef} className="absolute inset-0" style={hidden}>
          {back}
        </div>
      </div>
    </div>
  );
}

// Layar lebar menampilkan dua halaman, HP satu halaman
function useWideScreen() {
  const [wide, setWide] = useState(() => window.matchMedia('(min-width: 768px) and (min-height: 500px)').matches);
  useEffect(() => {
    const query = window.matchMedia('(min-width: 768px) and (min-height: 500px)');
    const update = () => setWide(query.matches);
    query.addEventListener('change', update);
    return () => query.removeEventListener('change', update);
  }, []);
  return wide;
}

// Logo di dalam buku: menyatu dengan kertas, tanpa kotak putih
function BookLogo({ edu, index }: { edu: EducationData; index: number }) {
  const [failed, setFailed] = useState(false);
  if (!edu.logo || failed) return <SchoolLogo name={edu.school} index={index} />;

  return (
    <img
      src={edu.logo}
      alt={`Logo ${edu.school}`}
      onError={() => setFailed(true)}
      // mix-blend-multiply: warna putih bawaan gambar ikut melebur dengan kertas
      className="h-28 w-28 object-contain mix-blend-multiply sm:h-32 sm:w-32"
    />
  );
}

// Menyusun isi buku menjadi halaman-halaman
function useBookPages(edu: EducationData, story: SchoolStory, index: number, goTo: (page: number) => void) {
  const { t } = useLanguage();
  const pages: React.ReactNode[] = [];
  const chapterPages: React.ReactNode[] = [];
  const contents: { title: string; icon: LucideIcon; page: number }[] = [];

  // bab cerita: paling banyak dua bagian per halaman agar rapi dan lega
  story.chapters.forEach((chapter, n) => {
    const ChapterIcon = chapter.icon;
    const groups: number[][] = [[]];
    let size = 0;
    chapter.paragraphs.forEach((paragraph, i) => {
      const length = t(...paragraph).length;
      const group = groups[groups.length - 1];
      if (group.length > 0 && (group.length === 2 || size + length > 400)) {
        groups.push([]);
        size = 0;
      }
      groups[groups.length - 1].push(i);
      size += length;
    });

    // +2 karena halaman judul dan daftar isi ada di depan
    contents.push({ title: t(...chapter.title), icon: chapter.icon, page: chapterPages.length + 2 });

    groups.forEach((group, part) => {
      chapterPages.push(
        <div data-chapter className="flex min-h-full flex-col">
          {/* kepala halaman */}
          <div className="mb-3 flex items-start justify-between gap-3 border-b border-[#cdb67c] pb-2 text-[10px] uppercase leading-relaxed tracking-[0.12em] text-[#8a7a56]">
            <span className="min-w-0">{edu.school}</span>
            <span className="shrink-0">
              {t('Bab', 'Chapter')} {n + 1}
            </span>
          </div>

          {/* judul bab */}
          <div className="mb-4 flex items-center gap-3">
            <span aria-hidden="true" className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full border border-[#cdb67c] bg-[#1e2a6b] text-[#f0d488] shadow-md">
              <ChapterIcon size={20} strokeWidth={1.8} />
            </span>
            <div className="min-w-0">
              <h4 style={{ fontFamily: TITLE_FONT }} className="text-base font-extrabold leading-snug sm:text-lg">{t(...chapter.title)}</h4>
              {part > 0 && <p className="text-xs italic text-[#8a7a56]">{t('lanjutan', 'continued')}</p>}
            </div>
          </div>

          {/* isi: subjudul + paragraf */}
          <div className="flex flex-col gap-4 sm:gap-5">
            {group.map((i) => (
              <section key={chapter.paragraphs[i][0]}>
                <h5 className="mb-1.5 flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-primary">
                  <span aria-hidden="true" className="h-1.5 w-1.5 shrink-0 rotate-45 bg-[#b79b5a]" />
                  {chapter.points[i] && t(...chapter.points[i])}
                </h5>
                <p
                  lang={t('id', 'en')}
                  className="border-l-2 border-[#e0cf9f] pl-3.5 text-left"
                  // satu ukuran huruf untuk semua bab, mengikuti tinggi layar
                  style={{ fontSize: 'clamp(13px, 2.15svh, 16px)', lineHeight: 1.75 }}
                >
                  {t(...chapter.paragraphs[i])}
                </p>
              </section>
            ))}
          </div>

          {/* hiasan penutup yang mengisi sisa ruang halaman */}
          <div data-ornament aria-hidden="true" className="flex min-h-0 flex-1 items-center justify-center gap-3 text-[#b79b5a] opacity-60">
            <span className="h-px w-14 bg-current" />
            <ChapterIcon size={26} strokeWidth={1.4} />
            <span className="h-px w-14 bg-current" />
          </div>
        </div>
      );
    });
  });

  // halaman judul
  pages.push(
    <div className="flex min-h-full flex-col items-center justify-center text-center">
      <BookLogo edu={edu} index={index} />
      <p className="mb-2 mt-5 text-sm italic text-[#8a7a56]">{edu.year || '-'}</p>
      <h3 style={{ fontFamily: TITLE_FONT }} className="[overflow-wrap:anywhere] text-xl font-extrabold leading-snug sm:text-2xl">{edu.school}</h3>
      {edu.major && <p className="mt-1 font-bold text-primary">{edu.major}</p>}
      <span aria-hidden="true" className="my-5 h-px w-24 bg-[#b79b5a]" />
      <p className="text-lg italic">{t(...story.headline)}</p>
      <div className="mt-5 flex flex-wrap justify-center gap-2">
        {story.highlights.map((highlight) => (
          <span key={highlight[0]} className="rounded-full border border-[#b79b5a] px-3 py-1 text-xs font-bold text-[#6b5520]">
            {t(...highlight)}
          </span>
        ))}
      </div>
    </div>
  );

  // daftar isi: klik judul untuk melompat ke bab
  pages.push(
    <div className="flex min-h-full flex-col">
      <h4 style={{ fontFamily: TITLE_FONT }} className="text-center text-lg font-extrabold uppercase tracking-[0.25em]">{t('Daftar Isi', 'Contents')}</h4>
      <span aria-hidden="true" className="mx-auto mb-6 mt-3 block h-px w-24 bg-[#b79b5a]" />
      <ol className="flex flex-1 flex-col justify-center gap-2 md:gap-5">
        {contents.map((entry, n) => (
          <li key={entry.title}>
            <button
              type="button"
              onClick={() => goTo(entry.page)}
              className="flex w-full items-center gap-1.5 rounded-md py-2 text-left text-sm transition-colors hover:bg-[#b79b5a]/15"
            >
              <span aria-hidden="true" className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-[#1e2a6b] text-[#f0d488]">
                <entry.icon size={14} />
              </span>
              <span className="min-w-0 font-bold">{entry.title}</span>
              <span aria-hidden="true" className="mb-1 min-w-1 flex-1 border-b border-dotted border-[#b79b5a]" />
              <span className="shrink-0 italic text-[#8a7a56]">{entry.page + 1}</span>
            </button>
          </li>
        ))}
      </ol>
    </div>
  );

  pages.push(...chapterPages);

  // foto kenangan (jika ada)
  for (let i = 0; i < story.photos.length; i += 2) {
    pages.push(
      <div className="flex min-h-full flex-col items-center justify-center gap-5">
        {story.photos.slice(i, i + 2).map((photo, n) => (
          <div key={photo} className={`w-4/5 bg-white p-2 pb-6 shadow-xl ${n ? 'rotate-3' : '-rotate-3'}`}>
            <img src={photo} alt={`${t('Kenangan di', 'Memory at')} ${edu.school}`} className="aspect-[4/3] w-full object-cover" />
          </div>
        ))}
      </div>
    );
  }

  // halaman penutup
  pages.push(
    <div className="flex min-h-full flex-col items-center justify-center text-center">
      <p className="mb-4 text-xs uppercase tracking-[0.25em] text-[#8a7a56]">
        {t('Pelajaran berharga', 'Lesson learned')}
      </p>
      {story.lesson[0] && (
        <p className={`italic leading-relaxed ${t(...story.lesson).length > 110 ? 'text-base sm:text-lg' : 'text-xl sm:text-2xl'}`}>
          “{t(...story.lesson)}”
        </p>
      )}
      <span aria-hidden="true" className="my-6 h-px w-24 bg-[#b79b5a]" />
      {edu.achievements && <p className="text-sm font-bold text-[#6b5520]">{edu.achievements}</p>}
    </div>
  );

  // jumlah halaman ganjil: tambahkan halaman "Tamat" agar tidak ada halaman kosong di akhir
  if (pages.length % 2 === 1) {
    pages.push(
      <div className="flex min-h-full flex-col items-center justify-center text-center">
        <span aria-hidden="true" className="flex h-16 w-16 items-center justify-center rounded-full border border-[#b79b5a] text-[#8a7a56]">
          <BookOpen size={30} strokeWidth={1.4} />
        </span>
        <h4 style={{ fontFamily: TITLE_FONT }} className="mt-5 text-2xl font-extrabold uppercase tracking-[0.3em]">{t('Tamat', 'The End')}</h4>
        <span aria-hidden="true" className="my-5 h-px w-24 bg-[#b79b5a]" />
        <p className="text-sm font-bold">{edu.school}</p>
        <p className="mt-1 text-sm italic text-[#8a7a56]">{edu.year}</p>
        <p className="mt-6 text-xs italic text-[#8a7a56]">{t('Terima kasih sudah membaca', 'Thank you for reading')}</p>
      </div>
    );
  }

  return pages;
}

const COVER_DELAY = 2; // lama sampul dipamerkan sebelum terbuka (detik)

// Memecah nama sekolah menjadi beberapa baris untuk sampul
function splitLines(text: string, max = 17) {
  const lines: string[] = [];
  text.split(' ').forEach((word) => {
    const last = lines[lines.length - 1];
    if (last && `${last} ${word}`.length <= max) lines[lines.length - 1] = `${last} ${word}`;
    else lines.push(word);
  });
  return lines;
}

// Menghapus latar putih pada gambar logo (hanya putih yang tersambung ke tepi gambar),
// supaya logo menyatu dengan sampul kulit tanpa kotak putih
function useCutout(src?: string) {
  const [result, setResult] = useState<string | null>(null);

  useEffect(() => {
    if (!src) return;
    let active = true;
    const image = new Image();

    image.onload = () => {
      if (!active) return;
      try {
        const scale = Math.min(1, 400 / Math.max(image.width, image.height));
        const canvas = document.createElement('canvas');
        const width = (canvas.width = Math.max(1, Math.round(image.width * scale)));
        const height = (canvas.height = Math.max(1, Math.round(image.height * scale)));
        const ctx = canvas.getContext('2d')!;
        ctx.drawImage(image, 0, 0, width, height);
        const picture = ctx.getImageData(0, 0, width, height);
        const data = picture.data;
        const seen = new Uint8Array(width * height);
        const queue: number[] = [];
        for (let x = 0; x < width; x++) queue.push(x, (height - 1) * width + x);
        for (let y = 0; y < height; y++) queue.push(y * width, y * width + width - 1);

        while (queue.length) {
          const i = queue.pop()!;
          if (seen[i]) continue;
          seen[i] = 1;
          const o = i * 4;
          const white = data[o + 3] < 20 || (data[o] > 232 && data[o + 1] > 232 && data[o + 2] > 232);
          if (!white) continue;
          data[o + 3] = 0;
          const x = i % width;
          if (x > 0) queue.push(i - 1);
          if (x < width - 1) queue.push(i + 1);
          if (i >= width) queue.push(i - width);
          if (i < width * (height - 1)) queue.push(i + width);
        }

        ctx.putImageData(picture, 0, 0);
        setResult(canvas.toDataURL());
      } catch {
        setResult(src); // gambar dari situs lain: pakai apa adanya
      }
    };
    image.src = src;

    return () => {
      active = false;
    };
  }, [src]);

  return result;
}

// Sampul kulit berhias emas (digambar dengan SVG)
function BookCover({ school, year, label, logo }: { school: string; year?: string; label: string; logo?: string }) {
  const emblem = useCutout(logo);
  const id = useId().replace(/:/g, '');
  const gold = `url(#${id}-gold)`;
  const lines = splitLines(school.toUpperCase(), 16);

  return (
    <div className="relative h-full w-full overflow-hidden rounded-r-xl shadow-2xl" style={{ backgroundImage: LEATHER }}>
      <svg viewBox="0 0 400 580" preserveAspectRatio="xMidYMid meet" className="absolute inset-0 h-full w-full" style={{ width: '100%', height: '100%' }}>
        <defs>
          <linearGradient id={`${id}-gold`} x1="0" y1="0" x2="400" y2="580" gradientUnits="userSpaceOnUse">
            <stop offset="0" stopColor="#8a6416" />
            <stop offset="0.22" stopColor="#f9e29a" />
            <stop offset="0.4" stopColor="#c99a2e" />
            <stop offset="0.55" stopColor="#fff4c4" />
            <stop offset="0.72" stopColor="#b8871f" />
            <stop offset="0.88" stopColor="#f3d67e" />
            <stop offset="1" stopColor="#8a6416" />
          </linearGradient>
        </defs>

        {/* bingkai ganda */}
        <g fill="none" stroke={gold}>
          <rect x="24" y="24" width="352" height="532" rx="6" strokeWidth="3" />
          <rect x="36" y="36" width="328" height="508" rx="3" strokeWidth="1" />
          <rect x="42" y="42" width="316" height="496" strokeWidth="1" strokeDasharray="1 7" strokeLinecap="round" />
        </g>

        {/* ukiran di keempat sudut */}
        {['translate(36 36)', 'translate(364 36) scale(-1 1)', 'translate(36 544) scale(1 -1)', 'translate(364 544) scale(-1 -1)'].map((place) => (
          <g key={place} transform={place} fill="none" stroke={gold} strokeWidth="1.8" strokeLinecap="round">
            <path d="M0 66 C6 34 34 6 66 0" />
            <path d="M8 52 C30 50 50 30 52 8" />
            <path d="M14 40 c10 2 20 -4 18 -12 c-2 -7 -12 -4 -9 1" />
            <path d="M40 14 c2 10 -4 20 -12 18" />
            <circle cx="14" cy="14" r="5" fill={gold} />
          </g>
        ))}

        {/* medali: lingkaran, sinar, dan daun salam */}
        <g transform="translate(200 185)" fill="none" stroke={gold}>
          {Array.from({ length: 48 }, (_, i) => (
            <line key={i} x1="0" y1="-64" x2="0" y2={i % 2 ? -70 : -76} strokeWidth="1.2" transform={`rotate(${i * 7.5})`} />
          ))}
          <circle r="58" strokeWidth="3" />
          <circle r="50" strokeWidth="1" />
          {[-1, 1].map((side) => (
            <g key={side} transform={`scale(${side} 1)`}>
              <path d="M10 94 C70 90 104 46 94 -16" strokeWidth="2" />
              {[
                [26, 91, -8], [46, 83, -24], [65, 70, -40], [80, 53, -55], [90, 33, -70], [95, 11, -84], [95, -10, -96],
              ].map(([x, y, angle]) => (
                <g key={x + y} transform={`translate(${x} ${y}) rotate(${angle})`} fill={gold} stroke="none">
                  <path d="M0 0 q9 -14 22 -8 q-9 11 -22 8z" />
                  <path d="M0 0 q14 4 20 16 q-15 1 -20 -16z" />
                </g>
              ))}
            </g>
          ))}
          {/* logo sekolah; ikon topi wisuda dipakai jika logo tidak ada */}
          {emblem ? (
            <image
              href={emblem}
              x="-42"
              y="-42"
              width="84"
              height="84"
              preserveAspectRatio="xMidYMid meet"
              style={{ filter: 'drop-shadow(0 0 3px rgba(255,240,200,0.85)) drop-shadow(0 3px 4px rgba(0,0,0,0.6))' }}
            />
          ) : (
            !logo && <GraduationCap x={-34} y={-34} width={68} height={68} stroke={gold} strokeWidth={1.4} />
          )}
        </g>

        {/* tulisan */}
        <g textAnchor="middle" fill={gold} style={{ fontFamily: TITLE_FONT }}>
          <text x="200" y="326" fontSize="15" letterSpacing="6">{label.toUpperCase()}</text>
          {lines.map((line, i) => (
            <text key={line} x="200" y={376 + i * 34} fontSize="24" fontWeight="800" letterSpacing="1">
              {line}
            </text>
          ))}
          <text x="200" y="510" fontSize="14" letterSpacing="3">{year}</text>
        </g>
        <g stroke={gold} strokeWidth="1.2" fill={gold}>
          <path d="M110 340 H185 M215 340 H290" />
          <path d="M200 334 l6 6 l-6 6 l-6 -6z" />
        </g>
      </svg>

      {/* punggung buku dengan tulang jilidan */}
      <div aria-hidden="true" className="absolute inset-y-0 left-0" style={{ width: 16, background: 'linear-gradient(90deg, rgba(0,0,0,0.6), rgba(255,255,255,0.14) 55%, rgba(0,0,0,0.45))' }} />
      {[14, 30, 70, 86].map((top) => (
        <span key={top} aria-hidden="true" className="absolute left-0" style={{ top: `${top}%`, width: 16, height: 7, background: 'linear-gradient(#f3d67e, #8a6416)' }} />
      ))}

      {/* kilau emas yang menyapu sampul */}
      <motion.div
        aria-hidden="true"
        initial={{ x: '-130%' }}
        animate={{ x: '130%' }}
        transition={{ duration: 1.3, delay: 0.7, ease: 'easeInOut' }}
        className="pointer-events-none absolute inset-0"
        style={{ background: 'linear-gradient(112deg, transparent 35%, rgba(255,236,170,0.4) 50%, transparent 65%)' }}
      />
    </div>
  );
}

// ---------- Animasi menutup buku ----------
const BOOK_SOUND = true; // ubah ke false jika tidak ingin ada suara buku
const SLAM_AT = 1.35; // detik saat sampul menghantam halaman
const CLOSE_END = 3.35; // detik saat buku sudah pergi dari layar
const FALL_AT = 0.4; // detik saat sampul mulai terangkat
const DEPTH = 26; // tebal buku tertutup (px), dipakai sama sejak sampul jatuh

const clamp01 = (value: number) => Math.min(1, Math.max(0, value));
const smooth = (value: number) => value * value * (3 - 2 * value);

// Lembar yang dibalik mundur saat buku ditutup: jeda dan kecepatannya tidak seragam
const LEAVES = [
  { delay: 0, duration: 0.6 },
  { delay: 0.08, duration: 0.55 },
  { delay: 0.18, duration: 0.53 },
];

// Suara kertas berdesir lalu "buk" saat buku tertutup
function playBookSound() {
  if (!window.AudioContext) return undefined;
  const audio = new AudioContext();
  void audio.resume();
  const now = audio.currentTime;

  const noise = (time: number, length: number, volume: number, frequency: number) => {
    const buffer = audio.createBuffer(1, Math.floor(audio.sampleRate * length), audio.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < data.length; i++) {
      data[i] = (Math.random() * 2 - 1) * Math.sin((i / data.length) * Math.PI);
    }
    const source = audio.createBufferSource();
    const filter = audio.createBiquadFilter();
    const gain = audio.createGain();
    source.buffer = buffer;
    filter.type = 'lowpass';
    filter.frequency.value = frequency;
    gain.gain.value = volume;
    source.connect(filter).connect(gain).connect(audio.destination);
    source.start(now + time);
  };

  [0, 0.11, 0.22, 0.34].forEach((time) => noise(time, 0.22, 0.12, 5000)); // desir halaman

  const thump = audio.createOscillator();
  const gain = audio.createGain();
  thump.frequency.setValueAtTime(120, now + SLAM_AT);
  thump.frequency.exponentialRampToValueAtTime(40, now + SLAM_AT + 0.3);
  gain.gain.setValueAtTime(0.7, now + SLAM_AT);
  gain.gain.exponentialRampToValueAtTime(0.001, now + SLAM_AT + 0.4);
  thump.connect(gain).connect(audio.destination);
  thump.start(now + SLAM_AT);
  thump.stop(now + SLAM_AT + 0.4);
  noise(SLAM_AT, 0.16, 0.5, 900);

  return audio;
}

function ClosingBook({
  wide,
  cover,
  inside,
  leaves,
  onSlam,
  onDone,
}: {
  wide: boolean;
  cover: React.ReactNode;
  inside: React.ReactNode; // halaman di balik sampul
  leaves: { front: React.ReactNode; back: React.ReactNode }[]; // lembar yang ikut tersibak
  onSlam: () => void;
  onDone: () => void;
}) {
  const rootRef = useRef<HTMLDivElement>(null);
  const coverRef = useRef<HTMLDivElement>(null);
  const coverShadeRef = useRef<HTMLDivElement>(null);
  const castRef = useRef<HTMLDivElement>(null);
  const leavesRef = useRef<HTMLDivElement>(null);
  // butiran debu dibuat acak sekali saja
  const [dust] = useState(() =>
    Array.from({ length: 38 }, () => {
      const edge = Math.random();
      const along = Math.random() * 100;
      const push = 25 + Math.random() * Math.random() * 110;
      const drift = (Math.random() - 0.5) * 60;
      const side = edge < 0.5 ? 'right' : edge < 0.75 ? 'top' : 'bottom';
      return {
        left: side === 'right' ? 100 : along,
        top: side === 'right' ? along : side === 'top' ? 0 : 100,
        x: side === 'right' ? push : drift,
        y: side === 'right' ? drift * 0.6 : (side === 'top' ? -1 : 1) * push * 0.7,
        size: 8 + Math.random() * Math.random() * 46,
        delay: Math.random() * 0.12,
        duration: 0.55 + Math.random() * 0.7,
        opacity: 0.45 + Math.random() * 0.5,
      };
    }),
  );
  const boxRef = useRef<HTMLDivElement>(null);
  const glintRef = useRef<HTMLDivElement>(null);
  const [slammed, setSlammed] = useState(false);
  const callbacks = useRef({ onSlam, onDone });
  callbacks.current = { onSlam, onDone };

  useEffect(() => {
    const audio = BOOK_SOUND ? playBookSound() : undefined;
    const start = performance.now();
    let frame = 0;
    let hit = false;
    let swapped = false;

    const draw = (now: number) => {
      const time = (now - start) / 1000;

      // ----- lembar lepas berada di atas sampul selama sampul masih rata -----
      if (leavesRef.current) {
        leavesRef.current.style.visibility = swapped ? 'hidden' : 'visible';
        leavesRef.current.style.zIndex = time < 0.65 ? '2' : '0';
      }

      // ----- sampul: berat di awal, makin cepat, menghantam, lalu memantul -----
      // di HP sampul tegak di luar layar, jadi mulai lebih dekat dan lebih awal agar tidak ada jeda
      const fallAt = wide ? FALL_AT : 0.16;
      const openAngle = wide ? 180 : 98;
      const fall = clamp01((time - fallAt) / (SLAM_AT - fallAt));
      let angle = -openAngle + openAngle * Math.pow(fall, wide ? 1.6 : 1.35);
      const after = time - SLAM_AT;
      if (after > 0) {
        if (after < 0.2) angle = -11 * Math.sin((Math.PI * after) / 0.2);
        else if (after < 0.32) angle = -3 * Math.sin((Math.PI * (after - 0.2)) / 0.12);
        else angle = 0;
      }
      if (coverRef.current) {
        coverRef.current.style.transform = `rotateY(${angle}deg)`;
        coverRef.current.style.opacity = wide ? '1' : String(clamp01((time - fallAt) / 0.16));
      }
      const lift = Math.abs(Math.sin((angle * Math.PI) / 180));
      if (coverShadeRef.current) coverShadeRef.current.style.opacity = String(lift * 0.55);
      // bayangan sampul yang jatuh di halaman bawahnya
      if (castRef.current) {
        castRef.current.style.opacity = after > 0 ? '0' : String(clamp01((angle + 120) / 120) * 0.75);
      }

      // ----- guncangan saat menghantam -----
      const shelf = rootRef.current?.parentElement;
      if (shelf && after > 0) {
        const force = Math.exp(-after * 11);
        shelf.style.transform = `translateY(${11 * force * Math.cos(after * 42)}px) scale(${1 + 0.018 * force}, ${1 - 0.025 * force})`;
      }
      if (!hit && after >= 0) {
        hit = true;
        setSlammed(true);
      }

      // ----- buku tebal 3D: diperlihatkan, lalu meluncur pergi -----
      if (after >= 0.34) {
        if (!swapped) {
          swapped = true;
          callbacks.current.onSlam();
          if (coverRef.current) coverRef.current.style.visibility = 'hidden';
          if (boxRef.current) boxRef.current.style.visibility = 'visible';
        }
        const show = smooth(clamp01((after - 0.34) / 0.85));
        const leave = clamp01((time - SLAM_AT - 1.25) / (CLOSE_END - SLAM_AT - 1.25));
        const fly = leave * leave * leave;
        const back = Math.sin(Math.PI * clamp01(leave / 0.45)) * 34; // ancang-ancang sebelum pergi
        if (boxRef.current) {
          boxRef.current.style.transform = `translate3d(0, ${-26 * show - back + fly * 1100}px, 0) rotateX(${13 * show + 25 * fly}deg) rotateY(${-31 * show - 40 * fly}deg) rotateZ(${-3 * show + 17 * fly}deg) scale(${1 - 0.06 * show - 0.3 * fly})`;
          boxRef.current.style.opacity = String(1 - clamp01((leave - 0.65) / 0.35));
        }
        if (glintRef.current) {
          glintRef.current.style.transform = `translateX(${-130 + 260 * clamp01((after - 0.55) / 0.8)}%)`;
        }
      }

      if (time < CLOSE_END) frame = requestAnimationFrame(draw);
      else callbacks.current.onDone();
    };

    frame = requestAnimationFrame(draw);
    return () => {
      cancelAnimationFrame(frame);
      audio?.close();
    };
  }, []);

  const hidden = { backfaceVisibility: 'hidden', WebkitBackfaceVisibility: 'hidden' } as const;
  // tepi kertas yang terlihat di samping buku tertutup
  const edges = (direction: string) =>
    `linear-gradient(${direction}, #19235c 0 3px, transparent 3px calc(100% - 3px), #19235c calc(100% - 3px)), repeating-linear-gradient(${direction}, #f4ead0 0 2px, #b7a57b 2px 3px)`;
  const half = DEPTH / 2;

  return (
    <div ref={rootRef} className="pointer-events-none absolute inset-0 z-20" style={{ perspective: 2200 }}>
      {/* bayangan bergerak di halaman kanan */}
      <div
        ref={castRef}
        className="absolute inset-y-0 right-0"
        style={{ width: wide ? '50%' : '100%', opacity: 0, background: 'linear-gradient(to right, rgba(0,0,0,0.7), rgba(0,0,0,0.15))' }}
      />

      {/* lembar-lembar yang tersibak, lengkap dengan tulisannya */}
      <div ref={leavesRef} className="absolute inset-0">
        {leaves.map((leaf, i) => (
          <FoldPage
            key={i}
            order={i}
            className={`absolute inset-y-0 right-0 ${wide ? 'w-1/2' : 'w-full'}`}
            {...LEAVES[i]}
            // di HP lembar mulai dari setengah jalan agar tidak keluar layar
            from={wide ? 1 : 0.55}
            to={0}
            front={leaf.front}
            back={leaf.back}
          />
        ))}
      </div>

      {/* sampul depan beserta separuh tumpukan halaman, jatuh menutup */}
      <div
        ref={coverRef}
        className="absolute inset-y-0 right-0"
        style={{ width: wide ? '50%' : '100%', zIndex: 1, transformOrigin: 'left center', transformStyle: 'preserve-3d', transform: 'rotateY(-180deg)', opacity: wide ? 1 : 0 }}
      >
        <div className="absolute inset-0" style={{ ...hidden, transform: `translateZ(${half}px)` }}>
          {cover}
        </div>
        <div className="absolute inset-0" style={{ ...hidden, transform: 'rotateY(180deg)' }}>
          {wide && <div className="absolute -inset-y-2 -left-2 right-0 rounded-l-xl" style={{ backgroundImage: LEATHER }} />}
          <div className="relative h-full w-full">{inside}</div>
        </div>
        <div
          className="absolute inset-y-0"
          style={{ right: -half / 2, width: half, transform: `translateZ(${half / 2}px) rotateY(90deg)`, background: edges('90deg') }}
        />
        <div
          className="absolute left-0 right-0"
          style={{ top: -half / 2, height: half, transform: `translateZ(${half / 2}px) rotateX(90deg)`, background: edges('180deg') }}
        />
        <div
          className="absolute left-0 right-0"
          style={{ bottom: -half / 2, height: half, transform: `translateZ(${half / 2}px) rotateX(-90deg)`, background: edges('180deg') }}
        />
        <div
          ref={coverShadeRef}
          className="absolute inset-0 bg-black"
          style={{ transform: `translateZ(${half + 0.5}px)`, opacity: 0, ...hidden }}
        />
      </div>

      {/* buku tertutup berbentuk kotak 3D (tebalnya sama: DEPTH) */}
      <div
        ref={boxRef}
        className="absolute inset-y-0 right-0"
        style={{ width: wide ? '50%' : '100%', zIndex: 3, transformStyle: 'preserve-3d', visibility: 'hidden' }}
      >
        <div className="absolute inset-0 overflow-hidden rounded-r-xl" style={{ transform: `translateZ(${half}px)` }}>
          {cover}
          <div
            ref={glintRef}
            className="absolute inset-0"
            style={{ transform: 'translateX(-130%)', background: 'linear-gradient(112deg, transparent 38%, rgba(255,240,190,0.6) 50%, transparent 62%)' }}
          />
        </div>
        <div className="absolute inset-0 rounded-r-xl" style={{ transform: `translateZ(${-half}px)`, backgroundImage: LEATHER }} />
        {/* sisi kanan, atas, bawah: tumpukan kertas */}
        <div className="absolute inset-y-0" style={{ right: -half, width: DEPTH, transform: 'rotateY(90deg)', background: edges('90deg') }} />
        <div className="absolute left-0 right-0" style={{ top: -half, height: DEPTH, transform: 'rotateX(90deg)', background: edges('180deg') }} />
        <div className="absolute left-0 right-0" style={{ bottom: -half, height: DEPTH, transform: 'rotateX(-90deg)', background: edges('180deg') }} />
        {/* punggung buku */}
        <div className="absolute inset-y-0" style={{ left: -half, width: DEPTH, transform: 'rotateY(-90deg)', backgroundImage: LEATHER }} />
      </div>

      {/* debu yang tersembur dari sela halaman saat buku menghantam */}
      {slammed && (
        <div className="absolute inset-y-0 right-0" style={{ width: wide ? '50%' : '100%', transform: 'translateZ(40px)' }}>
          {dust.map((grainOfDust, i) => (
            <motion.span
              key={i}
              className="absolute rounded-full"
              style={{
                left: `${grainOfDust.left}%`,
                top: `${grainOfDust.top}%`,
                width: grainOfDust.size,
                height: grainOfDust.size,
                marginLeft: -grainOfDust.size / 2,
                marginTop: -grainOfDust.size / 2,
                background: 'radial-gradient(circle, rgba(226,208,170,0.75), rgba(226,208,170,0) 70%)',
              }}
              initial={{ x: 0, y: 0, scale: 0.3, opacity: 0 }}
              animate={{ x: grainOfDust.x, y: grainOfDust.y, scale: 2.2, opacity: [0, grainOfDust.opacity, 0] }}
              transition={{ duration: grainOfDust.duration, delay: grainOfDust.delay, ease: 'easeOut' }}
            />
          ))}
        </div>
      )}
    </div>
  );
}

// Buku kenangan: sampul terbuka, halaman bisa dibalik
function Book({
  edu,
  index,
  closing,
  onClosed,
  onClose,
}: {
  edu: EducationData;
  index: number;
  closing: boolean; // true = tombol silang sudah ditekan
  onClosed: () => void; // dipanggil setelah animasi menutup selesai
  onClose: () => void;
}) {
  const { t } = useLanguage();
  const reduceMotion = useReducedMotion();
  const wide = useWideScreen();
  const story = SCHOOL_STORIES.find((s) => s.match.test(edu.school)) ?? EMPTY_STORY;
  const [opened, setOpened] = useState(Boolean(reduceMotion)); // sampul sudah terbuka?
  const [current, setCurrent] = useState(0);
  const [turn, setTurn] = useState<1 | -1 | null>(null); // halaman yang sedang dibalik
  const pages = useBookPages(edu, story, index, (target) => {
    if (turn === null) setCurrent(target);
  });
  const [shut, setShut] = useState(false); // sampul sudah menutup rapat?

  // ditutup saat sampul belum sempat terbuka (atau animasi dimatikan): langsung keluar
  useEffect(() => {
    if (!closing) return;
    setTurn(null);
    if (!opened || reduceMotion) onClosed();
  }, [closing]);

  const step = wide ? 2 : 1;
  const page = current - (current % step);
  const canNext = page + step < pages.length;
  // jumlah lembar yang bisa dibalik mundur saat menutup (tidak pernah ada yang kembar)
  const turnedBack = Math.min(LEAVES.length, page / step);
  const canPrev = page > 0;

  // tekanan selagi halaman masih membalik disimpan, lalu dijalankan lebih cepat sesudahnya
  const queued = useRef<1 | -1 | null>(null);
  const [quick, setQuick] = useState(false);

  const flip = (direction: 1 | -1) => {
    if (!opened || closing) return;
    if (turn !== null) {
      queued.current = direction;
      return;
    }
    if ((direction === 1 && !canNext) || (direction === -1 && !canPrev)) return;
    if (reduceMotion) setCurrent(page + direction * step);
    else setTurn(direction);
  };

  const finishTurn = () => {
    if (turn === null) return;
    setCurrent(page + turn * step);
    setTurn(null);
  };

  useEffect(() => {
    if (turn !== null) return;
    const next = queued.current;
    queued.current = null;
    setQuick(next !== null);
    if (next !== null) flip(next);
  }, [turn]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
      if (e.key === 'ArrowRight') flip(1);
      if (e.key === 'ArrowLeft') flip(-1);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  });

  // ukur semua halaman bab lebih dulu, lalu pakai satu ukuran huruf terkecil untuk semuanya
  const boxRef = useRef<HTMLDivElement>(null);
  const measureRef = useRef<HTMLDivElement>(null);
  const [scale, setScale] = useState(1);
  const language = t('id', 'en');
  const isChapter = (node: React.ReactNode) => Boolean((node as any)?.props?.['data-chapter']);

  useLayoutEffect(() => {
    const box = boxRef.current;
    const measure = measureRef.current;
    if (!box || !measure) return;
    const fit = () => {
      measure.style.width = `${wide ? box.offsetWidth / 2 : box.offsetWidth}px`;
      measure.style.height = `${box.offsetHeight}px`;
      let smallest = 1;
      measure.querySelectorAll<HTMLElement>('[data-page-body]').forEach((body) => {
        smallest = Math.min(smallest, fitPage(body));
      });
      setScale(smallest);
    };
    fit();
    const observer = new ResizeObserver(fit);
    observer.observe(box);
    document.fonts?.ready.then(fit);
    return () => observer.disconnect();
  }, [wide, edu.school, language]);

  const paper = (i: number, side: 'left' | 'right') => (
    <Paper side={side} number={i < pages.length ? i + 1 : undefined} scale={isChapter(pages[i]) ? scale : 1}>
      {pages[i]}
    </Paper>
  );

  // sisi belakang lembar di HP: tulisan halaman depannya tampak samar menembus kertas
  const showThrough = (i: number) => (
    <div className="relative h-full w-full">
      <Paper side="left" />
      <div className="absolute inset-0" style={{ opacity: 0.24, transform: 'scaleX(-1)' }}>
        {paper(i, 'right')}
      </div>
    </div>
  );

  // Halaman yang terlihat di bawah lembaran yang sedang dibalik
  const leftIndex = turn === -1 ? page - 2 : page;
  const rightIndex = turn === 1 ? page + 3 : page + 1;
  const singleIndex = turn === 1 ? page + 1 : page;

  const cover = (
    <BookCover school={edu.school} year={edu.year} logo={edu.logo} label={t('Buku Kenangan', 'Memory Book')} />
  );

  const navButton =
    'flex h-11 w-11 items-center justify-center rounded-full bg-white/15 text-white transition-colors hover:bg-accent hover:text-dark disabled:opacity-25 disabled:hover:bg-white/15 disabled:hover:text-white';

  return (
    <div
      onClick={(e) => e.stopPropagation()}
      className="flex w-full max-w-5xl flex-col items-center gap-4 [--book-h:min(calc(100svh_-_140px),620px)] md:[--book-h:min(calc(100svh_-_108px),620px)] [@media(max-height:499px)]:![--book-h:calc(100svh_-_100px)]"
    >
      {/* Buku: saat tertutup digeser agar tetap di tengah, lalu bergeser ketika dibuka */}
      <motion.div
        initial={{ opacity: 0, y: 220, rotateX: 45, scale: 0.6, x: wide ? '-25%' : '0%' }}
        animate={{ opacity: 1, y: 0, rotateX: 0, scale: 1, x: closing && wide ? '-25%' : '0%' }}
        transition={{
          duration: 0.8,
          ease: [0.22, 1, 0.36, 1],
          x: { duration: closing ? 1.25 : 1.3, delay: closing ? 0 : COVER_DELAY, ease: [0.45, 0.05, 0.25, 1] },
        }}
        onPanEnd={(_: Event, info: { offset: { x: number } }) => {
          if (Math.abs(info.offset.x) > 50) flip(info.offset.x < 0 ? 1 : -1);
        }}
        className="relative h-[var(--book-h)] w-full"
        // lebar mengikuti tinggi agar tiap halaman berbanding 0,7 seperti buku asli
        style={{ maxWidth: `calc(var(--book-h) * ${wide ? 1.4 : window.innerHeight < 500 ? 1.7 : 0.69})`, transformPerspective: 1800, touchAction: 'pan-y' }}
      >
        <div ref={boxRef} className="relative h-full w-full" style={{ perspective: 2200 }}>
          {/* halaman bayangan (tak terlihat) untuk menentukan ukuran huruf bersama */}
          <div ref={measureRef} aria-hidden="true" className="pointer-events-none invisible absolute left-0 top-0">
            {pages.map((node, i) =>
              isChapter(node) ? (
                <div key={i} className="absolute inset-0">
                  <Paper side="right" number={i + 1}>
                    {node}
                  </Paper>
                </div>
              ) : null,
            )}
          </div>

          {/* lapisan buku terbuka (disembunyikan setelah sampul tertutup) */}
          <div className={`absolute inset-0 ${shut ? 'invisible' : ''}`}>
          {/* sampul belakang + tumpukan tepi kertas */}
          <div
            aria-hidden="true"
            className={`absolute -inset-y-2 -right-2 rounded-xl shadow-[0_40px_60px_-15px_rgba(0,0,0,0.8)] ${
              (opened && !closing) || !wide ? '-left-2' : 'left-1/2'
            }`}
            style={{ backgroundImage: LEATHER }}
          />
          <div
            aria-hidden="true"
            className={`absolute inset-y-0 right-0 rounded-r-xl ${(opened && !closing) || !wide ? 'left-0 rounded-l-xl' : 'left-1/2'}`}
            style={{
              boxShadow:
                '2px 2px 0 #efe4c6, 3px 3px 0 #b9a97f, 4px 4px 0 #efe4c6, 5px 5px 0 #b9a97f, 6px 6px 0 #efe4c6',
            }}
          />

          {/* halaman diam */}
          {wide ? (
            <>
              <div className={`absolute inset-y-0 left-0 w-1/2 ${opened && !closing ? '' : 'invisible'}`}>{paper(leftIndex, 'left')}</div>
              <div className="absolute inset-y-0 right-0 w-1/2">{paper(rightIndex, 'right')}</div>
            </>
          ) : (
            <div className="absolute inset-0">{paper(singleIndex, 'right')}</div>
          )}

          </div>

          {/* animasi menutup buku */}
          {closing && opened && (
            <ClosingBook
              wide={wide}
              cover={cover}
              // halaman di bawah lembar yang dibalik mundur, agar urutannya tetap benar
              inside={wide ? paper(page - 2 * turnedBack, 'left') : showThrough(page)}
              leaves={Array.from({ length: turnedBack }, (_, k) =>
                wide
                  ? { front: paper(page - 2 * k - 1, 'right'), back: paper(page - 2 * k, 'left') }
                  : { front: paper(page - 1 - k, 'right'), back: showThrough(page - 1 - k) },
              )}
              onSlam={() => setShut(true)}
              onDone={onClosed}
            />
          )}

          {/* lembaran yang sedang dibalik */}
          {turn !== null && (
            <FoldPage
              key={`${page}-${turn}`}
              className={`absolute inset-y-0 right-0 z-20 ${wide ? 'w-1/2' : 'w-full'}`}
              from={turn === 1 ? 0 : 1}
              to={turn === 1 ? 1 : 0}
              duration={quick ? 0.5 : 1.05}
              front={paper(turn === 1 ? (wide ? page + 1 : page) : page - 1, 'right')}
              back={wide ? paper(turn === 1 ? page + 2 : page, 'left') : showThrough(turn === 1 ? page : page - 1)}
              onDone={finishTurn}
            />
          )}

          {/* sampul depan yang membuka */}
          {!opened && (
            <Sheet
              half={wide}
              from={0}
              to={-180}
              delay={COVER_DELAY}
              front={cover}
              back={wide ? paper(0, 'left') : <Paper side="left" />}
              onDone={() => setOpened(true)}
            />
          )}

        </div>
      </motion.div>

      {/* Navigasi halaman */}
      <div className={`flex items-center gap-4 ${opened && !closing ? '' : 'invisible'}`}>
        <button type="button" onClick={() => flip(-1)} disabled={!canPrev} aria-label={t('Halaman sebelumnya', 'Previous page')} className={navButton}>
          <ChevronLeft size={22} />
        </button>
        <span className="min-w-20 text-center text-sm italic text-white/80">
          {Math.min(page + step, pages.length)} / {pages.length}
        </span>
        <button type="button" onClick={() => flip(1)} disabled={!canNext} aria-label={t('Halaman berikutnya', 'Next page')} className={navButton}>
          <ChevronRight size={22} />
        </button>
      </div>
    </div>
  );
}

// Latar gelap tempat buku ditampilkan
function StoryModal({
  items,
  openIndex,
  onClose,
}: {
  items: EducationData[];
  openIndex: number | null;
  onClose: () => void;
}) {
  const { t } = useLanguage();
  const isOpen = openIndex !== null;
  const dialogRef = useRef<HTMLDivElement>(null);
  useBookFonts();
  useFocusTrap(dialogRef, isOpen);
  const [closing, setClosing] = useState(false);

  // tombol silang / Esc / klik latar: tutup buku dulu, baru popup menghilang
  const requestClose = () => setClosing(true);
  const finishClose = () => {
    onClose();
    setClosing(false); // siap untuk dibuka lagi
  };

  // Kunci scroll halaman, lalu kembalikan fokus ke kartu saat ditutup
  useEffect(() => {
    if (!isOpen) return;
    const opener = document.activeElement as HTMLElement | null;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    dialogRef.current?.focus();

    return () => {
      document.body.style.overflow = previousOverflow;
      opener?.focus({ preventScroll: true });
    };
  }, [isOpen]);

  return createPortal(
    <AnimatePresence>
      {openIndex !== null && items[openIndex] && (
        <motion.div
          ref={dialogRef}
          role="dialog"
          aria-modal="true"
          aria-label={items[openIndex].school}
          tabIndex={-1}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={requestClose}
          className="fixed inset-0 z-[100] flex items-center justify-center overflow-hidden px-4 pb-4 pt-16 outline-none [overflow-wrap:anywhere] md:p-4 [@media(max-height:499px)]:!p-2"
          style={{ background: 'radial-gradient(circle at center, rgba(48,34,17,0.965), rgba(5,5,12,0.99) 75%)' }}
        >
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              requestClose();
            }}
            aria-label={t('Tutup', 'Close')}
            className="absolute right-4 top-3 z-30 rounded-full md:top-4 bg-white/15 p-2 text-white transition-colors hover:bg-white/30"
          >
            <X size={22} />
          </button>
          <Book
            edu={items[openIndex]}
            index={openIndex}
            closing={closing}
            onClosed={finishClose}
            onClose={requestClose}
          />
        </motion.div>
      )}
    </AnimatePresence>,
    document.body
  );
}

// Satu item pendidikan di timeline dengan animasi stagger & interaktif
function EducationItem({
  edu,
  index,
  onOpen,
}: {
  edu: EducationData;
  index: number;
  onOpen: () => void;
}) {
  const { t } = useLanguage();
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
          whileTap={{ scale: 0.97 }}
          role="button"
          tabIndex={0}
          aria-haspopup="dialog"
          onClick={onOpen}
          onKeyDown={(e: React.KeyboardEvent) => {
            if (e.key === 'Enter' || e.key === ' ') {
              e.preventDefault();
              onOpen();
            }
          }}
          style={{ transformPerspective: 1000 }}
          className="bg-background p-4 sm:p-8 md:p-10 rounded-[1.5rem] sm:rounded-[2rem] border border-gray-100 flex flex-col md:flex-row justify-between md:items-center gap-5 sm:gap-6 shadow-xs hover:shadow-2xl hover:shadow-primary/10 hover:border-primary/30 transition-[box-shadow,border-color] duration-300 relative overflow-hidden cursor-pointer outline-none focus-visible:ring-4 focus-visible:ring-primary/40"
        >
          {/* Efek glowing ambient di sudut kartu saat di-hover */}
          <div className="pointer-events-none absolute -right-20 -top-20 w-52 h-52 rounded-full bg-primary/5 blur-3xl group-hover:bg-primary/15 transition-all duration-500" />

          {/* Kilau yang menyapu kartu saat di-hover */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-y-0 -left-1/2 w-1/3 -skew-x-12 bg-gradient-to-r from-transparent via-primary/10 to-transparent transition-all duration-700 group-hover:left-[130%]"
          />

          {/* Kiri: logo + sekolah, jurusan, prestasi */}
          <div className="relative z-10 flex min-w-0 flex-col items-start gap-4 sm:gap-5 md:flex-row">
            <SchoolLogo src={edu.logo} name={edu.school} index={index} />

            <div className="min-w-0">
              <h4 className="font-black text-lg sm:text-2xl md:text-3xl text-dark tracking-tight mb-2 [overflow-wrap:anywhere] group-hover:text-primary transition-colors duration-300">
                {edu.school}
              </h4>

              {/* Jurusan (hanya tampil jika ada) */}
              {edu.major && (
                <p className="text-base sm:text-xl text-primary font-bold mb-3 sm:mb-4 [overflow-wrap:anywhere]">
                  {edu.major}
                </p>
              )}

              {/* Prestasi / Organisasi dengan animasi hover halus */}
              {edu.achievements && (
                <motion.p
                  whileHover={{ scale: 1.02, x: 3 }}
                  className="text-muted font-medium bg-surface-white inline-flex items-center gap-2 max-w-full [overflow-wrap:anywhere] px-3 sm:px-4 py-2 rounded-2xl sm:rounded-full border border-gray-200 text-xs sm:text-sm shadow-xs group-hover:border-primary/20 transition-all duration-300"
                >
                  <Sparkles size={13} className="text-primary shrink-0" />
                  <span>{edu.achievements}</span>
                </motion.p>
              )}

              {/* Petunjuk bahwa kartu bisa diklik */}
              <span
                className="mt-4 flex w-fit items-center gap-1.5 text-xs font-black uppercase tracking-wider text-primary sm:text-sm"
              >
                <BookOpen size={15} />
                {t('Baca ceritaku', 'Read my story')}
                <ChevronRight size={15} />
              </span>
            </div>
          </div>

          {/* Kanan: tag tahun dengan animasi scale & status aktif */}
          <motion.div
            whileHover={{ scale: 1.08 }}
            // di HP tahun diletakkan sejajar dengan logo, di pojok kanan atas
            className="z-10 shrink-0 max-md:absolute max-md:right-3 max-md:top-[26px] max-md:sm:right-8 max-md:sm:top-[42px] md:relative md:text-right"
          >
            <div
              className={`inline-flex items-center gap-2 px-3 py-1.5 md:px-5 md:py-2 rounded-full font-bold text-xs sm:text-sm tracking-wider shadow-sm transition-all duration-300 ${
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

  // Sekolah yang ceritanya sedang dibuka (null = popup tertutup)
  const [openIndex, setOpenIndex] = useState<number | null>(null);

  // Garis timeline terisi mengikuti scroll
  const timelineRef = useRef<HTMLDivElement>(null);
  const { scrollYProgress } = useScroll({ target: timelineRef, offset: ['start 65%', 'end 65%'] });
  const progress = useSpring(scrollYProgress, { stiffness: 90, damping: 22 });
  const capTop = useTransform(progress, [0, 1], ['0%', '100%']);
  const capOpacity = useTransform(progress, [0, 0.05], [0, 1]); // topi tidak menimpa titik pertama

  return (
    <MotionConfig reducedMotion="user">
    <section id="education" className="relative isolate overflow-hidden py-14 md:py-32 px-4 sm:px-6 bg-surface-white border-t border-gray-100 [overflow-wrap:anywhere]">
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
        <div ref={timelineRef} className="relative space-y-6 md:space-y-8">
          <div className="absolute left-4 sm:left-5 md:left-8 top-4 bottom-4 w-1 -translate-x-1/2 bg-gray-200/70 rounded-full" />

          {/* Garis berwarna yang mengisi sesuai scroll */}
          <motion.div
            aria-hidden="true"
            style={{ scaleY: progress }}
            className="absolute bottom-4 left-4 top-4 -ml-0.5 w-1 origin-top rounded-full bg-gradient-to-b from-primary to-accent sm:left-5 md:left-8"
          />

          {/* Topi wisuda yang berjalan di ujung garis */}
          <div aria-hidden="true" className="pointer-events-none absolute bottom-4 left-4 top-4 z-20 sm:left-5 md:left-8">
            <motion.div style={{ top: capTop, opacity: capOpacity }} className="absolute left-0">
              <div className="flex h-8 w-8 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full bg-dark text-accent shadow-lg">
                <GraduationCap size={17} />
              </div>
            </motion.div>
          </div>

          {config.education.map((edu, i) => (
            <EducationItem key={i} edu={edu} index={i} onOpen={() => setOpenIndex(i)} />
          ))}
        </div>
      </div>

      {/* Popup cerita sekolah */}
      <StoryModal
        items={config.education}
        openIndex={openIndex}
        onClose={() => setOpenIndex(null)}
      />
    </section>
    </MotionConfig>
  );
}