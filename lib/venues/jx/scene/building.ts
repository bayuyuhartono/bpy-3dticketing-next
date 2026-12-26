/* Gedung dari luar: dua sayap beratap putih bertulisan EXPO, pavilion tengah, menara perak, kanopi, dan papan JX.
   Yang masuk ke `shell` memudar saat sudut pandang "Tanpa atap". */
import * as T from "three";
import { V3, add, beams, box, canvasTexture, mat, put, quads, textTexture, type Beam, type Point } from "@/lib/engine/kit";
import { drawLogo } from "../../logo";
import { EVENT, HALL } from "../model";

const INNER = HALL.x, OUTER = 84, SIDE = 25;
/** setengah kedalaman sayap di posisi x: lurus lalu membulat di ujung */
const reach = (x: number) => {
  const t = Math.max(0, (Math.abs(x) - 60) / (OUTER - 60));
  return SIDE * Math.sqrt(1 - t * t * 0.82);
};
const wingY = (x: number, z: number) => {
  const t = (Math.abs(x) - INNER) / (OUTER - INNER);
  return 8 + 5.4 * (1 - 0.35 * t * t) * (1 - (z / (reach(x) + 1.2)) ** 2);
};
/** atap pavilion: busur melintang, terbuka ke depan dan belakang */
export const hallY = (x: number) => 13.4 + 8.4 * (1 - (x / (INNER + 2.4)) ** 2);

const LIME = "#b9d12c", NAVY = "#25358c";

