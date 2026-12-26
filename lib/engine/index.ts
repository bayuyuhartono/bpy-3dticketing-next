/* Kamera, pin, input, dan render loop. Isi scene datang dari venue. */
import * as T from "three";
import { rupiah } from "@/lib/booking/random";
import { createInitialState, getSeat, type BookingState, type StadiumView } from "@/lib/booking/store";
import type { SeatRef, Venue } from "@/lib/booking/types";
import { V3 } from "./kit";
import { createPost } from "./post";

export interface Shot { pos: T.Vector3; look: T.Vector3; mode?: "orbit" | "seat"; fov?: number }
export interface Size { width: number; height: number }

export interface SceneBlock {
  paint(picked: ReadonlySet<number>, selected: boolean): void;
  shade(off: boolean, highlight: boolean): void;
}

export interface VenueScene {
  scene: T.Scene;
  camera: { near: number; far: number };
  blocks: Map<string, SceneBlock>;
  /** mesh yang bisa diklik, dengan `userData.block` */
  pickables: T.Mesh[];
  pin: { radius: number; height: number; lift: number; color: number };
  /** tinggi titik klik di atas kursi */ seatHitHeight: number;
  spinSpeed: number;
  limits: {
    seatPhiMin: number;
    seatFov: [number, number];
    orbitPhiMax: number;
    minY: number;
    panRadius: number;
    zoom(state: BookingState): [number, number];
  };
  homeShot(place: string, size: Size): Shot;
  blockShot(id: string, size: Size): Shot;
  seatShot(ref: SeatRef): Shot;
  /** samakan cahaya, atap, dan sejenisnya dengan state */
  apply(state: BookingState): void;
  /** animasi milik venue; true kalau perlu digambar ulang */
  animate(dt: number, still: boolean): boolean;
  beforeRender?(pos: T.Vector3, look: T.Vector3): void;
  /** kekuatan pendar lampu */
  bloom(): number;
}

export interface SceneContext { renderer: T.WebGLRenderer; font: string }
export type CreateScene = (context: SceneContext) => VenueScene;

export interface EngineOptions extends SceneContext {
  venue: Venue;
  createScene: CreateScene;
  /** elemen yang menampung canvas dan menerima input pointer */
  stage: HTMLElement;
  tooltip: HTMLElement;
  /** px bawah yang tertutup laci */ cover: number;
  onPickBlock(id: string): void;
  onPickSeat(index: number): void;
  onInteract(): void;
}

export interface Engine extends StadiumView {
  totalSeats: number;
  dispose(): void;
}

