import { findAdjacent } from "@/lib/booking/adjacent";
import type { Venue } from "@/lib/booking/types";
import { TIERS } from "./geometry";
import { CATEGORIES, MATCH, SECTOR_COUNT, blockId, parseBlockId, priceOf, priceRange, sectorName, tierName, type CategoryId } from "./model";
import { getBlock } from "./seats";

export const gbtVenue: Venue = {
  match: MATCH,
  unit: "sektor",
  categories: Object.fromEntries(
    (Object.keys(CATEGORIES) as CategoryId[]).map((id) => [id, { ...CATEGORIES[id], priceLabel: priceRange(id) }]),
  ),
  startPlace: "stadion",
  backPlace: "stadion",
  tooltipWidth: 230,
  getBlock,
  priceOf: (id) => priceOf(parseBlockId(id)),
  blockTitle: (id) => sectorName(parseBlockId(id).sector),
  blockLabel(id) {
    const { sector, tier } = parseBlockId(id);
    return `${sectorName(sector)} ${tierName(tier)}`;
  },
  stepBlock(id, delta) {
    const { sector, tier } = parseBlockId(id);
    return blockId((sector + delta + SECTOR_COUNT) % SECTOR_COUNT, tier);
  },
  findAdjacent(id, qty, taken) {
    const block = getBlock(id);
    return findAdjacent(
      block.seats, qty, taken,
      (p, q) => Math.hypot(q.x - p.x, q.z - p.z) <= 0.7,
      (m) => Math.abs(m.u - 0.5) * 30 + Math.abs(m.row - TIERS[block.tier].rows * 0.55),
    );
  },
};
