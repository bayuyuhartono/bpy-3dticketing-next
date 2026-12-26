"use client";

import Link from "next/link";
import { useLayoutEffect, useRef, type ReactNode } from "react";
import { StagyLogo } from "@/components/brand/stagy-logo";
import { rupiah } from "@/lib/booking/random";
import { useBooking } from "./booking-context";
import { MatchName } from "./match-name";
import { Cart } from "./cart";
import styles from "./booking.module.css";

/** Panel samping: judul laga, isi (denah atau blok terpilih), lalu keranjang. */
export function BookingPanel({ children }: { children: ReactNode }) {
  const { state, meta } = useBooking();
  const { match } = meta.venue;
  const bodyRef = useRef<HTMLDivElement>(null);

  useLayoutEffect(() => {
    if (state.block) bodyRef.current!.scrollTop = 0;
  }, [state.block]);

  return (
    <aside className={`${styles.panel} ${state.block ? styles.inBlock : ""}`}>
      <header className={styles.head}>
        <div className={styles.headBar}>
          <StagyLogo className={styles.brand} onDark />
          <Link href="/">← Ganti venue</Link>
        </div>
        <div className={styles.fixture}>
          <p className={styles.date}>
            <b>{match.day}</b>
            {match.month.slice(0, 3)}
          </p>
          <h1>
            <MatchName match={match} />
          </h1>
          <p className={styles.when}>{match.weekday}, {match.day} {match.month} {match.year} · {match.time} WIB<br />{match.venue}</p>
        </div>
      </header>
      <div ref={bodyRef} className={styles.body}>{children}</div>
      <Cart />
      <p className={styles.disclaimer}>Konsep portofolio, bukan situs tiket resmi. Acara, harga, dan status kursi hanya contoh.</p>
    </aside>
  );
}

export function CategoryList() {
  const { state, actions, meta } = useBooking();
  return (
    <div className={styles.categories}>
      {Object.entries(meta.venue.categories).map(([id, { name, color, priceLabel }]) => (
        <button key={id} className={styles.category} aria-pressed={state.filter === id} onClick={() => actions.toggleFilter(id)}>
          <i style={{ background: color }} />
          {name}
          <span>{priceLabel}</span>
        </button>
      ))}
    </div>
  );
}

/** Detail blok terpilih. `children` = kontrol khusus venue (misalnya pilihan tingkat). */
export function BlockPanel({ block, swatch, children }: { block: string; swatch: string; children?: ReactNode }) {
  const { state, actions, meta } = useBooking();
  const { venue } = meta;
  const { category, free, seats, festival } = venue.getBlock(block);
  const mine = state.cart.filter((c) => c.block === block).length;

  return (
    <div className={styles.block}>
      <div className={styles.row}>
        <h2>{venue.blockTitle(block)}</h2>
        <button className={styles.ghost} aria-label={`${venue.unit} sebelumnya`} onClick={() => actions.stepBlock(-1)}>‹</button>
        <button className={styles.ghost} aria-label={`${venue.unit} berikutnya`} onClick={() => actions.stepBlock(1)}>›</button>
      </div>
      <div className={styles.facts}>
        <p className={styles.price}>{rupiah(venue.priceOf(block))}<small>per {festival ? "orang" : "kursi"}</small></p>
        <p className={styles.muted}>
          {venue.categories[category].name}, {(free - mine).toLocaleString("id-ID")} dari {seats.length.toLocaleString("id-ID")} {festival ? "tiket" : "kursi"} tersedia
        </p>
        <meter className={styles.meter} min={0} max={seats.length} value={free - mine} aria-hidden="true" />
      </div>
      {children}
      <p className={styles.instruction}>
        {festival
          ? "Area berdiri tanpa nomor, posisinya bebas siapa cepat. “Lihat dari area ini” menunjukkan contoh pandangannya."
          : "Klik kursi di model 3D, lalu tekan “Lihat dari kursi ini” untuk cek pandangannya."}
      </p>
      <div className={`${styles.row} ${styles.picker}`}>
        <button className={styles.ghost} aria-label="Kurangi jumlah" onClick={() => actions.setQty(-1)}>−</button>
        <span className={styles.qty} aria-live="polite">{state.qty}</span>
        <button className={styles.ghost} aria-label="Tambah jumlah" onClick={() => actions.setQty(1)}>+</button>
        <button className={`${styles.main} ${styles.grow}`} onClick={actions.autoPick}>{festival ? "Tambah tiket" : "Pilihkan kursi"}</button>
      </div>
      {festival ? null : (
        <div className={styles.legend}>
          <span><i className={styles.available} style={{ background: swatch }} />Tersedia</span>
          <span><i className={styles.sold} />Terjual</span>
          <span><i style={{ background: "var(--pick)" }} />Pilihanmu</span>
        </div>
      )}
      <button className={`${styles.ghost} ${styles.back}`} onClick={actions.home}>Kembali ke denah</button>
    </div>
  );
}
