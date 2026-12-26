/* Tribun, kursi, penonton, dan dinding depan tribun */
import * as T from "three";
import { rnd } from "@/lib/booking/random";
import { crowd } from "../../crowd";
import { RD, ROWS, RY, SIDES, STANDS, TAN, VENUE_NAME, Y0, getBlock, point, type Seat } from "../model";
import { V3, adTexture, add, beams, box, glow, mat, put, quads, textTexture, type Beam, type Palette } from "./kit";

export const CONCRETE = 0x8f939b;
/** kedalaman tribun, tinggi baris teratas, dinding belakang, dan batas atas beton */
export const DT = ROWS * RD, YT = Y0 + (ROWS - 1) * RY, DW = 16.4, CUT = YT + 1.1;

type Instances = T.InstancedMesh<T.BufferGeometry, T.MeshStandardMaterial>;
export interface SceneStand {
  seats: Seat[];
  side: number;
  chairs: Instances;
  concrete: T.MeshStandardMaterial;
  /** penonton di kursi terjual */
  crowd: Instances[];
}

const seatGeometry = () => {
  const w = 0.21, g = quads();
  g.q([-w, 0.4, 0.2], [w, 0.4, 0.2], [w, 0.42, -0.2], [-w, 0.42, -0.2])
    .q([-w, 0.24, 0.18], [w, 0.24, 0.18], [w, 0.4, 0.2], [-w, 0.4, 0.2])
    .q([-w, 0.4, -0.18], [w, 0.4, -0.18], [w, 0.76, -0.26], [-w, 0.76, -0.26])
    .q([w, 0.4, -0.23], [-w, 0.4, -0.23], [-w, 0.76, -0.29], [w, 0.76, -0.29]);
  return g.geo();
};

const SHIRTS = ["#1b1d2a", "#2a2c3a", "#3b2430", "#ececec", "#24407a", "#7a2630", "#c9b28a", "#15161d"];

