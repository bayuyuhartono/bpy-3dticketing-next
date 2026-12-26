/* Langit, tambak, jalan, lapangan, dan lintasan */
import { drawLogo } from "../../logo";
import type { Board } from "../../match";
import * as T from "three";
import { buildPitchSide } from "./pitch-side";
import { rnd } from "@/lib/booking/random";
import { canopy, grass, leafMaterial } from "../../nature";
import { skyTexture } from "../../sky";
import { V3, add, beams, canvasTexture, mat, type Beam } from "@/lib/engine/kit";

export function buildScenery(scene: T.Scene, font: string) {
  const skies = {
    day: skyTexture({ top: "#2f74b5", middle: "#79aed6", horizon: "#c3d3d8", ground: "#8b8a72" }, "clouds"),
    night: skyTexture({ top: "#040a16", middle: "#0a1828", horizon: "#16283a", ground: "#0c1218" }, "stars"),
  };
  const sky = new T.Mesh(new T.SphereGeometry(1700, 24, 24), new T.MeshBasicMaterial({ map: skies.day, side: T.BackSide, fog: false }));
  scene.add(sky);

  const ground = canvasTexture(2048, 2048, (x, W) => {
    x.fillStyle = "#8c8a78";
    x.fillRect(0, 0, W, W);
    const cs = ["#7d9499", "#8da3a5", "#728a92", "#98a9a5", "#838d80", "#6f8b74", "#9b9a86", "#87a08a"];
    let n = 0;
    for (let gx = 0; gx < W; gx += 110) {
      let y = 0;
      while (y < W) {
        const h = 22 + rnd(n, 3) * 46;
        x.fillStyle = cs[Math.floor(rnd(n, 1) * 8)];
        x.fillRect(gx + 3, y + 2, 104 - (rnd(n, 5) < 0.3 ? 54 : 0), h - 3);
        n++;
        y += h;
      }
    }
    x.save();
    x.translate(W / 2, W / 2);
    const m = W / 1500;
    x.scale(m, m);
    x.fillStyle = "#9a978a";
    x.beginPath(); x.ellipse(0, 0, 150, 190, 0, 0, 7); x.fill();
    x.strokeStyle = "#5e6468"; x.lineWidth = 11;
    x.beginPath(); x.ellipse(0, 0, 142, 182, 0, 0, 7); x.stroke();
    x.beginPath(); x.moveTo(-142, 20); x.lineTo(-300, 60); x.lineTo(-420, -750); x.moveTo(20, 182); x.lineTo(60, 750); x.stroke();
    x.fillStyle = "#a39d85";
    x.beginPath(); x.ellipse(205, 120, 66, 92, 0.2, 0, 7); x.fill();
    x.strokeStyle = "#d5d2c4"; x.lineWidth = 9;
    x.beginPath(); x.roundRect(180, 70, 50, 104, 25); x.stroke();
    x.restore();
  });
  const groundMaterial = mat(0xffffff, { map: ground });
  add(new T.PlaneGeometry(1500, 1500).rotateX(-Math.PI / 2), groundMaterial, scene, false).position.y = -0.15;
  add(new T.RingGeometry(745, 1700, 48).rotateX(-Math.PI / 2), mat(0x8b9994), scene, false).position.y = -1;

  const O = new T.Object3D(), color = new T.Color();

  /* pepohonan */
  const trees = new T.InstancedMesh(canopy(6, 2), leafMaterial(), 230);
  const trunks = new T.InstancedMesh(new T.CylinderGeometry(0.07, 0.12, 1, 7), mat(0x5d4a37), 230);
  for (let i = 0; i < 230; i++) {
    const a = rnd(i, 7) * 6.283, r = 1.03 + rnd(i, 8) * 0.12, k = 2.2 + rnd(i, 9) * 2.6;
    O.rotation.y = rnd(i, 10) * 6.28;
    O.position.set(Math.cos(a) * 150 * r, k * 0.6, Math.sin(a) * 190 * r);
    O.scale.set(k, k * 1.4, k);
    O.updateMatrix();
    trunks.setMatrixAt(i, O.matrix);
    O.position.y = k * 1.55;
    O.scale.set(k, k * 1.05, k);
    O.updateMatrix();
    trees.setMatrixAt(i, O.matrix);
    trees.setColorAt(i, color.setHSL(0.29 + rnd(i, 2) * 0.06, 0.35, 0.2 + rnd(i, 4) * 0.1));
  }
  trees.castShadow = trunks.castShadow = true;
  scene.add(trees, trunks);

  const FW = 116, FH = 198;
  const field = canvasTexture(1392, 2376, (x, W) => {
    const m = W / FW;
    x.scale(m, m);
    x.translate(FW / 2, FH / 2);
    x.fillStyle = "#7f9a4a";
    x.fillRect(-FW / 2, -FH / 2, FW, FH);
    const oval = (r: number) => {
      x.beginPath();
      x.moveTo(-r, -42.2);
      x.arc(0, -42.2, r, Math.PI, 0);
      x.lineTo(r, 42.2);
      x.arc(0, 42.2, r, 0, Math.PI);
      x.closePath();
    };
    oval(46.6); x.fillStyle = "#b9473d"; x.fill();
    x.strokeStyle = "#f0d9d2"; x.lineWidth = 0.1;
    for (let i = 0; i <= 8; i++) { oval(36.8 + i * 1.22); x.stroke(); }
    oval(36.6); x.save(); x.clip();
    x.fillStyle = "#b9473d"; x.fillRect(-50, -90, 100, 180);
    x.fillStyle = "#4f9a35"; x.fillRect(-37, -57, 74, 114);
    for (let i = 0; i < 18; i++) {
      x.fillStyle = i % 2 ? "#5aa53a" : "#478f30";
      x.fillRect(-34, -52.5 + (i * 105) / 18, 68, 105 / 18 + 0.05);
    }
    x.restore();
    for (let i = 0; i < 9000; i++) {
      x.fillStyle = i % 2 ? "#ffffff0d" : "#0000000f";
      x.fillRect(-37 + rnd(i, 1) * 74, -57 + rnd(i, 2) * 114, 0.5, 0.5);
    }
    x.strokeStyle = "#f6faf2"; x.lineWidth = 0.17;
    const rect = (a: number, b: number, c: number, d: number) => x.strokeRect(a, b, c, d);
    const arc = (X: number, Y: number, r: number, a: number, b: number) => { x.beginPath(); x.arc(X, Y, r, a, b); x.stroke(); };
    rect(-34, -52.5, 68, 105);
    x.beginPath(); x.moveTo(-34, 0); x.lineTo(34, 0); x.stroke();
    arc(0, 0, 9.15, 0, 7);
    for (const k of [-1, 1]) {
      rect(-20.16, k > 0 ? 36 : -52.5, 40.32, 16.5);
      rect(-9.16, k > 0 ? 47 : -52.5, 18.32, 5.5);
      arc(0, k * 41.5, 9.15, k > 0 ? Math.PI + 0.65 : 0.65, k > 0 ? -0.65 : Math.PI - 0.65);
      arc(0, k * 41.5, 0.15, 0, 7);
      for (const side of [-1, 1]) {
        /* seperempat lingkaran sudut, membuka ke dalam lapangan */
        const from = k < 0 ? (side < 0 ? 0 : Math.PI / 2) : side > 0 ? Math.PI : Math.PI * 1.5;
        arc(side * 34, k * 52.5, 1, from, from + Math.PI / 2);
      }
    }
    /* menghadap tribun barat (VIP); digambar setelah garis supaya tidak terpotong */
    x.rotate(Math.PI / 2);
    drawLogo(x, 0, 0, 17, true);
  });
  add(new T.PlaneGeometry(FW, FH).rotateX(-Math.PI / 2), mat(0xffffff, { map: field }), scene, false).position.y = 0.02;
  const blades = grass(74, 114, 5);
  blades.position.y = 0.035;
  blades.receiveShadow = true;
  scene.add(blades);

  /* gawang */
  const posts: Beam[] = [], net: Beam[] = [];
  for (const k of [-1, 1]) {
    const z = k * 52.5, b = z + k * 2;
    for (const X of [-3.66, 3.66])
      posts.push([V3(X, 0, z), V3(X, 2.44, z), 0.14], [V3(X, 2.44, z), V3(X, 1.9, b), 0.07], [V3(X, 1.9, b), V3(X, 0, b), 0.07]);
    posts.push([V3(-3.66, 2.44, z), V3(3.66, 2.44, z), 0.14]);
    for (let i = 0; i <= 14; i++) {
      const X = -3.66 + i * 0.523;
      net.push([V3(X, 2.44, z), V3(X, 1.9, b), 0.025], [V3(X, 1.9, b), V3(X, 0, b), 0.025]);
    }
    for (let i = 0; i < 4; i++) net.push([V3(-3.66, i * 0.55, b), V3(3.66, i * 0.55, b), 0.025]);
  }
  beams(posts, mat(0xffffff), scene);
  beams(net, mat(0xe8eeee), scene);

  /* papan iklan dan bangku cadangan */
  const ad = canvasTexture(1024, 32, (x, W, H) => {
    x.fillStyle = "#0b4a3e";
    x.fillRect(0, 0, W, H);
    x.font = `800 21px ${font}`;
    x.textBaseline = "middle";
    x.textAlign = "center";
    ["SURABAYA", "GELORA BUNG TOMO", "SURABAYA", "GELORA BUNG TOMO"].forEach((t, i) => {
      if (i % 2 === 0) {
        x.fillStyle = "#fff";
        x.fillRect(i * 256, 0, 256, H);
        drawLogo(x, i * 256 + 128, H / 2, 68);
        return;
      }
      x.fillStyle = "#fff";
      x.fillText(t, i * 256 + 128, 17, 232);
    });
  });
  const adBack = mat(0x0b3a31, { side: T.BackSide });
  const boards: Board[] = [];
  for (const [X, Z, L, r] of [[0, -56, 60, 0], [0, 56, 60, Math.PI], [35.8, 0, 104, -Math.PI / 2]])
  {
    /* satu tekstur = 30 m papan, supaya logo tidak gepeng di papan yang lebih panjang */
    const map = ad.clone();
    map.wrapS = T.RepeatWrapping;
    map.repeat.x = L / 30;
    map.needsUpdate = true;
    boards.push({ map, step: 0.25 });
    for (const m of [mat(0xffffff, { map, side: T.FrontSide }), adBack]) {
      const o = add(new T.PlaneGeometry(L, 0.95), m, scene);
      o.position.set(X, 0.5, Z);
      o.rotation.y = r;
    }
  }
  const { ball, animate } = buildPitchSide(scene, boards);

  return { sky, skies, groundMaterial, ball, animate };
}
