import type { Seat } from "./types";

/** Cari `qty` kursi berjejer dengan skor terkecil. Null kalau tidak ada. */
export function findAdjacent<S extends Seat>(
  seats: readonly S[],
  qty: number,
  taken: ReadonlySet<number>,
  isNext: (previous: S, seat: S) => boolean,
  score: (middle: S) => number,
): number | null {
  let best: number | null = null, bestScore = Infinity;
  for (let k = 0; k + qty <= seats.length; k++) {
    let ok = true;
    for (let j = 0; j < qty && ok; j++) {
      const q = seats[k + j];
      if (q.sold || taken.has(k + j) || q.row !== seats[k].row || (j && !isNext(seats[k + j - 1], q))) ok = false;
    }
    if (!ok) continue;
    const s = score(seats[k + (qty >> 1)]);
    if (s < bestScore) { bestScore = s; best = k; }
  }
  return best;
}
