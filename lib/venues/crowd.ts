/* Penonton duduk di kursi yang sudah terjual. Yang dekat kamera memakai bentuk halus, sisanya ringkas. */
import * as T from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { rnd } from "@/lib/booking/random";
import { mat } from "@/lib/engine/kit";
import { figure, shapes, type Role } from "./figure";
import { HEADS, humansReady, seatedGeometry, seatedMaterial } from "./human";

export type CrowdMesh = T.InstancedMesh<T.BufferGeometry, T.MeshStandardMaterial>;

export const crowdTime = { value: 0 };

const LAYERS: Role[][] = [["shirt", "sleeve"], ["shorts", "thigh", "sock", "shoe"], ["skin", "forearm"], ["hair"]];
const PANTS = ["#23262f", "#2c3a55", "#4a4238", "#191a1e", "#6b6a66"], SKIN = ["#c98f66", "#a9714b", "#8a5a3b", "#b57c54"], HAIR = ["#17120f", "#241a13", "#0e0c0b"];

const layers = (sides: number, skip: Role[]) => {
  const base = shapes(sides), all = figure("sit");
  /* dari jauh, tangan dan leher tidak perlu: kepala dan rambut adalah dua ruas terakhir */
  const body = all.filter((s, i) => sides > 7 || s.role !== "skin" || i >= all.length - 2);
  return LAYERS.map((roles) =>
    mergeGeometries(
      body.filter((s) => roles.includes(s.role) && !skip.includes(s.role)).map((s) => {
        const g = base[s.shape].index ? base[s.shape].toNonIndexed() : base[s.shape].clone();
        return g.applyMatrix4(s.matrix);
      }),
    ),
  );
};
let detail: Record<"near" | "far" | "tiny", T.BufferGeometry[]> | undefined;

/* sedikit gerak di shader: gratis di CPU walau penontonnya puluhan ribu */
const sway = (shader: { uniforms: Record<string, T.IUniform>; vertexShader: string }) => {
  shader.uniforms.crowdTime = crowdTime;
  shader.vertexShader = shader.vertexShader
    .replace("#include <common>", "#include <common>\nuniform float crowdTime;")
    .replace("#include <begin_vertex>", `#include <begin_vertex>
      float seed = fract(sin(dot(instanceMatrix[3].xz, vec2(12.99, 78.23))) * 43758.5);
      float lift = smoothstep(.45, 1.1, position.y);
      transformed.x += sin(crowdTime * (1. + seed) + seed * 40.) * .035 * lift;
      transformed.z += sin(crowdTime * (.7 + seed) + seed * 90.) * .03 * lift;
      transformed.y += step(.86, seed) * abs(sin(crowdTime * 4. + seed * 60.)) * .1;`);
};

/** `at` mengisi posisi kursi ke-k; `shirt` warna bajunya. */
export const crowd = (count: number, seed: number, at: (o: T.Object3D, k: number) => void, shirt: (color: T.Color, k: number, h: number) => void): CrowdMesh[] => {
  detail ??= { near: layers(8, []), far: layers(4, ["shorts", "sock", "shoe", "forearm"]), tiny: layers(3, ["sleeve", "shorts", "sock", "shoe", "forearm"]) };
  const meshes = detail.far.map((g) => {
    const m = mat(0xffffff, { roughness: 0.9 });
    m.onBeforeCompile = sway;
    return new T.InstancedMesh(g, m, count) as CrowdMesh;
  });
  const O = new T.Object3D(), color = new T.Color();
  const pick = (list: string[], h: number, n: number) => color.set(list[Math.floor(rnd(h, n) * list.length)]);
  for (let k = 0; k < count; k++) {
    const h = seed * 9999 + k;
    O.rotation.set(0, 0, 0);
    at(O, k);
    O.position.x += (rnd(h, 1) - 0.5) * 0.06;
    O.scale.setScalar(0.93 + rnd(h, 2) * 0.14);
    O.rotateY((rnd(h, 3) - 0.5) * 0.6);
    O.updateMatrix();
    for (const m of meshes) m.setMatrixAt(k, O.matrix);
    shirt(color, k, h);
    meshes[0].setColorAt(k, color);
    meshes[1].setColorAt(k, pick(PANTS, h, 10));
    meshes[2].setColorAt(k, pick(SKIN, h, 9));
    /* sebagian berkerudung atau bertopi */
    const cap = rnd(h, 8);
    if (cap < 0.2) shirt(color, k, h + 31);
    else pick(HAIR, h, 12);
    meshes[3].setColorAt(k, color);
  }
  return meshes;
};

/* Penonton dekat: model manusia, dibuat saat pertama kali dibutuhkan. */
const real = new WeakMap<CrowdMesh, T.Group>();
const buildReal = ([shirts]: CrowdMesh[]) => {
  const group = new T.Group(), m = new T.Matrix4(), color = new T.Color(), total = shirts.instanceMatrix.count;
  HEADS.forEach((h, n) => {
    const picks = Array.from({ length: total }, (_, k) => k).filter((k) => Math.floor(rnd(k, 131) * HEADS.length) === n);
    const body = new T.InstancedMesh(seatedGeometry("soccerLow"), seatedMaterial("soccer", sway), picks.length);
    const head = new T.InstancedMesh(seatedGeometry(`head${h}Low`), seatedMaterial(`head${h}`, sway), picks.length);
    picks.forEach((k, i) => {
      shirts.getMatrixAt(k, m);
      body.setMatrixAt(i, m);
      head.setMatrixAt(i, m);
      shirts.getColorAt(k, color);
      body.setColorAt(i, color);
    });
    body.receiveShadow = head.receiveShadow = true;
    group.add(body, head);
  });
  shirts.parent!.add(group);
  return group;
};

const NEAR = 13, TINY = 75;
/** Pilih bentuk halus untuk tribun yang dekat kamera. */
export const crowdDetail = (stands: Iterable<{ crowd: CrowdMesh[] }>, eye: T.Vector3) => {
  const center = new T.Vector3();
  for (const { crowd: meshes } of stands) {
    const [first] = meshes;
    if (!first.instanceMatrix.count) continue;
    if (!first.boundingSphere) for (const m of meshes) m.computeBoundingSphere();
    const { boundingSphere: sphere } = first;
    const away = first.localToWorld(center.copy(sphere!.center)).distanceTo(eye) - sphere!.radius;
    const set = detail![away < NEAR ? "near" : away < TINY ? "far" : "tiny"];
    const model = away < NEAR && innerWidth > 760 && humansReady();
    if (model && first.visible && !real.has(first)) real.set(first, buildReal(meshes));
    const group = real.get(first);
    if (group) {
      group.visible = model && first.visible;
      for (const o of group.children) ((o as T.Mesh).material as T.MeshStandardMaterial).color.copy(first.material.color);
    }
    const count = model && group ? 0 : first.instanceMatrix.count;
    meshes.forEach((m, i) => {
      m.geometry = set[i];
      m.count = count;
    });
  }
};
