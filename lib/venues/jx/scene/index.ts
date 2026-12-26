import * as T from "three";
import type { CreateScene } from "@/lib/engine";
import { createFade } from "@/lib/engine/fade";
import { V3, canvasTexture, mat, put } from "@/lib/engine/kit";
import { mergeStatic } from "@/lib/engine/merge";
import { crowdDetail } from "../../crowd";
import { environmentFrom, hallTexture } from "../../sky";
import { CATEGORIES, HALL, depth, getBlock, getStand, point } from "../model";
import { buildBuilding } from "./building";
import { buildStage } from "./stage";
import { buildStands, type SceneStand } from "./stands";
import { buildSurroundings } from "./surroundings";

const FOCUS = V3(0, 3.6, -20);

const paint = ({ stand, seats, chairs }: SceneStand, picked: ReadonlySet<number>, on: boolean) => {
  if (!chairs) return;
  const color = new T.Color(), tint = CATEGORIES[stand.category].color;
  seats.forEach((q, k) => {
    if (picked.has(k)) color.set("#d5ea3a");
    else if (on && q.sold) color.set("#2b2b31");
    else color.set(tint).multiplyScalar(on ? 1 : 0.5);
    chairs.setColorAt(k, color);
  });
  chairs.instanceColor!.needsUpdate = true;
};