export function createEngine({ venue, createScene, stage, tooltip, renderer, font, cover, onPickBlock, onPickSeat, onInteract }: EngineOptions): Engine {
  const still = matchMedia("(prefers-reduced-motion:reduce)").matches;
  let state = createInitialState(venue);

  stage.append(renderer.domElement);
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = T.PCFSoftShadowMap;
  renderer.shadowMap.autoUpdate = false;

  const content = createScene({ renderer, font });
  const { scene, blocks, pickables, limits } = content;
  const cam = new T.PerspectiveCamera(42, 1, content.camera.near, content.camera.far);
  const post = createPost(renderer, scene, cam);
  let dirty = true;

  /* ---------- Kamera ---------- */
  let W = 0, H = 0;
  /* Kanvas tetap setinggi layar; `covered` adalah bagian bawah di balik laci, dan bidikan dipusatkan ke sisanya. */
  let covered = cover, coverGoal = cover, wide = 0;
  const viewport = (): Size => ({ width: stage.clientWidth, height: Math.max(80, stage.clientHeight - coverGoal) });
  const project = () => {
    const seen = Math.max(80, H - covered), aspect = W / seen, half = Math.tan(T.MathUtils.degToRad(fov / 2));
    /* di layar tegak, pandangan kursi dilebarkan supaya sisi kiri-kanannya tidak terpotong */
    const wider = half * Math.max(1, 0.8 / aspect);
    cam.fov = T.MathUtils.radToDeg(2 * Math.atan(half + (wider - half) * wide));
    cam.aspect = aspect;
    if (covered) cam.setViewOffset(W, seen, 0, 0, W, H);
    else if (cam.view) cam.clearViewOffset();
    cam.updateProjectionMatrix();
    /* yang di balik laci tidak perlu diwarnai */
    renderer.setScissor(0, H - seen, W, seen);
    renderer.setScissorTest(covered > 0);
  };
  const size = () => {
    if (!stage.clientWidth || !stage.clientHeight) return;
    W = stage.clientWidth;
    H = stage.clientHeight;
    renderer.setSize(W, H);
    post.setSize(W, H);
    dirty = true;
  };
  size();

  const pos = V3(), look = V3();
  let fly: null | { p0: T.Vector3; l0: T.Vector3; f0: number; p: T.Vector3; l: T.Vector3; f: number; t: number } = null;
  let mode: "orbit" | "seat" = "orbit", spin = !still, fov = 42;
  {
    const start = content.homeShot(venue.startPlace, viewport());
    pos.copy(start.pos);
    look.copy(start.look);
  }
  /** bidikan terakhir, untuk dihitung ulang saat tinggi laci berubah; kosong kalau pengguna sudah menggeser kamera */
  let aim: (() => Shot) | null = null;
  const go = ({ pos: p, look: l, mode: nextMode = "orbit", fov: f = 42 }: Shot) => {
    spin = false;
    onInteract();
    mode = nextMode;
    if (still) {
      pos.copy(p);
      look.copy(l);
      fov = f;
      fly = null;
    } else fly = { p0: pos.clone(), l0: look.clone(), f0: fov, p, l, f, t: 0 };
    dirty = true;
  };
  const shoot = (next: () => Shot) => {
    aim = next;
    go(next());
  };
  const setCover = (px: number, live: boolean) => {
    const changed = px !== coverGoal;
    coverGoal = px;
    if (live || still) covered = px;
    dirty = true;
    if (live || !changed || !aim) return;
    if (fly && fly.t < 0.1) {
      const { pos: p, look: l } = aim();
      fly.p = p;
      fly.l = l;
    } else go(aim());
  };

  /* ---------- Warna kursi dan pin ---------- */
  const { radius, height, lift, color } = content.pin;
  const pinGeometry = new T.ConeGeometry(radius, height, 12).rotateX(Math.PI);
  const pinMaterial = new T.MeshBasicMaterial({ color });
  const pins = new T.Group();
  scene.add(pins);
  let hover: string | null = null;

  const pickedIn = (block: string) => new Set(state.cart.filter((c) => c.block === block).map((c) => c.index));
  const paint = (id: string) => {
    blocks.get(id)!.paint(pickedIn(id), state.block === id);
    dirty = true;
  };
  const shade = () => {
    const { filter, block, seatView } = state;
    for (const [id, stand] of blocks) {
      const off = block ? !seatView && id !== block : !!filter && venue.getBlock(id).category !== filter;
      stand.shade(off, hover === id && !block);
    }
    dirty = true;
  };
  const drawPins = () => {
    pins.clear();
    if (!state.seatView)
      for (const c of state.cart) {
        if (venue.getBlock(c.block).festival) continue;
        const q = getSeat(venue, c), o = new T.Mesh(pinGeometry, pinMaterial);
        o.position.set(q.x, q.y + lift, q.z);
        pins.add(o);
      }
    dirty = true;
  };
  const hideTooltip = () => { tooltip.hidden = true; };

  function render(next: BookingState) {
    const prev = state;
    state = next;
    content.apply(next);
    const blockChanged = next.block !== prev.block;
    const cartChanged = next.cart !== prev.cart;
    if (blockChanged || cartChanged) {
      const repaint = new Set<string>();
      for (const id of [prev.block, next.block]) if (id) repaint.add(id);
      if (cartChanged) for (const c of [...prev.cart, ...next.cart]) repaint.add(c.block);
      repaint.forEach(paint);
    }
    if (blockChanged || next.place !== prev.place) hover = null;
    if (blockChanged || next.place !== prev.place || next.seatView !== prev.seatView || next.filter !== prev.filter) shade();
    if (cartChanged || next.seatView !== prev.seatView) drawPins();
    if (next.seatView && next.seatView !== prev.seatView) hideTooltip();
    dirty = true;
  }

  /* ---------- Input ---------- */
  const ray = new T.Raycaster(), v2 = new T.Vector2(), tv = V3();
  const pointers = new Map<number, [number, number]>();
  let moved = 0, pinch = 0;

  const local = (e: PointerEvent): [number, number] => {
    const r = stage.getBoundingClientRect();
    return [e.clientX - r.left, e.clientY - r.top];
  };
  const hitBlock = (x: number, y: number): string | null => {
    v2.set((x / W) * 2 - 1, 1 - (y / H) * 2);
    ray.setFromCamera(v2, cam);
    const hit = ray.intersectObjects(pickables, false)[0];
    return hit ? (hit.object.userData.block as string) : null;
  };
  const hitSeat = (x: number, y: number, tolerance: number) => {
    if (venue.getBlock(state.block!).festival) return -1;
    let best = -1, bestD = tolerance * tolerance;
    venue.getBlock(state.block!).seats.forEach((q, k) => {
      tv.set(q.x, q.y + content.seatHitHeight, q.z).project(cam);
      if (tv.z > 1) return;
      const dx = ((tv.x + 1) / 2) * W - x, dy = ((1 - tv.y) / 2) * H - y, d = dx * dx + dy * dy;
      if (d < bestD) {
        bestD = d;
        best = k;
      }
    });
    return best;
  };

  const sph = new T.Spherical();
  const rotate = (dx: number, dy: number) => {
    if (mode === "seat") {
      tv.copy(look).sub(pos);
      sph.setFromVector3(tv);
      sph.theta += dx * 0.0035;
      sph.phi = Math.min(2.5, Math.max(limits.seatPhiMin, sph.phi - dy * 0.0035));
      look.copy(pos).add(tv.setFromSpherical(sph));
    } else {
      tv.copy(pos).sub(look);
      sph.setFromVector3(tv);
      sph.theta -= dx * 0.005;
      sph.phi = Math.min(limits.orbitPhiMax, Math.max(0.08, sph.phi - dy * 0.005));
      pos.copy(look).add(tv.setFromSpherical(sph));
      if (pos.y < limits.minY) pos.y = limits.minY;
    }
    dirty = true;
  };
  const zoom = (k: number) => {
    if (mode === "seat") fov = Math.min(limits.seatFov[1], Math.max(limits.seatFov[0], fov * k));
    else {
      const [min, max] = limits.zoom(state);
      tv.copy(pos).sub(look);
      pos.copy(look).add(tv.setLength(Math.min(max, Math.max(min, tv.length() * k))));
    }
    dirty = true;
  };
  const pan = (dx: number, dy: number) => {
    if (mode === "seat") return;
    const s = pos.distanceTo(look) * 0.0013;
    const r = V3().setFromMatrixColumn(cam.matrix, 0).multiplyScalar(-dx * s);
    r.add(V3().setFromMatrixColumn(cam.matrix, 1).multiplyScalar(dy * s));
    if (look.clone().add(r).length() < limits.panRadius) {
      look.add(r);
      pos.add(r);
    }
    dirty = true;
  };

  const showTooltip = (x: number, y: number, title: string, detail: string) => {
    const small = document.createElement("small");
    small.textContent = detail;
    tooltip.replaceChildren(title, small);
    tooltip.hidden = false;
    tooltip.style.transform = `translate(${Math.max(4, Math.min(x + 16, W - venue.tooltipWidth))}px,${Math.max(8, y - 56)}px)`;
  };
  const hoverTooltip = (x: number, y: number): [title: string, detail: string] | null => {
    const { block, place, cart } = state;
    if (block) {
      const k = hitSeat(x, y, 16);
      if (k < 0) return null;
      const q = venue.getBlock(block).seats[k];
      const mine = cart.some((c) => c.block === block && c.index === k);
      return [
        `Baris ${q.row + 1}, kursi ${q.num}`,
        mine ? "Pilihanmu, klik untuk batal" : q.sold ? "Terjual" : rupiah(venue.priceOf(block)),
      ];
    }
    const id = hitBlock(x, y);
    const { gateway } = venue;
    if (gateway && place === gateway.from) return id ? [gateway.title, gateway.detail] : null;
    if (id !== hover) {
      hover = id;
      shade();
    }
    if (!id) return null;
    const { category, free, festival } = venue.getBlock(id);
    /* GBT: kategori sudah jelas dari nama sektor */
    const prefix = gateway ? `${venue.categories[category].name}, ` : "";
    return [venue.blockLabel(id), `${prefix}${rupiah(venue.priceOf(id))}, ${free} ${festival ? "tiket" : "kursi"} tersedia`];
  };

  const onPointerDown = (e: PointerEvent) => {
    stage.setPointerCapture(e.pointerId);
    if (!pointers.size) moved = 0;
    pointers.set(e.pointerId, [e.clientX, e.clientY]);
    pinch = 0;
    spin = false;
    onInteract();
    hideTooltip();
  };
  const onPointerMove = (e: PointerEvent) => {
    const p = pointers.get(e.pointerId);
    if (p) {
      const dx = e.clientX - p[0], dy = e.clientY - p[1];
      moved += Math.abs(dx) + Math.abs(dy);
      if (moved < 5 && pointers.size === 1) return;
      fly = aim = null;
      pointers.set(e.pointerId, [e.clientX, e.clientY]);
      if (pointers.size === 2) {
        const [a, b] = [...pointers.values()], d = Math.hypot(a[0] - b[0], a[1] - b[1]);
        if (pinch) zoom(pinch / d);
        pinch = d;
        pan(dx / 2, dy / 2);
      } else if (e.buttons & 2 || e.shiftKey) pan(dx, dy);
      else rotate(dx, dy);
      return;
    }
    if (e.pointerType === "touch" || fly || state.seatView) return;
    const [x, y] = local(e);
    const tip = hoverTooltip(x, y);
    stage.style.cursor = tip ? "pointer" : "";
    if (tip) showTooltip(x, y, ...tip);
    else hideTooltip();
  };
  const onPointerUp = (e: PointerEvent) => {
    if (!pointers.delete(e.pointerId)) return;
    pinch = 0;
    if (e.type === "pointercancel" || moved >= 6 || pointers.size || e.button === 2 || state.seatView) return;
    const [x, y] = local(e);
    if (state.block && !fly) {
      const k = hitSeat(x, y, e.pointerType === "touch" ? 24 : 16);
      if (k >= 0) return onPickSeat(k);
    }
    const id = hitBlock(x, y);
    if (id) onPickBlock(id);
  };
  const onPointerLeave = () => {
    hideTooltip();
    if (hover) {
      hover = null;
      shade();
    }
  };
  const onWheel = (e: WheelEvent) => {
    e.preventDefault();
    spin = false;
    fly = aim = null;
    zoom(Math.exp(Math.max(-60, Math.min(60, e.deltaY)) * 0.0022));
  };

  const listeners = new AbortController();
  const { signal } = listeners;
  stage.addEventListener("contextmenu", (e) => e.preventDefault(), { signal });
  stage.addEventListener("pointerdown", onPointerDown, { signal });
  stage.addEventListener("pointermove", onPointerMove, { signal });
  stage.addEventListener("pointerup", onPointerUp, { signal });
  stage.addEventListener("pointercancel", onPointerUp, { signal });
  stage.addEventListener("pointerleave", onPointerLeave, { signal });
  stage.addEventListener("wheel", onWheel, { signal, passive: false });
  const resize = new ResizeObserver(size);
  resize.observe(stage);

  /* ---------- Loop: hanya menggambar kalau ada yang berubah ---------- */
  let last = performance.now(), frame = 0, drawn = 0, seenFov = 0;
  const seenPos = V3(), seenLook = V3(); // kamera di frame terakhir
  const tick = (now: number) => {
    frame = requestAnimationFrame(tick);
    const dt = Math.max(0, Math.min(0.1, (now - last) / 1000));
    last = now;
    if (fly) {
      fly.t = Math.min(1, fly.t + dt / 1.3);
      const k = fly.t, e = k < 0.5 ? 4 * k ** 3 : 1 - (2 - 2 * k) ** 3 / 2;
      pos.lerpVectors(fly.p0, fly.p, e);
      look.lerpVectors(fly.l0, fly.l, e);
      fov = fly.f0 + (fly.f - fly.f0) * e;
      if (k >= 1) fly = null;
      dirty = true;
    }
    const wideGoal = mode === "seat" ? 1 : 0;
    if (covered !== coverGoal || wide !== wideGoal) {
      const k = still ? 1 : 1 - Math.exp(-dt * 9), near = (a: number, b: number, e: number) => (Math.abs(b - a) < e ? b : a + (b - a) * k);
      covered = near(covered, coverGoal, 0.5);
      wide = near(wide, wideGoal, 0.004);
      dirty = true;
    }
    if (spin && !document.hidden && !state.checkout) rotate(-dt * content.spinSpeed, 0);
    if (content.animate(dt, still)) dirty = true;
    if (post.settled(now)) dirty = true;
    if (!dirty) {
      drawn = 0;
      return;
    }
    dirty = false;
    content.beforeRender?.(pos, look);
    cam.position.copy(pos);
    cam.lookAt(look);
    const moving = seenFov !== fov || !seenPos.equals(pos) || !seenLook.equals(look);
    seenPos.copy(pos);
    seenLook.copy(look);
    seenFov = fov;
    project();
    post.render({ now, moving, ms: moving && drawn ? now - drawn : 0, distance: pos.distanceTo(look), strength: content.bloom() });
    drawn = moving ? now : 0; // hanya ukur saat tiap frame memang digambar
  };
  content.apply(state);
  renderer.shadowMap.needsUpdate = true;
  frame = requestAnimationFrame(tick);

  return {
    totalSeats: [...blocks.keys()].reduce((n, id) => n + venue.getBlock(id).seats.length, 0),
    render,
    flyHome: (place) => shoot(() => content.homeShot(place, viewport())),
    flyToBlock: (id) => shoot(() => content.blockShot(id, viewport())),
    flyToSeat: (ref) => shoot(() => content.seatShot(ref)),
    setCover,
    dispose() {
      cancelAnimationFrame(frame);
      listeners.abort();
      resize.disconnect();
      hideTooltip();
      scene.traverse((o) => {
        if (!(o instanceof T.Mesh)) return;
        o.geometry.dispose();
        for (const m of [o.material].flat() as T.MeshBasicMaterial[]) {
          m.map?.dispose();
          m.dispose();
        }
        if (o instanceof T.InstancedMesh) o.dispose();
      });
      post.dispose();
      pinGeometry.dispose();
      pinMaterial.dispose();
      renderer.dispose();
      /* lepas konteks WebGL, supaya pindah venue bolak-balik tidak menumpuk */
      renderer.forceContextLoss();
      renderer.domElement.remove();
    },
  };
}
