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
