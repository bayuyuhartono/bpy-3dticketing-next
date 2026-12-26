/* Penonton di tempat yang sudah terjual, duduk atau berdiri. Yang dekat kamera memakai bentuk halus, sisanya ringkas. */
import * as T from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { rnd } from "@/lib/booking/random";
import { mat } from "@/lib/engine/kit";
import { figure, shapes, type Pose, type Role } from "./figure";
import { HEADS, humansReady, bakedGeometry, crowdMaterial } from "./human";

export type CrowdMesh = T.InstancedMesh<T.BufferGeometry, T.MeshStandardMaterial>;

export const crowdTime = { value: 0 };

const LAYERS: Role[][] = [["shirt", "sleeve"], ["shorts", "thigh", "sock", "shoe"], ["skin", "forearm"], ["hair"]];
const PANTS = ["#23262f", "#2c3a55", "#4a4238", "#191a1e", "#6b6a66"], SKIN = ["#c98f66", "#a9714b", "#8a5a3b", "#b57c54"], HAIR = ["#17120f", "#241a13", "#0e0c0b"];

const layers = (pose: Pose, sides: number, skip: Role[]) => {
  const base = shapes(sides), all = figure(pose);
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
type Detail = Record<"near" | "far" | "tiny", T.BufferGeometry[]>;
const details = new Map<Pose, Detail>();
const detailOf = (pose: Pose) => {
  let d = details.get(pose);
  if (!d)
    details.set(pose, (d = {
      near: layers(pose, 8, []),
      far: layers(pose, 4, ["shorts", "sock", "shoe", ...(pose === "sit" ? ["forearm" as const] : [])]),
      tiny: layers(pose, 3, ["sleeve", "shorts", "sock", "shoe", "forearm"]),
    }));
  return d;
};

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
export const crowd = (count: number, seed: number, at: (o: T.Object3D, k: number) => void, shirt: (color: T.Color, k: number, h: number) => void, pose: Pose = "sit"): CrowdMesh[] => {
  const meshes = detailOf(pose).far.map((g) => {
    const m = mat(0xffffff, { roughness: 0.9 });
    m.onBeforeCompile = sway;
    return new T.InstancedMesh(g, m, count) as CrowdMesh;
  });
  meshes[0].userData.pose = pose;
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
const headOf = (k: number) => Math.floor(rnd(k, 131) * HEADS.length);
const buildReal = ([shirts]: CrowdMesh[]) => {
  const group = new T.Group(), m = new T.Matrix4(), color = new T.Color(), total = shirts.instanceMatrix.count, pose = shirts.userData.pose as Pose;
  HEADS.forEach((h, n) => {
    const picks = Array.from({ length: total }, (_, k) => k).filter((k) => headOf(k) === n);
    const body = new T.InstancedMesh(bakedGeometry("soccerLow", pose), crowdMaterial("soccer", sway), picks.length);
    const head = new T.InstancedMesh(bakedGeometry(`head${h}Low`, pose), crowdMaterial(`head${h}`, sway), picks.length);
    picks.forEach((k, i) => {
      shirts.getMatrixAt(k, m);
      body.setMatrixAt(i, m);
      head.setMatrixAt(i, m);
      shirts.getColorAt(k, color);
      body.setColorAt(i, color);
    });
    body.receiveShadow = head.receiveShadow = true;
    /* seluruh kelompok, supaya tetap benar saat isinya dipilih ulang */
    body.boundingSphere = head.boundingSphere = shirts.boundingSphere;
    group.add(body, head);
  });
  shirts.parent!.add(group);
  return group;
};

/* Kerumunan festival terlalu padat untuk model manusia semua: hanya orang dalam jarak REACH yang memakainya. */
const REACH = 9;
type Source = { matrix: Float32Array; colors: Float32Array[]; eye: T.Vector3 | null };
const sources = new WeakMap<CrowdMesh, Source>();
const split = (meshes: CrowdMesh[], group: T.Group, eye: T.Vector3 | null) => {
  const [first] = meshes;
  let src = sources.get(first);
  if (!src)
    sources.set(first, (src = { matrix: first.instanceMatrix.array.slice() as Float32Array, colors: meshes.map((m) => m.instanceColor!.array.slice() as Float32Array), eye: null }));
  if (eye && src.eye && eye.distanceTo(src.eye) < 0.4) return;
  src.eye = eye?.clone() ?? null;
  const { matrix, colors } = src, at = new T.Vector3(), local = eye && first.worldToLocal(eye.clone());
  const copy = (m: T.InstancedMesh, i: number, k: number, color?: Float32Array) => {
    (m.instanceMatrix.array as Float32Array).set(matrix.subarray(k * 16, k * 16 + 16), i * 16);
    if (color) (m.instanceColor!.array as Float32Array).set(color.subarray(k * 3, k * 3 + 3), i * 3);
  };
  const people = group.children as T.InstancedMesh[], used = HEADS.map(() => 0);
  let rest = 0;
  for (let k = 0; k < matrix.length / 16; k++) {
    if (local && at.fromArray(matrix, k * 16 + 12).distanceTo(local) < REACH) {
      const n = headOf(k), i = used[n]++;
      copy(people[n * 2], i, k, colors[0]);
      copy(people[n * 2 + 1], i, k);
    } else {
      meshes.forEach((m, l) => copy(m, rest, k, colors[l]));
      rest++;
    }
  }
  people.forEach((m, i) => (m.count = used[i >> 1]));
  for (const m of meshes) m.count = rest;
  for (const m of [...meshes, ...people]) {
    m.instanceMatrix.needsUpdate = true;
    if (m.instanceColor) m.instanceColor.needsUpdate = true;
  }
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
    const set = detailOf(first.userData.pose as Pose)[away < NEAR ? "near" : away < TINY ? "far" : "tiny"];
    const model = away < NEAR && innerWidth > 760 && humansReady();
    if (model && first.visible && !real.has(first)) real.set(first, buildReal(meshes));
    const group = real.get(first);
    if (group) {
      group.visible = model && first.visible;
      for (const o of group.children) ((o as T.Mesh).material as T.MeshStandardMaterial).color.copy(first.material.color);
    }
    meshes.forEach((m, i) => (m.geometry = set[i]));
    if (first.userData.pose !== "sit") {
      if (group && (model || sources.get(first)?.eye)) split(meshes, group, model ? eye : null);
      continue;
    }
    const count = model && group ? 0 : first.instanceMatrix.count;
    for (const m of meshes) m.count = count;
  }
};
