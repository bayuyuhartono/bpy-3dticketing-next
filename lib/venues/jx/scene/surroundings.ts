/* Sekitar gedung: jalan raya, taman tengah, parkiran, kampung di belakang, dan antrean penonton. */
import * as T from "three";
import { rnd } from "@/lib/booking/random";
import { canvasTexture, mat, put } from "@/lib/engine/kit";
import { canopy, leafMaterial } from "../../nature";
import { createPeople } from "../../people";
import { skyTexture } from "../../sky";
import { carts, cars, flags, motorbikes, palms, type Spot } from "../../street";

const SIZE = 480;

export function buildSurroundings(scene: T.Scene) {
  const skies = {
    day: skyTexture({ top: "#4a86bd", middle: "#97bcd6", horizon: "#d9e2e6", ground: "#8f9484" }, "clouds"),
    night: skyTexture({ top: "#05070f", middle: "#101528", horizon: "#2b2a3c", ground: "#10121a" }, "stars"),
  };
  const sky = new T.Mesh(new T.SphereGeometry(800, 32, 24), new T.MeshBasicMaterial({ map: skies.day, side: T.BackSide, fog: false }));
  scene.add(sky);

  const groundM = mat(0xffffff, {
    map: canvasTexture(2048, 2048, (x, W) => {
      x.scale(W / SIZE, W / SIZE);
      x.translate(SIZE / 2, SIZE / 2);
      const fill = (color: string, a: number, b: number, w: number, h: number) => { x.fillStyle = color; x.fillRect(a, b, w, h); };
      fill("#7b8a5f", -240, -240, 480, 480);
      for (let k = 0; k < 900; k++) fill(rnd(k, 1) > 0.5 ? "#6f7f55" : "#8b8c72", -240 + rnd(k, 2) * 480, -240 + rnd(k, 3) * 480, 6, 5);
      fill("#8a8d8f", -98, -42, 196, 92);
      fill("#a7a49c", -92, 25, 184, 22);
      /* dua jalur jalan dengan taman di tengah */
      fill("#5d6064", -240, 54, 480, 15);
      fill("#5d6064", -240, 84, 480, 15);
      fill("#c9c6ba", -240, 51, 480, 3);
      fill("#5b7d3f", -240, 70, 480, 13);
      for (let k = -240; k < 240; k += 8) { fill("#e6e6e0", k, 61.2, 4, 0.4); fill("#e6e6e0", k, 91.2, 4, 0.4); }
      x.fillStyle = "#e8e8e2";
      for (let k = 0; k < 24; k++) for (const s of [-1, 1]) x.fillRect(s * (36 + k * 2.6), 41, 0.22, 5.6);
    }),
  });
  put(new T.PlaneGeometry(SIZE, SIZE).rotateX(-Math.PI / 2), groundM, scene, 0, -0.05, 0, false);
  put(new T.RingGeometry(235, 800, 40).rotateX(-Math.PI / 2), mat(0x7b8a5f), scene, 0, -0.5, 0, false);

  const O = new T.Object3D(), color = new T.Color();
  /* kampung: atap genteng rapat di belakang dan seberang jalan */
  const spots: [number, number][] = [];
  for (let gx = -230; gx <= 230; gx += 11)
    for (let gz = -230; gz <= 230; gz += 11) {
      const h = gx * 7 + gz, x = gx + (rnd(h, 20) - 0.5) * 5, z = gz + (rnd(h, 21) - 0.5) * 5;
      if ((z > -52 && z < 108 && Math.abs(x) < 106) || (z > 44 && z < 108) || Math.hypot(x, z) > 235) continue;
      if (rnd(h, 22) < 0.72) spots.push([x, z]);
    }
  const houses = new T.InstancedMesh(new T.ConeGeometry(0.74, 1, 4).rotateY(Math.PI / 4), mat(0xffffff), spots.length);
  const walls = new T.InstancedMesh(new T.BoxGeometry(1, 1, 1), mat(0xffffff), spots.length);
  const TILE = ["#a55a3c", "#b86a48", "#8f4c34", "#9a8878", "#7d8288"], WALL = ["#ded8cb", "#cfd6d4", "#e6dcc2", "#c9bfae"];
  spots.forEach(([x, z], k) => {
    const w = 7 + rnd(k, 23) * 3, d = 7 + rnd(k, 24) * 3, h = 3 + rnd(k, 25) * 2.5;
    O.position.set(x, h / 2 - 0.1, z); O.scale.set(w * 0.9, h, d * 0.9); O.updateMatrix(); walls.setMatrixAt(k, O.matrix);
    walls.setColorAt(k, color.set(WALL[Math.floor(rnd(k, 26) * 4)]));
    O.position.set(x, h + 1.1, z); O.scale.set(w, 2.4, d); O.updateMatrix(); houses.setMatrixAt(k, O.matrix);
    houses.setColorAt(k, color.set(TILE[Math.floor(rnd(k, 27) * 5)]));
  });
  scene.add(houses, walls);

  /* pohon: rimbun di belakang kiri, berjajar di taman tengah jalan */
  const trees: [number, number, number][] = [];
  for (let k = 0; k < 70; k++) trees.push([-100 + rnd(k, 30) * 200, -48 - rnd(k, 31) * 18, 3 + rnd(k, 32) * 2.6]);
  for (let k = 0; k < 44; k++) trees.push([-232 + k * 10.8, 74 + rnd(k, 33) * 5, 2.6 + rnd(k, 34) * 1.6]);
  for (let k = 0; k < 150; k++) {
    const a = rnd(k, 35) * 6.28, r = 125 + rnd(k, 36) * 105, x = Math.cos(a) * r, z = Math.sin(a) * r;
    if (z < 44 || z > 108) trees.push([x, z, 2.6 + rnd(k, 37) * 2.6]);
  }
  const leaves = new T.InstancedMesh(canopy(5, 1), leafMaterial(), trees.length);
  trees.forEach(([x, z, r], k) => {
    O.position.set(x, r * 1.1, z); O.scale.set(r * 1.05, r, r * 1.05); O.rotation.y = k; O.updateMatrix();
    leaves.setMatrixAt(k, O.matrix);
    leaves.setColorAt(k, color.setHSL(0.27 + rnd(k, 38) * 0.06, 0.38, 0.2 + rnd(k, 39) * 0.1));
  });
  O.rotation.y = 0;
  leaves.castShadow = true;
  scene.add(leaves);
  palms(scene, [-88, -78, -66, -46, 46, 60, 74, 88].map((x, k) => [x, 49, 6 + rnd(k, 40) * 2]));

  /* mobil, motor, umbul-umbul, pedagang */
  const paints = [0xf2f2f2, 0x24262b, 0x9aa0a6, 0x7c2531, 0xdadde0, 0x24408c];
  const parked = [-1, 1].flatMap((s) => Array.from({ length: 13 }, (_, k) => [s * (37.4 + k * 3.9), 36, paints[Math.floor(rnd(k, 41 + s) * 6)], 1] as const).filter((_, k) => rnd(k, 43 + s) < 0.8));
  cars(scene, [...parked, [-60, 58, 0xf2f2f2, 0], [-18, 65, 0x24262b, 0], [30, 58, 0x9a2a2a, 0], [84, 64, 0xdadde0, 0], [-90, 88, 0x3b4048, 0], [12, 95, 0xf2f2f2, 0]]);
  const bikes: Spot[] = [];
  for (const s of [-1, 1]) for (let row = 0; row < 2; row++) for (let k = 0; k < 40; k++) if (rnd(row * 50 + k, 45 + s) < 0.75) bikes.push([s * (38 + k * 1.2), 43 + row * 2.4, 0]);
  motorbikes(scene, bikes);
  const banners: Spot[] = [];
  for (let k = 0; k < 24; k++) if (Math.abs(k - 11.5) > 3) banners.push([-86 + k * 7.5, 50, Math.PI / 2]);
  flags(scene, banners, ["#e8782a", "#e8782a", "#b9d12c", "#1b1c20"], 5);
  carts(scene, [[-24, 47.5, 0], [-18, 47.5, 0], [18, 47.5, 0], [24, 47.5, 0]]);

  const { person, build } = createPeople(1.06, true); // jauh dari kamera, cukup bentuk sederhana
  const shirts = ["#15161a", "#2b2d36", "#e9e9e6", "#7c2531", "#23375c", "#b9a383"];
  for (const [lane, x] of [-7.5, -2.5, 2.5, 7.5].entries())
    for (let k = 0; k < 11; k++) {
      const h = lane * 60 + k, shirt = shirts[Math.floor(rnd(h, 46) * 6)];
      person(x + (rnd(h, 47) - 0.5) * 0.7, 43 + k * 0.85, Math.PI, { shirt, shorts: "#23252c", socks: "#23252c", long: true });
    }
  build(scene);

  return { sky, skies, groundM };
}
