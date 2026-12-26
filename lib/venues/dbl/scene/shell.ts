/* Atap lengkung, dinding dalam di atas selasar, dan rangka lampu gantung.
   Semua yang ada di `shell` memudar saat sudut pandang "Tanpa atap". */
import * as T from "three";
import { glows } from "../../glow";
import { rnd } from "@/lib/booking/random";
import { SIDES, TAN, VENUE_NAME, point } from "../model";
import { V3, adTexture, add, beams, box, canvasTexture, glow, mat, put, quads, type Beam, type Palette, type Point } from "./kit";
import { CUT, DW } from "./stands";

/* Lengkung menurut z, pita tengah |x|<12 lebih tinggi; di antara keduanya rangka putih */
const XB = 12;
export const ZR = 32.2;
export const xe = (z: number) => 23 + 17 * (1 - Math.min(1, Math.abs(z) / 31) ** 2.4);
const hump = (z: number) => Math.max(0, 1 - (z / ZR) ** 2);
const yc = (z: number) => 14.2 + 8.8 * hump(z);
export const ys = (x: number, z: number) => 12.6 + 8.2 * hump(z) * (1 - 0.36 * Math.min(1, Math.max(0, Math.abs(x) - XB) / 28) ** 1.6);
export const roofY = (x: number, z: number) => (Math.abs(x) < XB ? yc(z) : ys(x, z));

function buildRoof(shell: T.Group) {
  const deck = canvasTexture(256, 512, (x, W) => {
    x.fillStyle = "#777b80"; x.fillRect(0, 0, W, 512);
    for (let k = 0; k < 32; k++) { x.fillStyle = k % 2 ? "#8d9196" : "#696d72"; x.fillRect(0, k * 16, W, 9); }
    x.fillStyle = "#eef4f7";
    for (const k of [2, 7, 12, 18, 24, 29]) x.fillRect(0, k * 16 + 3, W, 5);
  });
  const wood = canvasTexture(256, 256, (x, W) => {
    for (let k = 0; k < 16; k++) {
      x.fillStyle = `hsl(${22 + rnd(k, 1) * 7},${42 + rnd(k, 2) * 10}%,${25 + rnd(k, 3) * 9}%)`;
      x.fillRect(0, k * 16, W, 15);
      x.fillStyle = "#1c0f07";
      x.fillRect(0, k * 16 + 15, W, 1);
    }
  }, [2, 14]);
  const topM = mat(0xf1f3f5), deckM = glow(0xb9b9b4, { map: deck }), woodM = mat(0xffffff, { map: wood, emissive: 0x2b170a });
  const truM = mat(0xf5f6f8, { emissive: 0x33363a }), ribM = mat(0x8d8f92), lipM = mat(0xe2e6ea);

  const N = 44, tc = quads(), dc = quads(), ts = quads(), ws = quads(), lip = quads(), cl = quads();
  for (let k = 0; k < N; k++) {
    const a = -ZR + (2 * ZR * k) / N, b = -ZR + (2 * ZR * (k + 1)) / N, v0 = k / N, v1 = (k + 1) / N;
    tc.q([-XB - 0.5, yc(b) + 0.35, b], [XB + 0.5, yc(b) + 0.35, b], [XB + 0.5, yc(a) + 0.35, a], [-XB - 0.5, yc(a) + 0.35, a]);
    dc.q([-XB, yc(a), a], [XB, yc(a), a], [XB, yc(b), b], [-XB, yc(b), b], 0, 1, v0, v1);
    for (const s of [-1, 1]) {
      lip.q([s * (XB + 0.5), yc(a) + 0.35, a], [s * (XB + 0.5), yc(b) + 0.35, b], [s * (XB + 0.5), yc(b) - 0.35, b], [s * (XB + 0.5), yc(a) - 0.35, a]);
      cl.q([s * (XB + 0.25), ys(XB, a), a], [s * (XB + 0.25), ys(XB, b), b], [s * (XB + 0.25), yc(b), b], [s * (XB + 0.25), yc(a), a]);
      const M = 8, X = (z: number, j: number) => XB + ((xe(z) + 1.5 - XB) * j) / M;
      for (let j = 0; j < M; j++) {
        const p = (z: number, i: number, o: number): Point => [s * X(z, i), ys(X(z, i), z) + o, z];
        const w: [Point, Point, Point, Point] = [p(b, j, 0.3), p(b, j + 1, 0.3), p(a, j + 1, 0.3), p(a, j, 0.3)];
        if (s < 0) w.reverse();
        ts.q(...w);
        ws.q(p(a, j, 0), p(a, j + 1, 0), p(b, j + 1, 0), p(b, j, 0), j / M, (j + 1) / M, v0, v1);
      }
      const p = (z: number, o: number): Point => [s * X(z, M), ys(X(z, M), z) + o, z];
      lip.q(p(a, -0.55), p(b, -0.55), p(b, 0.3), p(a, 0.3));
    }
  }
  for (const s of [-1, 1])
    for (let j = 0; j < 16; j++) {
      const X = -xe(ZR) - 1.5 + ((xe(ZR) * 2 + 3) * j) / 16, X2 = X + (xe(ZR) * 2 + 3) / 16, z = s * ZR;
      lip.q([X, roofY(X + 0.1, ZR) - 0.4, z], [X2, roofY(X2 - 0.1, ZR) - 0.4, z], [X2, roofY(X2 - 0.1, ZR) + 0.35, z], [X, roofY(X + 0.1, ZR) + 0.35, z]);
    }
  add(tc.geo(), topM, shell);
  add(ts.geo(), topM, shell);
  add(dc.geo(), deckM, shell, false);
  add(ws.geo(), woodM, shell, false);
  add(lip.geo(), lipM, shell);
  add(cl.geo(), glow(0xe3edf3), shell, false);

  const truss: Beam[] = [], ribs: Beam[] = [];
  for (const s of [-1, 1]) {
    for (let k = 0; k < 30; k++) {
      const a = -30 + 2 * k, b = a + 2, x = s * (XB - 0.1), m = (a + b) / 2;
      truss.push(
        [V3(x, ys(XB, a) - 0.15, a), V3(x, ys(XB, b) - 0.15, b), 0.34],
        [V3(x, yc(a) - 0.2, a), V3(x, yc(b) - 0.2, b), 0.3],
        [V3(x, ys(XB, a), a), V3(x, yc(m) - 0.2, m), 0.14],
        [V3(x, yc(m) - 0.2, m), V3(x, ys(XB, b), b), 0.14],
      );
      for (const X of [18, 24, 30])
        if (xe(a) > X && xe(b) > X) ribs.push([V3(s * X, ys(X, a) - 0.2, a), V3(s * X, ys(X, b) - 0.2, b), 0.22, 0.4]);
    }
    for (let z = -24; z <= 24; z += 8)
      for (let j = 0; j < 6; j++) {
        const X = XB + (j * (xe(z) - XB)) / 6, X2 = XB + ((j + 1) * (xe(z) - XB)) / 6;
        ribs.push([V3(s * X, ys(X, z) - 0.15, z), V3(s * X2, ys(X2, z) - 0.15, z), 0.12]);
      }
  }
  for (let z = -26; z <= 26; z += 6.5) ribs.push([V3(-XB, yc(z) - 0.25, z), V3(XB, yc(z) - 0.25, z), 0.16, 0.3]);
  for (const x of [-6, 0, 6])
    for (let k = 0; k < 28; k++) ribs.push([V3(x, yc(-28 + k * 2) - 0.15, -28 + k * 2), V3(x, yc(-26 + k * 2) - 0.15, -26 + k * 2), 0.12]);
  beams(truss, truM, shell);
  beams(ribs, ribM, shell);
  return { deckM, woodM };
}