export function buildStands(scene: T.Scene, groups: T.Group[], font: string, { white, steel }: Palette) {
  const seatG = seatGeometry();
  const wallM = mat(0x33363f), doorM = mat(0xd9dce2), dark = mat(0x0b0c12);
  const color = new T.Color(), O = new T.Object3D();
  const pickables: T.Mesh[] = [], rails: Beam[] = [];
  const stands = new Map<string, SceneStand>();

  STANDS.forEach((b, i) => {
    const G = groups[b.side], g = quads(), { lo, hi, doors } = b;
    const Y = (r: number) => b.y0 + r * b.ry, d = (r: number) => b.d0 + r * b.rd;
    for (let r = 0; r < b.rows; r++) {
      const cut = doors.filter((q) => r >= q.r0 && r <= q.r1);
      const span = (x: number) => [lo(x), ...cut.flatMap((q) => [q.c - q.w, q.c + q.w]), hi(x)];
      const A = span(d(r)), B = span(d(r + 1));
      for (let k = 0; k < A.length; k += 2) {
        g.q([A[k], Y(r), -d(r)], [A[k + 1], Y(r), -d(r)], [B[k + 1], Y(r), -d(r + 1)], [B[k], Y(r), -d(r + 1)]);
        const y = r ? Y(r - 1) : b.d0 ? 0 : Y(0) - 0.3;
        g.q([A[k], y, -d(r)], [A[k + 1], y, -d(r)], [A[k + 1], Y(r), -d(r)], [A[k], Y(r), -d(r)]);
      }
      for (const q of doors)
        if (r === q.r1 + 1)
          g.q([q.c - q.w, Y(r - 1), -d(r)], [q.c + q.w, Y(r - 1), -d(r)], [q.c + q.w, Y(r), -d(r)], [q.c - q.w, Y(r), -d(r)]);
    }
    const concrete = mat(CONCRETE);
    const mesh = add(g.geo(), concrete, G);
    mesh.userData.block = String(i);
    pickables.push(mesh);

    /* pintu: lorong masuk ke beton */
    for (const q of doors) {
      const a = q.c - q.w, e = q.c + q.w, d1 = d(q.r1 + 1), y1 = Y(q.r1 + 1), y0 = q.ground ? 0.05 : b.y0, t = 2.75;
      const W = quads();
      W.q([a, y0, 0], [e, y0, 0], [e, y0, -d1], [a, y0, -d1])
        .q([a, y0, -d1], [e, y0, -d1], [e, y1 + 0.9, -d1], [a, y1 + 0.9, -d1])
        .q([e, y1 + 0.9, -d1 - 0.12], [a, y1 + 0.9, -d1 - 0.12], [a, y1, -d1 - 0.12], [e, y1, -d1 - 0.12])
        .q([a, y1 + 0.9, -d1], [e, y1 + 0.9, -d1], [e, y1 + 0.9, -d1 - 0.12], [a, y1 + 0.9, -d1 - 0.12]);
      const jambs = [[a, 0.14], [e, -0.14]];
      for (const [x, o] of jambs)
        for (const z of [x, x + o]) W.q([z, y0, 0], [z, y0, -d1], [z, y1 + 0.9, -d1], [z, t, 0]);
      for (const [x, o] of jambs)
        W.q([x, t, 0], [x + o, t, 0], [x + o, y1 + 0.9, -d1], [x, y1 + 0.9, -d1]).q([x, y0, 0.01], [x + o, y0, 0.01], [x + o, t, 0.01], [x, t, 0.01]);
      add(W.geo(), doorM, G);
      const h = q.ground ? 3 : y1 - y0 - 0.15, w = q.w * 2 - 0.5;
      put(new T.PlaneGeometry(w, h), dark, G, q.c, y0 + h / 2, -d1 + 0.03, false);
      if (q.ground) {
        const frame = mat(b.side % 4 === 3 ? 0xd2322d : 0x2d37a0);
        box(frame, G, q.c, y0 + h + 0.3, -d1 + 0.08, w + 0.5, 0.6, 0.16);
        for (const k of [-1, 1]) box(frame, G, q.c + k * (w / 2 + 0.12), y0 + h / 2, -d1 + 0.08, 0.24, h, 0.16);
        const sign = glow(0xffffff, { map: textTexture(font, `PINTU ${(b.side + 1) / 2}`, 256, 48, null, "#fff"), transparent: true });
        put(new T.PlaneGeometry(w, 0.5), sign, G, q.c, y0 + h + 0.3, -d1 + 0.18, false);
      } else {
        const sign = textTexture(font, `BLOK ${i + 1}`, 192, 64, b.side ? "#f0c23c" : "#2f63c9", b.side ? "#1d1d22" : "#fff");
        put(new T.PlaneGeometry(w, 0.7), mat(0xffffff, { map: sign }), G, q.c, y1 + 0.45, -d1 + 0.03, false);
      }
    }

    /* kursi dan penonton */
    const { seats } = getBlock(String(i));
    const sold = seats.filter((q) => q.sold);
    const chairs: Instances = new T.InstancedMesh(seatG, mat(0xffffff), seats.length);
    seats.forEach((q, k) => {
      O.position.set(q.u, q.y, -q.d);
      O.updateMatrix();
      chairs.setMatrixAt(k, O.matrix);
      chairs.setColorAt(k, color.set(q.color));
    });
    const people = crowd(sold.length, i + 1, (o, k) => o.position.set(sold[k].u, sold[k].y, -sold[k].d), (c, k, h) => {
      const supporter = b.side === 6 || (b.side === 7 && rnd(h, 4) < 0.5);
      if (supporter) c.setHSL(0.38 + rnd(h, 5) * 0.03, 0.55, 0.24 + rnd(h, 6) * 0.14);
      else c.set(SHIRTS[Math.floor(rnd(h, 7) * 8)]);
    });
    chairs.receiveShadow = true;
    G.add(chairs, ...people);
    stands.set(String(i), { seats, side: b.side, chairs, concrete, crowd: people });

    /* pagar antar blok */
    if (b.d0 === 0) {
      const dn = d(b.rows), p0 = point(SIDES[b.side], hi(0), 0), p1 = point(SIDES[b.side], hi(dn), dn);
      rails.push([V3(p0.x, Y0 + 0.9, p0.z), V3(p1.x, Y(b.rows - 1) + 0.9, p1.z), 0.05]);
    }
  });
  beams(rails, steel, scene);

  /* dinding depan tribun + papan, selasar atas, dinding bawah */
  SIDES.forEach((s, i) => {
    const G = groups[i], h = s.h, gap = i % 2 ? 1.6 : 0;
    const segments = gap ? [[-h, -gap], [gap, h]] : [[-h, h]];
    for (const [a, b] of segments) {
      add(quads().q([a, 0, 0], [b, 0, 0], [b, Y0, 0], [a, Y0, 0]).geo(), wallM, G);
      put(new T.PlaneGeometry(b - a, 0.95), mat(0xffffff, { map: adTexture(font, VENUE_NAME, b - a, i * 2 + Number(a > 0)), side: T.FrontSide }), G, (a + b) / 2, 2.15, 0.1);
      add(
        quads().q([a, 2.62, 0.1], [b, 2.62, 0.1], [b, 2.62, 0], [a, 2.62, 0]).q([b, 1.68, 0], [a, 1.68, 0], [a, 2.62, 0], [b, 2.62, 0]).geo(),
        white, G,
      );
    }
    const e = h + DT * TAN, f = h + DW * TAN;
    add(quads().q([-e, YT, -DT], [e, YT, -DT], [f, YT, -DW], [-f, YT, -DW]).q([-f, YT, -DW], [f, YT, -DW], [f, CUT, -DW], [-f, CUT, -DW]).geo(), mat(0x7b7f88), G);
  });

  return { stands, pickables };
}
