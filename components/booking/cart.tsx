"use client";

import { rupiah } from "@/lib/booking/random";
import { describeSeat, totalOf } from "@/lib/booking/store";
import { useBooking } from "./booking-context";
import styles from "./booking.module.css";

export function Cart() {
  const { state, actions, meta } = useBooking();
  const { cart, seatView, message, sheet } = state;
  const open = sheet === "high";
  return (
    <div className={styles.foot}>
      <p className={styles.message} role="status">{message}</p>
      <ul className={styles.cart}>
        {cart.map((seat) => {
          const { area, place } = describeSeat(meta.venue, seat);
          return (
            <li key={`${seat.block}-${seat.index}`}>
              <span>
                {place}
                <small>{area}</small>
              </span>
              <b>{rupiah(meta.venue.priceOf(seat.block))}</b>
              <button onClick={() => (seatView === seat ? actions.leave() : actions.viewSeat(seat))}>
                {seatView === seat ? "Tutup" : "Lihat dari sini"}
              </button>
              <button aria-label={`Hapus ${place}`} onClick={() => actions.remove(seat)}>Hapus</button>
            </li>
          );
        })}
      </ul>
      <div className={`${styles.row} ${styles.sum}`}>
        <div className={styles.summary}>
          <span className={styles.count}>{cart.length ? `${cart.length} tiket` : "Belum ada tiket"}</span>
          <div className={styles.total}>{totalOf(meta.venue, cart)}</div>
          {cart.length ? (
            <button className={styles.peek} aria-expanded={open} aria-label={open ? "Tutup daftar tiket" : "Lihat daftar tiket"} onClick={() => actions.setSheet(open ? "mid" : "high")} />
          ) : null}
        </div>
        <button className={styles.main} disabled={!cart.length} onClick={actions.openCheckout}>Lanjut</button>
      </div>
    </div>
  );
}
