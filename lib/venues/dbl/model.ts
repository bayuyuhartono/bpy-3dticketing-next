/* Data dan bentuk tribun DBL Arena: ubah nama, harga, dan kategori di sini. */
import { rnd, rupiah } from "@/lib/booking/random";
import type { Block, Seat as BaseSeat } from "@/lib/booking/types";

export const VENUE_NAME = "DBL ARENA";
export const MATCH = {
  home: "Garuda Muda", away: "Bahari Muda",
  weekday: "Sabtu", day: "13", month: "Maret", year: "2027", time: "18.30",
  venue: "DBL Arena Surabaya",
};

export type CategoryId = "court" | "utama" | "samping" | "sudut" | "ring";
export const CATEGORIES: Record<CategoryId, { name: string; color: string; price: number }> = {
  court: { name: "Courtside", color: "#ff9a4d", price: 250000 },
  utama: { name: "Tribun Utama", color: "#d4604f", price: 150000 },
  samping: { name: "Tribun Samping", color: "#6d7df0", price: 100000 },
  sudut: { name: "Tribun Sudut", color: "#9aa3b5", price: 75000 },
  ring: { name: "Belakang Ring", color: "#62b7c9", price: 60000 },
};
export const priceLabel = (id: CategoryId) => rupiah(CATEGORIES[id].price);

/* ---------- Bentuk tribun: segi delapan. Tiap sisi punya titik tengah c, arah keluar n, setengah lebar h.
   Koordinat lokal sisi: u ke kanan (dilihat dari lapangan), d ke arah luar. Lapangan 28 x 15 m, sumbu panjang = x ---------- */
const K = Math.SQRT1_2, HC = 5 * K;
export const TAN = Math.tan(Math.PI / 8);
export interface Side { c: [number, number]; n: [number, number]; h: number }
export const SIDES: Side[] = [
  { c: [0, -13.5], n: [0, -1], h: 15 }, { c: [17.5, -11], n: [K, -K], h: HC }, { c: [20, 0], n: [1, 0], h: 8.5 }, { c: [17.5, 11], n: [K, K], h: HC },
  { c: [0, 13.5], n: [0, 1], h: 15 }, { c: [-17.5, 11], n: [-K, K], h: HC }, { c: [-20, 0], n: [-1, 0], h: 8.5 }, { c: [-17.5, -11], n: [-K, -K], h: HC },
];
export const point = (s: Side, u: number, d: number) => ({ x: s.c[0] + s.n[0] * d - s.n[1] * u, z: s.c[1] + s.n[1] * d + s.n[0] * u });
export const RD = 0.8, RY = 0.38, Y0 = 2, ROWS = 17;

/** pintu: c = tengah (u), w = setengah lebar, baris r0..r1, ground = pintu besar */
export interface Door { c: number; w: number; r0: number; r1: number; ground?: boolean }
export interface Stand {
  category: CategoryId;
  side: number;
  /** batas kiri dan kanan pada kedalaman d (boleh melebar ke belakang) */
  lo: (d: number) => number;
  hi: (d: number) => number;
  doors: Door[];
  rows: number; rd: number; ry: number; y0: number; d0: number;
  name?: string;
}

const left = (s: number) => (d: number) => -(SIDES[s].h + d * TAN);
const right = (s: number) => (d: number) => SIDES[s].h + d * TAN;
const fixed = (v: number) => () => v;

export const STANDS: Stand[] = (() => {
  const list: Stand[] = [];
  const stand = (category: CategoryId, side: number, lo: Stand["lo"], hi: Stand["hi"], doors: Door[] = []) =>
    list.push({ category, side, lo, hi, doors, rows: ROWS, rd: RD, ry: RY, y0: Y0, d0: 0 });
  for (let s = 0; s < 8; s++) {
    if (s % 4 === 0) {
      stand("samping", s, left(s), fixed(-7), [{ c: -8.3, w: 1.1, r0: 0, r1: 5 }]);
      stand("utama", s, fixed(-7), fixed(7));
      stand("samping", s, fixed(7), right(s), [{ c: 8.3, w: 1.1, r0: 0, r1: 5 }]);
    } else if (s % 2) stand("sudut", s, left(s), right(s), [{ c: 0, w: 1.6, r0: 0, r1: 5, ground: true }]);
    else {
      stand("ring", s, left(s), fixed(0));
      stand("ring", s, fixed(0), right(s));
    }
  }
  const court = { category: "court" as const, side: 0, doors: [], rows: 2, rd: 0.95, ry: 0.18, y0: 0.18, d0: -2.3 };
  list.push(
    { ...court, lo: fixed(-13), hi: fixed(-1), name: "Courtside kiri" },
    { ...court, lo: fixed(1), hi: fixed(13), name: "Courtside kanan" },
  );
  return list;
})();

export const standName = (i: number) => STANDS[i].name ?? `Blok ${i + 1}`;

/** titik tengah blok: [u, d] */
export const middle = ({ d0, rows, rd, lo, hi }: Stand): [number, number] => {
  const d = d0 + (rows * rd) / 2;
  return [(lo(d) + hi(d)) / 2, d];
};

export interface Seat extends BaseSeat {
  /** koordinat lokal sisi */ u: number; d: number;
  /** warna kursi saat tidak dipilih */ color: string;
}

const BASE: Record<CategoryId, string[]> = {
  utama: ["#6e2f2a", "#7a352f", "#632a26"],
  samping: ["#262b57", "#2d3264", "#20244a"],
  sudut: ["#3c4049", "#454a54", "#343841"],
  ring: ["#3c4049", "#33485a", "#343841"],
  court: ["#3f6fd8", "#4a7ae2", "#3866c9"],
};

function createBlock(i: number): Block<Seat> {
  const b = STANDS[i], side = SIDES[b.side];
  const seats: Seat[] = [];
  for (let r = 0; r < b.rows; r++) {
    const x = b.d0 + r * b.rd + 0.45, a = b.lo(x) + 0.5, e = b.hi(x) - 0.5;
    const n = Math.floor((e - a) / 0.5), o = (a + e) / 2 - (n - 1) * 0.25;
    for (let k = 0; k < n; k++) {
      const u = o + k * 0.5;
      if (b.doors.some((q) => r >= q.r0 && r <= q.r1 && Math.abs(u - q.c) < q.w + 0.32)) continue;
      const p = point(side, u, x), h = i * 10000 + r * 100 + k;
      seats.push({
        row: r, num: k + 1, u, d: x, x: p.x, y: b.y0 + r * b.ry, z: p.z, nx: side.n[0], nz: side.n[1],
        sold: rnd(i, r, Math.floor(k / 3)) < 0.38 + rnd(i, 77) * 0.34,
        color: BASE[b.category][Math.floor(rnd(h, 5) * 3)],
      });
    }
  }
  return { id: String(i), category: b.category, seats, free: seats.filter((q) => !q.sold).length };
}

const cache = new Map<string, Block<Seat>>();
export function getBlock(id: string): Block<Seat> {
  let block = cache.get(id);
  if (!block) cache.set(id, (block = createBlock(Number(id))));
  return block;
}
