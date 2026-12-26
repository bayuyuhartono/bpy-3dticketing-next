/* Anatomi sederhana: sendi dihitung dari sudut, lalu tiap ruas jadi satu matriks.
   Dipakai orang di lapangan (instanced per ruas) dan penonton (digabung jadi satu geometri). */
import * as T from "three";
import { V3 } from "@/lib/engine/kit";

export type Pose = "stand" | "sit" | "kneel" | "play" | "cheer";
export type Shape = "limb" | "torso" | "ball";
export type Role = "shirt" | "sleeve" | "forearm" | "shorts" | "thigh" | "sock" | "shoe" | "skin" | "hair";
export type Segment = { shape: Shape; role: Role; matrix: T.Matrix4 };

const UP = V3(0, 1, 0), SIDE = V3(1, 0, 0);

/** Sudut sendi (radian). `phase` dan `stride` (0..1) hanya berpengaruh saat berdiri: 0 = diam, 1 = lari.
    "play" = berdiri memegang alat musik atau mik; `phase` menggoyang lengannya. "cheer" = kedua tangan diangkat. */
export const joints = (pose: Pose, phase = 0, stride = 0) => {
  const run = pose === "stand" ? stride : 0, play = pose === "play", cheer = pose === "cheer";
  const side = (k: number) => {
    const s = Math.sin(phase) * k, c = Math.cos(phase) * k;
    return {
      thigh: pose === "sit" ? 1.48 : pose === "kneel" ? (k > 0 ? 1.45 : 0.05) : 0.04 * k + run * (0.18 + s * 0.78),
      knee: pose === "sit" ? 1.42 : pose === "kneel" ? 1.5 : 0.06 + run * (0.45 + Math.max(0, c) * 1.15),
      arm: pose === "sit" ? 0.35 : pose === "kneel" ? 0.95 : cheer ? 2.6 + k * 0.16 : play ? 0.32 + s * 0.1 : 0.06 - s * run * 0.8,
      elbow: pose === "sit" ? 1.05 : pose === "kneel" ? 1.35 : cheer ? 0.35 : play ? 1.3 - s * 0.16 : 0.22 + run * run * 1.3,
    };
  };
  return {
    run,
    hip: pose !== "sit" && pose !== "kneel" ? 0.93 - run * 0.05 + Math.abs(Math.cos(phase)) * 0.05 * run : 0.52,
    lean: play || cheer ? 0.03 : pose === "stand" ? run * 0.2 : pose === "sit" ? 0.06 : 0.22,
    side,
  };
};

export const figure = (pose: Pose, phase = 0, stride = 0): Segment[] => {
  const out: Segment[] = [];
  const { run, hip, lean, side } = joints(pose, phase, stride);
  const upper = (x: number, y: number, z: number) => V3(x, y, z).applyAxisAngle(SIDE, lean).add(V3(0, hip, 0));
  const limb = (role: Role, a: T.Vector3, b: T.Vector3, r: number, shape: Shape = "limb") => {
    const d = b.clone().sub(a), l = d.length();
    out.push({ shape, role, matrix: new T.Matrix4().compose(a.clone().lerp(b, 0.5), new T.Quaternion().setFromUnitVectors(UP, d.divideScalar(l)), V3(r * 2, l + r * 0.7, r * 2)) });
  };
  const ball = (role: Role, at: T.Vector3, x: number, y: number, z: number, tilt = 0) =>
    out.push({ shape: "ball", role, matrix: new T.Matrix4().compose(at, new T.Quaternion().setFromAxisAngle(SIDE, tilt), V3(x, y, z)) });
  const swing = (from: T.Vector3, length: number, angle: number, out = 0) =>
    from.clone().add(V3(out, -Math.cos(angle) * length, Math.sin(angle) * length));

  for (const k of [-1, 1]) {
    const { thigh, knee, arm, elbow } = side(k);
    const h = V3(k * 0.095, hip, 0), n = swing(h, 0.43, thigh), a = swing(n, 0.42, thigh - knee);
    limb("shorts", h, h.clone().lerp(n, 0.62), 0.092);
    limb("thigh", h.clone().lerp(n, 0.5), n, 0.064);
    limb("sock", n, a, 0.052);
    ball("shoe", a.clone().add(V3(0, -0.02, 0.055)), 0.05, 0.042, 0.135, Math.max(0, knee - thigh) * 0.5 * run);

    const sh = upper(k * 0.19, 0.47, 0), e = swing(sh, 0.27, arm, k * 0.06), w = swing(e, 0.25, arm + elbow, -k * 0.03);
    limb("sleeve", sh, e, 0.054);
    limb("forearm", e, w, 0.039);
    ball("skin", w, 0.042, 0.055, 0.042);
  }
  ball("shorts", V3(0, hip + 0.02, 0), 0.165, 0.115, 0.118);
  const waist = upper(0, 0.02, 0), neck = upper(0, 0.54, 0);
  out.push({
    shape: "torso", role: "shirt",
    matrix: new T.Matrix4().compose(waist.clone().lerp(neck, 0.5), new T.Quaternion().setFromAxisAngle(SIDE, lean), V3(0.43, 0.54, 0.25)),
  });
  limb("skin", upper(0, 0.5, 0), upper(0, 0.62, 0.01), 0.048);
  ball("skin", upper(0, 0.7, 0.02), 0.088, 0.118, 0.102);
  ball("hair", upper(0, 0.735, -0.008), 0.095, 0.1, 0.106);
  return out;
};

/** Bentuk dasar 1x1x1; `n` = jumlah sisi keliling. */
export const shapes = (n: number): Record<Shape, T.BufferGeometry> => {
  const lathe = (points: [number, number][]) => new T.LatheGeometry(points.map(([r, y]) => new T.Vector2(r, y)), n);
  const tiny = n < 4; // hanya titik warna di kejauhan
  return {
    limb: n < 6 ? lathe([[0.46, -0.5], [0.5, 0.5]]) : lathe([[0, -0.5], [0.3, -0.47], [0.43, -0.38], [0.5, 0.2], [0.46, 0.38], [0.3, 0.47], [0, 0.5]]),
    torso: n < 6
      ? lathe([[0.38, -0.5], [0.5, 0.3], [0, 0.5]])
      : lathe([[0, -0.5], [0.36, -0.49], [0.38, -0.3], [0.41, -0.1], [0.48, 0.18], [0.5, 0.3], [0.44, 0.4], [0.24, 0.47], [0, 0.5]]),
    ball: tiny ? new T.OctahedronGeometry(1) : n < 6 ? new T.IcosahedronGeometry(1, 0) : new T.SphereGeometry(1, n, Math.round(n * 0.75)),
  };
};
