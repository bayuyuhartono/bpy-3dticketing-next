/* Tribun dan kursi */
import * as T from "three";
import { TIERS, at, doorSpan, doors, range } from "../geometry";
import { rnd } from "@/lib/booking/random";
import { crowd, type CrowdMesh } from "../../crowd";
import { SECTOR_COUNT, blockId, type Tier } from "../model";
import { getBlock, type GbtBlock, type Seat } from "../seats";
import { P, add, flip, geometryFrom, mat, sweep, type Beam, type Profile } from "./sweep";

export const CONCRETE = 0xb9c0bd;

export interface Stand {
  block: GbtBlock;
  seats: T.InstancedMesh<T.BufferGeometry, T.MeshStandardMaterial>;
  concrete: T.MeshStandardMaterial;
  /** warna dasar tiap kursi */
  colors: string[];
  isLetter: (seat: Seat) => boolean;
  /** penonton di kursi terjual */
  crowd: CrowdMesh[];
}

const seatGeometry = () => {
  const p: number[] = [], w = 0.21;
  const q = (a: number[], b: number[], c: number[], d: number[]) => p.push(...a, ...b, ...c, ...a, ...c, ...d);
  q([-w, 0.42, -0.2], [-w, 0.4, 0.2], [w, 0.4, 0.2], [w, 0.42, -0.2]);
  q([-w, 0.4, 0.2], [-w, 0.26, 0.17], [w, 0.26, 0.17], [w, 0.4, 0.2]);
  q([-w, 0.82, -0.27], [-w, 0.4, -0.2], [w, 0.4, -0.2], [w, 0.82, -0.27]);
  q([w, 0.82, -0.29], [w, 0.4, -0.24], [-w, 0.4, -0.24], [-w, 0.82, -0.29]);
  return geometryFrom(p);
};

/** Huruf kursi VIP: teks digambar lalu dibaca per kursi. */
const letters = (text: string, rows: number, font: string) => {
  const W = 260, H = rows, c = document.createElement("canvas");
  c.width = W;
  c.height = H;
  const x = c.getContext("2d", { willReadFrequently: true })!;
  x.fillStyle = "#fff";
  x.textAlign = "left";
  x.textBaseline = "alphabetic";
  x.font = `900 100px ${font}`;
  const m = x.measureText(text), h = m.actualBoundingBoxAscent;
  x.translate(W / 2, H * 0.86);
  x.scale((W * 0.84) / m.width, (H * 0.7) / h);
  /* huruf digambar satu-satu: O bawaan font terbaca seperti D di resolusi kursi, jadi O dibuat cincin */
  let left = -m.width / 2;
  for (const char of text) {
    const w = x.measureText(char).width;
    if (char === "O") {
      x.beginPath();
      x.ellipse(left + w / 2, -h / 2, w * 0.45, h / 2, 0, 0, 7);
      x.ellipse(left + w / 2, -h / 2, w * 0.17, h * 0.25, 0, 0, 7);
      x.fill("evenodd");
    } else x.fillText(char, left, 0);
    left += w;
  }
  const data = x.getImageData(0, 0, W, H).data;
  return (seat: Seat) =>
    data[(Math.min(H - 1, H - 1 - seat.row) * W + Math.min(W - 1, Math.floor(seat.u * W))) * 4 + 3] > 120;
};

const SHIRTS = ["#0c8a57", "#0c8a57", "#0f7a50", "#f5f5f5", "#1b1d2a", "#ffd21f", "#24407a", "#2a2c3a"];
const GREEN = ["#0f8a66", "#128f6c", "#0c7f5e"];
const DARK_GREEN = ["#0b4f40", "#0d5a48", "#103f38"];
const YELLOW = ["#f4c81c", "#efbd12", "#ffd732"];
const GREY = ["#e6eae9", "#23282a", "#8d9698", "#3a4144", "#c4cbcb"];

const tone = (sector: number, tier: Tier, k: number, seat: Seat, isLetter: Stand["isLetter"]) => {
  const h = sector * 100000 + tier * 50000 + k;
  const pick = (a: string[]) => a[Math.floor(rnd(h, 11) * a.length)];
  if (!sector) return isLetter(seat) ? pick(YELLOW) : pick(DARK_GREEN);
  const s = ((seat.s % 1) + 1) % 1;
  const e = Math.min(Math.abs(s - 0.25), Math.abs(s - 0.75)), j = e + (rnd(h, 12) - 0.5) * 0.022;
  return j < 0.042 ? pick(GREY) : j < 0.088 ? pick(YELLOW) : s < 0.13 || s > 0.87 ? pick(rnd(h, 13) < 0.25 ? DARK_GREEN : GREEN) : pick(GREEN);
};

const merge = (list: T.BufferGeometry[]) => {
  const p = new Float32Array(list.reduce((a, g) => a + g.attributes.position.array.length, 0));
  let o = 0;
  for (const g of list) {
    p.set(g.attributes.position.array, o);
    o += g.attributes.position.array.length;
  }
  return geometryFrom(p);
};

