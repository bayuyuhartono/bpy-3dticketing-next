/* Data: ubah harga dan kategori di sini. Batas pembelian ada di lib/booking/store.ts */
import { rupiah } from "@/lib/booking/random";

export const SECTOR_COUNT = 22;

export type Tier = 0 | 1;
export type CategoryId = "vip" | "barat" | "timur" | "utara" | "selatan";
export interface SectorRef { sector: number; tier: Tier }

export const CATEGORIES: Record<CategoryId, { name: string; color: string; price: [lower: number, upper: number] }> = {
  vip: { name: "VIP Barat", color: "#ffd21f", price: [350000, 250000] },
  barat: { name: "Tribun Barat", color: "#f07a3a", price: [175000, 150000] },
  timur: { name: "Tribun Timur", color: "#25b98b", price: [125000, 100000] },
  utara: { name: "Tribun Utara", color: "#dfe7e4", price: [75000, 60000] },
  selatan: { name: "Tribun Selatan", color: "#7fc4e8", price: [75000, 60000] },
};

export const MATCH = {
  home: "Surabaya XI", away: "Nusantara XI",
  weekday: "Sabtu", day: "27", month: "Februari", year: "2027", time: "19.00",
  venue: "Stadion Gelora Bung Tomo",
};

export const categoryOf = (sector: number): CategoryId =>
  sector === 0 ? "vip" : sector < 3 || sector > 19 ? "barat" : sector < 8 ? "utara" : sector < 15 ? "timur" : "selatan";

export const sectorName = (sector: number) => (sector ? `Sektor ${sector}` : "VIP");
export const tierName = (tier: Tier) => (tier ? "atas" : "bawah");
export const priceOf = ({ sector, tier }: SectorRef) => CATEGORIES[categoryOf(sector)].price[tier];
export const priceRange = (id: CategoryId) => `${rupiah(CATEGORIES[id].price[1])} – ${rupiah(CATEGORIES[id].price[0])}`;
export const blockId = (sector: number, tier: Tier) => `${sector}-${tier}`;
export const parseBlockId = (id: string): SectorRef => {
  const [sector, tier] = id.split("-").map(Number);
  return { sector, tier: tier as Tier };
};
