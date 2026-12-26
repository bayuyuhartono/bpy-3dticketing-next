import * as T from "three";
import { add, canvasTexture, mat } from "@/lib/engine/kit";
import { drawLogo } from "../../logo";
import { SIDES } from "../model";

export { V3, add, beams, canvasTexture, geometryFrom, mat, type Beam } from "@/lib/engine/kit";

export type Point = [number, number, number];

export const glow = (color: T.ColorRepresentation, options: T.MeshBasicMaterialParameters = {}) =>
  new T.MeshBasicMaterial({ color, side: T.DoubleSide, ...options });

/** add() lalu langsung diposisikan */
export const put = (g: T.BufferGeometry, m: T.Material, parent: T.Object3D, x = 0, y = 0, z = 0, cast = true) => {
  const o = add(g, m, parent, cast);
  o.position.set(x, y, z);
  return o;
};
export const box = (m: T.Material, parent: T.Object3D, x: number, y: number, z: number, w: number, h: number, d: number, cast?: boolean) =>
  put(new T.BoxGeometry(w, h, d), m, parent, x, y, z, cast);

/** kumpulan segi empat jadi satu geometri; urutan titik berlawanan jarum jam dari depan */
export const quads = () => {
  const p: number[] = [], t: number[] = [];
  const api = {
    q(a: Point, b: Point, c: Point, d: Point, u0 = 0, u1 = 1, v0 = 0, v1 = 1) {
      p.push(...a, ...b, ...c, ...a, ...c, ...d);
      t.push(u0, v0, u1, v0, u1, v1, u0, v0, u1, v1, u0, v1);
      return api;
    },
    geo() {
      const g = new T.BufferGeometry();
      g.setAttribute("position", new T.Float32BufferAttribute(p, 3));
      g.setAttribute("uv", new T.Float32BufferAttribute(t, 2));
      g.computeVertexNormals();
      return g;
    },
  };
  return api;
};

export const textTexture = (family: string, s: string, w: number, h: number, bg: string | null, fg: string, style = "800", k = 0.7) =>
  canvasTexture(w, h, (x) => {
    if (bg) {
      x.fillStyle = bg;
      x.fillRect(0, 0, w, h);
    }
    x.fillStyle = fg;
    x.font = `${style} ${h * k}px ${family}`;
    x.textAlign = "center";
    x.textBaseline = "middle";
    x.fillText(s, w / 2, h * 0.54, w * 0.96);
  });

const AD = ["#d2322d", "#f5f5f3", "#2d37a0", "#1d1d22", "#f5f5f3", "#e8541e"];
export const adTexture = (family: string, venueName: string, width: number, seed: number) => {
  const n = Math.max(1, Math.round(width / 4)), labels = ["SURABAYA", venueName, "JAWA TIMUR"];
  return canvasTexture(256 * n, 64, (x) => {
    for (let k = 0; k < n; k++) {
      const c = AD[(k + seed) % 6];
      x.fillStyle = c;
      x.fillRect(k * 256, 0, 256, 64);
      if (c === "#f5f5f3") {
        drawLogo(x, k * 256 + 128, 32, 136);
        continue;
      }
      x.fillStyle = "#fff";
      x.font = `800 38px ${family}`;
      x.textAlign = "center";
      x.textBaseline = "middle";
      x.fillText(labels[(k + seed) % 3], k * 256 + 128, 35, 236);
    }
  });
};

/** grup per sisi: x lokal = u, -z lokal = d */
export const sideGroups = (parent: T.Object3D) =>
  SIDES.map((s) => {
    const g = new T.Group();
    g.position.set(s.c[0], 0, s.c[1]);
    g.rotation.y = Math.atan2(-s.n[0], -s.n[1]);
    parent.add(g);
    return g;
  });

export const palette = () => ({
  white: mat(0xf4f5f7),
  black: mat(0x22242c),
  steel: mat(0xaeb4bf, { roughness: 0.4, metalness: 0.6 }),
});
export type Palette = ReturnType<typeof palette>;
