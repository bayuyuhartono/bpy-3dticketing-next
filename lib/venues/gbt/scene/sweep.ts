/* Bentuk yang mengikuti kurva oval stadion. */
import * as T from "three";
import { V3, canvasTexture, geometryFrom } from "@/lib/engine/kit";
import { at } from "../geometry";

export { V3, add, beams, canvasTexture, geometryFrom, mat, type Beam } from "@/lib/engine/kit";

export type Profile = [d: number, y: number][];

/** Titik 3D di posisi s pada kurva, d meter ke luar, setinggi y. */
export const P = (s: number, d: number, y: number) => {
  const p = at(s, d);
  return V3(p.x, y, p.z);
};

/** Sapu profil [d,y] sepanjang kurva dari s=a sampai s=b. */
export const sweep = (profile: Profile | ((u: number) => Profile), a: number, b: number, n: number) => {
  const pos: number[] = [], uv: number[] = [];
  const f = typeof profile === "function" ? profile : () => profile;
  for (let k = 0; k < n; k++) {
    const u0 = k / n, u1 = (k + 1) / n, p0 = f(u0), p1 = f(u1), s0 = a + (b - a) * u0, s1 = a + (b - a) * u1;
    for (let j = 0; j < p0.length - 1; j++) {
      const point = (s: number, [d, y]: [number, number]) => {
        const q = at(s, d);
        return [q.x, y, q.z];
      };
      const A = point(s0, p0[j]), B = point(s1, p1[j]), C = point(s1, p1[j + 1]), D = point(s0, p0[j + 1]);
      const v0 = j / (p0.length - 1), v1 = (j + 1) / (p0.length - 1);
      pos.push(...A, ...B, ...C, ...A, ...C, ...D);
      uv.push(u0, v0, u1, v0, u1, v1, u0, v0, u1, v1, u0, v1);
    }
  }
  const g = geometryFrom(pos);
  g.setAttribute("uv", new T.Float32BufferAttribute(uv, 2));
  return g;
};

/** Profil naik keluar menghasilkan normal ke bawah atau dalam; balik bila perlu. */
export const flip = (g: T.BufferGeometry) => {
  const p = g.attributes.position, u = g.attributes.uv;
  for (let i = 0; i < p.count; i += 3)
    for (const attr of [p, u]) {
      const { array, itemSize: z } = attr as T.BufferAttribute;
      for (let c = 0; c < z; c++) {
        const x = array[(i + 1) * z + c];
        array[(i + 1) * z + c] = array[(i + 2) * z + c];
        array[(i + 2) * z + c] = x;
      }
    }
  g.computeVertexNormals();
  return g;
};

export const label = (text: string | number, w: number, h: number, bg: string, fg: string, font: string) =>
  canvasTexture(w, h, (x) => {
    if (bg) {
      x.fillStyle = bg;
      x.fillRect(0, 0, w, h);
    }
    x.fillStyle = fg;
    x.font = `800 ${h * 0.74}px ${font}`;
    x.textAlign = "center";
    x.textBaseline = "middle";
    x.fillText(String(text), w / 2, h * 0.54);
  });

export const extrude = (points: [number, number][], depth: number) => {
  const shape = new T.Shape();
  points.forEach(([a, b], k) => (k ? shape.lineTo(a, b) : shape.moveTo(a, b)));
  return new T.ExtrudeGeometry(shape, { depth, bevelEnabled: false }).translate(0, 0, -depth / 2);
};
