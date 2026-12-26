"use client";

import { rupiah } from "@/lib/booking/random";
import { at, range } from "@/lib/venues/gbt/geometry";
import { CATEGORIES, SECTOR_COUNT, blockId, categoryOf, parseBlockId, sectorName, tierName, type Tier } from "@/lib/venues/gbt/model";
import { gbtVenue } from "@/lib/venues/gbt/venue";
import { loadHumans } from "@/lib/venues/human";
import { loadLogo } from "@/lib/venues/logo";
import { BookingProvider, useBooking } from "@/components/booking/booking-context";
import { CheckoutDialog } from "@/components/booking/checkout-dialog";
import { BlockPanel, BookingPanel, CategoryList } from "@/components/booking/panel";
import { SeatViewBar, StageCanvas, StageNav, StageStatus, type SceneLoader } from "@/components/booking/stage";
import styles from "@/components/booking/booking.module.css";

const loadScene: SceneLoader = () =>
  Promise.all([import("@/lib/venues/gbt/scene"), loadLogo(), loadHumans()]).then(([scene]) => scene);
const SWATCH = "linear-gradient(90deg,#1fae82 33%,#ffd21f 33% 66%,#e6eae9 66%)";

export function GbtBooking() {
  return (
    <BookingProvider venue={gbtVenue}>
      <StageCanvas loadScene={loadScene} label="Model 3D stadion. Pilih sektor juga bisa lewat denah di panel." />
      <Tools />
      <StageStatus loading="Menyusun tribun…" hint="Geser untuk memutar, scroll untuk zoom, klik tribun untuk memilih sektor" />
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
      <StageNav label="Kamera">
        <button onClick={actions.home}>Seluruh stadion</button>
      </StageNav>
      <div role="group" aria-label="Tampilan">
        <button aria-pressed={state.roofOn} onClick={actions.toggleRoof}>Atap</button>
        <button aria-pressed={state.night} onClick={actions.toggleNight}>Malam</button>
      </div>
    </div>
  );
}

function Content() {
  const { state, actions } = useBooking();
  if (!state.block)
    return (
      <div>
        <SectorMap />
        <CategoryList />
      </div>
    );
  const { sector, tier } = parseBlockId(state.block);
  return (
    <BlockPanel block={state.block} swatch={SWATCH}>
      <div className={styles.segmented}>
        <button aria-pressed={!tier} onClick={() => actions.open(blockId(sector, 0))}>Tribun bawah</button>
        <button aria-pressed={!!tier} onClick={() => actions.open(blockId(sector, 1))}>Tribun atas</button>
      </div>
    </BlockPanel>
  );
}

/* Denah 2D: dihitung sekali karena bentuknya tidak pernah berubah. */
const mapPoint = (s: number, d: number) => {
  const p = at(s, d);
  return `${p.z.toFixed(1)},${(-p.x).toFixed(1)}`;
};
const blockPath = (sector: number, tier: Tier) => {
  const [a, b] = range(sector), d0 = tier ? 17 : 1, d1 = tier ? 39 : 15, n = sector ? 6 : 12, o: string[] = [];
  for (let k = 0; k <= n; k++) o.push(mapPoint(a + ((b - a) * k) / n, d0));
  for (let k = n; k >= 0; k--) o.push(mapPoint(a + ((b - a) * k) / n, d1));
  return `M${o.join("L")}Z`;
};
const SECTORS = Array.from({ length: SECTOR_COUNT }, (_, sector) => sector);
const BLOCKS = SECTORS.flatMap((sector) => ([0, 1] as Tier[]).map((tier) => ({ sector, tier, d: blockPath(sector, tier) })));
const LABELS = SECTORS.map((sector) => {
  const [a, b] = range(sector), p = at((a + b) / 2, 28);
  return { sector, x: p.z.toFixed(1), y: (-p.x).toFixed(1) };
});

function SectorMap() {
  const { state, actions } = useBooking();
  return (
    <svg className={styles.map} viewBox="-138 -98 276 196" role="group" aria-label="Denah sektor">
      <rect x="-52" y="-34" width="104" height="68" fill="#2f8f3a" />
      <path d="M0-34V34M-52-20h16v40h-16M52-20h-16v40h16" stroke="#fff" fill="none" />
      <circle r="9" stroke="#fff" fill="none" />
      {BLOCKS.map(({ sector, tier, d }) => {
        const category = CATEGORIES[categoryOf(sector)];
        const open = () => actions.open(blockId(sector, tier));
        return (
          <path
            key={blockId(sector, tier)}
            className={styles.seatBlock}
            d={d}
            fill={category.color}
            fillOpacity={tier ? undefined : 0.72}
            opacity={state.filter && categoryOf(sector) !== state.filter ? 0.25 : 1}
            tabIndex={0}
            role="button"
            aria-label={`${sectorName(sector)} ${tierName(tier)}, ${rupiah(category.price[tier])}`}
            onClick={open}
            onKeyDown={(e) => {
              if (e.key !== "Enter" && e.key !== " ") return;
              e.preventDefault();
              open();
            }}
          />
        );
      })}
      {LABELS.map(({ sector, x, y }) => (
        <text key={sector} x={x} y={y} fill="#0a2b24">{sector || "VIP"}</text>
      ))}
    </svg>
  );
}
