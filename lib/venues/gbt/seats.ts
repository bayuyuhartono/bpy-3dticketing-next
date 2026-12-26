import type { Block, Seat as BaseSeat } from "@/lib/booking/types";
import { rnd } from "@/lib/booking/random";
import { at, doors, range, TIERS } from "./geometry";
import { blockId, categoryOf, parseBlockId, type Tier } from "./model";

export interface Seat extends BaseSeat {
  /** posisi 0..1 di dalam sektor */ u: number;
  /** posisi di kurva */ s: number;
}
export interface GbtBlock extends Block<Seat> { sector: number; tier: Tier; a: number; b: number }

const cache = new Map<string, GbtBlock>();

export function getBlock(id: string): GbtBlock {
  let block = cache.get(id);
  if (!block) {
    const { sector, tier } = parseBlockId(id);
    cache.set(id, (block = createBlock(sector, tier)));
  }
  return block;
}

function createBlock(sector: number, tier: Tier): GbtBlock {
  const [a, b] = range(sector), R = TIERS[tier];
  const seats: Seat[] = [];
  /* jumlah blok per sektor: 2, VIP 4 */
  const parts = sector ? 2 : 4;
  const fill = 0.35 + rnd(sector, tier, 5) * 0.4;
  let free = 0;
  for (let r = 0; r < R.rows; r++) {
    const d = R.d + r * R.dd + 0.42, y = R.y + r * R.dy, n = 24, cum = [0];
    let p = at(a, d);
    for (let k = 1; k <= n; k++) {
      const q = at(a + ((b - a) * k) / n, d);
      cum.push(cum[k - 1] + Math.hypot(q.x - p.x, q.z - p.z));
      p = q;
    }
    const L = cum[n], bl = L / parts, cnt = Math.floor((bl - 1.15) / 0.51);
    let num = 0;
    const openings = doors(sector, tier).filter((q) => r >= q.r0 && r <= q.r1);
    for (let h = 0; h < parts; h++)
      for (let c = 0; c < cnt; c++) {
        const l = bl * h + bl / 2 + (c - (cnt - 1) / 2) * 0.51;
        num++;
        if (openings.some((q) => Math.abs(l - L * q.u) < q.w + 0.42)) continue;
        let k = 0;
        while (cum[k + 1] < l && k < n - 1) k++;
        const u = (k + (l - cum[k]) / (cum[k + 1] - cum[k])) / n, s = a + (b - a) * u, q = at(s, d);
        /* rombongan 3 kursi terjual bareng, contoh */
        const sold = rnd(sector * 2 + tier, r, Math.floor(num / 3)) < fill;
        if (!sold) free++;
        seats.push({ row: r, num, x: q.x, y, z: q.z, nx: q.nx, nz: q.nz, u, s, sold });
      }
  }
  return { id: blockId(sector, tier), category: categoryOf(sector), sector, tier, a, b, seats, free };
}

