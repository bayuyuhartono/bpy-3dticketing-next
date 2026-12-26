"use client";

import { useEffect, useEffectEvent, useRef, type ReactNode } from "react";
import type { CreateScene } from "@/lib/engine";
import { describeSeat } from "@/lib/booking/store";
import { useBooking } from "./booking-context";
import styles from "./booking.module.css";

export type SceneLoader = () => Promise<{ createScene: CreateScene }>;

/** Panggung 3D. three.js dan scene venue dimuat terpisah setelah halaman tampil. */
export function StageCanvas({ loadScene, label }: { loadScene: SceneLoader; label: string }) {
  const { actions, meta } = useBooking();
  const stageRef = useRef<HTMLDivElement>(null);
  const tipRef = useRef<HTMLDivElement>(null);

  const mount = useEffectEvent((signal: AbortSignal) => {
    const stage = stageRef.current!, tooltip = tipRef.current!;
    let cleanup: (() => void) | undefined;
    signal.addEventListener("abort", () => cleanup?.());

    (async () => {
      const font = getComputedStyle(stage).fontFamily;
      const [{ createEngine }, { createScene }, { WebGLRenderer }] = await Promise.all([
        import("@/lib/engine"),
        loadScene(),
        import("three"),
        /* tekstur canvas butuh font-nya sudah siap */
        Promise.all(["800", "900", "italic 800"].map((s) => document.fonts.load(`${s} 40px ${font}`))).catch(() => {}),
      ]);
      if (signal.aborted) return;
      let renderer;
      try {
        renderer = new WebGLRenderer({ antialias: true });
      } catch {
        actions.setStatus("unsupported");
        return;
      }
      const engine = createEngine({
        venue: meta.venue,
        createScene,
        stage,
        tooltip,
        renderer,
        font,
        cover: meta.getCover(),
        onPickBlock: actions.pickBlock,
        onPickSeat: actions.toggleSeat,
        onInteract: actions.dismissHint,
      });
      const detach = meta.attach(engine);
      stage.dataset.seats = String(engine.totalSeats);
      actions.setStatus("ready");
      cleanup = () => {
        detach();
        engine.dispose();
      };
    })();
  });

  const onKeyDown = useEffectEvent((e: KeyboardEvent) => {
    if (e.key === "Escape" && !meta.getState().checkout) actions.back();
  });

  useEffect(() => {
    const controller = new AbortController();
    mount(controller.signal);
    addEventListener("keydown", (e) => onKeyDown(e), { signal: controller.signal });
    return () => controller.abort();
  }, []);

  return (
    <>
      <div ref={stageRef} className={styles.stage} role="application" aria-label={label} />
      <div ref={tipRef} className={styles.tip} hidden />
    </>
  );
}

export function StageStatus({ loading, hint }: { loading: string; hint: string }) {
  const { state } = useBooking();
  return (
    <>
      {state.status !== "ready" ? (
        <p className={styles.load}>
          {state.status === "loading" ? loading : "Tampilan 3D tidak bisa dibuka di browser ini. Coba browser lain, atau nyalakan akselerasi hardware."}
        </p>
      ) : null}
      {state.status === "ready" && !state.hintSeen ? <p className={styles.hint}>{hint}</p> : null}
    </>
  );
}

/** Kiri atas panggung: pilihan sudut pandang, atau jalan pulang ke denah saat blok terbuka. */
export function StageNav({ label, children }: { label: string; children?: ReactNode }) {
  const { state, actions } = useBooking();
  if (!state.block && !children) return null;
  return (
    <div role="group" aria-label={state.block ? "Navigasi" : label}>
      {state.block ? <button onClick={actions.home}>← Kembali ke denah</button> : children}
    </div>
  );
}

/** Bar "Lihat dari kursi ini" di bawah panggung. */
export function SeatViewBar() {
  const { state, actions, meta } = useBooking();
  const { seatView, block, cart } = state;
  const target = seatView ?? (block ? cart.findLast((c) => c.block === block) : undefined);
  if (!target) return null;
  const { festival } = meta.venue.getBlock(target.block);
  const steppable = seatView && cart.length > 1;
  return (
    <div className={styles.pov}>
      <p>{describeSeat(meta.venue, target).place}</p>
      {steppable ? <button className={styles.ghost} aria-label="Pandangan sebelumnya" onClick={() => actions.stepView(-1)}>‹</button> : null}
      <button className={styles.main} onClick={() => (seatView ? actions.leave() : actions.viewSeat(target))}>
        {seatView ? (festival ? "Kembali pilih tiket" : "Kembali pilih kursi") : `Lihat dari ${festival ? "area" : "kursi"} ini`}
      </button>
      {steppable ? <button className={styles.ghost} aria-label="Pandangan berikutnya" onClick={() => actions.stepView(1)}>›</button> : null}
    </div>
  );
}
