/* Gabungkan bagian diam yang materialnya sama, supaya perintah gambar per frame jauh lebih sedikit. */
import * as T from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";

const isPlain = (o: T.Object3D): o is T.Mesh<T.BufferGeometry, T.Material> =>
  o instanceof T.Mesh && !(o instanceof T.InstancedMesh) && !(o instanceof T.SkinnedMesh) && !Array.isArray(o.material) &&
  Object.keys(o.geometry.attributes).every((k) => k === "position" || k === "normal" || k === "uv");

/** Balok dari `beams`: kotak 1x1x1 tanpa warna per instance. */
const isBeams = (o: T.Object3D): o is T.InstancedMesh<T.BoxGeometry, T.Material> => {
  if (!(o instanceof T.InstancedMesh) || o.instanceColor || !(o.geometry instanceof T.BoxGeometry)) return false;
  const { width, height, depth } = o.geometry.parameters, p = o.geometry.attributes.position;
  return width === 1 && height === 1 && depth === 1 && Math.abs(p.getX(0)) === 0.5 && Math.abs(p.getY(0)) === 0.5 && Math.abs(p.getZ(0)) === 0.5;
};

const prepare = (mesh: T.Mesh) => {
  const g = mesh.geometry.index ? mesh.geometry.toNonIndexed() : mesh.geometry.clone();
  if (!g.attributes.uv) g.setAttribute("uv", new T.Float32BufferAttribute(new Float32Array(g.attributes.position.count * 2), 2));
  return g.applyMatrix4(mesh.matrixWorld);
};

/** `scene` harus berada di titik nol. Objek di `keep` beserta isinya dibiarkan: yang bergerak, disembunyikan, atau dipakai untuk klik. */
export const mergeStatic = (scene: T.Object3D, keep: Iterable<T.Object3D>) => {
  const skip = new Set(keep), plain = new Map<string, T.Mesh<T.BufferGeometry, T.Material>[]>(), beams = new Map<string, T.InstancedMesh<T.BoxGeometry, T.Material>[]>();
  scene.updateMatrixWorld(true);
  const push = <V,>(map: Map<string, V[]>, key: string, value: V) => map.set(key, [...(map.get(key) ?? []), value]);
  const visit = (o: T.Object3D) => {
    if (skip.has(o) || !o.visible) return;
    if (isPlain(o) || isBeams(o)) {
      const key = `${o.material.uuid} ${o.castShadow} ${o.receiveShadow} ${o.renderOrder}`;
      if (isBeams(o)) push(beams, key, o);
      else push(plain, key, o);
    }
    o.children.forEach(visit);
  };
  visit(scene);

  const swap = (list: T.Mesh[], merged: T.Mesh) => {
    const [{ castShadow, receiveShadow, renderOrder }] = list;
    Object.assign(merged, { castShadow, receiveShadow, renderOrder });
    for (const o of list) {
      o.removeFromParent();
      o.geometry.dispose();
    }
    scene.add(merged);
  };
  for (const list of plain.values()) {
    if (list.length < 2 || list.some((o) => o.children.length)) continue;
    const parts = list.map(prepare);
    swap(list, new T.Mesh(mergeGeometries(parts), list[0].material));
    for (const g of parts) g.dispose();
  }
  const m = new T.Matrix4();
  for (const list of beams.values()) {
    if (list.length < 2) continue;
    const merged = new T.InstancedMesh(new T.BoxGeometry(1, 1, 1), list[0].material, list.reduce((n, o) => n + o.count, 0));
    let i = 0;
    for (const o of list)
      for (let k = 0; k < o.count; k++) {
        o.getMatrixAt(k, m);
        merged.setMatrixAt(i++, m.premultiply(o.matrixWorld));
      }
    for (const o of list) o.dispose();
    swap(list, merged);
  }
};
