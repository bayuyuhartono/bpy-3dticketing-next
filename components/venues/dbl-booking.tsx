"use client";

import { rupiah } from "@/lib/booking/random";
import { CATEGORIES, STANDS, middle, point, SIDES, standName, type Stand } from "@/lib/venues/dbl/model";
import { dblVenue } from "@/lib/venues/dbl/venue";
import { BookingProvider, useBooking } from "@/components/booking/booking-context";
import { CheckoutDialog } from "@/components/booking/checkout-dialog";
import { BlockPanel, BookingPanel, CategoryList } from "@/components/booking/panel";
import { SeatViewBar, StageCanvas, StageStatus, type SceneLoader } from "@/components/booking/stage";
import styles from "@/components/booking/booking.module.css";
import { loadHumans } from "@/lib/venues/human";
import { loadLogo } from "@/lib/venues/logo";

const loadScene: SceneLoader = () =>
  Promise.all([import("@/lib/venues/dbl/scene"), loadLogo(), loadHumans()]).then(([scene]) => scene);
const SWATCH = "linear-gradient(90deg,#d4604f 33%,#5a6bea 33% 66%,#b4bccb 66%)";
const PLACES = [["luar", "Luar"], ["potong", "Tanpa atap"], ["dalam", "Dalam"]];

export function DblBooking() {
  return (
    <BookingProvider venue={dblVenue}>
      <StageCanvas loadScene={loadScene} label="Model 3D arena. Pilih blok juga bisa lewat denah di panel." />
      <Tools />
      <StageStatus loading="Menyusun arena…" hint="Geser untuk memutar, scroll untuk zoom, klik gedung untuk masuk" />
      <SeatViewBar />
      <BookingPanel>
        <Content />
      </BookingPanel>
      <CheckoutDialog />
    </BookingProvider>
  );
}

function Tools() {
  const { state, actions } = useBooking();
  return (
    <div className={styles.tools}>
      <div role="group" aria-label="Sudut pandang">
        {PLACES.map(([place, label]) => (
          <button key={place} aria-pressed={!state.block && state.place === place} onClick={() => actions.visit(place)}>{label}</button>
        ))}
      </div>
      <div role="group" aria-label="Suasana">
        <button aria-pressed={state.night} onClick={actions.toggleNight}>Mode laga</button>
      </div>
    </div>
  );
}

function Content() {
  const { state } = useBooking();
  return state.block ? (
    <BlockPanel block={state.block} swatch={SWATCH} />
  ) : (
    <div>
      <BlockMap />
      <CategoryList />
    </div>
  );
}

/* Denah 2D: dihitung sekali karena bentuknya tidak pernah berubah. */
const mapPoint = (b: Stand, u: number, d: number) => {
  const p = point(SIDES[b.side], u, d);
  return `${p.x.toFixed(2)},${p.z.toFixed(2)}`;
};
const SHAPES = STANDS.map((b, i) => {
  const a = b.d0, e = b.d0 + b.rows * b.rd;
  return { id: String(i), stand: b, d: `M${mapPoint(b, b.lo(a), a)}L${mapPoint(b, b.hi(a), a)}L${mapPoint(b, b.hi(e), e)}L${mapPoint(b, b.lo(e), e)}Z` };
});
const LABELS = STANDS.flatMap((b, i) => {
  if (b.category === "court") return [];
  const [u, d] = middle(b), p = point(SIDES[b.side], u, d + 0.8);
  return [{ number: i + 1, x: p.x.toFixed(2), y: p.z.toFixed(2) }];
});

function BlockMap() {
  const { state, actions } = useBooking();
  return (
    <svg className={styles.map} viewBox="-38.5 -32 77 64" role="group" aria-label="Denah blok">
      <rect x="-16" y="-9.4" width="32" height="18.8" fill="#e9bf7e" />
      <path d="M-14-7.5h28v15h-28zM0-7.5v15M-14-2.45h5.8v4.9h-5.8M14-2.45h-5.8v4.9h5.8" fill="none" stroke="#fff" strokeWidth=".35" pointerEvents="none" />
      <circle r="1.8" fill="none" stroke="#fff" strokeWidth=".35" />
      {SHAPES.map(({ id, stand, d }) => {
        const category = CATEGORIES[stand.category];
        return (
          <path
            key={id}
            className={styles.seatBlock}
            d={d}
            fill={category.color}
            opacity={state.filter && stand.category !== state.filter ? 0.25 : 1}
            tabIndex={0}
            role="button"
            aria-label={`${standName(Number(id))}, ${category.name}, ${rupiah(category.price)}`}
            onClick={() => actions.open(id)}
            onKeyDown={(e) => {
              if (e.key !== "Enter" && e.key !== " ") return;
              e.preventDefault();
              actions.open(id);
            }}
          />
        );
      })}
      {LABELS.map(({ number, x, y }) => (
        <text key={number} x={x} y={y} fill="#14173f">{number}</text>
      ))}
    </svg>
  );
}
