import { findAdjacent } from "@/lib/booking/adjacent";
import type { Venue } from "@/lib/booking/types";
import { CATEGORIES, MATCH, STANDS, getBlock, middle, priceLabel, standName, type CategoryId } from "./model";

export const dblVenue: Venue = {
  match: MATCH,
  unit: "blok",
  categories: Object.fromEntries(
    (Object.keys(CATEGORIES) as CategoryId[]).map((id) => [id, { ...CATEGORIES[id], priceLabel: priceLabel(id) }]),
  ),
  startPlace: "luar",
  backPlace: "potong",
  gateway: { from: "luar", to: "potong", title: "Masuk ke arena", detail: "Klik untuk lihat tribun" },
  tooltipWidth: 270,
  getBlock,
  priceOf: (id) => CATEGORIES[STANDS[Number(id)].category].price,
  blockTitle: (id) => standName(Number(id)),
  blockLabel: (id) => standName(Number(id)),
  stepBlock: (id, delta) => String((Number(id) + delta + STANDS.length) % STANDS.length),
  findAdjacent(id, qty, taken) {
    const stand = STANDS[Number(id)], [um] = middle(stand);
    return findAdjacent(
      getBlock(id).seats, qty, taken,
      (p, q) => q.u - p.u <= 0.6,
      (m) => Math.abs(m.u - um) + Math.abs(m.row - stand.rows * 0.5),
    );
  },
};
