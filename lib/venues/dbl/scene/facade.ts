/* Fasad: ujung gedung melengkung, ring putih, kusen biru, dan lobi depan */
import * as T from "three";
import { VENUE_NAME } from "../model";
import { V3, add, beams, box, canvasTexture, mat, put, quads, textTexture, type Beam, type Palette, type Point } from "./kit";
import { drawLogo } from "../../logo";
import { CUT } from "./stands";
import { roofY, xe, ys } from "./shell";

type Profile = [out: number, y: number | "top"][];

export function buildFacade(scene: T.Scene, shell: T.Group, font: string, { steel }: Palette) {
  const arc = Array.from({ length: 49 }, (_, k) => {
    const z = 31 - (62 * k) / 48, e = 0.05, dx = (xe(z + e) - xe(z - e)) / (2 * e), h = Math.hypot(1, dx);
    return { x: xe(z), z, nx: 1 / h, nz: -dx / h };
  });
  const run = (profile: Profile, m: T.Material, parent: T.Object3D, sx = 1) => {
    const g = quads(), n = profile.length - 1;
    for (let k = 0; k < 48; k++)
      for (let j = 0; j < n; j++) {
        const v = (a: (typeof arc)[number], [out, y]: Profile[number]): Point => {
          const X = a.x + a.nx * out, Z = a.z + a.nz * out;
          return [sx * X, y === "top" ? ys(X, Z) + 0.1 : y, Z];
        };
        const A = v(arc[k], profile[j]), B = v(arc[k + 1], profile[j]), C = v(arc[k + 1], profile[j + 1]), D = v(arc[k], profile[j + 1]);
        if (sx > 0) g.q(A, B, C, D, k / 4, (k + 1) / 4, j / n, (j + 1) / n);
        else g.q(B, A, D, C, (k + 1) / 4, k / 4, j / n, (j + 1) / n);
      }
    return add(g.geo(), m, parent);
  };

  const facM = mat(0xd5dade), glassM = mat(0x2f5f95, { emissive: 0x0a1a30 }), ringM = mat(0xf3f5f7), blueM = mat(0x2a55c8);
  const winM = mat(0xffffff, {
    map: canvasTexture(256, 64, (x, W, H) => {
      x.fillStyle = "#8d959d"; x.fillRect(0, 0, W, H);
      x.fillStyle = "#e9edf0";
      for (let k = 0; k <= 8; k++) x.fillRect(k * 32 - 2, 0, 5, H);
      for (let k = 0; k < 6; k++) x.fillRect(0, k * 12.8 - 1, W, 3);
      x.fillRect(0, 0, 14, H);
      x.fillRect(W - 14, 0, 14, H);
    }, [1, 1]),
  });

  for (const s of [1, -1]) {
    run([[0, 0], [0, 5.4]], facM, scene, s);
    run([[0, 5.4], [0, CUT]], glassM, scene, s);
    run([[0, CUT], [0, 10.7]], facM, shell, s);
    run([[0, 10.7], [0, 11.9]], winM, shell, s);
    run([[0, 11.9], [0, "top"]], facM, shell, s);
    const rings: [number, number, T.Object3D][] = [[6.1, 0.9, scene], [7.1, 1, scene], [8.1, 1.1, scene], [9.6, 1.2, shell], [10.6, 1.4, shell]];
    for (const [y, o, parent] of rings) run([[0, y - 0.16], [o, y - 0.16], [o, y + 0.16], [0, y + 0.16]], ringM, parent, s);
    const lower: Beam[] = [], upper: Beam[] = [];
    for (const k of [4, 10, 16, 22, 26, 32, 38, 44])
      for (const o of [-0.45, 0.45]) {
        const a = arc[k];
        const x = s * (a.x + a.nx * 0.5), z = a.z + a.nz * 0.5 + o * Math.abs(a.nx);
        const X = x - ((s * o * a.nz) / (a.nx || 1)) * Math.abs(a.nx);
        lower.push([V3(X, 5.4, z), V3(X, CUT, z), 0.17]);
        upper.push([V3(X, CUT, z), V3(X, 10.5, z), 0.17]);
      }
    beams(lower, blueM, scene);
    beams(upper, blueM, shell);
  }
  for (const s of [1, -1]) {
    box(facM, scene, 0, CUT / 2, s * 31, 46, CUT, 0.4);
    const g = quads();
    for (let k = 0; k < 30; k++) {
      const a = -23 + (46 * k) / 30, b = a + 46 / 30, z = s * 31.2;
      g.q([a, CUT, z], [b, CUT, z], [b, roofY(b - 0.05, 31) + 0.1, z], [a, roofY(a + 0.05, 31) + 0.1, z]);
    }
    add(g.geo(), facM, shell);
    for (let k = -3; k <= 3; k++) box(winM, scene, k * 6.2, 6.6, s * 31.25, 4.6, 1.6, 0.1);
    for (const x of [-23, 23]) {
      box(ringM, scene, x, CUT / 2, s * 31.4, 2.4, CUT, 1.2);
      box(ringM, shell, x, (CUT + 12.4) / 2, s * 31.4, 2.4, 12.4 - CUT, 1.2);
    }
  }

  /* lobi depan (sisi +x) */
  const doorG = mat(0x1c2836);
  const panel = mat(0xffffff, {
    map: canvasTexture(256, 256, (x, W, H) => {
      x.fillStyle = "#eceff1"; x.fillRect(0, 0, W, H);
      x.fillStyle = "#cfd5da";
      for (let k = 0; k < 4; k++) x.fillRect(0, k * 64, W, 2);
      for (let k = 0; k < 3; k++) x.fillRect(k * 85, 0, 2, H);
    }),
  });
  const granite = mat(0x2b2d31), step = mat(0xb9bbb8), stepDark = mat(0x5c5f63);
  box(panel, scene, 44, 4.9, 0, 12, 5, 54);
  box(granite, scene, 44, 1.2, 0, 12.1, 2.4, 54.1);
  box(panel, scene, 46, 8, 0, 12, 2.8, 26);
  box(panel, scene, 45, 4.5, 12.2, 14, 4.2, 1.6);
  box(panel, scene, 45, 4.5, -12.2, 14, 4.2, 1.6);
  for (const s of [-1, 1]) box(panel, scene, 51, 4.6, s * 10.6, 2, 4.1, 4.8);
  box(doorG, scene, 50.3, 4.6, 0, 0.2, 4.2, 17, false);
  const frame: Beam[] = [];
  for (let k = 0; k <= 12; k++) {
    const z = -8.2 + (k * 16.4) / 12;
    frame.push([V3(50.5, 2.6, z), V3(50.5, 6.6, z), k % 3 ? 0.12 : 0.3]);
  }
  for (const y of [2.65, 5.1, 6.5]) frame.push([V3(50.5, y, -8.2), V3(50.5, y, 8.2), 0.16]);
  beams(frame, ringM, scene, true);
  box(step, scene, 51.2, 1.25, 0, 3, 2.5, 19, true);
  for (let k = 0; k < 8; k++) box(step, scene, 53 + k * 0.35, (2.5 - k * 0.2) / 2, 0, 0.72, 2.5 - k * 0.2, 17);
  const ramp = canvasTexture(512, 128, (x, W, H) => {
    x.fillStyle = "#b9a58f"; x.fillRect(0, 0, W, H);
    x.strokeStyle = "#efe9df"; x.lineWidth = 3;
    for (let k = -8; k < 40; k++) {
      x.beginPath();
      x.moveTo(k * 22, 0); x.lineTo(k * 22 + H, H);
      x.moveTo(k * 22 + H, 0); x.lineTo(k * 22, H);
      x.stroke();
    }
  });
  box(mat(0xffffff, { map: ramp }), scene, 58.2, 0.5, 0, 5.6, 1.02, 19);
  for (let k = 0; k < 5; k++) box(stepDark, scene, 56.6 + k * 0.25, (1 - k * 0.2) / 2 - 0.02, 0, 9.6 + k * 0.5, 1 - k * 0.2, 20.5 + k * 1.3);
  const gold = mat(0xb8862e);
  for (const s of [-1, 1]) {
    box(granite, scene, 54, 1.45, s * 10.2, 5.6, 2.9, 3.4);
    put(new T.CylinderGeometry(0.55, 0.6, 0.9, 16), steel, scene, 54.8, 3.35, s * 10.2);
    for (const [r, y] of [[0.42, 4.15], [0.34, 4.8], [0.26, 5.35]]) put(new T.SphereGeometry(r, 12, 10), gold, scene, 54.8, y, s * 10.2);
  }

  /* papan nama + lambang bola basket generik */
  const facingFront = (g: T.PlaneGeometry, m: T.Material, x: number, y: number, z: number, cast = false) => {
    put(g, m, scene, x, y, z, cast).rotation.y = Math.PI / 2;
  };
  const lettering = (text: string, w: number, h: number, color: string, style?: string, k?: number) =>
    mat(0xffffff, { map: textTexture(font, text, w, h, null, color, style, k), transparent: true });
  facingFront(new T.PlaneGeometry(12.5, 2.1), lettering(VENUE_NAME, 1024, 172, "#2a2f86", "italic 800", 0.86), 52.08, 8, -3.2);
  /* papan gantung di atas pintu masuk */
  box(blueM, scene, 52, 5.75, 0, 0.24, 1.7, 9.2);
  const entrance = canvasTexture(1024, 180, (x, W, H) => {
    x.fillStyle = "#2a2f86"; x.fillRect(0, 0, W, H);
    drawLogo(x, 215, H / 2, 330, true);
    x.fillStyle = "#fff"; x.fillRect(424, 38, 4, H - 76);
    x.font = `800 84px ${font}`; x.textBaseline = "middle"; x.fillText("PINTU MASUK", 464, H / 2 + 4, 520);
  });
  facingFront(new T.PlaneGeometry(9, 1.58), mat(0xffffff, { map: entrance }), 52.14, 5.75, 0);
  put(new T.CylinderGeometry(2.3, 2.3, 0.35, 40).rotateZ(Math.PI / 2), ringM, scene, 52.2, 8.2, 6.6);
  const ball = canvasTexture(256, 256, (x, W) => {
    x.fillStyle = "#2a2f86"; x.fillRect(0, 0, W, W);
    x.strokeStyle = "#fff"; x.lineWidth = 9;
    const c = W / 2;
    x.beginPath(); x.moveTo(c, 0); x.lineTo(c, W); x.moveTo(0, c); x.lineTo(W, c); x.stroke();
    for (const k of [-1, 1]) { x.beginPath(); x.arc(c + k * 150, c, 100, 0, 7); x.stroke(); }
  });
  put(new T.CircleGeometry(2.1, 40), mat(0xffffff, { map: ball }), scene, 52.4, 8.2, 6.6, false).rotation.y = Math.PI / 2;

  /* sayap kiri kaca biru, sayap kanan merah */
  box(blueM, scene, 49, 5.2, 20.5, 6.4, 8, 8.4);
  box(glassM, scene, 52.25, 3.4, 20.5, 0.1, 5.2, 6.4);
  facingFront(new T.PlaneGeometry(5.6, 1.1), lettering("STORE", 400, 80, "#fff"), 52.3, 7.6, 20.5);
  const storeLogo = canvasTexture(1024, 512, (x, W, H) => drawLogo(x, W / 2, H / 2, W * 0.96, true));
  facingFront(new T.PlaneGeometry(5.6, 2.8), mat(0xffffff, { map: storeLogo, transparent: true }), 52.36, 4.1, 20.5);
  box(mat(0xc8352d), scene, 49.2, 5.6, -15.2, 5, 9.4, 3);
  const redWall = canvasTexture(256, 128, (x, W, H) => {
    x.fillStyle = "#c8352d"; x.fillRect(0, 0, W, H);
    x.fillStyle = "#f3f1ee";
    for (let r = 0; r < 6; r++) for (let c = 0; c < 9; c++) if ((r + c) % 3) x.fillRect(c * 29 + 2, r * 22 + 3, 25, 16);
  });
  box(mat(0xffffff, { map: redWall }), scene, 49.6, 5.2, -22, 2, 4, 9);

  return { glassM, doorG, ringM };
}