/* dinding dalam di atas selasar: pita papan, jendela kisi, layar */
function buildInnerWalls(groups: T.Group[], font: string, { black }: Palette) {
  const louvre = canvasTexture(256, 64, (x, W) => {
    x.fillStyle = "#cfe0ea"; x.fillRect(0, 0, W, 64);
    x.fillStyle = "#6d737c";
    for (let k = 0; k < 8; k++) x.fillRect(0, k * 8, W, 3);
    x.fillStyle = "#4a4e57";
    for (let k = 0; k < 4; k++) x.fillRect(k * 64, 0, 6, 64);
  });
  SIDES.forEach((s, i) => {
    const G = groups[i], f = s.h + DW * TAN, g = quads();
    for (let k = 0; k < 14; k++) {
      const a = -f + (2 * f * k) / 14, b = -f + (2 * f * (k + 1)) / 14, A = point(s, a, DW), B = point(s, b, DW);
      g.q([a, CUT, -DW], [b, CUT, -DW], [b, roofY(B.x, B.z) + 0.1, -DW], [a, roofY(A.x, A.z) + 0.1, -DW]);
    }
    add(g.geo(), mat(0x565a63), G, false);
    const panel = (m: T.Material, w: number, h: number, u: number, y: number, z: number) =>
      put(new T.PlaneGeometry(w, h), m, G, u, y, -DW + z, false);
    panel(mat(0xffffff, { map: adTexture(font, VENUE_NAME, f * 2, i + 1), side: T.FrontSide, emissive: 0x222222 }), f * 2 - 0.3, 1, 0, CUT + 1.1, 0.14);
    const slats = louvre.clone();
    slats.wrapS = T.RepeatWrapping;
    slats.repeat.x = Math.round(f / 2);
    slats.needsUpdate = true;
    panel(glow(0xffffff, { map: slats }), f * 2 - 0.6, 0.85, 0, CUT + 2.15, 0.1);
    if (i % 4 === 0) {
      box(black, G, 0, CUT + 2.2, -DW + 0.5, 6.4, 3.7, 0.4, false);
      const screen = canvasTexture(768, 432, (x, W, H) => {
        const q = x.createLinearGradient(0, 0, W, H);
        q.addColorStop(0, "#2d37a0");
        q.addColorStop(1, "#1897b8");
        x.fillStyle = q; x.fillRect(0, 0, W, H);
        x.fillStyle = "#fff"; x.textAlign = "center";
        x.font = `800 58px ${font}`; x.fillText("GARUDA MUDA", W / 2, 110);
        x.font = `800 130px ${font}`; x.fillText("48 : 45", W / 2, 250);
        x.font = `800 58px ${font}`; x.fillText("BAHARI MUDA", W / 2, 350);
      });
      panel(glow(0xffffff, { map: screen }), 6, 3.38, 0, CUT + 2.2, 0.72);
    }
    if (i % 4 === 2) {
      box(black, G, 0, CUT + 2.1, -DW + 0.45, 5.2, 2.3, 0.4, false);
      const clock = canvasTexture(512, 220, (x, W, H) => {
        x.fillStyle = "#140606"; x.fillRect(0, 0, W, H);
        x.fillStyle = "#ff3b24"; x.textAlign = "center";
        x.font = `800 96px ${font}`; x.fillText("48  04:12  45", W / 2, 105, 490);
        x.font = `800 54px ${font}`; x.fillText("Q4", W / 2, 185);
      });
      panel(glow(0xffffff, { map: clock }), 4.9, 2.05, 0, CUT + 2.1, 0.68);
    }
  });
}