export function buildStands(scene: T.Scene, font: string) {
  const vipLetters = [letters("BUNG TOMO", 18, font), letters("GELORA", 27, font)];
  const seatG = seatGeometry();
  const doorWall = mat(0xc9d1ce), doorDark = mat(0x0d1415), doorRed = mat(0xb92a33);
  const rails: Beam[] = [];
  const stands = new Map<string, Stand>();
  const pickables: T.Mesh[] = [];
  const O = new T.Object3D(), color = new T.Color();

  for (let i = 0; i < SECTOR_COUNT; i++) {
    const [a, b] = range(i);
    for (const t of [0, 1] as Tier[]) {
      const R = TIERS[t], D = doors(i, t);
      const step = (r0: number, r1: number) => {
        const p: Profile = [];
        for (let r = r0; r <= r1; r++) p.push([R.d + r * R.dd - (r ? 0 : 0.6), R.y + r * R.dy], [R.d + (r + 1) * R.dd, R.y + r * R.dy]);
        if (r1 < R.rows - 1) p.push([R.d + (r1 + 1) * R.dd, R.y + (r1 + 1) * R.dy]);
        return p;
      };
      const cuts = [...new Set([0, R.rows, ...D.flatMap((q) => [q.r0, q.r1 + 1])])].sort((x, y) => x - y);
      const geo: T.BufferGeometry[] = [];
      for (let c = 0; c < cuts.length - 1; c++) {
        const r0 = cuts[c], r1 = cuts[c + 1] - 1;
        const holes = D.filter((q) => q.r0 <= r0 && q.r1 >= r1).map((q) => doorSpan(i, t, q));
        const e = [a, ...holes.flat(), b];
        for (let k = 0; k < e.length; k += 2) geo.push(flip(sweep(step(r0, r1), e[k], e[k + 1], i ? 6 : 14)));
      }
      for (const q of D) {
        const [l, h] = doorSpan(i, t, q);
        const d0 = q.ground ? -0.02 : R.d + q.r0 * R.dd, d1 = R.d + (q.r1 + 1) * R.dd;
        const y0 = q.ground ? 0.03 : R.y + q.r0 * R.dy, y1 = R.y + (q.r1 + 1) * R.dy;
        const top = (d: number) => R.y + ((d - R.d) / R.dd) * R.dy + (q.ground ? 1 : 0.95);
        const e = (0.22 / (q.w * 2)) * (h - l);
        add(flip(sweep([[d0, y0], [d1, y0]], l, h, 2)), doorWall, scene);
        /* pagar beton di kiri dan kanan, ikut miringnya tribun */
        for (const [x, o] of [[l, e], [h, -e]]) {
          const V = (z: number, d: number, y: number) => {
            const n = at(z, d);
            return [n.x, y, n.z];
          };
          const f: number[] = [], z2 = x + o, Y = q.ground ? 3.3 : y0 + 0.95;
          const quad = (A: number[], B: number[], C: number[], E: number[]) => f.push(...A, ...B, ...C, ...A, ...C, ...E);
          for (const z of [x, z2]) quad(V(z, d0, y0), V(z, d1, y0), V(z, d1, top(d1)), V(z, d0, Y));
          quad(V(x, d0, Y), V(x, d1, top(d1)), V(z2, d1, top(d1)), V(z2, d0, Y));
          quad(V(x, d0, y0), V(z2, d0, y0), V(z2, d0, Y), V(x, d0, Y));
          add(geometryFrom(f), doorWall, scene);
          rails.push([P(x, d0, Y + 0.35), P(x, d1, top(d1) + 0.35), 0.06]);
        }
        add(sweep([[d1 - 0.03, y0], [d1 - 0.03, y1 + 0.95], [d1 + 0.18, y1 + 0.95], [d1 + 0.18, y1]], l, h, 2), doorWall, scene);
        rails.push([P(l, d1, y1 + 1.3), P(h, d1, y1 + 1.3), 0.06]);
        const H = q.ground ? 3.9 : y1 - y0 - 0.12;
        add(sweep([[d1 - 0.07, y0], [d1 - 0.07, y0 + H]], l + e * 1.6, h - e * 1.6, 2), doorDark, scene, false);
        if (q.ground) {
          add(sweep([[d1 - 0.1, y0 + H], [d1 - 0.1, y0 + H + 0.35]], l + e, h - e, 2), doorRed, scene);
          for (const x of [l + e * 1.3, h - e * 1.3]) rails.push([P(x, d1 - 0.12, 0), P(x, d1 - 0.12, H), 0.26]);
        }
      }

      const concrete = mat(CONCRETE);
      const mesh = add(merge(geo), concrete, scene);
      mesh.userData = { block: blockId(i, t) };
      pickables.push(mesh);

      const block = getBlock(blockId(i, t));
      const isLetter = vipLetters[t];
      const seats = new T.InstancedMesh(seatG, mat(0xffffff), block.seats.length);
      const colors = block.seats.map((q, k) => {
        O.position.set(q.x, q.y, q.z);
        O.rotation.set(0, Math.atan2(-q.nx, -q.nz), 0);
        O.updateMatrix();
        seats.setMatrixAt(k, O.matrix);
        const c = tone(i, t, k, q, isLetter);
        seats.setColorAt(k, color.set(c));
        return c;
      });
      seats.receiveShadow = true;
      scene.add(seats);

      const sold = block.seats.flatMap((q, k) => (q.sold ? [k] : []));
      const people = crowd(sold.length, i * 2 + t + 1, (o, n) => {
        const q = block.seats[sold[n]];
        o.position.set(q.x, q.y, q.z);
        o.rotateY(Math.atan2(-q.nx, -q.nz));
      }, (c, n, h) => {
        /* di VIP baju mengikuti warna kursi, jadi tulisannya tetap terbaca seperti koreografi */
        c.set(i ? SHIRTS[Math.floor(rnd(h, 7) * SHIRTS.length)] : colors[sold[n]]);
      });
      scene.add(...people);
      stands.set(block.id, { block, seats, concrete, colors, isLetter, crowd: people });
    }
  }

  return { stands, pickables, rails };
}
