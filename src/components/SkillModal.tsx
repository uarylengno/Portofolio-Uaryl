import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { AnimatePresence, motion, useInView, useReducedMotion, useSpring } from 'motion/react';
import { ArrowLeft, ArrowRight, Database, Network, Terminal, X, type LucideIcon } from 'lucide-react';

import { useLanguage } from '../contexts/LanguageContext';
import { SKILL_DETAILS } from './skillDetails';

export type SkillItem = { name: string; logo?: string };
export type SkillSelection = { name: string; x: number; y: number }; // x, y = titik klik

// Ikon untuk keahlian tanpa logo
const FALLBACK: Record<string, LucideIcon> = {
  Networking: Network,
  'Database Management': Database,
  Linux: Terminal,
};

// Dua warna gradasi untuk tiap keahlian
const THEME: Record<string, [string, string]> = {
  HTML: ['#e44d26', '#f59e0b'], CSS: ['#1d4ed8', '#06b6d4'], JavaScript: ['#b45309', '#f59e0b'],
  PHP: ['#4f46e5', '#a78bfa'], Python: ['#1d5f99', '#eab308'], Figma: ['#7c3aed', '#fb7185'],
  'Ibis Paint X': ['#0f766e', '#22d3ee'], 'Infinite Design': ['#be185d', '#fb923c'], Canva: ['#06b6d4', '#8b5cf6'],
  PixelLab: ['#c2410c', '#f43f5e'], Networking: ['#0369a1', '#22c55e'], 'Database Management': ['#047857', '#14b8a6'],
  Linux: ['#334155', '#eab308'], 'Video Editing': ['#111827', '#ec4899'], 'UI/UX Design': ['#6d28d9', '#06b6d4'],
};
const themeOf = (name: string) => THEME[name] ?? (['#250BF0', '#06b6d4'] as [string, string]);

// Warna-warni untuk daftar dan kartu
const PALETTE = ['#e11d48', '#ea580c', '#ca8a04', '#16a34a', '#0891b2', '#2563eb', '#7c3aed', '#c026d3'];

function SkillLogo({ skill, size }: { skill: SkillItem; size: number }) {
  const Icon = FALLBACK[skill.name];
  if (skill.logo) return <img src={skill.logo} alt="" style={{ width: size, height: size }} className="object-contain" />;
  return Icon ? <Icon size={size} aria-hidden="true" style={{ color: themeOf(skill.name)[0] }} /> : null;
}

