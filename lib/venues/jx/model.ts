/* Data dan bentuk tribun konser di JX International: ubah nama, harga, dan kategori di sini. */
import { rnd, rupiah } from "@/lib/booking/random";
import type { Block, Match, Seat as BaseSeat } from "@/lib/booking/types";

export const EVENT: Match = {
  home: "Surockstar Fest",
  weekday: "Sabtu", day: "24", month: "April", year: "2027", time: "19.30",
  venue: "JX International Surabaya",
};

export type CategoryId = "a" | "b" | "c" | "d";
export const CATEGORIES: Record<CategoryId, { name: string; place: string; color: string; price: number; sold: number }> = {
  a: { name: "CAT A", place: "festival depan", color: "#e2435a", price: 1250000, sold: 0.72 },
  b: { name: "CAT B", place: "festival tengah", color: "#f0a02c", price: 850000, sold: 0.62 },
  c: { name: "CAT C", place: "tribun samping", color: "#2fa39b", price: 500000, sold: 0.52 },
  d: { name: "CAT D", place: "tribun belakang", color: "#8291b5", price: 300000, sold: 0.42 },
};
export const priceLabel = (id: CategoryId) => rupiah(CATEGORIES[id].price);

/* ---------- Hall tengah: x -34..34, z -30..30. Panggung di z negatif, penonton menghadap -z.
   Koordinat lokal blok: u ke kanan (menghadap panggung atau lapangan), d menjauh. ---------- */
export const HALL = { x: 34, z: 30 };
export const STAGE = { x: 12, back: -27, front: -15, y: 1.5 };

export interface Stand {
  id: string;
  category: CategoryId;
  /** titik nol blok dan arah menjauh dari panggung */ c: [number, number]; n: [number, number];
  lo: number; hi: number;
  rows: number; rd: number; ry: number; y0: number;
  /** area berdiri tanpa nomor */ festival?: boolean;
}

/** jarak antar orang di area festival */
const PACE = 0.62;

export const STANDS: Stand[] = (() => {
  const list: Stand[] = [], count: Partial<Record<CategoryId, number>> = {};
  const stand = (category: CategoryId, c: Stand["c"], n: Stand["n"], lo: number, hi: number, shape: Pick<Stand, "rows" | "rd" | "ry" | "y0" | "festival">) => {
    count[category] = (count[category] ?? 0) + 1;
    list.push({ id: `${category.toUpperCase()}${shape.festival ? "" : count[category]}`, category, c, n, lo, hi, ...shape });
  };
  const floor = { rd: PACE, ry: 0, y0: 0.05, festival: true };
  stand("a", [0, -11.6], [0, 1], -17, 17, { rows: 15, ...floor });
  stand("b", [0, -1.2], [0, 1], -17, 17, { rows: 16, ...floor });
  const side = { rows: 12, rd: 0.86, ry: 0.42, y0: 1.2 };
  for (const [lo, hi] of [[-12.5, -0.6], [0.6, 12.5]]) stand("c", [-20.5, 0], [-1, 0], lo, hi, side);
  for (const [lo, hi] of [[-12.5, -0.6], [0.6, 12.5]]) stand("c", [20.5, 0], [1, 0], lo, hi, side);
  for (const [lo, hi] of [[-31, -20], [-19, -7], [-6, 6], [7, 19], [20, 31]])
    stand("d", [0, 15.5], [0, 1], lo, hi, { rows: 14, rd: 0.86, ry: 0.44, y0: 2.2 });
  return list;
})();

const byId = new Map(STANDS.map((s, i) => [s.id, i]));
export const indexOf = (id: string) => byId.get(id)!;
export const getStand = (id: string) => STANDS[indexOf(id)];
export const point = ({ c, n }: Stand, u: number, d: number) => ({ x: c[0] + n[0] * d + n[1] * u, z: c[1] + n[1] * d - n[0] * u });
export const depth = ({ rows, rd }: Stand) => rows * rd;

export interface Seat extends BaseSeat {
  /** koordinat lokal blok */ u: number; d: number;
}

function createBlock(id: string): Block<Seat> {
  const i = indexOf(id), b = STANDS[i], seats: Seat[] = [];
  const pitch = b.festival ? PACE : 0.54, n = Math.floor((b.hi - b.lo - 0.5) / pitch), start = (b.lo + b.hi) / 2 - ((n - 1) * pitch) / 2;
  for (let r = 0; r < b.rows; r++)
    for (let k = 0; k < n; k++) {
      /* di festival orang tidak berbaris rapi */
      const loose = (q: number) => (b.festival ? (rnd(i * 9000 + r * 90 + k, q) - 0.5) * 0.34 : 0);
      const u = start + k * pitch + loose(79), d = r * b.rd + b.rd * 0.55 + loose(80), p = point(b, u, d);
      seats.push({
        row: r, num: k + 1, u, d, x: p.x, y: b.y0 + r * b.ry, z: p.z, nx: b.n[0], nz: b.n[1],
        sold: rnd(i + 40, r, Math.floor(k / 3)) < CATEGORIES[b.category].sold + (rnd(i, 78) - 0.5) * 0.12,
      });
    }
  return { id, category: b.category, seats, free: seats.filter((q) => !q.sold).length, festival: b.festival };
}

const cache = new Map<string, Block<Seat>>();
export function getBlock(id: string): Block<Seat> {
  let block = cache.get(id);
  if (!block) cache.set(id, (block = createBlock(id)));
  return block;
}
