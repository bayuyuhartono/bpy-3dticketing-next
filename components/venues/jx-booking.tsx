"use client";

import { rupiah } from "@/lib/booking/random";
import { CATEGORIES, HALL, STAGE, STANDS, depth, point } from "@/lib/venues/jx/model";
import { jxVenue } from "@/lib/venues/jx/venue";
import { BookingProvider, useBooking } from "@/components/booking/booking-context";
import { CheckoutDialog } from "@/components/booking/checkout-dialog";
import { BlockPanel, BookingPanel, CategoryList } from "@/components/booking/panel";
import { SeatViewBar, StageCanvas, StageStatus, type SceneLoader } from "@/components/booking/stage";
import styles from "@/components/booking/booking.module.css";
import { loadHumans } from "@/lib/venues/human";
import { loadLogo } from "@/lib/venues/logo";

const loadScene: SceneLoader = () =>
  Promise.all([import("@/lib/venues/jx/scene"), loadLogo(), loadHumans()]).then(([scene]) => scene);
const PLACES = [["luar", "Luar"], ["potong", "Tanpa atap"], ["dalam", "Dalam"]];

export function JxBooking() {
  return (
    <BookingProvider venue={jxVenue}>
      <StageCanvas loadScene={loadScene} label="Model 3D hall konser. Pilih blok juga bisa lewat denah di panel." />
      <Tools />
      <StageStatus loading="Menyusun panggung…" hint="Geser untuk memutar, scroll untuk zoom, klik pavilion tengah untuk masuk" />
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
        <button aria-pressed={state.night} onClick={actions.toggleNight}>Mode konser</button>
      </div>
    </div>
  );
}

function Content() {
  const { state } = useBooking();
  if (!state.block)
    return (
      <div>
        <BlockMap />
        <CategoryList />
      </div>
    );
  const { category } = jxVenue.getBlock(state.block);
  return <BlockPanel block={state.block} swatch={jxVenue.categories[category].color} />;
}

/* Denah 2D: dihitung sekali karena bentuknya tidak pernah berubah. */
const SHAPES = STANDS.map((b) => {
  const D = depth(b), at = (u: number, d: number) => { const p = point(b, u, d); return `${p.x.toFixed(2)},${p.z.toFixed(2)}`; };
  const middle = point(b, (b.lo + b.hi) / 2, D / 2);
  return { stand: b, d: `M${at(b.lo, 0)}L${at(b.hi, 0)}L${at(b.hi, D)}L${at(b.lo, D)}Z`, x: middle.x.toFixed(2), y: middle.z.toFixed(2) };
});

function BlockMap() {
  const { state, actions } = useBooking();
  return (
    <svg className={styles.map} viewBox={`${-HALL.x - 1} ${-HALL.z - 0.5} ${HALL.x * 2 + 2} ${HALL.z * 2 + 1}`} role="group" aria-label="Denah blok konser">
      <rect x={-HALL.x} y={-HALL.z} width={HALL.x * 2} height={HALL.z * 2} fill="none" stroke="currentColor" strokeWidth=".3" />
      <rect x={-STAGE.x} y={STAGE.back} width={STAGE.x * 2} height={STAGE.front - STAGE.back} fill="#1b1c20" />
      <text y={(STAGE.back + STAGE.front) / 2} fill="#d5ea3a">PANGGUNG</text>
      {SHAPES.map(({ stand, d }) => {
        const { id, category } = stand;
        const { name, place, color, price } = CATEGORIES[category];
        return (
          <path
            key={id}
            className={styles.seatBlock}
            d={d}
            fill={color}
            opacity={state.filter && category !== state.filter ? 0.25 : 1}
            tabIndex={0}
            role="button"
            aria-label={`${stand.festival ? "Area" : "Blok"} ${id}, ${name} ${place}, ${rupiah(price)}`}
            onClick={() => actions.open(id)}
            onKeyDown={(e) => {
              if (e.key !== "Enter" && e.key !== " ") return;
              e.preventDefault();
              actions.open(id);
            }}
          />
        );
      })}
      {SHAPES.map(({ stand: { id, festival }, x, y }) => (
        <text key={id} x={x} y={y} fill="#15161a">{festival ? `${id} · FESTIVAL` : id}</text>
      ))}
    </svg>
  );
}