// Gelembung kaca: menyembur dari logo, melayang, saling memantul, dan menjauhi kursor
function Bubbles() {
  const ref = useRef<HTMLCanvasElement>(null);
  const reduceMotion = useReducedMotion();

  useEffect(() => {
    const canvas = ref.current;
    const ctx = canvas?.getContext('2d');
    const host = canvas?.parentElement;
    if (!canvas || !ctx || !host || reduceMotion) return;

    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    let w = host.clientWidth;
    let h = host.clientHeight;
    const resize = () => {
      w = host.clientWidth;
      h = host.clientHeight;
      canvas.width = w * dpr;
      canvas.height = h * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();
    const observer = new ResizeObserver(resize);
    observer.observe(host);

    const pointer = { x: -999, y: -999 };
    const move = (e: PointerEvent) => {
      const box = host.getBoundingClientRect();
      pointer.x = e.clientX - box.left;
      pointer.y = e.clientY - box.top;
    };
    const leave = () => (pointer.x = pointer.y = -999);
    host.addEventListener('pointermove', move);
    host.addEventListener('pointerleave', leave);

    const balls = Array.from({ length: 22 }, () => {
      const angle = Math.random() * Math.PI * 2;
      const speed = 120 + Math.random() * 260;
      return {
        x: 70, y: h * 0.4, r: 4 + Math.random() * 15, phase: Math.random() * 6.28,
        vx: Math.cos(angle) * speed, vy: Math.sin(angle) * speed,
      };
    });

    let frame = 0;
    let last = performance.now();
    const tick = (now: number) => {
      const dt = Math.min((now - last) / 1000, 0.033);
      last = now;
      ctx.clearRect(0, 0, w, h);

      for (const b of balls) {
        const drag = Math.exp(-1.4 * dt); // hambatan udara
        b.vx = b.vx * drag + Math.sin(now / 900 + b.phase) * 14 * dt;
        b.vy = b.vy * drag - (6 + b.r) * dt; // daya apung
        const dx = b.x - pointer.x, dy = b.y - pointer.y;
        const dist = Math.hypot(dx, dy);
        if (dist < 90 && dist > 0) {
          b.vx += (dx / dist) * (90 - dist) * 9 * dt;
          b.vy += (dy / dist) * (90 - dist) * 9 * dt;
        }
        b.x += b.vx * dt;
        b.y += b.vy * dt;
        if (b.x < b.r || b.x > w - b.r) { b.x = Math.min(Math.max(b.x, b.r), w - b.r); b.vx *= -0.7; }
        if (b.y > h - b.r && b.vy > 0) { b.y = h - b.r; b.vy *= -0.7; }
        if (b.y < -b.r) b.y = h + b.r; // muncul lagi dari bawah
      }
      // Tumbukan antar gelembung
      for (let i = 0; i < balls.length; i++) {
        for (let j = i + 1; j < balls.length; j++) {
          const a = balls[i], b = balls[j];
          const dx = b.x - a.x, dy = b.y - a.y;
          const d = Math.hypot(dx, dy) || 1;
          const overlap = a.r + b.r - d;
          if (overlap <= 0) continue;
          const nx = dx / d, ny = dy / d;
          a.vx -= nx * overlap * 2; a.vy -= ny * overlap * 2;
          b.vx += nx * overlap * 2; b.vy += ny * overlap * 2;
        }
      }
      for (const b of balls) {
        const g = ctx.createRadialGradient(b.x - b.r * 0.35, b.y - b.r * 0.4, 0, b.x, b.y, b.r);
        g.addColorStop(0, 'rgba(255,255,255,.75)');
        g.addColorStop(0.3, 'rgba(255,255,255,.16)');
        g.addColorStop(0.85, 'rgba(255,255,255,.08)');
        g.addColorStop(1, 'rgba(255,255,255,.45)');
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(b.x, b.y, b.r, 0, Math.PI * 2);
        ctx.fill();
      }
      frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);

    return () => {
      cancelAnimationFrame(frame);
      observer.disconnect();
      host.removeEventListener('pointermove', move);
      host.removeEventListener('pointerleave', leave);
    };
  }, [reduceMotion]);

  return <canvas ref={ref} aria-hidden="true" className="pointer-events-none absolute inset-0 h-full w-full" />;
}

// Logo 3D: miring mengikuti kursor, melayang, bayangannya ikut mengecil
function Logo3D({ skill }: { skill: SkillItem }) {
  const reduceMotion = useReducedMotion();
  const rx = useSpring(0, { stiffness: 180, damping: 14 });
  const ry = useSpring(0, { stiffness: 180, damping: 14 });
  const float = { duration: 3.6, repeat: Infinity, ease: 'easeInOut' as const };

  return (
    <div
      className="relative w-20 shrink-0"
      onPointerMove={(e) => {
        const box = e.currentTarget.getBoundingClientRect();
        ry.set(((e.clientX - box.left) / box.width - 0.5) * 40);
        rx.set(((e.clientY - box.top) / box.height - 0.5) * -40);
      }}
      onPointerLeave={() => { rx.set(0); ry.set(0); }}
    >
      <motion.div
        initial={{ y: -90, rotate: -25, opacity: 0 }}
        animate={{ y: 0, rotate: 0, opacity: 1 }}
        transition={{ type: 'spring', stiffness: 260, damping: 11, delay: 0.15 }}
      >
        <motion.div animate={reduceMotion ? undefined : { y: [0, -8, 0] }} transition={float}>
          <motion.div
            style={{ rotateX: rx, rotateY: ry, transformPerspective: 500 }}
            className="relative flex h-20 w-20 items-center justify-center overflow-hidden rounded-3xl bg-white shadow-2xl"
          >
            <SkillLogo skill={skill} size={46} />
            <motion.span
              aria-hidden="true"
              className="pointer-events-none absolute inset-y-0 w-6 -skew-x-12 bg-white/70 blur-sm"
              initial={{ left: '-50%' }}
              animate={{ left: '150%' }}
              transition={{ duration: 0.9, repeat: Infinity, repeatDelay: 3 }}
            />
          </motion.div>
        </motion.div>
      </motion.div>
      <motion.span
        aria-hidden="true"
        className="mx-auto mt-3 block h-2 w-14 rounded-full bg-black/40 blur-md"
        animate={reduceMotion ? undefined : { scaleX: [1, 0.75, 1], opacity: [0.8, 0.45, 0.8] }}
        transition={float}
      />
    </div>
  );
}

// Warna sintaks sederhana
const TOKEN = /(\/\/.*|#\s.*|"[^"\n]*"?|'[^'\n]*'?|<\/?[\w!]+|\/?>|\b(?:function|echo|print|alert|CREATE|TABLE|DATABASE|INSERT|INTO|VALUES|SELECT|FROM|PRIMARY|KEY)\b|\b\d+\b)/g;
const tokenColor = (part: string) =>
  /^(\/\/|#\s)/.test(part) ? '#64748b'
  : /^["']/.test(part) ? '#86efac'
  : /^<|>$/.test(part) ? '#f472b6'
  : /^\d/.test(part) ? '#fdba74'
  : '#7dd3fc';
const highlight = (code: string) =>
  code.split(TOKEN).map((part, i) =>
    i % 2 ? <span key={i} style={{ color: tokenColor(part) }}>{part}</span> : part,
  );

// Jendela kode: mulai mengetik saat terlihat
function CodeWindow({ code, name }: { code: string; name: string }) {
  const reduceMotion = useReducedMotion();
  const ref = useRef<HTMLDivElement>(null);
  const visible = useInView(ref, { once: true, amount: 0.3 });
  const [length, setLength] = useState(0);

  useEffect(() => {
    if (reduceMotion) return setLength(code.length);
    if (!visible) return;
    let timer = 0;
    // Jeda tidak rata, seperti orang mengetik
    const type = () => {
      setLength((n) => Math.min(n + 1, code.length));
      timer = window.setTimeout(type, Math.random() < 0.07 ? 110 : 12 + Math.random() * 22);
    };
    type();
    return () => window.clearTimeout(timer);
  }, [code, visible, reduceMotion]);

  return (
    <div ref={ref} className="overflow-hidden rounded-2xl bg-[#0f1424] shadow-xl">
      <div className="flex items-center gap-1.5 border-b border-white/10 px-4 py-3">
        <span className="h-2.5 w-2.5 rounded-full bg-red-400" />
        <span className="h-2.5 w-2.5 rounded-full bg-yellow-300" />
        <span className="h-2.5 w-2.5 rounded-full bg-green-400" />
        <span className="ml-3 text-xs font-medium text-white/50">{name}</span>
      </div>
      <div className="grid overflow-x-auto p-4 font-mono text-xs leading-relaxed sm:text-[13px]">
        <pre aria-hidden="true" className="invisible col-start-1 row-start-1">{code}</pre>
        <pre className="col-start-1 row-start-1 text-slate-100">
          {highlight(code.slice(0, length))}
          {length < code.length && <span className="animate-pulse text-white">|</span>}
        </pre>
      </div>
    </div>
  );
}

function Heading({ text, colors }: { text: string; colors: [string, string] }) {
  return (
    <h4 className="mb-4 flex items-center gap-3 text-sm font-black text-dark">
      <motion.span
        className="h-1.5 rounded-full"
        style={{ background: `linear-gradient(90deg, ${colors[0]}, ${colors[1]})` }}
        initial={{ width: 0 }}
        whileInView={{ width: 32 }}
        viewport={{ once: true }}
        transition={{ duration: 0.6, delay: 0.15 }}
      />
      {text}
    </h4>
  );
}

// Muncul saat digulir ke dalam pandangan
const reveal = (delay = 0) => ({
  initial: { opacity: 0, y: 24 },
  whileInView: { opacity: 1, y: 0, transition: { type: 'spring' as const, stiffness: 170, damping: 20, delay } },
  viewport: { once: true, amount: 0.15 },
});

function Article({ skill }: { skill: SkillItem }) {
  const { t } = useLanguage();
  const detail = SKILL_DETAILS[skill.name];
  const colors = themeOf(skill.name);
  const gradient = `linear-gradient(135deg, ${colors[0]}, ${colors[1]})`;
  if (!detail) return null;

  return (
    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0, x: -30, transition: { duration: 0.15 } }}>
      {/* Kepala berwarna dengan gelembung dan ombak */}
      <motion.div
        className="relative overflow-hidden px-6 pb-10 pt-6 text-white sm:px-10 sm:pb-14 sm:pt-9"
        style={{ background: `linear-gradient(120deg, ${colors[0]}, ${colors[1]}, ${colors[0]})`, backgroundSize: '220% 220%' }}
        animate={{ backgroundPosition: ['0% 50%', '100% 50%', '0% 50%'] }}
        transition={{ duration: 10, repeat: Infinity, ease: 'easeInOut' }}
      >
        <Bubbles />
        <div className="relative flex items-center gap-4 sm:block">
          <Logo3D skill={skill} />
          <div className="min-w-0 flex-1">
          <motion.h3 {...reveal(0.2)} className="break-words text-2xl sm:mt-3 font-black tracking-tight drop-shadow-md sm:text-4xl">
            {skill.name}
          </motion.h3>
          <motion.p {...reveal(0.28)} className="mt-1 text-sm font-bold text-white drop-shadow sm:text-base">
            {detail.tagline}
          </motion.p>
          </div>
        </div>
        <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 bottom-0 h-7 overflow-hidden">
          {[{ time: 9, opacity: 0.4 }, { time: 6, opacity: 1 }].map((wave) => (
            <motion.svg
              key={wave.time}
              viewBox="0 0 1440 40"
              preserveAspectRatio="none"
              className="absolute bottom-0 left-0 h-full w-[200%] fill-white"
              style={{ opacity: wave.opacity }}
              animate={{ x: ['0%', '-50%'] }}
              transition={{ duration: wave.time, repeat: Infinity, ease: 'linear' }}
            >
              <path d="M0 22C120 0 240 0 360 22S600 44 720 22S960 0 1080 22S1320 44 1440 22V40H0Z" />
            </motion.svg>
          ))}
        </div>
      </motion.div>

      <div className="space-y-10 px-6 py-7 sm:px-10">
        <motion.p {...reveal(0.3)} className="text-base font-medium leading-7 text-dark/75">
          {detail.definition}
        </motion.p>

        <section>
          <Heading text={t('Yang bisa dilakukan', 'What it does')} colors={colors} />
          <ul className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            {detail.functions.map((item, i) => {
              const color = PALETTE[i % PALETTE.length];
              return (
                <motion.li
                  key={item}
                  {...reveal((i % 2) * 0.08)}
                  whileHover={{ x: 5, transition: { type: 'spring', stiffness: 400, damping: 18 } }}
                  className="flex items-center gap-3 rounded-2xl p-3 text-sm font-bold text-dark/80"
                  style={{ backgroundColor: `${color}14` }}
                >
                  <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl text-white shadow-md" style={{ backgroundColor: color }}>
                    <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round">
                      <motion.path
                        d="M5 13l4 4L19 7"
                        initial={{ pathLength: 0 }}
                        whileInView={{ pathLength: 1 }}
                        viewport={{ once: true }}
                        transition={{ duration: 0.5, delay: 0.25 + i * 0.07 }}
                      />
                    </svg>
                  </span>
                  {item}
                </motion.li>
              );
            })}
          </ul>
        </section>

        <section>
          <Heading text={t('Konsep penting', 'Key concepts')} colors={colors} />
          <dl className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            {detail.concepts.map(([term, text], i) => {
              const color = PALETTE[(i + 3) % PALETTE.length];
              return (
                <motion.div
                  key={term}
                  initial={{ opacity: 0, rotateX: -80, y: 20 }}
                  whileInView={{ opacity: 1, rotateX: 0, y: 0, transition: { type: 'spring', stiffness: 150, damping: 15, delay: (i % 2) * 0.1 } }}
                  viewport={{ once: true }}
                  whileHover={{ y: -5, rotate: i % 2 ? 1 : -1, transition: { type: 'spring', stiffness: 350, damping: 15 } }}
                  style={{ transformPerspective: 700, background: `linear-gradient(135deg, ${color}1f, ${color}08)`, borderColor: `${color}55` }}
                  className="rounded-2xl border p-4"
                >
                  <dt className="break-words font-mono text-sm font-bold" style={{ color }}>{term}</dt>
                  <dd className="mt-1 text-xs font-medium leading-5 text-dark/70">{text}</dd>
                </motion.div>
              );
            })}
          </dl>
        </section>

        <motion.section {...reveal()}>
          <Heading text={t('Contoh penerapan', 'In practice')} colors={colors} />
          <p className="mb-4 text-sm font-medium leading-6 text-dark/75">{detail.example}</p>
          {detail.code && <CodeWindow code={detail.code} name={skill.name} />}
        </motion.section>

        <motion.blockquote
          {...reveal()}
          className="relative overflow-hidden rounded-3xl p-6 text-lg font-black leading-7 text-white shadow-xl"
          style={{ background: gradient }}
        >
          <span className="relative drop-shadow">{detail.conclusion}</span>
          <motion.span
            aria-hidden="true"
            className="pointer-events-none absolute inset-y-0 w-1/4 -skew-x-12 bg-white/25 blur-md"
            initial={{ left: '-40%' }}
            animate={{ left: '140%' }}
            transition={{ duration: 1.4, repeat: Infinity, repeatDelay: 2.2 }}
          />
        </motion.blockquote>
      </div>
    </motion.div>
  );
}

export default function SkillModal({
  selected,
  skills,
  onSelect,
  onClose,
}: {
  selected: SkillSelection | null;
  skills: SkillItem[];
  onSelect: (next: SkillSelection) => void;
  onClose: () => void;
}) {
  const { t } = useLanguage();
  const reduceMotion = useReducedMotion();
  const scrollRef = useRef<HTMLDivElement>(null);
  const navRef = useRef<HTMLElement>(null);
  const closeRef = useRef<HTMLButtonElement>(null);
  const index = skills.findIndex((s) => s.name === selected?.name);

  const choose = (name: string) => selected && onSelect({ ...selected, name });
  const step = (dir: 1 | -1) => choose(skills[(index + dir + skills.length) % skills.length].name);

  const isOpen = !!selected;
  useEffect(() => {
    if (!isOpen) return;
    const opener = document.activeElement as HTMLElement | null; // pill yang diklik
    closeRef.current?.focus();
    return () => opener?.focus({ preventScroll: true });
  }, [isOpen]);

  // Esc menutup, panah kiri/kanan berpindah, scroll halaman dikunci
  useEffect(() => {
    if (!selected) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
      if (e.key === 'ArrowLeft') step(-1);
      if (e.key === 'ArrowRight') step(1);
    };
    document.addEventListener('keydown', onKey);
    document.body.style.overflow = 'hidden';
    return () => {
      document.removeEventListener('keydown', onKey);
      document.body.style.overflow = '';
    };
  });

  // Saat ganti keahlian: isi kembali ke atas, menu aktif tetap terlihat
  useEffect(() => {
    scrollRef.current?.scrollTo({ top: 0 });
    const frame = requestAnimationFrame(() =>
      navRef.current?.querySelector('[aria-current="true"]')?.scrollIntoView({ block: 'nearest', inline: 'center' }),
    );
    return () => cancelAnimationFrame(frame);
  }, [selected?.name]);

  // Pop-up tumbuh dari posisi pill yang diklik
  const from =
    reduceMotion || !selected
      ? { opacity: 0 }
      : { opacity: 0, scale: 0.3, x: selected.x - window.innerWidth / 2, y: selected.y - window.innerHeight / 2 };

  return createPortal(
    <AnimatePresence>
      {selected && index >= 0 && (
        <motion.div
          key="skill-modal"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={onClose}
          className="fixed inset-0 z-[100] flex items-center justify-center bg-slate-950/70 p-3 backdrop-blur-md sm:p-6"
        >
          <motion.div
            role="dialog"
            aria-modal="true"
            aria-label={selected.name}
            initial={from}
            animate={{ opacity: 1, scale: 1, x: 0, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, y: 20, transition: { duration: 0.2 } }}
            transition={{ type: 'spring', stiffness: 210, damping: 26 }}
            onClick={(e) => e.stopPropagation()}
            className="relative flex h-[min(90svh,44rem)] w-full max-w-4xl flex-col overflow-hidden rounded-3xl bg-white text-dark shadow-2xl md:flex-row"
          >
            {/* ---------- Menu keahlian ---------- */}
            <aside
              className="flex shrink-0 flex-col text-white transition-colors duration-700 md:w-60"
              style={{ backgroundColor: '#0f1424', backgroundImage: `linear-gradient(180deg, ${themeOf(selected.name)[0]}55, transparent 70%)` }}
            >
              <p className="hidden px-5 pb-2 pt-6 text-xs font-bold text-white/40 md:block">
                {t('Keahlian', 'Skills')} · {index + 1}/{skills.length}
              </p>
              <nav ref={navRef} className="flex gap-1 overflow-x-auto p-3 pr-16 md:min-h-0 md:flex-1 md:flex-col md:overflow-y-auto md:pr-3">
                {skills.map((item) => {
                  const isActive = item.name === selected.name;
                  return (
                    <button
                      key={item.name}
                      type="button"
                      aria-current={isActive}
                      onClick={() => choose(item.name)}
                      className={`relative flex shrink-0 items-center gap-3 rounded-xl px-3 py-2 text-left text-sm font-bold transition-colors ${
                        isActive ? 'text-white' : 'text-white/55 hover:bg-white/5 hover:text-white'
                      }`}
                    >
                      {isActive && (
                        <motion.span
                          layoutId="skill-nav"
                          className="absolute inset-0 rounded-xl ring-1 ring-white/20"
                          style={{ background: `linear-gradient(90deg, ${themeOf(item.name)[0]}, ${themeOf(item.name)[1]}99)` }}
                          transition={{ type: 'spring', stiffness: 380, damping: 32 }}
                        />
                      )}
                      <span className="relative flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-white">
                        <SkillLogo skill={item} size={18} />
                      </span>
                      <span className="relative whitespace-nowrap">{item.name}</span>
                    </button>
                  );
                })}
              </nav>
            </aside>

            {/* ---------- Penjelasan ---------- */}
            <div className="flex min-h-0 min-w-0 flex-1 flex-col">
              <div ref={scrollRef} className="min-h-0 flex-1 overflow-y-auto">
                <AnimatePresence mode="wait">
                  <Article key={selected.name} skill={skills[index]} />
                </AnimatePresence>
              </div>

              <div className="flex shrink-0 items-center justify-between gap-3 border-t border-gray-100 px-4 py-3 sm:px-8">
                {([-1, 1] as const).map((dir) => {
                  const other = skills[(index + dir + skills.length) % skills.length];
                  return (
                    <button
                      key={dir}
                      type="button"
                      onClick={() => step(dir)}
                      className="group flex min-w-0 items-center gap-2 rounded-full px-3 py-2 text-sm font-bold text-muted transition-colors hover:bg-gray-100 hover:text-dark"
                    >
                      {dir === -1 && <ArrowLeft size={16} className="shrink-0 transition-transform group-hover:-translate-x-1" />}
                      <span className="truncate">{other.name}</span>
                      {dir === 1 && <ArrowRight size={16} className="shrink-0 transition-transform group-hover:translate-x-1" />}
                    </button>
                  );
                })}
              </div>
            </div>

            <button
              type="button"
              ref={closeRef}
              onClick={onClose}
              aria-label={t('Tutup', 'Close')}
              className="absolute right-3 top-3 z-10 rounded-full bg-black/50 p-2 text-white backdrop-blur transition-colors hover:bg-black/75"
            >
              <X size={18} />
            </button>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>,
    document.body,
  );
}