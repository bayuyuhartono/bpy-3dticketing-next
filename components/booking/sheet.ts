import { useEffect, useEffectEvent, useLayoutEffect, useRef, type MouseEvent, type PointerEvent } from "react";
import type { SheetSnap } from "@/lib/booking/store";
import { useBooking } from "./booking-context";

const SLOP = 6; // px sebelum sentuhan dianggap tarikan
const COAST = 140; // ms, seberapa jauh ayunan jari ikut dihitung
const phone = () => matchMedia("(max-width: 760px)").matches;

/** Di HP panel menjadi laci: tertutup, setengah, atau penuh. Tingginya mengikuti isi, di layar lebar tidak berefek. */
export function useSheet() {
  const { state, actions, meta } = useBooking();
  const { sheet, block } = state;
  const panelRef = useRef<HTMLElement>(null), bodyRef = useRef<HTMLDivElement>(null), contentRef = useRef<HTMLDivElement>(null);
  const drag = useRef<{ y: number; height: number; at: number; t: number; speed: number; on: boolean } | null>(null);
  const dragged = useRef(false);

  const snaps = (): Record<SheetSnap, number> & { fixed: number } => {
    const panel = panelRef.current!, screen = panel.parentElement!.clientHeight;
    const [grip, head] = panel.children as unknown as HTMLElement[];
    const fixed = [...panel.children].reduce((sum, el) => sum + (el === bodyRef.current ? 0 : (el as HTMLElement).offsetHeight), 1);
    const all = fixed + contentRef.current!.offsetHeight;
    const mid = Math.min(all, screen * 0.56);
    return { low: grip.offsetHeight + (block ? 0 : (head.firstElementChild as HTMLElement).offsetHeight) + 1, mid, high: Math.max(mid, Math.min(all, screen - 64)), fixed };
  };
  const setHeight = (px: number, mid: number, live: boolean) => {
    const panel = panelRef.current!;
    panel.parentElement!.style.setProperty("--sheet", `${px}px`);
    panel.toggleAttribute("data-dragging", live);
    /* laci penuh hanya mampir sebentar, jadi bidikan kamera tetap memakai posisi setengah */
    meta.setCover(Math.min(px, mid), live);
  };
  const settle = (to: SheetSnap) => {
    const panel = panelRef.current!, root = panel.parentElement!;
    if (!phone()) {
      root.style.removeProperty("--sheet");
      return meta.setCover(0, false);
    }
    if (!root.clientHeight) return; // halaman sedang disembunyikan
    panel.dataset.sheet = to;
    const all = snaps();
    panel.toggleAttribute("data-scroll", contentRef.current!.offsetHeight > all[to] - all.fixed + 1);
    setHeight(all[to], all.mid, false);
  };

  const update = useEffectEvent(() => {
    /* pengukur bisa menyala sekali lagi setelah halaman ditinggalkan */
    if (panelRef.current && !drag.current?.on) settle(sheet);
  });
  useLayoutEffect(() => update(), [sheet, block]);
  useEffect(() => {
    const watch = new ResizeObserver(() => update());
    const panel = panelRef.current!;
    for (const el of [panel.parentElement!, contentRef.current!, ...panel.children]) if (el !== bodyRef.current) watch.observe(el);
    return () => watch.disconnect();
  }, []);

  const onPointerDown = (e: PointerEvent<HTMLElement>) => {
    dragged.current = false;
    if (!phone() || !e.isPrimary || e.button) return;
    const target = e.target as Element;
    if (target.closest("ul") || (panelRef.current!.hasAttribute("data-scroll") && bodyRef.current!.contains(target))) return;
    drag.current = { y: e.clientY, height: panelRef.current!.offsetHeight, at: e.clientY, t: e.timeStamp, speed: 0, on: false };
  };
  const onPointerMove = (e: PointerEvent<HTMLElement>) => {
    const d = drag.current;
    if (!d) return;
    if (!d.on) {
      if (Math.abs(e.clientY - d.y) < SLOP) return;
      d.on = dragged.current = true;
      d.y = e.clientY;
      panelRef.current!.setPointerCapture(e.pointerId);
      panelRef.current!.dataset.sheet = "high"; // isi keranjang ikut terlihat saat ditarik naik
    }
    d.speed = (e.clientY - d.at) / Math.max(1, e.timeStamp - d.t);
    d.at = e.clientY;
    d.t = e.timeStamp;
    const { low, mid, high } = snaps();
    setHeight(Math.min(high, Math.max(low, d.height + d.y - e.clientY)), mid, true);
  };
  const onPointerEnd = (e: PointerEvent<HTMLElement>) => {
    const d = drag.current;
    drag.current = null;
    if (!d?.on) return;
    /* jari yang sudah berhenti sebelum diangkat tidak dihitung mengayun */
    const speed = e.timeStamp - d.t > 80 ? 0 : d.speed;
    const { low, mid, high } = snaps(), all = { low, mid, high }, aim = panelRef.current!.offsetHeight - speed * COAST;
    const to = (Object.keys(all) as SheetSnap[]).reduce((a, b) => (Math.abs(all[b] - aim) < Math.abs(all[a] - aim) ? b : a));
    if (to === sheet) settle(to);
    else actions.setSheet(to);
  };
  /* tarikan yang berakhir di atas tombol bukan ketukan */
  const onClickCapture = (e: MouseEvent) => {
    if (!dragged.current) return;
    dragged.current = false;
    e.preventDefault();
    e.stopPropagation();
  };

  return {
    panelRef, bodyRef, contentRef,
    handlers: { onPointerDown, onPointerMove, onPointerUp: onPointerEnd, onPointerCancel: onPointerEnd, onClickCapture },
  };
}
