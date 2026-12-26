/* Atap merah, rangka, tiang kuning, dan papan skor */
import * as T from "three";
import { CURVE_LENGTH, at } from "../geometry";
import { P, V3, add, beams, canvasTexture, mat, sweep, type Beam } from "./sweep";
import { HF } from "./facade";
import { glows } from "../../glow";

export function buildRoof(scene: T.Scene, font: string) {
  const roof = new T.Group();
  scene.add(roof);
  const rib = canvasTexture(64, 64, (x) => {
    x.fillStyle = "#fff";
    x.fillRect(0, 0, 64, 64);
    x.fillStyle = "#e4d6d6";
    x.fillRect(0, 0, 5, 64);
  });
  rib.wrapS = rib.wrapT = T.RepeatWrapping;
  rib.repeat.set(110, 1);
  const materials = {
    top: mat(0xb3262f, { map: rib, roughness: 0.5, metalness: 0.15 }),
    truss: mat(0x8f1f27),
    mast: mat(0xe9bd3c),
    col: mat(0xdfe5e2),
    lamp: new T.MeshBasicMaterial({ color: 0xf7f7ea }),
  };
  for (const m of Object.values(materials)) m.transparent = true;

  const truss: Beam[] = [], mast: Beam[] = [], cols: Beam[] = [], lamps: Beam[] = [];
  const inner = (u: number) => 9 + 15 * Math.abs(u * 2 - 1) ** 3;
  const yy = (d: number, l: number) => 32.5 + l + (40 - d) * 0.13;

  const span = (c: number, h: number, raised: boolean) => {
    const a = c - h, b = c + h;
    const panel = (u0: number, u1: number, l: number) =>
      add(
        sweep((k) => {
          const u = u0 + (u1 - u0) * k, d = inner(u);
          return [[d, yy(d, l) - 1.3], [d, yy(d, l)], [43, yy(43, l)], [43, yy(43, l) - 1.2]];
        }, a + (b - a) * u0, a + (b - a) * u1, 40),
        materials.top,
        roof,
      );
    if (raised) {
      panel(0, 0.27, 0);
      panel(0.27, 0.73, 2.2);
      panel(0.73, 1, 0);
    } else panel(0, 1, 0);

    const N = 44, lift = (u: number) => (raised && u > 0.27 && u < 0.73 ? 2.2 : 0);
    for (let k = 0; k <= N; k++) {
      const u = k / N, s = a + (b - a) * u, l = lift(u), d0 = inner(u);
      const q: [T.Vector3, T.Vector3][] = [];
      for (let j = 0; j <= 5; j++) {
        const d = d0 + ((41 - d0) * j) / 5;
        q.push([P(s, d, yy(d, l) - 0.3), P(s, d, yy(d, l) - 2.9 + j * 0.25)]);
      }
      for (let j = 0; j < 5; j++)
        truss.push([q[j][1], q[j + 1][1], 0.22], [q[j][j % 2 ? 0 : 1], q[j + 1][j % 2 ? 1 : 0], 0.16]);
      if (k < N) {
        const s2 = a + ((b - a) * (k + 1)) / N, e0 = inner((k + 1) / N), l2 = lift((k + 1) / N);
        truss.push(
          [P(s, d0, yy(d0, l) - 2.9), P(s2, e0, yy(e0, l2) - 2.9), 0.24],
          [P(s, d0, yy(d0, l) - 0.4), P(s2, e0, yy(e0, l2) - 2.9), 0.16],
          [P(s, 28, yy(28, l) - 2.4), P(s2, 28, yy(28, l2) - 2.4), 0.2],
        );
        for (const w of [0.25, 0.55, 0.85]) {
          const ss = s + (s2 - s) * w, dy = yy(d0, l) - 0.75;
          lamps.push([P(ss - 0.7 / CURVE_LENGTH, d0 - 0.12, dy), P(ss + 0.7 / CURVE_LENGTH, d0 - 0.12, dy), 0.6]);
        }
      }
      if (k % 2 === 0)
        cols.push(
          [P(s, 38.6, HF - 1.6), P(s - 2 / CURVE_LENGTH, 36.5, yy(36.5, l) - 2.2), 0.55],
          [P(s, 38.6, HF - 1.6), P(s + 2 / CURVE_LENGTH, 40.5, yy(40.5, l) - 1.6), 0.55],
        );
      if (k % 4 === 2 && k > 2 && k < N - 1) {
        const y = yy(39, l), top = P(s, 41.5, y + 12);
        mast.push([P(s, 38, y), top, 0.75]);
        truss.push([top, P(s, d0 + 4, yy(d0 + 4, l)), 0.1], [top, P(s, 43, yy(43, l)), 0.1]);
      }
    }
  };
  span(0, 0.182, true);
  span(0.5, 0.182, false);

  /* rangka terbuka di dua ujung */
  for (const [a, b] of [[0.182, 0.318], [0.682, 0.818]]) {
    const N = 24;
    for (let k = 0; k < N; k++) {
      const s = a + ((b - a) * k) / N, s2 = a + ((b - a) * (k + 1)) / N;
      const depth = (u: number) => 25 + 5 * Math.sin(u * Math.PI);
      const d = depth(k / N), e = depth((k + 1) / N), y = 32.6;
      truss.push(
        [P(s, d, y), P(s2, e, y), 0.26],
        [P(s, d + 3, y - 1.8), P(s2, e + 3, y - 1.8), 0.24],
        [P(s, d, y), P(s2, e + 3, y - 1.8), 0.17],
        [P(s, d, y), P(s, d + 3, y - 1.8), 0.17],
        [P(s, d + 3, y - 1.8), P(s, 38.6, HF - 0.4), 0.2],
        [P(s, d, y), P(s2, 38.6, HF - 0.4), 0.17],
      );
      if (k % 3 === 0) cols.push([P(s, 38.6, HF - 2), P(s, 38.6, HF + 1.6), 0.7]);
    }
  }
  beams(truss, materials.truss, roof);
  beams(mast, materials.mast, roof, true);
  beams(cols, materials.col, roof);
  beams(lamps, materials.lamp, roof);
  const glow = glows(lamps.filter((_, k) => k % 3 === 1).map(([a, b]) => a.clone().lerp(b, 0.5)), 6);
  roof.add(glow);

  /* papan skor di ujung utara */
  const q = at(0.25, 37);
  const board = canvasTexture(768, 320, (x, W, H) => {
    x.fillStyle = "#0a0f0e";
    x.fillRect(0, 0, W, H);
    x.textAlign = "center";
    x.fillStyle = "#ffd21f";
    x.font = `800 58px ${font}`;
    x.fillText("SURABAYA XI", W / 2, 86);
    x.fillStyle = "#fff";
    x.font = `800 96px ${font}`;
    x.fillText("19.00", W / 2, 190);
    x.font = `800 50px ${font}`;
    x.fillText("NUSANTARA XI", W / 2, 270);
  });
  add(new T.BoxGeometry(17, 8.4, 1.6), mat(0x1b2322), scene).position.set(q.x, 34.5, q.z);
  add(new T.PlaneGeometry(16, 6.7), new T.MeshBasicMaterial({ map: board }), scene, false).position.set(q.x, 34.5, q.z + 0.85);
  beams([-6, 6].map((k): Beam => [V3(q.x + k, HF - 2, q.z), V3(q.x + k, 31, q.z), 0.8]), mat(0x59625f), scene);

  return { roof, materials, glow };
}
