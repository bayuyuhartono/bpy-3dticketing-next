import * as T from "three";
import type { CreateScene } from "@/lib/engine";
import { SIDES, STANDS, getBlock, middle, point, type CategoryId } from "../model";
import { crowdDetail } from "../../crowd";
import { environmentFrom, hallTexture } from "../../sky";
import { buildCourt } from "./court";
import { buildEnvironment } from "./environment";
import { buildFacade } from "./facade";
import { buildOutside } from "./outside";
import { V3, palette, sideGroups } from "./kit";
import { buildShell } from "./shell";
import { CONCRETE, buildStands, type SceneStand } from "./stands";

const LIT: Record<CategoryId, string> = { utama: "#d4604f", samping: "#6d7df0", sudut: "#b4bccb", ring: "#62b7c9", court: "#5fb4ff" };

const paint = ({ seats, chairs }: SceneStand, category: CategoryId, picked: ReadonlySet<number>, on: boolean) => {
  const color = new T.Color();
  seats.forEach((q, k) => chairs.setColorAt(k, color.set(picked.has(k) ? "#ffd400" : on ? (q.sold ? "#2b2a31" : LIT[category]) : q.color)));
  chairs.instanceColor!.needsUpdate = true;
};

export const createScene: CreateScene = ({ renderer, font }) => {
  const scene = new T.Scene();
  const fog = new T.Fog(0xcfdde6, 170, 620);
  scene.fog = fog;
  const hemi = new T.HemisphereLight(0xf2f7ff, 0x9a9486, 2), sun = new T.DirectionalLight(0xfff2dc, 2.4);
  const inner = new T.DirectionalLight(0xfff6e8, 0), spot = new T.SpotLight(0xfff8ec, 0, 0, 0.78, 0.45, 0);
  sun.position.set(90, 110, 60);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  Object.assign(sun.shadow.camera, { left: -80, right: 80, top: 80, bottom: -80, near: 20, far: 300 });
  sun.shadow.normalBias = 0.12;
  inner.position.set(8, 40, 14);
  spot.position.set(0, 24, 0);
  scene.add(hemi, sun, inner, spot, spot.target);

  const colors = palette();
  const groups = sideGroups(scene);
  const shell = new T.Group();
  scene.add(shell);
  const shellGroups = sideGroups(shell);

  const playMatch = buildCourt(scene, font, colors);
  buildOutside(scene);
  const { stands, pickables } = buildStands(scene, groups, font, colors);
  const { deckM, woodM, halo } = buildShell(shell, shellGroups, font, colors);
  const { glassM, doorG, ringM } = buildFacade(scene, shell, font, colors);
  const { sky, skies, groundM, towerM, lowM } = buildEnvironment(scene, ringM, colors);

  const reflections = {
    day: environmentFrom(renderer, skies.day),
    night: environmentFrom(renderer, skies.night),
    hall: environmentFrom(renderer, hallTexture()),
  };
  let bloom = 0;

  /* opacity asli tiap material atap, supaya bisa dipulihkan setelah memudar */
  const shellMaterials = new Map<T.Material, { opacity: number; transparent: boolean }>();
  const casts = new Map<T.Object3D, boolean>();
  shell.traverse((o) => {
    if (!(o instanceof T.Mesh)) return;
    casts.set(o, o.castShadow);
    const m = o.material as T.Material;
    shellMaterials.set(m, { opacity: m.opacity, transparent: m.transparent });
  });
  let roofNow = 1, roofWant = 1, roofShadow = true, lit = "";

  return {
    scene,
    camera: { near: 0.25, far: 900 },
    pickables,
    blocks: new Map(
      [...stands].map(([id, stand]) => [
        id,
        {
          paint: (picked, selected) => paint(stand, STANDS[Number(id)].category, picked, selected),
          shade(off, highlight) {
            stand.chairs.material.color.setScalar(off ? 0.45 : 1);
            stand.concrete.color.set(CONCRETE).multiplyScalar(off ? 0.5 : 1);
            for (const c of stand.crowd) c.material.color.setScalar(off ? 0.45 : 1);
            stand.chairs.material.emissive.set(highlight ? 0x3a2410 : 0);
            stand.concrete.emissive.set(highlight ? 0x7a3206 : 0);
          },
        },
      ]),
    ),
    pin: { radius: 0.2, height: 0.55, lift: 1.35, color: 0xffd400 },
    seatHitHeight: 0.45,
    spinSpeed: 9,
    limits: {
      seatPhiMin: 0.5, seatFov: [16, 80], orbitPhiMax: 1.5, minY: 1.5, panRadius: 45,
      zoom: ({ place, block }) => [place === "luar" && !block ? 48 : 5, 230],
    },
    homeShot(place, { width, height }) {
      const m = innerWidth <= 760, k = Math.max(1, (m ? 0.95 : 1.12) / (width / height));
      if (place === "luar") return { pos: V3(44 + 88 * k, 38 * k, 46 * k), look: V3(m ? 18 : 14, 5, 0) };
      if (place === "potong") return { pos: V3(20 * k, 66 * k, 58 * k), look: V3(0, 0, 3) };
      return { pos: V3(0, 11.6, 26.5), look: V3(0, 6.6, 6.5), mode: "seat", fov: m ? 74 : 62 };
    },
    blockShot(id, { width, height }) {
      const b = STANDS[Number(id)], [u, d] = middle(b), y = b.y0 + (b.rows * b.ry) / 2;
      const back = (b.category === "court" ? 9 : 16) * (width < height * 1.05 ? 1.2 : 1);
      const side = SIDES[b.side], p = point(side, u, d - back), l = point(side, u, d);
      return { pos: V3(p.x, y + back * 0.62, p.z), look: V3(l.x, y, l.z) };
    },
    seatShot({ block, index }) {
      const q = getBlock(block).seats[index];
      const pos = V3(q.x - q.nx * 0.1, q.y + 1.33, q.z - q.nz * 0.1);
      return { pos, look: pos.clone().add(V3(0, 1.2, 0).sub(pos).normalize().multiplyScalar(12)), mode: "seat", fov: 64 };
    },
    apply({ night: n, place, block, seatView }) {
      const indoor = !!seatView || (!block && place === "dalam");
      const outside = !indoor && !block && place === "luar";
      roofWant = indoor || outside ? 1 : 0;
      const crowdHidden = seatView ? null : block;
      const next = [n, indoor, outside, crowdHidden].join();
      if (next === lit) return;
      lit = next;
      scene.environment = indoor && !n ? reflections.hall : n ? reflections.night : reflections.day;
      bloom = n ? 0.35 : indoor ? 0.15 : 0.05;
      hemi.intensity = indoor ? (n ? 0.5 : 0.8) : n ? (outside ? 1.15 : 0.55) : 0.4;
      hemi.color.set(n ? 0x9fb0e8 : 0xf2f7ff);
      hemi.groundColor.set(indoor ? 0x8a6a48 : n ? 0x2a2d45 : 0x9a9486);
      sun.intensity = indoor ? 0 : n ? 0.15 : 3.6;
      inner.intensity = indoor ? (n ? 0.25 : 1.5) : 0;
      spot.intensity = n && !outside ? 4.4 : 0;
      sky.material.map = n ? skies.night : skies.day;
      fog.color.set(n ? 0x232a4c : 0xcfdde6);
      groundM.color.set(n ? 0x6a7090 : 0xffffff);
      deckM.color.set(n ? 0x4a4a50 : 0xb9b9b4);
      woodM.emissive.set(n ? 0x0c0603 : 0x2b170a);
      glassM.emissive.set(n ? 0xb08a4a : 0x0a1a30);
      doorG.emissive.set(n ? 0xe0b060 : 0);
      towerM.emissive.set(n ? 0x1b2c44 : 0x0a1420);
      lowM.emissive.set(n ? 0x10264c : 0x061226);
      for (const [id, stand] of stands) for (const c of stand.crowd) c.visible = id !== crowdHidden;
      halo.visible = n;
      renderer.shadowMap.needsUpdate = true;
    },
    bloom: () => bloom,
    beforeRender: (pos) => crowdDetail(stands.values(), pos),
    animate(dt, still) {
      const moved = playMatch(dt, still);
      if (roofNow === roofWant) return moved;
      roofNow = still ? roofWant : roofNow + Math.sign(roofWant - roofNow) * Math.min(Math.abs(roofWant - roofNow), dt * 2);
      shell.visible = roofNow > 0.01;
      for (const [m, original] of shellMaterials) {
        const transparent = roofNow < 1 || original.transparent;
        if (m.transparent !== transparent) {
          m.transparent = transparent;
          m.needsUpdate = true;
        }
        m.opacity = original.opacity * roofNow;
        m.depthWrite = roofNow > 0.6;
      }
      const c = roofNow > 0.5;
      if (c !== roofShadow) {
        roofShadow = c;
        for (const [o, cast] of casts) o.castShadow = c && cast;
        renderer.shadowMap.needsUpdate = true;
      }
      return true;
    },
  };
};
