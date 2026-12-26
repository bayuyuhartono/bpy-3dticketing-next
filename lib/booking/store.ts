import { rupiah } from "./random";
import type { SeatRef, Venue } from "./types";

export const MAX_SEATS = 6;
export const getSeat = (venue: Venue, ref: SeatRef) => venue.getBlock(ref.block).seats[ref.index];
export const describeSeat = (venue: Venue, ref: SeatRef) => {
  const seat = getSeat(venue, ref);
  const place = venue.getBlock(ref.block).festival ? "Festival (berdiri)" : `Baris ${seat.row + 1}, kursi ${seat.num}`;
  return { area: venue.blockLabel(ref.block), place };
};
export const totalOf = (venue: Venue, cart: readonly SeatRef[]) => rupiah(cart.reduce((sum, c) => sum + venue.priceOf(c.block), 0));

/** posisi laci panel di HP */
export type SheetSnap = "low" | "mid" | "high";

export interface BookingState {
  cart: readonly SeatRef[];
  block: string | null;
  /** sudut pandang saat tidak ada blok terpilih */
  place: string;
  seatView: SeatRef | null;
  filter: string | null;
  qty: number;
  message: string;
  roofOn: boolean;
  night: boolean;
  checkout: "form" | "ticket" | null;
  name: string;
  status: "loading" | "ready" | "unsupported";
  hintSeen: boolean;
  sheet: SheetSnap;
}

/** Yang dibutuhkan store dari tampilan 3D. */
export interface StadiumView {
  render(state: BookingState): void;
  flyHome(place: string): void;
  flyToBlock(id: string): void;
  flyToSeat(ref: SeatRef): void;
  /** `px` bagian bawah layar yang tertutup laci; `live` = sedang ditarik */
  setCover(px: number, live: boolean): void;
}

export const createInitialState = (venue: Venue): BookingState => ({
  cart: [], block: null, place: venue.startPlace, seatView: null, filter: null, qty: 2, message: "",
  roofOn: true, night: false, checkout: null, name: "", status: "loading", hintSeen: false, sheet: "mid",
});

