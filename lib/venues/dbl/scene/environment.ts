/* Langit, tanah, gedung kaca di belakang, pohon, rumah, mobil */
import * as T from "three";
import { rnd } from "@/lib/booking/random";
import { canopy, leafMaterial } from "../../nature";
import { skyTexture } from "../../sky";
import { V3, add, beams, box, canvasTexture, mat, put, quads, type Beam, type Palette, type Point } from "./kit";

export function buildEnvironment(scene: T.Scene, ringM: T.Material, { black, steel }: Palette) {
  const skies = {
    day: skyTexture({ top: "#3a82c6", middle: "#8dbde0", horizon: "#dbe6ec", ground: "#8f9484" }, "clouds"),
    night: skyTexture({ top: "#050818", middle: "#0d1534", horizon: "#232a4c", ground: "#10121c" }, "stars"),
  };
  const sky = new T.Mesh(new T.SphereGeometry(700, 32, 24), new T.MeshBasicMaterial({ map: skies.day, side: T.BackSide, fog: false }));
  scene.add(sky);

  const ground = canvasTexture(2048, 2048, (x, W) => {
    const m = W / 400;
    x.scale(m, m);
    x.translate(200, 200);
    x.fillStyle = "#7d8f63"; x.fillRect(-200, -200, 400, 400);
    x.fillStyle = "#b5b2ab"; x.fillRect(-62, -46, 142, 96);
    x.fillStyle = "#6b6e72"; x.fillRect(84, -200, 20, 400); x.fillRect(-60, 40, 150, 9);
    x.fillStyle = "#e8e8e4";
    for (let z = -200; z < 200; z += 8) x.fillRect(93.7, z, 0.5, 4);
    x.fillStyle = "#75777a"; x.fillRect(50, -36, 30, 72);
    x.fillStyle = "#d9d9d5";
    for (let k = 0; k <= 15; k++) x.fillRect(50 + k * 2, -36, 0.25, 72);
    for (let k = 0; k <= 36; k++) x.fillRect(50, -36 + k * 2, 30, 0.25);
    x.fillStyle = "#577a3c"; x.fillRect(80, -60, 4, 110); x.fillRect(-60, 50, 140, 5);
  });
  const groundM = mat(0xffffff, { map: ground });
  put(new T.PlaneGeometry(400, 400).rotateX(-Math.PI / 2), groundM, scene, 0, -0.25, 0, false);
  put(new T.RingGeometry(195, 700, 40).rotateX(-Math.PI / 2), mat(0x7d8f63), scene, 0, -0.6, 0, false);

  /* gedung kaca di belakang */
  const curtain = (a: string, b: string, n: number, m: number) =>
    canvasTexture(256, 512, (x, W, H) => {
      x.fillStyle = a;
      x.fillRect(0, 0, W, H);
      for (let r = 0; r < m; r++)
        for (let c = 0; c < n; c++) {
          x.fillStyle = b;
          x.globalAlpha = rnd(r, c) * 0.35;
          x.fillRect((c * W) / n, (r * H) / m, W / n, H / m);
        }
      x.globalAlpha = 0.5;
      x.fillStyle = "#dcecf7";
      for (let r = 0; r < m; r++) x.fillRect(0, (r * H) / m, W, 1.5);
      x.globalAlpha = 0.25;
      for (let c = 0; c < n; c++) x.fillRect((c * W) / n, 0, 1.5, H);
    });
  const towerM = mat(0xffffff, { map: curtain("#5f93b8", "#b9dcf0", 10, 34), emissive: 0x0a1420, roughness: 0.12, metalness: 0.55 });
  const lowM = mat(0xffffff, { map: curtain("#1f62b0", "#5aa3e6", 14, 8), emissive: 0x061226, roughness: 0.15, metalness: 0.45 });
  const bottom: Point[] = [[-16, 0, 14], [16, 0, 14], [16, 0, -14], [-16, 0, -14]];
  const top: [Point, Point, Point, Point] = [[-13, 86, 12], [14, 80, 9], [12, 80, -12], [-15, 88, -10]];
  const tower = quads();
  for (let k = 0; k < 4; k++) tower.q(bottom[k], bottom[(k + 1) % 4], top[(k + 1) % 4], top[k]);
  tower.q(...top);
  add(tower.geo(), towerM, scene).position.set(-92, 0, -34);
  put(new T.ConeGeometry(1.2, 12, 8), steel, scene, -105, 92, -42);
  box(lowM, scene, -64, 9, -30, 34, 18, 58);
  box(lowM, scene, -8, 8, -62, 78, 16, 36);
  box(mat(0x23407e), scene, 31.2, 9, -62, 0.3, 8, 22);
  box(ringM, scene, 42, 5.6, -58, 24, 1, 22);
  for (const x of [33, 42, 52]) for (const z of [-50, -66]) box(ringM, scene, x, 2.6, z, 0.8, 5.4, 0.8);

  /* pohon palem */
  const trunks: Beam[] = [], leaves = quads();
  for (let k = 0; k < 14; k++) {
    const x = -44 + k * 9, z = 46 + rnd(k, 1) * 3, h = 8 + rnd(k, 2) * 3;
    trunks.push([V3(x, -0.2, z), V3(x + 0.4, h, z), 0.38]);
    for (let j = 0; j < 9; j++) {
      const a = j * 0.698 + k, c = Math.cos(a), s = Math.sin(a), w = 0.55;
      const p = (r: number, y: number, o: number): Point => [x + 0.4 + c * r - s * o, h + y, z + s * r + c * o];
      leaves.q(p(0, 0, -0.15), p(1.8, 1, -w), p(1.8, 1, w), p(0, 0, 0.15));
      leaves.q(p(1.8, 1, -w), p(3.8, -0.6, -0.1), p(3.8, -0.6, 0.1), p(1.8, 1, w));
    }
  }
  beams(trunks, mat(0x8d8068), scene, true);
  add(leaves.geo(), mat(0x4d7a35), scene);

  /* semak, rumah, mobil */
  const O = new T.Object3D(), color = new T.Color();
  const bushes = new T.InstancedMesh(canopy(5, 1), leafMaterial(), 330);
  for (let k = 0; k < 330; k++) {
    let x, z, r;
    if (k < 60) {
      x = 82 + rnd(k, 1) * 1.5;
      z = -58 + k * 1.8;
      r = 1 + rnd(k, 3) * 0.6;
    } else {
      const a = rnd(k, 4) * 6.28, R = 115 + rnd(k, 5) * 75;
      x = Math.cos(a) * R;
      z = Math.sin(a) * R;
      if ((x > 80 && x < 108) || (x < -40 && z < 0 && z > -80)) { x = -140; z = k; }
      r = 2.4 + rnd(k, 6) * 3;
    }
    O.position.set(x, r * 0.6, z);
    O.scale.set(r * 1.1, r * 0.95, r * 1.1);
    O.rotation.y = rnd(k, 13) * 6.28;
    O.updateMatrix();
    bushes.setMatrixAt(k, O.matrix);
    bushes.setColorAt(k, color.setHSL(0.28 + rnd(k, 7) * 0.05, 0.36, 0.2 + rnd(k, 8) * 0.1));
  }
  O.rotation.y = 0;
  bushes.castShadow = true;
  scene.add(bushes);
  const houses = new T.InstancedMesh(new T.ConeGeometry(1, 1, 4).rotateY(Math.PI / 4), mat(0xa9573c), 130);
  for (let k = 0; k < 130; k++) {
    const a = rnd(k, 9) * 6.28, R = 120 + rnd(k, 10) * 70;
    let x = Math.cos(a) * R;
    const z = Math.sin(a) * R;
    if (x > 76 && x < 112) x = 125;
    O.position.set(x, 4, z);
    O.scale.set(7 + rnd(k, 11) * 4, 4, 7 + rnd(k, 12) * 4);
    O.updateMatrix();
    houses.setMatrixAt(k, O.matrix);
  }
  scene.add(houses);
  const cars = [[24, 44, 0xf2f2f2, 0], [34, 44.5, 0x9a2a2a, 0], [-8, 44, 0x3b4048, 0], [91, -20, 0xdadde0, 1], [98, 16, 0x24408c, 1], [91, 38, 0xf2f2f2, 1]];
  for (const [x, z, c, r] of cars) {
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

  return { sky, skies, groundM, towerM, lowM };
}
