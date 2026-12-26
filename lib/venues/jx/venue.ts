import { findAdjacent } from "@/lib/booking/adjacent";
import type { Venue } from "@/lib/booking/types";
import { CATEGORIES, EVENT, STANDS, getBlock, getStand, indexOf, priceLabel, type CategoryId } from "./model";

export const jxVenue: Venue = {
  match: EVENT,
  unit: "blok",
  categories: Object.fromEntries(
    (Object.keys(CATEGORIES) as CategoryId[]).map((id) => {
      const { name, place, color } = CATEGORIES[id];
      return [id, { name: `${name}, ${place}`, color, priceLabel: priceLabel(id) }];
    }),
  ),
  startPlace: "luar",
  backPlace: "potong",
  gateway: { from: "luar", to: "potong", title: "Masuk ke hall", detail: "Klik untuk lihat kelas tiket" },
  tooltipWidth: 290,
  getBlock,
  priceOf: (id) => CATEGORIES[getStand(id).category].price,
  blockTitle: (id) => `CAT ${id}`,
  blockLabel: (id) => `CAT ${id}`,
  stepBlock: (id, delta) => STANDS[(indexOf(id) + delta + STANDS.length) % STANDS.length].id,
  findAdjacent(id, qty, taken) {
    const { lo, hi, rows, festival } = getStand(id), middle = (lo + hi) / 2;
    const best = rows * 0.4; // di festival, ini jadi contoh posisi rata-rata
    return findAdjacent(getBlock(id).seats, qty, taken, (p, q) => q.u - p.u <= (festival ? 1.2 : 0.6), (m) => Math.abs(m.u - middle) * 0.6 + Math.abs(m.row - best));
  },
};
