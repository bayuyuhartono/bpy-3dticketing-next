import * as T from "three";
import type { CreateScene } from "@/lib/engine";
import { mergeStatic } from "@/lib/engine/merge";
import { parseBlockId } from "../model";
import { TIERS } from "../geometry";
import { getBlock } from "../seats";
import { crowdDetail } from "../../crowd";
import { environmentFrom } from "../../sky";
import { buildFacade } from "./facade";
import { buildOutside } from "./outside";
import { buildRoof } from "./roof";
import { buildScenery } from "./scenery";
import { CONCRETE, buildStands, type Stand } from "./stands";
import { P, V3 } from "./sweep";

const paint = ({ block, seats, colors, isLetter }: Stand, picked: ReadonlySet<number>, on: boolean) => {
  const color = new T.Color();
  block.seats.forEach((q, k) => {
    const base = colors[k];
    color.set(
      picked.has(k) ? "#ff2f74"
      : on && q.sold ? "#4a5250"
      : on && !block.sector && !isLetter(q) ? "#1fae82"
      : on && /^#(23|3a|8d|0)/.test(base) ? (block.sector && base.startsWith("#0") ? "#1fae82" : "#e6eae9")
      : base,
    );
    seats.setColorAt(k, color);
  });
  seats.instanceColor!.needsUpdate = true;
};

const DAY = { hemi: 0.35, sun: 3.9 };

export const createScene: CreateScene = ({ renderer, font }) => {
  const scene = new T.Scene();
  const fog = new T.Fog(0xc3d3d8, 420, 1500);
  scene.fog = fog;
  const hemi = new T.HemisphereLight(0xeaf4ff, 0x8b8a72, DAY.hemi);
  const sun = new T.DirectionalLight(0xffedcf, DAY.sun);
  const flood = new T.SpotLight(0xf4f8ff, 0, 0, 0.62, 0.55, 0);
  sun.position.set(-150, 230, 110);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  Object.assign(sun.shadow.camera, { left: -160, right: 160, top: 160, bottom: -160, near: 50, far: 520 });
  sun.shadow.normalBias = 0.5;
  flood.position.set(0, 230, 0);
  scene.add(hemi, sun, flood);


  const { sky, skies, groundMaterial, ball, animate: playMatch } = buildScenery(scene, font);
  const { stands, pickables, rails } = buildStands(scene, font);
  buildFacade(scene, rails, font);
  const { roof, materials: roofMaterials, glow } = buildRoof(scene, font);
  buildOutside(scene);
  mergeStatic(scene, [sky, ball, roof, ...pickables]);

  const reflections = { day: environmentFrom(renderer, skies.day), night: environmentFrom(renderer, skies.night) };
  scene.environment = reflections.day;

  let night = false, hidden: string | null = null, roofWant = 1, roofNow = 1, roofShadow = true;
  const applyNight = () => {
    sky.material.map = night ? skies.night : skies.day;
    fog.color.set(night ? 0x16283a : 0xc3d3d8);
    scene.environment = night ? reflections.night : reflections.day;
    hemi.intensity = night ? 0.6 : DAY.hemi;
    hemi.color.set(night ? 0x9db8e0 : 0xeaf4ff);
    hemi.groundColor.set(night ? 0x1c2a30 : 0x8b8a72);
    sun.intensity = night ? 0.18 : DAY.sun;
    flood.intensity = night ? 2.7 : 0;
    groundMaterial.color.set(night ? 0x59687a : 0xffffff);
    roofMaterials.top.color.set(night ? 0x5c1820 : 0xb3262f);
    roofMaterials.lamp.color.set(night ? 0xffffff : 0xf7f7ea).multiplyScalar(night ? 3 : 1);
    glow.visible = night;
  };


  return {
    scene,
    camera: { near: 0.3, far: 2600 },
    pickables,
    blocks: new Map(
      [...stands].map(([id, stand]) => [
        id,
        {
          paint: (picked, selected) => paint(stand, picked, selected),
          shade(off, highlight) {
            stand.seats.material.color.setScalar(off ? 0.42 : 1);
            stand.concrete.color.set(CONCRETE).multiplyScalar(off ? 0.5 : 1);
            for (const c of stand.crowd) c.material.color.setScalar(off ? 0.42 : 1);
            stand.seats.material.emissive.set(highlight ? 0x3a3a10 : 0);
            stand.concrete.emissive.set(highlight ? 0x6b5a00 : 0);
          },
        },
      ]),
    ),
    pin: { radius: 0.24, height: 0.7, lift: 1.55, color: 0xff2f74 },
    seatHitHeight: 0.5,
    spinSpeed: 14,
    limits: { seatPhiMin: 0.7, seatFov: [18, 75], orbitPhiMax: 1.45, minY: -Infinity, panRadius: 130, zoom: () => [8, 760] },
    homeShot(_, { width, height }) {
      const m = innerWidth <= 760;
      const k = Math.max(1.08, (m ? 112 : 152) / ((0.384 * width) / height) / 286);
      return { pos: m ? V3(-30 * k, 175 * k, 225 * k) : V3(-88 * k, 158 * k, 222 * k), look: V3(0, m ? 4 : -4, 0) };
    },
    blockShot(id, { width, height }) {
      const { a, b } = getBlock(id), { sector, tier } = parseBlockId(id);
      const mid = (a + b) / 2, R = TIERS[tier], d = R.d + (R.rows * R.dd) / 2, y = R.y + (R.rows * R.dy) / 2;
      const back = (sector ? 27 : 47) * (width < height * 1.05 ? 1.2 : 1) + (tier ? 4 : 0);
      return { pos: P(mid, d - back, y + back * 0.62), look: P(mid, d, y) };
    },
    seatShot({ block, index }) {
      const q = getBlock(block).seats[index];
      const pos = V3(q.x - q.nx * 0.12, q.y + 1.22, q.z - q.nz * 0.12);
      return { pos, look: pos.clone().add(V3(0, 0.5, 0).sub(pos).normalize().multiplyScalar(20)), mode: "seat", fov: 62 };
    },
    apply(state) {
      if (state.night !== night) {
        night = state.night;
        applyNight();
      }
      /* blok yang sedang dipilih dikosongkan supaya kursinya bisa diklik */
      const crowdHidden = state.seatView ? null : state.block;
      if (crowdHidden !== hidden) {
        for (const [id, stand] of stands) for (const c of stand.crowd) c.visible = id !== crowdHidden;
        hidden = crowdHidden;
      }
      roofWant = state.roofOn && (!state.block || state.seatView) ? 1 : 0;
    },
    animate(dt, still) {
      const moved = playMatch(dt, still);
      if (roofNow === roofWant) return moved;
      roofNow = still ? roofWant : roofNow + Math.sign(roofWant - roofNow) * Math.min(Math.abs(roofWant - roofNow), dt * 2.2);
      roof.visible = roofNow > 0.01;
      for (const m of Object.values(roofMaterials)) {
        m.opacity = roofNow;
        m.depthWrite = roofNow > 0.6;
      }
      const c = roofNow > 0.5;
      if (roofShadow !== c) {
        roofShadow = c;
        roof.traverse((o) => {
          if (o instanceof T.Mesh && o.material !== roofMaterials.truss && o.material !== roofMaterials.lamp) o.castShadow = c;
        });
        renderer.shadowMap.needsUpdate = true;
      }
      return true;
    },
    bloom: () => (night ? 0.35 : 0.06),
    beforeRender(pos, look) {
      crowdDetail(stands.values(), pos);
      fog.near = Math.max(420, pos.distanceTo(look) + 120);
      fog.far = fog.near + 1080;
    },
  };
};
