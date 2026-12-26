/* Alat bantu three.js yang dipakai semua venue. */
import * as T from "three";

export type Beam = [from: T.Vector3, to: T.Vector3, width: number, height?: number];

export const V3 = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z);

export const mat = (color: T.ColorRepresentation, options: T.MeshStandardMaterialParameters = {}) =>
  new T.MeshStandardMaterial({ color, side: T.DoubleSide, roughness: 0.85, metalness: 0, envMapIntensity: 0.5, ...options });

export const canvasTexture = (
  w: number, h: number,
  draw: (x: CanvasRenderingContext2D, w: number, h: number) => void,
  repeat?: [number, number],
) => {
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  draw(c.getContext("2d")!, w, h);
  const t = new T.CanvasTexture(c);
  t.colorSpace = T.SRGBColorSpace;
  t.anisotropy = 8;
  if (repeat) {
    t.wrapS = t.wrapT = T.RepeatWrapping;
    t.repeat.set(...repeat);
  }
  return t;
};

export const add = <M extends T.Material>(geometry: T.BufferGeometry, material: M, parent: T.Object3D, cast = true) => {
  const mesh = new T.Mesh(geometry, material);
  mesh.castShadow = cast;
  mesh.receiveShadow = true;
  parent.add(mesh);
  return mesh;
};

export const geometryFrom = (positions: number[] | Float32Array) => {
  const g = new T.BufferGeometry();
  g.setAttribute("position", new T.Float32BufferAttribute(positions, 3));
  g.computeVertexNormals();
  return g;
};

/** Balok tipis antar dua titik, dikumpulkan jadi satu instanced mesh. */
export const beams = (list: Beam[], material: T.Material, parent: T.Object3D, cast = false) => {
  const im = new T.InstancedMesh(new T.BoxGeometry(1, 1, 1), material, list.length);
  const o = new T.Object3D();
  list.forEach(([a, b, w, h], i) => {
    o.position.copy(a).add(b).multiplyScalar(0.5);
    o.lookAt(b);
    o.scale.set(w, h || w, a.distanceTo(b));
    o.updateMatrix();
    im.setMatrixAt(i, o.matrix);
  });
  im.castShadow = cast;
  parent.add(im);
  return im;
};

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
    /** sama seperti q, dengan UV sendiri di tiap titik */
    quad([a, b, c, d]: [Point, Point, Point, Point], [ta, tb, tc, td]: [number, number][]) {
      p.push(...a, ...b, ...c, ...a, ...c, ...d);
      t.push(...ta, ...tb, ...tc, ...ta, ...tc, ...td);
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

export const palette = () => ({
  white: mat(0xf4f5f7),
  black: mat(0x22242c),
  steel: mat(0xaeb4bf, { roughness: 0.4, metalness: 0.6 }),
});
export type Palette = ReturnType<typeof palette>;
