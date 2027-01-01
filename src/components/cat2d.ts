// Cadangan kalau WebGL tidak tersedia: kucing hitam yang digambar dengan Canvas 2D.
import type { Cat3DState } from './cat3d';

type CatPose = number[];

const seeded = (seed: number) => () => {
  seed = (seed * 16807) % 2147483647;
  return seed / 2147483647;
};

/** Titik bulu acak di dalam lingkaran satuan: x, y, panjang, warna. */
const FUR = (() => {
  const rnd = seeded(73);
  return Array.from({ length: 320 }, () => {
    const a = rnd() * 6.283;
    const d = Math.sqrt(rnd()) * 0.96;
    return [Math.cos(a) * d, Math.sin(a) * d, 0.5 + rnd() * 0.8, Math.floor(rnd() * 3)];
  });
})();
const FUR_TONES = ['rgba(0,0,0,0.6)', 'rgba(92,88,112,0.55)', 'rgba(150,140,165,0.3)'];

/** Bulu dalam, rumbai halus di tepi, dan cahaya matahari sore di sisi atas. */
function furCoat(ctx: CanvasRenderingContext2D, x: number, y: number, rx: number, ry: number, edge = 0) {
  ctx.lineCap = 'round';
  ctx.lineWidth = 0.2;
  FUR_TONES.forEach((color, tone) => {
    ctx.beginPath();
    for (const [u, v, len, t] of FUR) {
      if (t !== tone) continue;
      const px = x + u * rx, py = y + v * ry;
      ctx.moveTo(px, py);
      ctx.quadraticCurveTo(px - len * 0.6 + u * 0.3, py + v * 0.5, px - len + u * 0.7, py + 0.3 + v * 0.8);
    }
    ctx.strokeStyle = color;
    ctx.stroke();
  });
  const fringe = (from: number, to: number, color: string, len: number) => {
    ctx.strokeStyle = color;
    ctx.beginPath();
    for (let a = from; a < to; a += 0.13) {
      const cx = Math.cos(a), cy = Math.sin(a);
      const l = len * (0.6 + Math.abs(Math.sin(a * 23)));
      ctx.moveTo(x + cx * rx * 0.94, y + cy * ry * 0.94);
      ctx.lineTo(x + cx * (rx + l) - l * 0.6, y + cy * (ry + l) + l * 0.2);
    }
    ctx.stroke();
  };
  if (edge > 0) fringe(0, 6.283, 'rgba(23,20,28,0.85)', 0.4 * edge);
  if (edge > 0) fringe(4.4, 6, 'rgba(255,190,125,0.45)', 0.3);
}

type CatFace = { eyes: number; breath: number; mouth: number; lookX: number; lookY: number; wide: number; ear: number; tail?: number[]; yaw: number; time: number };

