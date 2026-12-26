/* Tombol Back/Forward browser mengikuti langkah pemesanan: denah → blok → view kursi → checkout.
   Tiap langkah adalah satu entri riwayat dengan URL yang sama. */
import type { BookingStore } from "./store";
import type { SeatRef } from "./types";

type Step = { kind: "block"; block: string } | { kind: "seat"; seat: SeatRef } | { kind: "checkout" };

const same = (a: unknown, b: unknown) => JSON.stringify(a) === JSON.stringify(b);
const written = (): Step[] => history.state?.booking ?? [];

export function syncHistory({ getState, subscribe, actions }: BookingStore) {
  const { pathname } = location;
  /* history.go() selesai belakangan; tunggu popstate-nya sebelum menulis lagi */
  let travelling = false;

  const steps = (): Step[] => {
    const { block, seatView, checkout } = getState(), list: Step[] = [];
    if (block) list.push({ kind: "block", block });
    if (seatView) list.push({ kind: "seat", seat: seatView });
    if (checkout) list.push({ kind: "checkout" });
    return list;
  };

  const write = () => {
    if (travelling || location.pathname !== pathname) return;
    const want = steps(), have = written();
    if (want.length < have.length) {
      travelling = true;
      history.go(want.length - have.length);
      return;
    }
    if (have.length && !same(want.slice(0, have.length), have)) history.replaceState({ booking: want.slice(0, have.length) }, "");
    for (let n = have.length + 1; n <= want.length; n++) history.pushState({ booking: want.slice(0, n) }, "");
  };

  /** Samakan pemesanan dengan entri riwayat yang sedang aktif. */
  const read = () => {
    const target = written(), state = getState();
    const block = target.find((s) => s.kind === "block")?.block, seat = target.find((s) => s.kind === "seat")?.seat;
    const checkout = target.some((s) => s.kind === "checkout");
    if (state.checkout && !checkout) {
      if (state.checkout === "ticket") actions.finishOrder();
      else actions.closeCheckout();
    } else if (!block) {
      if (state.block) actions.home();
    } else if (seat) {
      const kept = state.cart.find((c) => same(c, seat));
      if (kept && kept !== state.seatView) actions.viewSeat(kept);
      else if (!kept && state.block !== block) actions.open(block);
    } else if (state.seatView) actions.leave();
    else if (state.block !== block) actions.open(block);
    if (checkout && !getState().checkout && getState().cart.length) actions.openCheckout();
    write();
  };

  const onPopState = () => {
    if (location.pathname !== pathname) return;
    if (travelling) {
      travelling = false;
      write();
    } else read();
  };

  read();
  const unsubscribe = subscribe(write);
  addEventListener("popstate", onPopState);
  return () => {
    unsubscribe();
    removeEventListener("popstate", onPopState);
  };
}
