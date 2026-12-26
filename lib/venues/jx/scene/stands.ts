/* Dua area festival berdiri di lantai, lalu tribun samping dan belakang yang dipasang khusus untuk acara. */
import * as T from "three";
import { rnd } from "@/lib/booking/random";
import type { Pose } from "../../figure";
import { V3, add, beams, canvasTexture, mat, put, quads, type Beam } from "@/lib/engine/kit";
import { crowd, type CrowdMesh } from "../../crowd";
import { CATEGORIES, STAGE, STANDS, depth, getBlock, point, type Seat, type Stand } from "../model";

const DECK = 0x6d7079;
/** pose penonton festival dan porsinya, berurutan */
const MOODS: [Pose, number][] = [["stand", 0.42], ["play", 0.68], ["cheer", 1]];
type Instances = T.InstancedMesh<T.BufferGeometry, T.MeshStandardMaterial>;
export interface SceneStand {
  stand: Stand;
  seats: Seat[];
  /** kosong di area festival */ chairs?: Instances;
  concrete: T.MeshStandardMaterial;
  /** warna lantai saat normal */ deck: T.Color;
  /** satu kelompok per pose */ crowds: CrowdMesh[][];
}

/** kursi lipat: alas, sandaran, dan empat kaki; penghadapnya -z */
const chairGeometry = () => {
  const w = 0.22, g = quads();
  g.q([-w, 0.45, 0.2], [w, 0.45, 0.2], [w, 0.46, -0.22], [-w, 0.46, -0.22])
    .q([-w, 0.4, -0.22], [w, 0.4, -0.22], [w, 0.46, -0.22], [-w, 0.46, -0.22])
    .q([-w, 0.52, 0.21], [w, 0.52, 0.21], [w, 0.86, 0.29], [-w, 0.86, 0.29]);
  for (const x of [-w, w - 0.03])
    for (const [a, b] of [[-0.2, 0.18], [0.22, -0.16]]) g.q([x, 0, a], [x + 0.03, 0, a], [x + 0.03, 0.45, b], [x, 0.45, b]);
  return g.geo();
};

const SHIRTS = ["#15161a", "#1f2026", "#2b2d36", "#e9e9e6", "#3a2330", "#23375c", "#7c2531", "#b9a383", "#15161a"];

/** arah pandang ke panggung dari kursi, relatif terhadap arah blok */
const turnTo = ({ n }: Stand, q: Seat) => {
  const dx = -q.x * 0.9, dz = (STAGE.front - 3) - q.z;
  const want = Math.atan2(-dx, -dz), base = Math.atan2(n[0], n[1]);
  return Math.atan2(Math.sin(want - base), Math.cos(want - base));
};

