"use client";

import { rupiah } from "@/lib/booking/random";
import { describeSeat, totalOf } from "@/lib/booking/store";
import { useBooking } from "./booking-context";
import styles from "./booking.module.css";

export function Cart() {
  const { state, actions, meta } = useBooking();
  const { cart, seatView, message } = state;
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
                {seatView === seat ? "Tutup view" : "Lihat view"}
              </button>
              <button aria-label={`Hapus ${place}`} onClick={() => actions.remove(seat)}>Hapus</button>
            </li>
          );
        })}
      </ul>
      <div className={`${styles.row} ${styles.sum}`}>
        <div>
          <span className={styles.count}>{cart.length ? `${cart.length} kursi` : "Belum ada kursi"}</span>
          <div className={styles.total}>{totalOf(meta.venue, cart)}</div>
        </div>
        <button className={styles.main} disabled={!cart.length} onClick={actions.openCheckout}>Lanjut</button>
      </div>
    </div>
  );
}