export function createBookingStore(venue: Venue) {
  const initialState = createInitialState(venue);
  let state = initialState;
  let view: StadiumView | null = null, cover = 0;
  const listeners = new Set<() => void>();

  const set = (patch: Partial<BookingState>) => {
    state = { ...state, ...patch };
    view?.render(state);
    listeners.forEach((l) => l());
  };
  const overLimit = `Maksimal ${MAX_SEATS} tiket sekali pesan.`;

  const open = (block: string) => {
    set({ block, seatView: null, message: "", sheet: "mid" });
    view?.flyToBlock(block);
  };
  const visit = (place: string) => {
    set({ place, block: null, seatView: null, message: "", sheet: "mid" });
    view?.flyHome(place);
  };
  const home = () => visit(venue.backPlace);
  const viewSeat = (seat: SeatRef) => {
    set({ block: seat.block, seatView: seat, sheet: "low" });
    view?.flyToSeat(seat);
  };
  const leave = () => {
    set({ seatView: null, sheet: "mid" });
    if (state.block) view?.flyToBlock(state.block);
  };

  const actions = {
    open,
    visit,
    home,
    viewSeat,
    leave,
    /** Klik tribun di model 3D. */
    pickBlock(id: string) {
      const { gateway } = venue;
      if (gateway && !state.block && state.place === gateway.from) visit(gateway.to);
      else if (id !== state.block) open(id);
    },
    stepBlock(delta: number) {
      if (state.block) open(venue.stepBlock(state.block, delta));
    },
    toggleSeat(index: number) {
      const { block, cart } = state;
      if (!block) return;
      const seat: SeatRef = { block, index };
      if (getSeat(venue, seat).sold) return set({ message: "Kursi ini sudah terjual." });
      const n = cart.findIndex((c) => c.block === block && c.index === index);
      if (n < 0 && cart.length >= MAX_SEATS) return set({ message: overLimit });
      set({ cart: n < 0 ? [...cart, seat] : cart.toSpliced(n, 1), message: "" });
    },
    autoPick() {
      if (state.seatView) leave();
      const { block, cart, qty } = state;
      if (!block) return;
      if (cart.length + qty > MAX_SEATS) return set({ message: `${overLimit} Hapus beberapa dulu.` });
      const taken = new Set(cart.filter((c) => c.block === block).map((c) => c.index));
      const start = venue.findAdjacent(block, qty, taken);
      if (start === null) {
        const none = venue.getBlock(block).festival ? `Tiket di area ini tidak cukup untuk ${qty} orang.` : `Tidak ada ${qty} kursi bersebelahan di sini.`;
        return set({ message: `${none} Coba ${venue.unit} lain.` });
      }
      set({ cart: [...cart, ...Array.from({ length: qty }, (_, j) => ({ block, index: start + j }))], message: "" });
    },
    /** Isi keranjang dari penyimpanan; kursi yang tidak dikenal, sudah terjual, atau dobel dibuang. */
    restoreCart(saved: unknown) {
      if (!Array.isArray(saved)) return;
      const seen = new Set<string>();
      const cart = saved.flatMap((item): SeatRef[] => {
        try {
          const { block, index } = item as SeatRef, id = `${block}/${index}`;
          if (seen.has(id) || getSeat(venue, { block, index }).sold) return [];
          seen.add(id);
          return [{ block, index }];
        } catch {
          return [];
        }
      });
      if (cart.length) set({ cart: cart.slice(0, MAX_SEATS) });
    },
    remove(seat: SeatRef) {
      const wasViewing = state.seatView === seat;
      set({ cart: state.cart.filter((c) => c !== seat), message: "" });
      if (wasViewing) leave();
    },
    stepView(delta: number) {
      const { cart, seatView } = state;
      if (seatView && cart.length) viewSeat(cart[(cart.indexOf(seatView) + delta + cart.length) % cart.length]);
    },
    setQty(delta: number) {
      set({ qty: Math.min(MAX_SEATS, Math.max(1, state.qty + delta)) });
    },
    toggleFilter(id: string) {
      const filter = state.filter === id ? null : id;
      set({ filter });
      if (filter && venue.gateway && state.place === venue.gateway.from) visit(venue.gateway.to);
    },
    toggleRoof: () => set({ roofOn: !state.roofOn }),
    toggleNight: () => set({ night: !state.night }),
    openCheckout: () => set({ checkout: "form" }),
    closeCheckout: () => set({ checkout: null }),
    setSheet: (sheet: SheetSnap) => set({ sheet }),
    setName: (name: string) => set({ name }),
    issueTicket: () => set({ checkout: "ticket" }),
    finishOrder() {
      set({ cart: [], name: "", checkout: null });
      visit(venue.startPlace);
    },
    /** Escape: keluar dari view kursi dulu, baru kembali ke denah. */
    back() {
      if (state.checkout) return;
      if (state.seatView) leave();
      else if (state.block) home();
    },
    setStatus: (status: BookingState["status"]) => set({ status }),
    dismissHint: () => { if (!state.hintSeen) set({ hintSeen: true }); },
  };

  return {
    venue,
    initialState,
    actions,
    getState: () => state,
    getCover: () => cover,
    setCover(px: number, live: boolean) {
      cover = px;
      view?.setCover(px, live);
    },
    subscribe(listener: () => void) {
      listeners.add(listener);
      return () => void listeners.delete(listener);
    },
    /** Sambungkan tampilan 3D; kamera langsung disamakan dengan state saat ini. */
    attach(next: StadiumView) {
      view = next;
      next.setCover(cover, false);
      next.render(state);
      if (state.seatView) next.flyToSeat(state.seatView);
      else if (state.block) next.flyToBlock(state.block);
      else if (state.place !== venue.startPlace) next.flyHome(state.place);
      return () => {
        if (view !== next) return;
        view = null;
        set({ status: "loading" });
      };
    },
  };
}

export type BookingStore = ReturnType<typeof createBookingStore>;