export function buildStands(scene: T.Scene, font: string) {
  const chairG = chairGeometry(), O = new T.Object3D(), color = new T.Color();
  const stands = new Map<string, SceneStand>(), pickables: T.Mesh[] = [], rails: Beam[] = [];
  const skirt = mat(0x24262c);

  STANDS.forEach((b, i) => {
    const G = new T.Group();
    G.position.set(b.c[0], 0, b.c[1]);
    G.rotation.y = Math.atan2(b.n[0], b.n[1]);
    scene.add(G);

    const steps = quads(), sides = quads(), { lo, hi, rows, rd, ry, y0 } = b;
    for (let r = 0; r < rows; r++) {
      const y = y0 + r * ry, d = r * rd, below = r ? y - ry : 0;
      steps.q([lo, y, d + rd], [hi, y, d + rd], [hi, y, d], [lo, y, d]);
      if (y - below > 0.02) steps.q([hi, below, d], [lo, below, d], [lo, y, d], [hi, y, d]);
      sides.q([lo, 0, d], [lo, 0, d + rd], [lo, y, d + rd], [lo, y, d]).q([hi, 0, d + rd], [hi, 0, d], [hi, y, d], [hi, y, d + rd]);
    }
    const D = depth(b), top = y0 + (rows - 1) * ry;
    sides.q([lo, 0, D], [hi, 0, D], [hi, top, D], [lo, top, D]);
    const { color: tint } = CATEGORIES[b.category], { seats } = getBlock(b.id), sold = seats.filter((q) => q.sold);
    const deck = b.festival ? new T.Color(tint).multiplyScalar(0.3) : new T.Color(DECK);
    const concrete = mat(deck), mesh = add(steps.geo(), concrete, G);
    mesh.userData.block = b.id;
    pickables.push(mesh);
    add(sides.geo(), skirt, G);

    const at = (u: number, d: number, y: number) => {
      const p = point(b, u, d);
      return V3(p.x, y, p.z);
    };
    const wear = (c: T.Color, k: number, h: number) => { c.set(SHIRTS[Math.floor(rnd(h, 7) * SHIRTS.length)]); };

    if (b.festival) {
      const mood = (k: number) => MOODS.findIndex(([, upTo]) => rnd(i * 7000 + k, 82) < upTo);
      const crowds = MOODS.map(([pose], n) => {
        const group = sold.filter((_, k) => mood(k) === n);
        return crowd(group.length, i * 10 + n + 80, (o, k) => {
          o.position.set(group[k].u, group[k].y, group[k].d);
          o.rotateY(Math.PI + turnTo(b, group[k]));
        }, wear, pose);
      });
      G.add(...crowds.flat());
      stands.set(b.id, { stand: b, seats, concrete, deck, crowds });
      /* pagar pembatas di samping dan belakang area */
      const fence = (a: [number, number], c: [number, number]) => {
        const n = Math.round(Math.hypot(c[0] - a[0], c[1] - a[1]) / 1.1);
        const spot = (k: number, y: number) => at(a[0] + ((c[0] - a[0]) * k) / n, a[1] + ((c[1] - a[1]) * k) / n, y);
        for (let k = 0; k < n; k++) rails.push([spot(k, 1.1), spot(k + 1, 1.1), 0.06], [spot(k, 0.5), spot(k + 1, 0.5), 0.04], [spot(k, 0), spot(k, 1.1), 0.05]);
      };
      fence([lo - 0.3, 0], [lo - 0.3, D + 0.2]);
      fence([hi + 0.3, 0], [hi + 0.3, D + 0.2]);
      fence([lo - 0.3, D + 0.2], [hi + 0.3, D + 0.2]);
      return;
    }

    /* tanda blok di sisi depan tribun */
    const sign = canvasTexture(256, 64, (x, W, H) => {
      x.fillStyle = tint; x.fillRect(0, 0, W, H);
      x.fillStyle = "#15161a"; x.font = `800 46px ${font}`; x.textAlign = "center"; x.textBaseline = "middle";
      x.fillText(`CAT ${b.id}`, W / 2, H * 0.55);
    });
    const plate = put(new T.PlaneGeometry(3.6, 0.9), mat(0xffffff, { map: sign }), G, (lo + hi) / 2, y0 / 2, -0.03, false);
    plate.rotation.y = Math.PI;

    const chairs: Instances = new T.InstancedMesh(chairG, mat(0xffffff), seats.length);
    seats.forEach((q, k) => {
      O.position.set(q.u, q.y, q.d);
      O.updateMatrix();
      chairs.setMatrixAt(k, O.matrix);
      chairs.setColorAt(k, color.set(tint).multiplyScalar(0.5));
    });
    chairs.receiveShadow = true;
    const people = crowd(sold.length, i + 60, (o, k) => {
      o.position.set(sold[k].u, sold[k].y, sold[k].d);
      o.rotateY(Math.PI + turnTo(b, sold[k]) * 0.6);
    }, wear);
    G.add(chairs, ...people);
    stands.set(b.id, { stand: b, seats, chairs, concrete, deck, crowds: [people] });

    /* pagar samping dan belakang tribun */
    for (const u of [lo, hi]) {
      for (const h of [0.55, 1.05]) rails.push([at(u, 0, y0 + h), at(u, D, top + ry + h), 0.05]);
      for (let r = 0; r <= rows; r += 3) rails.push([at(u, r * rd, y0 + Math.min(r, rows - 1) * ry), at(u, r * rd, y0 + r * ry + 1.05), 0.05]);
    }
    for (const h of [0.55, 1.05]) rails.push([at(lo, D, top + h), at(hi, D, top + h), 0.05], [at(lo, 0, y0 + h - 0.15), at(hi, 0, y0 + h - 0.15), 0.05]);
  });
  beams(rails, mat(0xaeb4bf, { roughness: 0.4, metalness: 0.6 }), scene);

  return { stands, pickables };
}
