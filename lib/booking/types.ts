/** Kontrak yang harus dipenuhi sebuah venue supaya bisa dipakai alur pemesanan. */
export interface SeatRef {
  block: string;
  /** posisi kursi di dalam blok */ index: number;
}
export interface Seat {
  row: number; num: number;
  x: number; y: number; z: number; nx: number; nz: number;
  sold: boolean;
}
export interface Block<S extends Seat = Seat> {
  id: string;
  category: string;
  seats: S[];
  free: number;
  /** area berdiri tanpa nomor; `seats` hanya dipakai untuk kapasitas dan contoh pandangan */ festival?: boolean;
}
export interface Category {
  name: string;
  color: string;
  priceLabel: string;
}
export interface Match {
  /** tim tuan rumah, atau nama acara kalau bukan pertandingan */ home: string;
  away?: string;
  weekday: string; day: string; month: string; year: string; time: string;
  venue: string;
}
export interface Venue {
  match: Match;
  /** sebutan untuk satu kelompok kursi: "sektor" atau "blok" */
  unit: string;
  categories: Record<string, Category>;
  /** sudut pandang awal, dan tujuan tombol "Kembali ke denah" */
  startPlace: string;
  backPlace: string;
  /** dari sudut pandang `from`, klik gedung masuk ke `to` dulu sebelum memilih blok */
  gateway?: { from: string; to: string; title: string; detail: string };
  tooltipWidth: number;
  getBlock(id: string): Block;
  priceOf(id: string): number;
  /** judul panel */ blockTitle(id: string): string;
  /** keterangan di keranjang dan tiket */ blockLabel(id: string): string;
  stepBlock(id: string, delta: number): string;
  findAdjacent(id: string, qty: number, taken: ReadonlySet<number>): number | null;
}