/** Kucing hitam imut: kepala besar, mata bulat, dan bulu lembut. */
function paintCat(ctx: CanvasRenderingContext2D, p: CatPose, face: CatFace) {
  const [rawHx, hy, hr, rawSx, sy, sr, rawKx, ky] = p;
  const c = Math.cos(face.yaw); // 1 = menghadap kanan, -1 = kiri
  const z = Math.sin(face.yaw); // 1 = menghadap penonton
  const proj = (x: number, side = 0) => x * c + side * z;
  const hx = proj(rawHx), sx = proj(rawSx), kx = proj(rawKx);
  const frontal = Math.abs(c) < 0.55;
  const coat = ctx.createLinearGradient(0, -25, 0, 0);
  coat.addColorStop(0, '#37323f');
  coat.addColorStop(0.5, '#1f1c26');
  coat.addColorStop(1, '#141218');
  ctx.lineCap = ctx.lineJoin = 'round';
  const oval = (x: number, y: number, rx: number, ry: number, style: string | CanvasGradient, rot = 0) => {
    ctx.fillStyle = style;
    ctx.beginPath();
    ctx.ellipse(x, y, rx, ry, rot, 0, 6.283);
    ctx.fill();
  };
  const ball = (x: number, y: number, rx: number, ry: number, edge = 0) => {
    oval(x, y, rx, ry, coat);
    furCoat(ctx, x, y, rx, ry, edge);
  };

  // Kaki bersendi tiga: paha, betis, dan pergelangan yang menekuk saat diangkat
  const leg = (ax: number, ay: number, px: number, py: number, hind: boolean, far: boolean) => {
    const depth = far ? -0.7 : 0.5; // kaki jauh sedikit lebih tinggi di bidang tanah
    const fx = px, fy = py + depth - 1.1;
    const lateral = (far ? -3.3 : 3.3); // lebar tubuh, terlihat saat berputar
    const curl = Math.max(0, Math.min(1, -py / 3));
    // Pergelangan berputar mengikuti angkatan kaki
    const angle = (hind ? -2.0 : -1.72) - curl * (hind ? 0.5 : 1.1);
    const len = hind ? 3.4 : 2.3;
    const wx = fx + Math.cos(angle) * len, wy = fy + Math.sin(angle) * len;
    // Lutut atau siku dihitung dengan inverse kinematics sederhana
    const upper = hind ? 4.6 : 4.2;
    const d = Math.max(0.1, Math.min(upper * 2 - 0.05, Math.hypot(wx - ax, wy - ay)));
    const h = Math.sqrt(upper * upper - (d / 2) ** 2) * (hind ? 0.85 : -0.6);
    const ux = (wx - ax) / Math.max(0.1, Math.hypot(wx - ax, wy - ay));
    const uy = (wy - ay) / Math.max(0.1, Math.hypot(wx - ax, wy - ay));
    const jx = (ax + wx) / 2 + uy * h, jy = (ay + wy) / 2 - ux * h;
    const fill = far ? '#110f16' : '#201d27';
    const segment = (x0: number, y0: number, r0: number, x1: number, y1: number, r1: number) => {
      x0 = proj(x0, lateral);
      x1 = proj(x1, lateral);
      const a = Math.atan2(y1 - y0, x1 - x0) + Math.PI / 2;
      const c = Math.cos(a), n = Math.sin(a);
      ctx.fillStyle = fill;
      ctx.beginPath();
      ctx.moveTo(x0 + c * r0, y0 + n * r0);
      ctx.lineTo(x1 + c * r1, y1 + n * r1);
      ctx.lineTo(x1 - c * r1, y1 - n * r1);
      ctx.lineTo(x0 - c * r0, y0 - n * r0);
      ctx.fill();
      oval(x0, y0, r0, r0, fill);
      oval(x1, y1, r1, r1, fill);
    };
    segment(ax, ay, hind ? 2.7 : 2.1, jx, jy, hind ? 1.6 : 1.5);
    segment(jx, jy, hind ? 1.6 : 1.5, wx, wy, 1.15);
    segment(wx, wy, 1.15, fx, fy, 1.05);
    if (!far) furCoat(ctx, proj((ax + jx) / 2, lateral), (ay + jy) / 2, 1.7, 2);
    const tilt = curl * (hind ? 0.5 : 1);
    const toe = proj(fx + 0.6, lateral);
    oval(toe, fy, 1.6 + 0.5 * Math.abs(c), 1.25, far ? '#17141d' : '#2e2a37', tilt * c);
    ctx.strokeStyle = 'rgba(165,155,180,0.6)';
    ctx.lineWidth = 0.18;
    ctx.beginPath();
    for (const o of [1, 1.9]) {
      const tx = toe + (o - 0.6) * c + (o - 1.45) * z * 1.4;
      ctx.moveTo(tx, fy - 0.1);
      ctx.quadraticCurveTo(tx + 0.25 * c, fy + 0.5, tx, fy + 0.95);
    }
    ctx.stroke();
  };

  // Ekor tebal yang mulus, dengan bulu di sepanjangnya
  const tailAt = (t: number) => {
    const points = face.tail;
    if (points) {
      const count = points.length / 2 - 1;
      const n = Math.min(count - 1, Math.floor(t * count)), k = t * count - n;
      const x = points[n * 2] + (points[n * 2 + 2] - points[n * 2]) * k;
      const y = points[n * 2 + 1] + (points[n * 2 + 3] - points[n * 2 + 1]) * k;
      return [proj(x, Math.sin(t * 2.5) * -3), y];
    }
    const a = 1 - t;
    return [
      proj(a * a * (rawHx - hr * 0.6) + 2 * a * t * p[16] + t * t * p[18], Math.sin(t * 2.5) * -3),
      a * a * (hy - 1) + 2 * a * t * p[17] + t * t * p[19] + Math.sin(face.time * 3.2 - t * 4.5) * t * t * 1.5,
    ];
  };
  for (let i = 0; i <= 44; i++) {
    const [x, y] = tailAt(i / 44);
    oval(x, y, 2.1 - (i / 44) * 0.6, 2.1 - (i / 44) * 0.6, '#1d1a23');
  }
  ctx.lineWidth = 0.2;
  ctx.strokeStyle = 'rgba(105,100,125,0.6)';
  ctx.beginPath();
  for (let i = 1; i < 44; i++) {
    const [x, y] = tailAt(i / 44), [px, py] = tailAt((i - 1) / 44);
    const len = Math.hypot(x - px, y - py) || 1;
    const nx = -(y - py) / len, ny = (x - px) / len;
    const o = Math.sin(i * 7) * 1.7;
    ctx.moveTo(x + nx * o, y + ny * o);
    ctx.lineTo(x + nx * o * 1.35 - (x - px) * 1.5, y + ny * o * 1.35 - (y - py) * 1.5);
  }
  ctx.stroke();

  leg(rawHx + 2, hy + 1, p[10], p[11], true, true);
  leg(rawSx + 0.5, sy + 1.5, p[14], p[15], false, true);

  ctx.fillStyle = coat;
  ctx.beginPath();
  ctx.moveTo(hx - c, hy - hr);
  ctx.quadraticCurveTo((hx + sx) / 2, (hy + sy) / 2 - hr, sx, sy - sr);
  ctx.lineTo(sx + c, sy + sr * 0.9);
  ctx.quadraticCurveTo((hx + sx) / 2, (hy + sy) / 2 + hr * (1.08 + face.breath), hx, hy + hr * 0.95);
  ctx.closePath();
  ctx.fill();
  furCoat(ctx, (hx + sx) / 2, (hy + sy) / 2, Math.max(2, Math.abs(sx - hx) * 0.6), hr * 0.85);
  const haunch = () => {
    ball(hx, hy, hr * 1.04, hr * (1 + face.breath));
    leg(rawHx - 0.5, hy + 1.5, p[8], p[9], true, false);
    oval(proj(rawHx + 0.4, 3), hy + 0.6, hr * 0.62, hr * 0.7, coat, -0.3 * c);
    furCoat(ctx, proj(rawHx + 0.4, 3), hy + 0.6, hr * 0.62, hr * 0.7);
  };
  const chest = () => ball(sx, sy, sr, sr * (1.04 + face.breath));
  if (frontal) {
    haunch();
    chest();
  } else {
    chest();
    haunch();
  }
  const pawUp = p[13] < -8; // kaki yang dijilat digambar di depan kepala
  if (!pawUp) leg(rawSx + 1.5, sy + 1.5, p[12], p[13], false, false);
  // Jambul dada
  furCoat(ctx, sx + sr * 0.45 * c, sy + sr * 0.2, sr * 0.55, sr * 0.75);

  // Telinga
  const ear = (dir: number, flick: number) => {
    const bx = kx + dir * 3.9;
    const tip = [kx + dir * (6.1 + flick), ky - 8.9 + flick * 1.4];
    ctx.fillStyle = '#1c1922';
    ctx.beginPath();
    ctx.moveTo(bx - 2.6, ky - 2.8);
    ctx.quadraticCurveTo(tip[0] - 1.6, tip[1] + 1.2, tip[0], tip[1]);
    ctx.quadraticCurveTo(tip[0] + 1.3, tip[1] + 2.4, bx + 2.6, ky - 2.2);
    ctx.fill();
    ctx.fillStyle = '#b9707c';
    ctx.beginPath();
    ctx.moveTo(bx - 1.2, ky - 4);
    ctx.quadraticCurveTo(tip[0] - 0.7, tip[1] + 2, tip[0] - dir * 0.3, tip[1] + 1.8);
    ctx.quadraticCurveTo(tip[0] + 0.5, tip[1] + 3, bx + 1.3, ky - 3.8);
    ctx.fill();
  };
  ear(-1, face.ear);
  ear(1, 0);

  // Kepala bulat dengan pipi mengembang
  oval(kx - 3.6, ky + 2.2, 3.2, 2.6, coat, 0.25);
  oval(kx + 3.6, ky + 2.2, 3.2, 2.6, coat, -0.25);
  ball(kx, ky, 6.6, 5.9, 1);
  oval(kx + 0.6 * c, ky + 2.5, 2.7, 1.9, 'rgba(70,64,84,0.55)');

  // Mata besar berkilau
  for (const side of [-1, 1]) {
    const ex = kx + 0.9 * c + side * 2.7 + face.lookX * 0.35, ey = ky - 0.2 + face.lookY * 0.25;
    const open = Math.max(0.08, face.eyes);
    oval(ex, ey, 1.95, 2.05 * open, '#08060a');
    if (face.eyes < 0.3) {
      ctx.strokeStyle = '#8d849c';
      ctx.lineWidth = 0.3;
      ctx.beginPath();
      ctx.arc(ex, ey - 0.9, 1.6, 0.6, 2.5);
      ctx.stroke();
      continue;
    }
    const iris = ctx.createRadialGradient(ex, ey + 0.8, 0.2, ex, ey, 2);
    iris.addColorStop(0, '#fff27a');
    iris.addColorStop(0.55, '#f2bd1f');
    iris.addColorStop(1, '#8a6a0c');
    oval(ex, ey, 1.72, 1.82 * open, iris);
    oval(ex + face.lookX * 0.45, ey + face.lookY * 0.4, 0.55 + face.wide * 0.75, 1.45 * open, '#07050a');
    oval(ex + 0.55, ey - 0.75 * open, 0.5, 0.5, '#fff');
    oval(ex - 0.6, ey + 0.7 * open, 0.23, 0.23, 'rgba(255,255,255,0.85)');
  }

  // Hidung, mulut, dan kumis
  const nx = kx + c + face.lookX * 0.2;
  oval(nx, ky + 2.1, 0.62, 0.42, '#d98591');
  ctx.strokeStyle = '#8c7f98';
  ctx.lineWidth = 0.2;
  ctx.beginPath();
  ctx.moveTo(nx, ky + 2.5);
  ctx.quadraticCurveTo(nx - 0.4, ky + 3.4, nx - 1.3, ky + 2.9);
  ctx.moveTo(nx, ky + 2.5);
  ctx.quadraticCurveTo(nx + 0.4, ky + 3.4, nx + 1.3, ky + 2.9);
  ctx.stroke();
  if (face.mouth > 0) oval(nx, ky + 3.6, 0.8, 0.9 * face.mouth, '#c5616e');
  ctx.strokeStyle = 'rgba(232,228,240,0.75)';
  ctx.lineWidth = 0.12;
  ctx.beginPath();
  for (const side of [-1, 1]) {
    for (const d of [-0.7, 0.3, 1.3]) {
      ctx.moveTo(nx + side * 1.8, ky + 2.5 + d * 0.25);
      ctx.quadraticCurveTo(nx + side * 5, ky + 1.8 + d, nx + side * 8.4, ky + 2.5 + d * 1.9);
    }
  }
  ctx.stroke();
  if (pawUp) leg(rawSx + 1.5, sy + 1.5, p[12], p[13], false, false);
  if (p[9] < -8) leg(rawHx - 0.5, hy + 1.5, p[8], p[9], true, false);
}

