/* Suasana luar venue: parkiran motor, umbul-umbul, dan gerobak pedagang. */
import * as T from "three";
import { rnd } from "@/lib/booking/random";
import { V3, add, beams, box, mat, put, quads, type Beam, type Point } from "@/lib/engine/kit";

export type Spot = [x: number, z: number, ry: number];

const instances = (scene: T.Scene, geometry: T.BufferGeometry, material: T.Material, spots: Spot[], color?: (i: number) => string) => {
  const im = new T.InstancedMesh(geometry, material, spots.length);
  const o = new T.Object3D(), c = new T.Color();
  spots.forEach(([x, z, ry], i) => {
    o.position.set(x, 0, z);
    o.rotation.y = ry;
    o.updateMatrix();
    im.setMatrixAt(i, o.matrix);
    if (color) im.setColorAt(i, c.set(color(i)));
  });
  im.receiveShadow = true;
  scene.add(im);
  return im;
};

export const motorbikes = (scene: T.Scene, spots: Spot[]) => {
  const paints = ["#c8262c", "#1b1d22", "#1f4fa8", "#e8e8e6", "#1b1d22"];
  instances(scene, new T.BoxGeometry(0.34, 0.42, 1.15).translate(0, 0.62, 0), mat(0xffffff), spots, (i) => paints[Math.floor(rnd(i, 61) * 5)]);
  const dark = mat(0x17181c);
  for (const z of [-0.68, 0.68]) instances(scene, new T.CylinderGeometry(0.3, 0.3, 0.14, 10).rotateZ(Math.PI / 2).translate(0, 0.3, z), dark, spots);
  instances(scene, new T.BoxGeometry(0.28, 0.12, 0.7).translate(0, 0.88, -0.18), dark, spots);
  instances(scene, new T.BoxGeometry(0.66, 0.07, 0.07).translate(0, 1.08, 0.52), dark, spots);
};

export const flags = (scene: T.Scene, spots: Spot[], colors: string[], height = 6) => {
  instances(scene, new T.BoxGeometry(0.1, height, 0.1).translate(0, height / 2, 0), mat(0xd5dade), spots);
  instances(scene, new T.BoxGeometry(0.05, height * 0.55, 1).translate(0, height * 0.68, 0.55), mat(0xffffff), spots, (i) => colors[i % colors.length]);
};

export const carts = (scene: T.Scene, spots: Spot[]) => {
  const roofs = ["#c8262c", "#1f4fa8", "#f0b323", "#0c8a57"];
  instances(scene, new T.BoxGeometry(1.8, 0.8, 1.1).translate(0, 0.8, 0), mat(0x8a5a32), spots);
  instances(scene, new T.ConeGeometry(1.6, 0.7, 4).rotateY(Math.PI / 4).translate(0, 2.55, 0), mat(0xffffff), spots, (i) => roofs[i % 4]);
  const poles: Beam[] = [];
  for (const [x, z] of spots) poles.push([V3(x, 1.2, z), V3(x, 2.3, z), 0.08]);
  beams(poles, mat(0x55595f), scene);
  for (const dx of [-0.7, 0.7]) instances(scene, new T.CylinderGeometry(0.36, 0.36, 0.1, 10).rotateX(Math.PI / 2).translate(dx, 0.36, 0.6), mat(0x17181c), spots);
};

export const palms = (scene: T.Object3D, spots: (readonly [x: number, z: number, height: number])[]) => {
  const trunks: Beam[] = [], leaves = quads();
  spots.forEach(([x, z, h], k) => {
    trunks.push([V3(x, -0.2, z), V3(x + 0.4, h, z), 0.38]);
    for (let j = 0; j < 9; j++) {
      const a = j * 0.698 + k, c = Math.cos(a), s = Math.sin(a), w = 0.55;
      const p = (r: number, y: number, o: number): Point => [x + 0.4 + c * r - s * o, h + y, z + s * r + c * o];
      leaves.q(p(0, 0, -0.15), p(1.8, 1, -w), p(1.8, 1, w), p(0, 0, 0.15));
      leaves.q(p(1.8, 1, -w), p(3.8, -0.6, -0.1), p(3.8, -0.6, 0.1), p(1.8, 1, w));
    }
  });
  beams(trunks, mat(0x8d8068), scene, true);
  add(leaves.geo(), mat(0x4d7a35), scene);
};

/** `turn` = kelipatan 90 derajat */
export const cars = (scene: T.Object3D, list: (readonly [x: number, z: number, color: number, turn: number])[]) => {
  const black = mat(0x22242c);
  for (const [x, z, c, r] of list) {
    const G = new T.Group();
    G.position.set(x, 0, z);
    G.rotation.y = (r * Math.PI) / 2;
    scene.add(G);
    const paint = mat(c, { roughness: 0.25, metalness: 0.2 });
    box(paint, G, 0, 0.65, 0, 4.3, 0.7, 1.8);
    box(black, G, -0.2, 1.25, 0, 2.4, 0.6, 1.6);
    for (const a of [-1.35, 1.35])
      for (const b of [-0.85, 0.85]) put(new T.CylinderGeometry(0.33, 0.33, 0.2, 12).rotateX(Math.PI / 2), black, G, a, 0.2, b);
  }
};