export function buildBuilding(scene: T.Scene, shell: T.Group, font: string) {
  const panel = canvasTexture(256, 256, (x, W) => {
    x.fillStyle = "#b9bec4"; x.fillRect(0, 0, W, W);
    x.strokeStyle = "#8f959c"; x.lineWidth = 3;
    for (let k = 0; k <= 4; k++) { x.beginPath(); x.moveTo(k * 64, 0); x.lineTo(k * 64, W); x.moveTo(0, k * 64); x.lineTo(W, k * 64); x.stroke(); }
    x.fillStyle = "#ffffff30"; x.fillRect(64, 0, 64, 64); x.fillRect(192, 128, 64, 64); x.fillRect(0, 192, 64, 64);
  }, [0.17, 0.17]);
  const silver = mat(0xffffff, { map: panel, roughness: 0.42, metalness: 0.45 });
  const white = mat(0xf2f4f5), grey = mat(0xc9cdd0), lime = mat(LIME), dark = mat(0x23262b), step = mat(0xc9c2b6);

  /* ---------- Sayap ---------- */
  const glass = mat(0xffffff, {
    map: canvasTexture(256, 128, (x, W, H) => {
      x.fillStyle = "#39505a"; x.fillRect(0, 0, W, H);
      x.fillStyle = "#58757f"; x.fillRect(0, 0, W, H * 0.45);
      x.fillStyle = "#e4e8e8";
      for (let k = 0; k < 4; k++) x.fillRect(k * 64, 0, 5, H);
      x.fillRect(0, 44, W, 4); x.fillRect(0, H - 8, W, 8);
    }, [1, 1]),
    emissive: 0xffc87a, emissiveIntensity: 0, roughness: 0.2, metalness: 0.3,
  });
  const louvre = mat(0xffffff, {
    map: canvasTexture(64, 128, (x, W) => {
      for (let k = 0; k < 8; k++) { x.fillStyle = "#aab0b5"; x.fillRect(0, k * 16, W, 11); x.fillStyle = "#6d7378"; x.fillRect(0, k * 16 + 11, W, 5); }
    }, [1, 1]),
  });
  const poster = mat(0xffffff, {
    map: canvasTexture(2048, 128, (x, W, H) => {
      const words = ["PAMERAN", "KONSER", "WISUDA", "BURSA KERJA", "FESTIVAL", "PERNIKAHAN"], colors = ["#1d1f24", "#1f6fb5", "#c8323a", "#e08a1e", "#2a8a52", "#7a3a8c"];
      x.font = `800 74px ${font}`; x.textAlign = "center"; x.textBaseline = "middle";
      words.forEach((w, k) => {
        x.fillStyle = colors[k]; x.fillRect((k * W) / 6, 0, W / 6, H);
        x.fillStyle = "#fff"; x.fillText(w, ((k + 0.5) * W) / 6, H * 0.54, W / 6 - 30);
      });
    }),
  });
  const xs = Array.from({ length: 41 }, (_, k) => INNER + ((OUTER - INNER) * k) / 40);
  const roofs = ["EX", "PO"].map((letters) =>
    canvasTexture(1024, 1024, (x, W) => {
      x.fillStyle = "#eef0f1"; x.fillRect(0, 0, W, W);
      x.fillStyle = "#dfe2e4";
      for (let k = 0; k < 50; k++) x.fillRect(k * 20.48, 0, 2, W);
      x.fillStyle = "#858a90";
      x.font = `900 660px ${font}`; x.textAlign = "center"; x.textBaseline = "middle";
      x.fillText(letters, W * 0.49, W * 0.53, W * 0.76);
    }),
  );
  for (const s of [-1, 1]) {
    const top = quads(), below = quads(), wall = { glass: quads(), lime: quads(), louvre: quads() };
    let run = 0;
    for (let k = 0; k < 40; k++) {
      const a = xs[k], b = xs[k + 1], U = (x: number) => (s < 0 ? (OUTER - x) / 50 : (x - INNER) / 50);
      for (let j = 0; j < 20; j++) {
        const at = (x: number, t: number): Point => {
          const z = (reach(x) + 1.2) * t;
          return [s * x, wingY(x, z), z];
        };
        const t0 = -1 + j / 10, t1 = -1 + (j + 1) / 10, v = (x: number, t: number) => 1 - ((reach(x) + 1.2) * t + 25) / 50;
        const p = [at(a, t0), at(a, t1), at(b, t1), at(b, t0)] as const;
        /* UV mengikuti posisi dunia, supaya hurufnya tidak ikut melengkung */
        const uv = [[U(a), v(a, t0)], [U(a), v(a, t1)], [U(b), v(b, t1)], [U(b), v(b, t0)]];
        const g = s > 0 ? [0, 1, 2, 3] : [3, 2, 1, 0];
        top.quad(g.map((i) => p[i]) as [Point, Point, Point, Point], g.map((i) => uv[i]) as [number, number][]);
      }
      const len = Math.hypot(b - a, reach(b) - reach(a));
      for (const f of [-1, 1]) {
        const za = f * reach(a), zb = f * reach(b);
        const band = (g: ReturnType<typeof quads>, y0: number, y1: number, tile: number) => {
          const A: Point = [s * a, y0, za], B: Point = [s * b, y0, zb], C: Point = [s * b, y1, zb], D: Point = [s * a, y1, za];
          if (s * f > 0) g.q(A, B, C, D, run / tile, (run + len) / tile);
          else g.q(B, A, D, C, (run + len) / tile, run / tile);
        };
        band(wall.glass, 0, 4.4, 8);
        band(wall.lime, 4.4, 5.5, 8);
        band(wall.louvre, 5.5, 8.1, 3);
        const lip = (y: number, o: number): [Point, Point] => [[s * a, y, za + f * o], [s * b, y, zb + f * o]];
        const [p, q] = lip(8, 1.2), [r, t] = lip(8, 0);
        below.q(p, q, t, r);
      }
      run += len;
    }
    /* dinding ujung */
    const e = reach(OUTER), X = s * OUTER;
    const end = (g: ReturnType<typeof quads>, y0: number, y1: number, tile: number) =>
      g.q([X, y0, s * e], [X, y0, -s * e], [X, y1, -s * e], [X, y1, s * e], 0, (e * 2) / tile);
    end(wall.glass, 0, 4.4, 8);
    end(wall.lime, 4.4, 5.5, 8);
    end(wall.louvre, 5.5, 8.1, 3);
    const gable = quads();
    for (let j = 0; j < 20; j++) {
      const z0 = -e + (j * e) / 10, z1 = z0 + e / 10;
      gable.q([X, 8, z0], [X, 8, z1], [X, wingY(OUTER, z1), z1], [X, wingY(OUTER, z0), z0]);
    }
    add(top.geo(), mat(0xffffff, { map: roofs[s < 0 ? 0 : 1], roughness: 0.6 }), scene);
    add(below.geo(), white, scene, false);
    add(gable.geo(), white, scene);
    add(wall.glass.geo(), glass, scene);
    add(wall.lime.geo(), lime, scene);
    add(wall.louvre.geo(), louvre, scene);
    put(new T.PlaneGeometry(22, 1.4), poster, scene, s * 54, 6.8, SIDE + 0.12, false);
    box(step, scene, s * 58, 0.2, SIDE + 1.6, 44, 0.4, 3.2);
  }

  /* ---------- Menara perak miring ---------- */
  const tower = (x: number, z: number, wide: number, h: number, face: 1 | -1) => {
    const shape = new T.Shape();
    [[0, 0], [7, 0], [9.6, h - 3.2], [8.6, h], [-2.6, h - 1.6]].forEach(([a, b], k) => (k ? shape.lineTo(a, b) : shape.moveTo(a, b)));
    const g = new T.ExtrudeGeometry(shape, { depth: wide, bevelEnabled: false }).translate(0, 0, -wide / 2).rotateY(-Math.PI / 2);
    const o = put(g, silver, scene, x, 0, z);
    if (face < 0) o.rotation.y = Math.PI;
  };
  for (const s of [-1, 1]) {
    tower(s * 38.5, 25, 9, 19.5, 1);
    tower(s * 38.5, -25, 9, 17.5, -1);
    tower(s * 73, 17.5, 9, 14.5, 1);
    tower(s * 73, -17.5, 9, 13.5, -1);
  }
  /* logo di dua menara yang mengapit pintu masuk, mengikuti miring muka menaranya */
  const towerLogo = mat(0xffffff, { map: canvasTexture(1024, 512, (x, w, H) => drawLogo(x, w / 2, H / 2, w * 0.96, true)), transparent: true });
  const lean = 2.6 / 16.3, logoY = 13;
  for (const s of [-1, 1]) put(new T.PlaneGeometry(8.2, 4.1), towerLogo, scene, s * 38.5, logoY, 32.08 + logoY * lean, false).rotation.x = Math.atan(lean);

  /* ---------- Pavilion tengah: dinding samping tetap, atap dan bagian atas dinding depan ikut memudar ---------- */
  const wallIn = mat(0x8b8f97), FRONT = HALL.z + 0.2;
  for (const s of [-1, 1]) box(wallIn, scene, s * (INNER + 0.3), 6.8, 0, 0.6, 13.6, HALL.z * 2);
  box(wallIn, scene, 0, 4, -FRONT, INNER * 2, 8, 0.5);
  box(wallIn, scene, 0, 7, FRONT, INNER * 2, 2.4, 0.5);
  const roof = quads(), under = quads(), tympanum = quads(), fascia = quads(), N = 36, W = INNER + 2.2, Z0 = -HALL.z - 1.4, Z1 = HALL.z + 3.6;
  for (let k = 0; k < N; k++) {
    const a = -W + (2 * W * k) / N, b = a + (2 * W) / N, ya = hallY(a), yb = hallY(b);
    roof.q([a, ya + 0.5, Z1], [b, yb + 0.5, Z1], [b, yb + 0.5, Z0], [a, ya + 0.5, Z0], k / N, (k + 1) / N);
    under.q([b, yb, Z1], [a, ya, Z1], [a, ya, Z0], [b, yb, Z0], k / 3, (k + 1) / 3);
    fascia.q([a, ya - 0.7, Z1 + 0.05], [b, yb - 0.7, Z1 + 0.05], [b, yb + 0.6, Z1 + 0.05], [a, ya + 0.6, Z1 + 0.05]);
    fascia.q([b, yb - 0.4, Z0], [a, ya - 0.4, Z0], [a, ya + 0.6, Z0], [b, yb + 0.6, Z0]);
    if (Math.abs(a + b) / 2 < INNER)
      for (const z of [FRONT, -FRONT]) tympanum.q([a, 8, z], [b, 8, z], [b, yb, z], [a, ya, z]);
  }
  const ceiling = mat(0xffffff, {
    map: canvasTexture(64, 1024, (x, w, H) => {
      x.fillStyle = "#9da1a8"; x.fillRect(0, 0, w, H);
      for (let k = 0; k < 64; k++) { x.fillStyle = k % 2 ? "#b1b5bb" : "#8d9199"; x.fillRect(0, k * 16, w, 13); }
    }, [1, 1]),
  });
  add(roof.geo(), mat(0xe9ecee, { roughness: 0.55 }), shell);
  add(under.geo(), ceiling, shell, false);
  add(fascia.geo(), lime, shell);
  add(tympanum.geo(), mat(0x9ea4aa), shell);

  /* rangka busur di dalam dan tulang di luar */
  const ribs: Beam[] = [], bones: Beam[] = [];
  for (let z = -27; z <= 27; z += 6)
    for (let k = 0; k < 24; k++) {
      const a = -INNER + (2 * INNER * k) / 24, b = a + (2 * INNER) / 24;
      ribs.push([V3(a, hallY(a) - 0.3, z), V3(b, hallY(b) - 0.3, z), 0.2], [V3(a, hallY(a) - 1.5, z), V3(b, hallY(b) - 1.5, z), 0.16]);
      ribs.push(k % 2 ? [V3(a, hallY(a) - 0.3, z), V3(b, hallY(b) - 1.5, z), 0.09] : [V3(a, hallY(a) - 1.5, z), V3(b, hallY(b) - 0.3, z), 0.09]);
    }
  for (let x = -30; x <= 30; x += 6) ribs.push([V3(x, hallY(x) - 0.4, -28), V3(x, hallY(x) - 0.4, 28), 0.12]);
  for (const x of [-22, 22])
    for (let k = 0; k < 8; k++) {
      const z0 = -26 + k * 7.5, z1 = z0 + 7.5, y = (z: number) => hallY(x) + 0.8 + 4 * (1 - ((z - 4) / 31) ** 2);
      bones.push([V3(x, y(z0), z0), V3(x, y(z1), z1), 0.5], [V3(x, y(z1), z1), V3(x * 1.32, hallY(x * 1.32) + 0.5, z1), 0.24], [V3(x, y(z1), z1), V3(x * 0.6, hallY(x * 0.6) + 0.5, z1), 0.24]);
    }
  beams(ribs, mat(0xe7eaee), shell);
  beams(bones, white, shell, true);

  /* ---------- Pintu masuk: kaca, undakan, kanopi beton, kabel, logo ---------- */
  const doors = glass.clone();
  doors.map = canvasTexture(2048, 180, (x, w, H) => {
    x.fillStyle = "#31454e"; x.fillRect(0, 0, w, H);
    for (let k = 0; k < 33; k++) { x.fillStyle = k % 4 ? "#eef1f1" : NAVY; x.fillRect(k * 64 - 3, 0, k % 4 ? 5 : 16, H); }
    x.fillStyle = LIME; x.fillRect(0, 0, w, 16);
    x.fillStyle = "#eef1f1"; x.fillRect(0, 74, w, 5);
  });
  put(new T.PlaneGeometry(INNER * 2 - 2, 5.8), doors, scene, 0, 2.9, FRONT + 0.3, false);
  for (let k = 0; k < 4; k++) box(step, scene, 0, 0.12 + k * 0.12, 37 - k * 0.9, 60 - k * 2, 0.24 + k * 0.24, 9 - k * 1.4);
  const slab = mat(0xaeb3b8);
  box(slab, scene, 0, 7.5, 36.2, 66, 1.5, 11.4);
  for (const x of [-25, 0, 25]) box(dark, scene, x, 6.72, 37, 15, 0.06, 6, false);
  for (const x of [-29, -12, 12, 29]) box(silver, scene, x, 3.4, 40.4, 1.6, 6.8, 1.1);
  const cables: Beam[] = [];
  for (const s of [-1, 1]) {
    const tip = V3(s * 17, 14.6, 33.8);
    cables.push([V3(s * 17, 8.2, 37), tip, 0.34]);
    for (const x of [6, 12, 18, 24, 30]) cables.push([tip, V3(s * x, 8.2, 41.4), 0.1]);
  }
  beams(cables, white, scene, true);
  const sign = canvasTexture(2048, 128, (x, w, H) => {
    x.fillStyle = "#1b1c20"; x.fillRect(0, 0, w, H);
    drawLogo(x, 190, H / 2, 260, true);
    x.textBaseline = "middle"; x.font = `800 72px ${font}`;
    x.fillStyle = "#d5ea3a"; x.textAlign = "center"; x.fillText(EVENT.home.toUpperCase(), w / 2, H * 0.54);
    x.fillStyle = "#fff"; x.textAlign = "right"; x.fillText("PINTU MASUK", w - 60, H * 0.54);
  });
  put(new T.PlaneGeometry(30, 1.875), mat(0xffffff, { map: sign, emissive: 0xffffff, emissiveMap: sign, emissiveIntensity: 0.25 }), scene, 0, 7.6, 42, false);

  /* papan JX: daun hijau dan huruf putih di atas sayap kiri */
  const jx = canvasTexture(1024, 440, (x) => {
    x.fillStyle = "#a5c22a";
    x.beginPath(); x.moveTo(20, 350); x.quadraticCurveTo(190, 40, 560, 30); x.quadraticCurveTo(850, 40, 1000, 190); x.quadraticCurveTo(700, 110, 500, 210); x.quadraticCurveTo(300, 330, 20, 350); x.fill();
    x.fillStyle = NAVY;
    x.beginPath(); x.moveTo(1000, 190); x.quadraticCurveTo(700, 130, 520, 230); x.quadraticCurveTo(440, 290, 400, 420); x.quadraticCurveTo(560, 230, 1000, 190); x.fill();
    x.fillStyle = "#fff"; x.strokeStyle = "#ffffff"; x.font = `900 250px ${font}`; x.textAlign = "center"; x.textBaseline = "middle";
    x.fillText("JX", 350, 205);
    x.textAlign = "left"; x.fillStyle = NAVY; x.font = `800 74px ${font}`; x.fillText("INTERNATIONAL", 500, 306, 500);
    x.font = `800 44px ${font}`; x.fillText("CONVENTION EXHIBITION", 500, 368, 500);
  });
  put(new T.PlaneGeometry(17, 7.3), mat(0xffffff, { map: jx, alphaTest: 0.4 }), scene, -57, 13.4, SIDE + 0.6);
  const posts: Beam[] = [];
  for (const x of [-63, -57, -51]) posts.push([V3(x, 8, SIDE + 0.3), V3(x, 12.6, SIDE + 0.3), 0.2], [V3(x, 8, SIDE - 3), V3(x, 12, SIDE + 0.3), 0.14]);
  beams(posts, grey, scene);
  put(new T.PlaneGeometry(15, 1.3), mat(0xffffff, { map: textTexture(font, "JATIM EXPO", 900, 78, null, NAVY), alphaTest: 0.4 }), scene, 55, 4.95, SIDE + 0.15, false);

  return { glass, doors };
}