export const createScene: CreateScene = ({ renderer, font }) => {
  const scene = new T.Scene(), fog = new T.Fog(0xd9e2e6, 220, 760);
  scene.fog = fog;
  const hemi = new T.HemisphereLight(0xf2f7ff, 0x8f8c80, 0.4), sun = new T.DirectionalLight(0xfff0d8, 3.6), house = new T.DirectionalLight(0xfff4e4, 0);
  sun.position.set(-90, 130, 95);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  Object.assign(sun.shadow.camera, { left: -112, right: 112, top: 90, bottom: -90, near: 30, far: 380 });
  sun.shadow.normalBias = 0.25;
  house.position.set(6, 40, 20);
  scene.add(hemi, sun, house);

  const shell = new T.Group();
  scene.add(shell);
  put(new T.PlaneGeometry(HALL.x * 2, HALL.z * 2).rotateX(-Math.PI / 2), mat(0xffffff, {
    roughness: 0.55,
    map: canvasTexture(512, 512, (x, W) => {
      x.fillStyle = "#5a5d64"; x.fillRect(0, 0, W, W);
      x.strokeStyle = "#4c4f56"; x.lineWidth = 2;
      for (let k = 0; k <= 12; k++) { x.strokeRect(0, (k * W) / 12, W, 0); x.strokeRect((k * W) / 12, 0, 0, W); }
    }),
  }), scene, 0, 0.01, 0, false);
  const { glass, doors } = buildBuilding(scene, shell, font);
  const { stands, pickables } = buildStands(scene, font);
  const crowds = [...stands.values()].flatMap((s) => s.crowds.map((crowd) => ({ crowd })));
  const stage = buildStage(scene, font);
  const { sky, skies, groundM } = buildSurroundings(scene);
  mergeStatic(scene, [shell, sky, ...stage.keep, ...pickables]);
  mergeStatic(shell, []);

  const reflections = { day: environmentFrom(renderer, skies.day), night: environmentFrom(renderer, skies.night), hall: environmentFrom(renderer, hallTexture()) };
  const fade = createFade(shell);
  let roofWant = 1, bloom = 0, lit = "", playing = false;

  return {
    scene,
    camera: { near: 0.25, far: 1100 },
    pickables,
    blocks: new Map(
      [...stands].map(([id, stand]) => [
        id,
        {
          paint: (picked, selected) => paint(stand, picked, selected),
          shade(off, highlight) {
            stand.chairs?.material.color.setScalar(off ? 0.4 : 1);
            stand.concrete.color.copy(stand.deck).multiplyScalar(off ? 0.5 : 1);
            for (const c of stand.crowds.flat()) c.material.color.setScalar(off ? 0.4 : 1);
            stand.chairs?.material.emissive.set(highlight ? 0x33380a : 0);
            stand.concrete.emissive.set(highlight ? 0x5c6a08 : 0);
          },
        },
      ]),
    ),
    pin: { radius: 0.2, height: 0.55, lift: 1.4, color: 0xd5ea3a },
    seatHitHeight: 0.5,
    spinSpeed: 7,
    limits: {
      seatPhiMin: 0.5, seatFov: [14, 80], orbitPhiMax: 1.5, minY: 1.5, panRadius: 80,
      zoom: ({ place, block }) => [place === "luar" && !block ? 62 : 5, 300],
    },
    homeShot(place, { width, height }) {
      const m = innerWidth <= 760, k = Math.max(1, (m ? 1.05 : 1.2) / (width / height));
      if (place === "luar") return { pos: V3(-58 * k, 84 * k, 134 * k), look: V3(0, 0, m ? 6 : 2) };
      if (place === "potong") return { pos: V3(0, 52 * k, 56 * k), look: V3(0, 0, -1) };
      return { pos: V3(0, 11.4, 27.6), look: V3(0, 5.6, 0), mode: "seat", fov: m ? 78 : 66 };
    },
    blockShot(id, { width, height }) {
      const b = getStand(id), floor = b.festival, D = depth(b), u = (b.lo + b.hi) / 2, y = b.y0 + (b.rows * b.ry) / 2;
      const back = (floor ? 21 : 15) * (width < height * 1.05 ? 1.2 : 1);
      /* lantai dilihat dari belakang supaya panggung ikut kelihatan; tribun dari depan */
      const p = point(b, u, D / 2 + (floor ? back : -back)), l = point(b, u, D / 2 - (floor ? 1.5 : 0));
      return { pos: V3(p.x, y + back * (floor ? 0.66 : 0.62), p.z), look: V3(l.x, y, l.z) };
    },
    seatShot({ block, index }) {
      const { seats, festival } = getBlock(block), q = seats[index], pos = V3(q.x - q.nx * 0.1, q.y + (festival ? 1.7 : 1.3), q.z - q.nz * 0.1);
      return { pos, look: pos.clone().add(FOCUS.clone().sub(pos).normalize().multiplyScalar(12)), mode: "seat", fov: 62 };
    },
    apply({ night, place, block, seatView }) {
      /* saat memilih kursi, lampu hall selalu menyala supaya kursinya jelas */
      const n = night && !(block && !seatView);
      const indoor = !!seatView || (!block && place === "dalam"), outside = !indoor && !block && place === "luar";
      roofWant = indoor || outside ? 1 : 0;
      playing = !outside;
      const crowdHidden = seatView ? null : block, next = [n, indoor, outside, crowdHidden].join();
      if (next === lit) return;
      lit = next;
      stage.setShow(outside ? 0 : n ? 2 : indoor ? 1 : 0);
      scene.environment = indoor ? (n ? reflections.night : reflections.hall) : n ? reflections.night : reflections.day;
      bloom = n ? 0.4 : indoor ? 0.22 : 0.04;
      hemi.intensity = indoor ? (n ? 0.42 : 0.5) : n ? (outside ? 0.9 : 0.5) : 0.4;
      hemi.color.set(n ? 0x9fb0e8 : 0xf2f7ff);
      hemi.groundColor.set(n ? 0x4a3a5c : 0x8f8c80);
      sun.intensity = indoor ? 0 : n ? 0.15 : 3.6;
      house.intensity = indoor && !n ? 0.55 : 0;
      sky.material.map = n ? skies.night : skies.day;
      fog.color.set(indoor ? (n ? 0x120f1c : 0x2b2c34) : n ? 0x2b2a3c : 0xd9e2e6);
      fog.near = indoor ? 20 : 220;
      fog.far = indoor ? (n ? 120 : 190) : 760;
      groundM.color.set(n ? 0x5f6478 : 0xffffff);
      glass.emissiveIntensity = doors.emissiveIntensity = n ? 0.7 : 0;
      for (const [id, { stand, crowds }] of stands) for (const c of crowds.flat()) c.visible = !!stand.festival || id !== crowdHidden;
      renderer.shadowMap.needsUpdate = true;
    },
    bloom: () => bloom,
    beforeRender: (pos) => crowdDetail(crowds, pos),
    animate(dt, still) {
      const moved = playing && stage.animate(dt, still);
      return fade(roofWant, dt, still, () => { renderer.shadowMap.needsUpdate = true; }) || moved;
    },
  };
};