/* rangka lampu gantung */
function buildLights(shell: T.Group) {
  const frame: Beam[] = [], lamps: Beam[] = [];
  const girder = (a: T.Vector3, b: T.Vector3) => {
    const n = Math.round(a.distanceTo(b)), u = b.clone().sub(a).divideScalar(n);
    for (const oy of [0, 0.4])
      for (const w of [0, 0.4]) {
        const f = Math.abs(u.x) > Math.abs(u.z) ? V3(0, oy, w) : V3(w, oy, 0);
        frame.push([a.clone().add(f), b.clone().add(f), 0.05]);
      }
    for (let k = 0; k < n; k++) {
      const p = a.clone().addScaledVector(u, k), q = a.clone().addScaledVector(u, k + 1);
      q.y += 0.4;
      frame.push([p, q, 0.035]);
      if (k % 2 === 0) lamps.push([p.clone().add(V3(0, -0.35, 0)), p.clone().add(V3(0.32, -0.35, 0)), 0.3]);
    }
  };
  const y = 13.2;
  girder(V3(-6, y, -5), V3(6, y, -5));
  girder(V3(-6, y, 5), V3(6, y, 5));
  girder(V3(-6, y, -5), V3(-6, y, 5));
  girder(V3(6, y, -5), V3(6, y, 5));
  for (const x of [-17, 17]) girder(V3(x, 12, -11), V3(x, 12, 11));
  for (const x of [-6, 6]) for (const z of [-5, 5]) frame.push([V3(x, y, z), V3(x, yc(z), z), 0.03]);
  for (const x of [-17, 17]) for (const z of [-10, 10]) frame.push([V3(x, 12, z), V3(x, ys(17, z), z), 0.03]);
  for (const s of [-1, 1])
    for (let k = -9; k <= 9; k++) {
      const yy = ys(XB, k * 2.2) - 0.55;
      lamps.push([V3(s * (XB - 0.5), yy, k * 2.2), V3(s * (XB - 0.5) + 0.35, yy, k * 2.2), 0.32]);
    }
  beams(frame, mat(0x9ea3ac), shell);
  beams(lamps, glow(0xffffff), shell);
  const halo = glows(lamps.filter((_, k) => k % 2 === 0).map(([a, b]) => a.clone().lerp(b, 0.5)), 1.8);
  shell.add(halo);
  return halo;
}

export function buildShell(shell: T.Group, groups: T.Group[], font: string, colors: Palette) {
  const materials = buildRoof(shell);
  buildInnerWalls(groups, font, colors);
  const halo = buildLights(shell);
  return { ...materials, halo };
}