export function createCat2D(canvas: HTMLCanvasElement) {
  const ctx = canvas.getContext('2d');
  const body = document.createElement('canvas');
  const tint = document.createElement('canvas');
  const clear = () => {
    ctx?.setTransform(1, 0, 0, 1, 0, 0);
    ctx?.clearRect(0, 0, canvas.width, canvas.height);
  };
  return {
    render(s: Cat3DState, w: number, h: number) {
      if (!ctx) return;
      const dpr = Math.min(2, window.devicePixelRatio || 1);
      if (canvas.width !== Math.round(w * dpr) || canvas.height !== Math.round(h * dpr)) {
        canvas.width = Math.round(w * dpr);
        canvas.height = Math.round(h * dpr);
      }
      clear();
      const u = s.unit;
      // Lukis kucing di kanvas terpisah agar siluetnya bisa dipakai sebagai bayangan
      const bw = Math.round(90 * u * dpr), bh = Math.round(60 * u * dpr);
      if (body.width !== bw || body.height !== bh) {
        body.width = tint.width = bw;
        body.height = tint.height = bh;
      }
      const b = body.getContext('2d')!, t = tint.getContext('2d')!;
      b.setTransform(1, 0, 0, 1, 0, 0);
      b.clearRect(0, 0, bw, bh);
      b.setTransform(u * dpr, 0, 0, u * dpr, 45 * u * dpr, 50 * u * dpr);
      b.translate(0, -10);
      b.rotate(-s.tilt * Math.cos(s.yaw));
      b.translate(0, 10);
      paintCat(b, s.pose, s);
      t.globalCompositeOperation = 'source-over';
      t.clearRect(0, 0, bw, bh);
      t.filter = `blur(${(0.5 + s.lift / (12 * u)) * u * dpr}px)`;
      t.drawImage(body, 0, 0);
      t.filter = 'none';
      t.globalCompositeOperation = 'source-in';
      t.fillStyle = '#3a1e08';
      t.fillRect(0, 0, bw, bh);

      const near = Math.max(0, 1 - s.lift / (16 * u));
      // Bayangan jatuh: rebah ke kiri depan, memudar saat melompat
      ctx.setTransform(dpr, 0, dpr * 0.85, -dpr * 0.24, dpr * (s.x - 45 * u - 0.85 * 50 * u - s.lift * 0.9), dpr * (s.ground + 0.24 * 50 * u));
      ctx.globalAlpha = 0.14 + 0.18 * near;
      ctx.drawImage(tint, 0, 0, 90 * u, 60 * u);
      ctx.globalAlpha = 1;
      const blot = (x: number, rx: number, ry: number, alpha: number) => {
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        ctx.translate(x, s.ground + 0.2 * u);
        ctx.scale(rx, ry);
        const g = ctx.createRadialGradient(0, 0, 0, 0, 0, 1);
        g.addColorStop(0, `rgba(35,16,3,${alpha})`);
        g.addColorStop(0.5, `rgba(35,16,3,${alpha * 0.55})`);
        g.addColorStop(1, 'rgba(35,16,3,0)');
        ctx.fillStyle = g;
        ctx.fillRect(-1, -1, 2, 2);
      };
      blot(s.x - s.lift * 0.4, 13 * u, 2.6 * u, 0.4 * (0.35 + 0.65 * near));
      // Bayangan kontak tiap telapak, hilang saat kaki diangkat
      const c = Math.cos(s.yaw), z = Math.sin(s.yaw);
      [8, 10, 12, 14].forEach((i, n) => {
        const touch = Math.max(0, 1 + s.pose[i + 1] / 1.6) * near;
        if (touch > 0) blot(s.x + ((s.pose[i] + 0.6) * c + (n % 2 ? -3.3 : 3.3) * z) * u, 3.2 * u, 1.3 * u, 0.8 * touch);
      });
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.drawImage(body, s.x - 45 * u, s.ground - s.lift - 50 * u + 0.4 * u, 90 * u, 60 * u);
    },
    clear,
    dispose: clear,
  };
}