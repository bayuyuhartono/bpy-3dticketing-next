"use client";

import { useEffect, useId, useRef } from "react";
import { StagyLogo } from "@/components/brand/stagy-logo";
import { rnd, rupiah } from "@/lib/booking/random";
import { describeSeat, totalOf } from "@/lib/booking/store";
import { useBooking } from "./booking-context";
import { MatchName } from "./match-name";
import styles from "./booking.module.css";

export function CheckoutDialog() {
  const { state, actions } = useBooking();
  const { checkout } = state;
  const ref = useRef<HTMLDialogElement>(null);
  /* id unik: halaman venue lain tetap ada di DOM (disembunyikan) */
  const titleId = useId();

  useEffect(() => {
    const dialog = ref.current!;
    if (checkout && !dialog.open) dialog.showModal();
    else if (!checkout && dialog.open) dialog.close();
    return () => dialog.close();
  }, [checkout]);

  /* Escape di halaman tiket = selesai, di form = batal */
  const dismiss = () => (checkout === "ticket" ? actions.finishOrder() : actions.closeCheckout());

  return (
    <dialog
      ref={ref}
      className={styles.dialog}
      aria-labelledby={titleId}
      onCancel={(e) => {
        e.preventDefault();
        dismiss();
      }}
    >
      {checkout === "form" ? <OrderForm titleId={titleId} /> : null}
      {checkout === "ticket" ? <Ticket titleId={titleId} /> : null}
    </dialog>
  );
}

function SeatLines() {
  const { state, meta } = useBooking();
  return state.cart.map((seat) => {
    const { area, place } = describeSeat(meta.venue, seat);
    return (
      <li key={`${seat.block}-${seat.index}`}>
        <span><b>{area}</b><br />{place}</span>
        <span>{rupiah(meta.venue.priceOf(seat.block))}</span>
      </li>
    );
  });
}

function OrderForm({ titleId }: { titleId: string }) {
  const { state, actions, meta } = useBooking();
  const nameId = useId();
  return (
    <form
      className={styles.pad}
      onSubmit={(e) => {
        e.preventDefault();
        actions.issueTicket();
      }}
    >
      <h2 id={titleId}>Cek pesanan</h2>
      <ul>
        <SeatLines />
        <li><b>Total</b><b>{totalOf(meta.venue, state.cart)}</b></li>
      </ul>
      <label htmlFor={nameId}>Nama di tiket</label>
      <input id={nameId} maxLength={40} autoComplete="off" required placeholder="Nama lengkap" value={state.name} onChange={(e) => actions.setName(e.target.value)} />
      <p className={styles.note}>Ini cuma demo. Tidak ada pembayaran, dan namamu tidak dikirim ke mana-mana.</p>
      <div className={`${styles.row} ${styles.dialogActions}`}>
        <button type="button" className={styles.ghost} onClick={actions.closeCheckout}>Batal</button>
        <button className={`${styles.main} ${styles.grow}`}>Buat e-tiket contoh</button>
      </div>
    </form>
  );
}

/** Garis barcode palsu, hanya hiasan. */
const barcode = (seed: number) => {
  const bars: { x: number; width: number }[] = [];
  for (let x = 0, n = 0; x < 198; n++) {
    const width = 1 + Math.floor(rnd(n, seed) * 3);
    if (n % 2 === 0) bars.push({ x, width });
    x += width;
  }
  return bars;
};

function Ticket({ titleId }: { titleId: string }) {
  const { state, actions, meta } = useBooking();
  const { match } = meta.venue;
  return (
    <div>
      <div className={styles.ticketTop}>
        <h2 id={titleId}><MatchName match={match} /></h2>
        <p>{match.weekday}, {match.day} {match.month} {match.year} · {match.time} WIB<br />{match.venue}</p>
      </div>
      <div className={styles.pad}>
        <div className={styles.holderRow}>
          <b className={styles.holder}>{state.name.trim() || "Tanpa nama"}</b>
          <StagyLogo className={styles.ticketBrand} />
        </div>
        <ul><SeatLines /></ul>
        <svg className={styles.barcode} viewBox="0 0 200 40" preserveAspectRatio="none" aria-hidden="true">
          {barcode(state.cart[0]?.index ?? 0).map((bar) => (
            <rect key={bar.x} x={bar.x} width={bar.width} height="40" className={styles.bar} />
          ))}
        </svg>
        <p className={styles.sample}>CONTOH, tidak berlaku untuk masuk</p>
        <button className={`${styles.main} ${styles.done}`} onClick={actions.finishOrder}>Selesai</button>
      </div>
    </div>
  );
}
