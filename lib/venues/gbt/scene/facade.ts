/* Dinding depan, balkon, fasad luar, dan sisi VIP */
import * as T from "three";
import { TIERS, VIP_HALF, at, doorSpan, doors, range } from "../geometry";
import { SECTOR_COUNT } from "../model";
import { rnd } from "@/lib/booking/random";
import { drawLogo } from "../../logo";
import { P, V3, add, beams, canvasTexture, extrude, flip, label, mat, sweep, type Beam, type Profile } from "./sweep";

const TOP_Y = TIERS[1].y + 26 * 0.5;
/** tinggi fasad */
export const HF = TOP_Y + 1.8;
const PALE = "#b7d6df", GRN = "#0b7a5c";

export function buildFacade(scene: T.Scene, rails: Beam[], font: string) {
  const ring = (profile: Profile, material: T.Material, n = 180, cast = true) =>
    add(flip(sweep(profile, 0, 1, n)), material, scene, cast);

  /* dinding depan, balkon antar tingkat, pagar, pinggir atas */
  const gates = [3, 7, 15, 19].map((i) => doorSpan(i, 0, doors(i, 0)[1]));
  const frontWall = mat(0x20302d);
  gates.forEach((x, k) => {
    const n = gates[(k + 1) % 4];
    add(flip(sweep([[0, 0], [0, 3.3], [0.15, 3.3], [0.15, 2.4]], x[1], n[0] + (k === 3 ? 1 : 0), 60)), frontWall, scene);
  });
  for (let k = 0; k < 200; k++) {
    const x = k / 200, y = (k + 1) / 200;
    if (!gates.some((q) => y > q[0] && x < q[1])) rails.push([P(x, 0.08, 3.75), P(y, 0.08, 3.75), 0.05]);
    rails.push([P(x, 15.5, 13.95), P(y, 15.5, 13.95), 0.05]);
  }
  beams(rails, mat(0xf1f4f2), scene);

  const banner = canvasTexture(2048, 32, (x, W, H) => {
    ["#c8202f", "#f3f5f2", "#0b7a5a", "#ffd21f", "#7fc4d8", "#f3f5f2"].forEach((c, i, a) => {
      x.fillStyle = c;
      for (let k = 0; k < 6; k++) {
        const X = ((k * a.length + i) * W) / 36;
        x.beginPath();
        x.moveTo(X, H);
        x.lineTo(X + 14, 0);
        x.lineTo(X + W / 36 + 14, 0);
        x.lineTo(X + W / 36, H);
        x.fill();
      }
    });
  });
  banner.wrapS = T.RepeatWrapping;
  banner.repeat.x = 3;
  ring([[15.05, 9.2], [15.6, 9.2], [15.6, 11.6]], mat(0x59625f));
  ring([[15.4, 11.5], [15.4, 13.5]], mat(0xffffff, { map: banner }));
  ring([[15.4, 13.5], [15.75, 13.5], [15.75, 12.4]], mat(0xeef1ee));
  const DT = TIERS[1].d + 27 * 0.78;
  ring([[DT, TOP_Y], [DT, TOP_Y + 1.6], [DT + 0.3, TOP_Y + 1.6], [DT + 0.3, TOP_Y], [39.5, TOP_Y], [39.5, TOP_Y + 1.7], [40, TOP_Y + 1.7]], mat(0xcfd6d3));

  /* nomor sektor di balkon */
  for (let i = 1; i < SECTOR_COUNT; i++) {
    const [a, b] = range(i), q = at((a + b) / 2, 15.3);
    const o = add(new T.PlaneGeometry(3.4, 1.9), mat(0xffffff, { map: label(i, 128, 72, "#0b4a3e", "#fff", font) }), scene, false);
    o.position.set(q.x, 12.5, q.z);
    o.rotation.y = Math.atan2(-q.nx, -q.nz);
  }

  /* ---------- Fasad ---------- */
  const lines = canvasTexture(64, 64, (x) => {
    x.fillStyle = GRN;
    x.fillRect(0, 0, 64, 64);
    x.fillStyle = "#2f9678";
    x.fillRect(0, 0, 64, 3);
  });
  lines.wrapS = lines.wrapT = T.RepeatWrapping;
  lines.repeat.set(1, 0.62);

  /* satu petak dinding: nomor gate di tengah, garis hijau lebar di antara dua gate */
  const wall = canvasTexture(1024, 1024, (x, W, H) => {
    const m = H / HF, Y = (y: number) => H - y * m;
    x.fillStyle = PALE; x.fillRect(0, 0, W, H);
    x.fillStyle = GRN; x.fillRect(0, 0, W, 0.7 * m); x.fillRect(0, 0, 150, Y(18.6)); x.fillRect(W - 150, 0, 150, Y(18.6));
    x.fillStyle = "#d9dcd4"; x.fillRect(0, Y(18.6), 160, 8); x.fillRect(W - 160, Y(18.6), 160, 8);
    /* panel kotak: rapat dan berlubang jendela di tengah antar gate, makin jarang ke arah tangga */
    for (let r = 0; r < 9; r++)
      for (let c = 0; c < 28; c++) {
        const X = (c * W) / 28, e = Math.min(c, 27 - c), y = Y(18.1 - r * 1.36);
        if (e > 9) continue;
        const on = (r + c) % 2 === 0;
        if (e < 5) {
          x.fillStyle = on ? GRN : r % 2 ? "#22393a" : "#8fb9bd";
          x.fillRect(X + 1, y, W / 28 - 2, 1.18 * m);
        } else if (on || rnd(r, c) > 0.86) {
          x.fillStyle = GRN;
          x.fillRect(X + 4, y, W / 28 - 9, 1.2 * m);
        }
      }
    x.fillStyle = "#d3d8d2";
    for (let r = 1; r < 5; r++) {
      x.fillRect(0, Y(18.1 - r * 2.72) - 3, 178, 5);
      x.fillRect(W - 178, Y(18.1 - r * 2.72) - 3, 178, 5);
    }
    x.fillStyle = "#142021"; x.fillRect(W / 2 - 138, Y(19.4), 276, 14 * m);
    x.fillStyle = "#c4cbc6"; x.fillRect(0, Y(6), W, H);
    x.fillStyle = "#111a1b";
    for (const a of [-155, 20, 215]) x.fillRect(a, Y(5), a < 0 ? 320 : a === 20 ? 0 : 150, 3.8 * m);
    x.fillRect(W - 155, Y(5), 155, 3.8 * m);
    x.fillRect(W - 365, Y(5), 150, 3.8 * m);
    x.fillStyle = PALE; x.fillRect(178, Y(5), 24, 3.8 * m); x.fillRect(W - 202, Y(5), 24, 3.8 * m);
  });

  const wallMat = mat(0xffffff, { map: wall }), pale = mat(PALE), stripe = mat(0xffffff, { map: lines });
  const concrete = mat(0xc2c4b8), darkConcrete = mat(0x8d9088), red = mat(0xc4242f), louvre = mat(0x35484c), grass = mat(0x55793a);
  for (let i = 1; i < SECTOR_COUNT; i++) add(flip(sweep([[40, 0], [40, HF]], ...range(i), 10)), wallMat, scene);

  /* undakan lebar dan bibir beton di atas bukaan */
  ring([[45.2, 0], [45.2, 0.3], [44.2, 0.3], [44.2, 0.6], [43.2, 0.6], [43.2, 0.9], [42.2, 0.9], [42.2, 1.2], [40, 1.2]], concrete);
  add(flip(sweep([[40, 5.1], [41.3, 5.1], [41.3, 5.6], [40, 5.9]], VIP_HALF, 1 - VIP_HALF, 170)), concrete, scene);
  const roofRail: Beam[] = [];
  for (let k = 0; k < 220; k++)
    for (const h of [0.5, 1]) roofRail.push([P(k / 220, 39.8, HF + h), P((k + 1) / 220, 39.8, HF + h), 0.07]);
  for (let k = 0; k < 220; k += 2) roofRail.push([P(k / 220, 39.8, HF - 0.1), P(k / 220, 39.8, HF + 1), 0.08]);
  beams(roofRail, mat(0x1c2424), scene);

  const TX = 5.8, Zw = 3.7;
  const fin = extrude([[0, 0], [11.2, 0], [9.3, HF - 6.6], [0, HF - 6.6]], 1);
  const cap = extrude([[0, HF - 6.6], [9.3, HF - 6.6], [8.4, HF + 1], [0, HF + 3]], 1.05);
  const lid = extrude([[-0.2, HF + 3], [8.5, HF + 0.95], [8.6, HF + 1.25], [-0.2, HF + 3.3]], 1.3);
  /* pagar balkon merah: datar di tengah, menukik di ujung */
  const front = extrude([[-Zw, -0.75], [-1.9, 0.1], [1.9, 0.1], [Zw, -0.75], [Zw, 0.3], [1.9, 1.2], [-1.9, 1.2], [-Zw, 0.3]], 0.22).rotateY(Math.PI / 2);
  const slab = extrude([[-Zw, -0.95], [-1.9, -0.1], [1.9, -0.1], [Zw, -0.95], [Zw, -0.65], [1.9, 0.2], [-1.9, 0.2], [-Zw, -0.65]], TX).rotateY(Math.PI / 2);
  const side = new T.BoxGeometry(TX, 1.05, 0.2), base = new T.BoxGeometry(TX, 6, Zw * 2), louvreG = new T.BoxGeometry(0.1, 0.24, 2.3);
  const lawn = new T.BoxGeometry(9, 0.12, 5.5), cheek = new T.BoxGeometry(TX + 0.4, 1.7, 0.9);

  /* grup yang berdiri di posisi s dan menghadap ke luar stadion */
  const facing = (s: number) => {
    const q = at(s, 40), G = new T.Group();
    G.position.set(q.x, 0, q.z);
    G.rotation.y = Math.atan2(-q.nz, q.nx);
    return G;
  };
  const put = (G: T.Group, g: T.BufferGeometry, m: T.Material, x: number, y: number, z: number, cast = true) => {
    const o = add(g, m, G, cast);
    o.position.set(x, y, z);
    return o;
  };

  /* logo Stagy di kedua sisi sirip gate, setinggi antrean */
  const logo = mat(0xffffff, { map: canvasTexture(512, 256, (x, W, H) => drawLogo(x, W / 2, H / 2, 480, true)), transparent: true });
  const logoG = new T.PlaneGeometry(4.4, 2.2);

  for (let i = 1; i < SECTOR_COUNT; i++) {
    const [a, b] = range(i), G = facing((a + b) / 2);
    put(G, fin, stripe, 0, 0, 0);
    put(G, cap, pale, 0, 0, 0);
    put(G, lid, concrete, 0, 0, 0);
    put(G, base, pale, TX / 2, 3, 0);
    put(G, lawn, grass, 9.6, 0.02, 0, false);
    for (const k of [-1, 1]) {
      for (let n = 0; n < 4; n++) put(G, louvreG, louvre, TX + 0.03, 3.1 + n * 0.55, k * 2.05, false);
      put(G, cheek, concrete, TX / 2 + 0.2, 0.85, k * (Zw + 0.45));
    }
    for (let f = 0; f < 3; f++) {
      const y = 7 + f * 3.7;
      put(G, slab, darkConcrete, TX / 2, y, 0);
      put(G, front, red, TX, y, 0);
      for (const k of [-1, 1]) put(G, side, red, TX / 2, y - 0.23, k * Zw);
    }
    const braces: Beam[] = [];
    for (const k of [-1, 1]) {
      for (let f = 0; f < 4; f++) {
        const y = 7 + f * 3.7;
        braces.push([V3(0.9, y - 3.6, k * 2.6), V3(4.4, y - 0.2, k * 1.4), 0.42]);
      }
      braces.push([V3(TX - 0.3, 5.8, k * (Zw - 0.2)), V3(TX - 0.3, 18.6, k * (Zw - 0.2)), 0.3]);
    }
    beams(braces, darkConcrete, G);
    /* kanopi rangka di satu sisi */
    const canopy: Beam[] = [];
    for (let n = 0; n <= 3; n++) {
      const x = 0.4 + n * 2.1;
      canopy.push([V3(x, 19, 0.6), V3(x, 18.4, Zw + 1.2), 0.16]);
    }
    for (const z of [0.6, 2.6, Zw + 1.2])
      canopy.push([V3(0.2, 19.05 - (z - 0.6) * 0.14, z), V3(7, 19.05 - (z - 0.6) * 0.14, z), z > 4 ? 0.42 : 0.16]);
    beams(canopy, pale, G, true);
    const gate = mat(0xffffff, { map: label(i, 160, 120, PALE, "#e2a400", font) });
    for (const k of [1, -1]) {
      const o = put(G, new T.PlaneGeometry(6, 4.5), gate, 4.3, HF - 3, k * 0.56, false);
      if (k < 0) o.rotation.y = Math.PI;
    }
    for (const k of [1, -1]) {
      const o = put(G, logoG, logo, 8.3, 4.4, k * 0.53, false);
      if (k < 0) o.rotation.y = Math.PI;
    }
    scene.add(G);
  }

  /* sisi VIP: lantai terbuka, sirip vertikal, lobi menjorok */
  const vipWall = canvasTexture(1024, 512, (x, W, H) => {
    const m = H / HF, Y = (y: number) => H - y * m;
    x.fillStyle = PALE; x.fillRect(0, 0, W, H);
    x.fillStyle = GRN; x.fillRect(0, 0, W, Y(23));
    x.fillStyle = "#18272a"; x.fillRect(0, Y(22.4), W, 16 * m);
    x.fillStyle = "#dfe6e2";
    for (let k = 0; k < 5; k++) x.fillRect(0, Y(19.6 - k * 3.3), W, 1.1 * m);
    x.fillStyle = "#111a1b"; x.fillRect(0, Y(5), W, 3.8 * m);
  });
  const [va, vb] = range(0);
  add(flip(sweep([[40, 0], [40, HF]], va, vb, 20)), mat(0xffffff, { map: vipWall }), scene);
  for (let k = 0; k <= 10; k++) {
    const G = facing(va + ((vb - va) * k) / 10), edge = k === 0 || k === 10;
    if (k < 4 || k > 6)
      add(
        edge
          ? extrude([[0, 0], [9, 0], [7.5, HF + 2], [0, HF + 2]], 1.2)
          : extrude([[0, 5.6], [2.6, 5.6], [3.4, HF - 1], [0, HF - 1]], 0.7),
        edge ? pale : k % 2 ? stripe : pale,
        G,
      );
    scene.add(G);
  }
  const G = facing(0);
  put(G, extrude([[0, 8.2], [13.5, 9.6], [13.5, 10.4], [0, 9.6]], 22), pale, 0, 0, 0);
  put(G, new T.BoxGeometry(0.5, 1.7, 22.4), stripe, 13.6, 9.7, 0);
  put(G, new T.BoxGeometry(9, 7.6, 16), louvre, 4.5, 4.4, 0);
  put(G, new T.BoxGeometry(12.8, 0.9, 20), concrete, 6.8, 0.75, 0);
  put(G, new T.BoxGeometry(14.2, 0.45, 21.5), concrete, 7.4, 0.25, 0);
  const lobby: Beam[] = [];
  for (let k = -4; k <= 4; k++) lobby.push([V3(9.1, 1.2, k * 2), V3(9.1, 8.2, k * 2), 0.22]);
  lobby.push([V3(9.1, 4.4, -8), V3(9.1, 4.4, 8), 0.22]);
  for (const k of [-1, 1]) for (const z of [4.6, 9.6]) lobby.push([V3(12.4, 1.2, k * z), V3(11.6, 9.5, k * (z + 0.7)), 0.75]);
  beams(lobby, pale, G, true);
  const sign = add(new T.PlaneGeometry(15, 1.25), new T.MeshBasicMaterial({ map: label("GELORA BUNG TOMO", 1024, 86, GRN, "#ffd21f", font) }), G, false);
  sign.position.set(13.9, 9.7, 0);
  sign.rotation.y = Math.PI / 2;
  for (const k of [-1, 1]) put(G, new T.PlaneGeometry(3, 1.5), logo, 13.9, 9.7, k * 9.3, false).rotation.y = Math.PI / 2;
  scene.add(G);
}
