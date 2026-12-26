/* Kurva oval: superelips, diparameterkan panjang busur. s=0 di barat (VIP), searah jarum jam. */
import { SECTOR_COUNT, type Tier } from "./model";

const TN = 1200;

const curve = (() => {
  const M = 12000;
  const x: number[] = [], z: number[] = [], l = [0];
  const f = (v: number) => Math.sign(v) * Math.abs(v) ** (2 / 2.35);
  for (let i = 0; i <= M; i++) {
    const a = (i / M) * Math.PI * 2;
    x.push(-55 * f(Math.cos(a)));
    z.push(-95 * f(Math.sin(a)));
    if (i) l.push(l[i - 1] + Math.hypot(x[i] - x[i - 1], z[i] - z[i - 1]));
  }
  const length = l[M];
  const px: number[] = [], pz: number[] = [], nx: number[] = [], nz: number[] = [];
  let j = 0;
  for (let i = 0; i < TN; i++) {
    const t = (i / TN) * length;
    while (l[j + 1] < t) j++;
    const k = (t - l[j]) / (l[j + 1] - l[j] || 1);
    px.push(x[j] + (x[j + 1] - x[j]) * k);
    pz.push(z[j] + (z[j + 1] - z[j]) * k);
  }
  for (let i = 0; i < TN; i++) {
    const a = (i + TN - 5) % TN, b = (i + 5) % TN;
    const dx = px[b] - px[a], dz = pz[b] - pz[a], h = Math.hypot(dx, dz);
    nx.push(dz / h);
    nz.push(-dx / h);
  }
  if (nx[0] > 0) for (let i = 0; i < TN; i++) { nx[i] *= -1; nz[i] *= -1; }
  return { length, px, pz, nx, nz };
})();

export const CURVE_LENGTH = curve.length;

/** Titik pada kurva di posisi s (0..1), digeser d meter ke luar. */
export const at = (s: number, d: number) => {
  const { px, pz, nx: NX, nz: NZ } = curve;
  const t = (((s % 1) + 1) % 1) * TN, i = Math.floor(t) % TN, j = (i + 1) % TN, k = t - Math.floor(t);
  const nx = NX[i] + (NX[j] - NX[i]) * k, nz = NZ[i] + (NZ[j] - NZ[i]) * k;
  return { x: px[i] + (px[j] - px[i]) * k + nx * d, z: pz[i] + (pz[j] - pz[i]) * k + nz * d, nx, nz };
};

export const VIP_HALF = 31 / CURVE_LENGTH;
const SECTOR_WIDTH = (1 - 2 * VIP_HALF) / (SECTOR_COUNT - 1);

export const range = (sector: number): [number, number] =>
  sector ? [VIP_HALF + (sector - 1) * SECTOR_WIDTH, VIP_HALF + sector * SECTOR_WIDTH] : [-VIP_HALF, VIP_HALF];

export const TIERS = [
  { rows: 18, d: 0.6, y: 2.4, dd: 0.8, dy: 0.4 },
  { rows: 27, d: 16.2, y: 12.6, dd: 0.78, dy: 0.5 },
] as const;

/** Pintu tribun: u = letak di sektor, w = setengah lebar (m), baris r0..r1. ground = lorong besar setinggi lapangan. */
export interface Door { u: number; w: number; r0: number; r1: number; ground?: boolean }

export const doors = (sector: number, tier: Tier): Door[] =>
  !sector
    ? []
    : [
        { u: 0.5, w: 1.45, r0: tier ? 3 : 10, r1: tier ? 7 : 15 },
        ...(!tier && [3, 7, 15, 19].includes(sector)
          ? [{ u: sector === 3 || sector === 15 ? 0.24 : 0.76, w: 2.3, r0: 0, r1: 6, ground: true }]
          : []),
      ];

export const doorSpan = (sector: number, tier: Tier, door: Door): [number, number] => {
  const [a, b] = range(sector), R = TIERS[tier];
  const s = a + (b - a) * door.u, d = R.d + ((door.r0 + door.r1 + 1) / 2) * R.dd, e = 1e-3;
  const A = at(s - e, d), B = at(s + e, d), k = Math.hypot(A.x - B.x, A.z - B.z) / (2 * e);
  return [s - door.w / k, s + door.w / k];
};
