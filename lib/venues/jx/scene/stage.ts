/* Panggung konser: layar LED, rangka, pengeras suara, lampu sorot bergerak, band, dan kru. */
import * as T from "three";
import { rnd } from "@/lib/booking/random";
import { V3, beams, box, canvasTexture, glow, mat, put, type Beam } from "@/lib/engine/kit";
import { crowdTime } from "../../crowd";
import { drawLogo } from "../../logo";
import { createPeople, type Kit } from "../../people";
import { glows } from "../../glow";
import { EVENT, STAGE, STANDS, getBlock } from "../model";

const { x: SX, back, front, y: SY } = STAGE;
const BEAMS = ["#ff4d8d", "#4dd8ff", "#ffb648"];
const TITLE = EVENT.home.toUpperCase();

/** Isi layar utama: garis kota, spektrum, lalu bergantian judul dan logo Stagy. */
const drawScreen = (x: CanvasRenderingContext2D, W: number, H: number, t: number, font: string) => {
  const sky = x.createLinearGradient(0, 0, 0, H);
  sky.addColorStop(0, "#07112b");
  sky.addColorStop(0.6, "#17406b");
  sky.addColorStop(1, "#ff8a4a");
  x.fillStyle = sky;
  x.fillRect(0, 0, W, H);
  for (let k = 0; k < 40; k++) {
    const w = W / 40, h = H * (0.16 + rnd(k, 201) * 0.3);
    x.fillStyle = "#050a18";
    x.fillRect(k * w, H - h, w - 1, h);
    x.fillStyle = "#ffd977";
    for (let r = 0; r < 9; r++) for (let c = 0; c < 2; c++) if (rnd(k * 20 + r, c, Math.floor(t * 0.7 + rnd(k, r) * 3)) > 0.5) x.fillRect(k * w + 4 + c * 8, H - h + 7 + r * 11, 4, 5);
  }
  for (let k = 0; k < 48; k++) {
    const h = H * 0.2 * Math.abs(Math.sin(t * (2 + rnd(k, 202) * 3) + k * 0.6)) * (0.5 + rnd(k, 203));
    x.fillStyle = BEAMS[k % 3];
    x.fillRect((k * W) / 48 + 3, H - h, W / 48 - 6, h);
  }
  if (Math.floor(t / 6) % 3 === 2) return drawLogo(x, W / 2, H * 0.36, W * 0.36 * (1 + Math.sin(t * 2) * 0.015), true);
  x.fillStyle = "#fff";
  x.textAlign = "center";
  x.textBaseline = "middle";
  x.font = `900 ${H * 0.3}px ${font}`;
  x.fillText(TITLE, W / 2, H * 0.36 + Math.sin(t * 1.4) * 3, W * 0.88);
};

export function buildStage(scene: T.Scene, font: string) {
  const black = mat(0x15161a), dark = mat(0x25272d), steel = mat(0x9a9fa8, { roughness: 0.35, metalness: 0.7 }), depthOf = front - back, mid = (front + back) / 2;
  box(black, scene, 0, SY / 2, mid, SX * 2, SY, depthOf);
  box(mat(0x2f3138, { roughness: 0.35 }), scene, 0, SY + 0.02, mid, SX * 2, 0.04, depthOf, false);
  const edge = glow(0xd5ea3a);
  box(edge, scene, 0, SY - 0.06, front + 0.03, SX * 2, 0.08, 0.05, false);
  for (const s of [-1, 1]) for (let k = 0; k < 5; k++) box(dark, scene, s * (SX + 0.3 + k * 0.32), (SY - k * 0.3) / 2, back + 3, 0.34, SY - k * 0.3, 1.8);

  /* tirai hitam, layar utama, dan dua layar samping */
  box(black, scene, 0, 6.6, back - 1.2, 62, 13.2, 0.3);
  const main = canvasTexture(960, 384, (x, W, H) => drawScreen(x, W, H, 0, font));
  main.generateMipmaps = false;
  main.minFilter = T.LinearFilter;
  const paint = (main.image as HTMLCanvasElement).getContext("2d")!;
  const screen = glow(0xffffff, { map: main, side: T.FrontSide });
  box(dark, scene, 0, SY + 5, back + 0.3, 21, 8.6, 0.4);
  put(new T.PlaneGeometry(20.4, 8.16), screen, scene, 0, SY + 5, back + 0.53, false);
  const poster = canvasTexture(512, 320, (x, W, H) => {
    x.fillStyle = "#10131d"; x.fillRect(0, 0, W, H);
    x.fillStyle = "#d5ea3a"; x.fillRect(0, H - 74, W, 74);
    drawLogo(x, W / 2, 118, 300, true);
    x.fillStyle = "#10131d"; x.font = `800 44px ${font}`; x.textAlign = "center"; x.textBaseline = "middle";
    x.fillText(TITLE, W / 2, H - 34, W - 40);
  });
  const side = glow(0xffffff, { map: poster, side: T.FrontSide });
  for (const s of [-1, 1]) {
    const G = new T.Group();
    G.position.set(s * 22, 6.8, back + 3);
    G.rotation.y = -s * 0.32;
    scene.add(G);
    box(dark, G, 0, 0, -0.2, 8.4, 5.4, 0.3);
    put(new T.PlaneGeometry(8, 5), side, G, 0, 0, 0, false);
    for (const x of [-3.6, 3.6]) box(steel, G, x, -4.4, -0.3, 0.3, 4.4, 0.3);
  }

  /* rangka panggung */
  const truss: Beam[] = [], TOP = 12.2, TX = SX + 1.4;
  const run = (a: T.Vector3, b: T.Vector3) => {
    const n = Math.max(2, Math.round(a.distanceTo(b) / 1.1)), up = Math.abs(a.y - b.y) > 1, o1 = up ? V3(0.5, 0, 0) : V3(0, 0.5, 0), o2 = up ? V3(0, 0, 0.5) : V3(0, 0, 0.5).setZ(a.x === b.x ? 0 : 0.5).setX(a.x === b.x ? 0.5 : 0);
    const corners = [V3(), o1, o2, o1.clone().add(o2)];
    for (const o of corners) truss.push([a.clone().add(o), b.clone().add(o), 0.07]);
    for (let k = 0; k < n; k++) {
      const p = a.clone().lerp(b, k / n), q = a.clone().lerp(b, (k + 1) / n);
      truss.push([p, q.clone().add(o1), 0.04], [p.clone().add(o2), q.clone().add(corners[3]), 0.04], [p, q.clone().add(o2), 0.04]);
    }
  };
  for (const x of [-TX, TX]) {
    for (const z of [back + 0.6, front]) run(V3(x, 0, z), V3(x, TOP, z));
    run(V3(x, TOP, back + 0.6), V3(x, TOP, front));
  }
  for (const z of [back + 2, mid, front]) run(V3(-TX, TOP, z), V3(TX, TOP, z));
  run(V3(-16, TOP + 0.6, -4), V3(16, TOP + 0.6, -4));
  beams(truss, steel, scene);

  /* pengeras suara gantung dan subwoofer */
  for (const s of [-1, 1]) {
    for (let k = 0; k < 9; k++) {
      box(black, scene, s * 14.9, 11.2 - k * 0.5, front + 0.6 - k * k * 0.018, 1.3, 0.46, 0.85).rotation.x = k * 0.045;
    }
    for (let k = 0; k < 4; k++) box(black, scene, s * (3 + k * 2.6), 0.55, front + 0.85, 1.9, 1.05, 0.9);
  }

  /* pembatas depan, meja kontrol di belakang CAT B */
  const barrier: Beam[] = [];
  for (let x = -17; x < 17; x += 1) barrier.push([V3(x, 1.1, -12.1), V3(x + 1, 1.1, -12.1), 0.06], [V3(x, 0, -12.1), V3(x, 1.1, -12.1), 0.05], [V3(x, 0.55, -12.1), V3(x + 1, 0.55, -12.1), 0.04]);
  for (const [a, b] of [[V3(-4, 1.1, 9.6), V3(4, 1.1, 9.6)], [V3(-4, 1.1, 14), V3(-4, 1.1, 9.6)], [V3(4, 1.1, 14), V3(4, 1.1, 9.6)]]) barrier.push([a, b, 0.06]);
  beams(barrier, steel, scene);
  box(dark, scene, 0, 0.2, 11.8, 8, 0.4, 4.4);
  box(black, scene, 0, 0.95, 10.8, 5.4, 1.1, 1.2);
  const desk = glow(0x5fc8ff);
  for (const x of [-1.8, -0.6, 0.6, 1.8]) put(new T.PlaneGeometry(0.8, 0.45), desk, scene, x, 1.75, 10.6, false).rotation.y = Math.PI;

  /* ---------- Band dan kru ---------- */
  const { person, build } = createPeople(1.06);
  const wear = (shirt: string, shorts: string, sleeves = false): Kit => ({ shirt, shorts, socks: shorts, long: true, sleeves });
  const riser = SY + 0.6;
  box(black, scene, 0, SY + 0.3, back + 3.2, 5, 0.6, 3.6);
  const band = [
    person(0, front - 1.6, 0, wear("#e9e4d8", "#17181c", true), "play", SY, true),
    person(-4.6, front - 3, 0.25, wear("#7c2531", "#17181c"), "play", SY, true),
    person(4.6, front - 3, -0.25, wear("#1f3d5c", "#23242a"), "play", SY, true),
    person(-8.4, front - 5.6, 0.5, wear("#15161a", "#15161a", true), "play", SY, true),
    person(8.4, front - 5.6, -0.5, wear("#c3a14a", "#23242a"), "play", SY, true),
  ].map((p) => ({ p, x: p.at.elements[12], z: p.at.elements[14], ry: Math.atan2(p.at.elements[8], p.at.elements[10]) }));
  person(0, back + 2.3, 0, wear("#2b2d36", "#15161a"), "sit", riser);

  const wood = mat(0xb5522a, { roughness: 0.3 }), cream = mat(0xe8dcc0, { roughness: 0.3 }), chrome = mat(0xd9dce2, { roughness: 0.2, metalness: 0.8 });
  const stick: Beam[] = [];
  const instruments: T.Object3D[] = [];
  for (const [n, m] of [[1, wood], [2, cream]] as const) {
    const { x, z, ry } = band[n], G = new T.Group();
    G.position.set(x, SY + 1.08, z);
    G.rotation.set(0, ry, 0);
    const body = new T.Group();
    body.position.set(0, 0, 0.27);
    body.rotation.z = 0.32;
    for (const [dx, r] of [[-0.16, 0.2], [0.08, 0.16]]) put(new T.CylinderGeometry(r, r, 0.07, 18).rotateX(Math.PI / 2), m, body, dx, 0, 0, false);
    box(black, body, 0.56, 0, 0.02, 0.86, 0.055, 0.04, false);
    box(black, body, 1.03, 0, 0.02, 0.16, 0.1, 0.04, false);
    G.add(body);
    scene.add(G);
    instruments.push(G);
  }
  for (const n of [0, 1, 2]) {
    const { x, z } = band[n], X = x + (n ? 0.5 : 0), Z = z + (n ? 0.75 : 0.42);
    stick.push([V3(X, SY, Z), V3(X, SY + 1.5, Z), 0.03], [V3(X, SY + 1.5, Z), V3(x + (n ? 0.1 : 0), SY + 1.6, Z - 0.16), 0.04]);
    stick.push([V3(X - 0.25, SY + 0.03, Z), V3(X + 0.25, SY + 0.03, Z), 0.04], [V3(X, SY + 0.03, Z - 0.25), V3(X, SY + 0.03, Z + 0.25), 0.04]);
  }
  for (const n of [3, 4]) {
    const { x, z, ry } = band[n], G = new T.Group();
    G.position.set(x, SY, z);
    G.rotation.y = ry;
    box(black, G, 0, 1.0, 0.5, 1.5, 0.12, 0.38, false);
    box(cream, G, 0, 1.07, 0.54, 1.36, 0.03, 0.2, false);
    for (const dx of [-0.55, 0.55]) box(steel, G, dx, 0.5, 0.5, 0.05, 1, 0.05, false);
    scene.add(G);
  }
  const drum = (x: number, y: number, z: number, r: number, h: number, tilt = 0) => { put(new T.CylinderGeometry(r, r, h, 20), wood, scene, x, riser + y, back + z, false).rotation.x = tilt; };
  drum(0, 0.36, 3.5, 0.34, 0.45, Math.PI / 2);
  for (const [x, y, z, r, h] of [[-0.45, 0.82, 3.2, 0.17, 0.2], [0.05, 0.92, 3.3, 0.17, 0.2], [0.62, 0.5, 2.9, 0.22, 0.4], [-0.6, 0.62, 2.7, 0.19, 0.14]]) drum(x, y, z, r, h);
  for (const [x, y, z] of [[-0.95, 1.25, 3.2], [0.95, 1.3, 3.2], [-1, 0.95, 2.7]]) {
    put(new T.CylinderGeometry(0.25, 0.27, 0.02, 20), chrome, scene, x, riser + y, back + z, false).rotation.x = 0.2;
    stick.push([V3(x, riser, back + z), V3(x, riser + y, back + z), 0.03]);
  }
  beams(stick, chrome, scene);
  for (const x of [-9.6, -7.6, 7.6, 9.6]) box(black, scene, x, SY + 0.6, back + 2.6, 1.1, 1.2, 0.6, false);
  for (const x of [-3, 3, 0]) box(black, scene, x, SY + 0.16, front - 0.5, 0.8, 0.3, 0.5, false);

  const guard = wear("#15161a", "#15161a", true);
  for (const x of [-14, -9, -4, 1, 6, 11]) person(x, -13, 0, guard, "kneel"); // jongkok, supaya barisan depan tetap bisa melihat panggung
  person(-1.2, 11.9, Math.PI, guard, "stand", 0.4);
  person(1.2, 11.9, Math.PI, guard, "stand", 0.4);
  const crew = build(scene);

  /* ---------- Lampu sorot: kerucut tembus pandang, ujungnya memudar ---------- */
  const fade = canvasTexture(4, 128, (x, W, H) => {
    const g = x.createLinearGradient(0, 0, 0, H);
    g.addColorStop(0, "#ffffff"); g.addColorStop(0.25, "#5a5a5a"); g.addColorStop(1, "#000000");
    x.fillStyle = g; x.fillRect(0, 0, W, H);
  });
  const cone = new T.ConeGeometry(1.5, 19, 20, 1, true).translate(0, -9.5, 0);
  const colors = BEAMS.map((color) => glow(color, { map: fade, transparent: true, opacity: 0.3, blending: T.AdditiveBlending, depthWrite: false, fog: false }));
  const lights = new T.Group(), heads: { o: T.Mesh; k: number; tilt: number }[] = [];
  const spots: [number, number, number][] = [];
  for (let k = 0; k < 9; k++) spots.push([-12 + k * 3, TOP - 0.2, front + 0.2]);
  for (let k = 0; k < 8; k++) spots.push([-10.5 + k * 3, TOP - 0.2, back + 2.4]);
  for (let k = 0; k < 6; k++) spots.push([-12.5 + k * 5, SY + 0.3, back + 1.2]);
  spots.forEach(([x, y, z], k) => {
    const o = new T.Mesh(cone, colors[k % 3]), floor = y < 5;
    o.position.set(x, y, z);
    /* GTAO melewati objek bertanda titik; tanpa ini kerucutnya meninggalkan bayangan */
    Object.assign(o, { isPoints: true });
    o.renderOrder = 5;
    lights.add(o);
    heads.push({ o, k, tilt: floor ? Math.PI : 0 });
    box(black, scene, x, y + (floor ? -0.1 : 0.15), z, 0.36, 0.4, 0.36, false);
  });
  scene.add(lights);
  const flare = glows(spots.map(([x, y, z]) => V3(x, y, z + 0.3)), 0.75);
  scene.add(flare);

  const washes = BEAMS.map((color, k) => {
    const light = new T.SpotLight(color, 0, 0, 0.62, 0.8, 0);
    light.position.set((k - 1) * 13, 13, front + 2);
    scene.add(light, light.target);
    return light;
  });
  const key = new T.SpotLight(0xfff1dc, 0, 0, 0.5, 0.7, 0);
  key.position.set(0, 13, 6);
  key.target.position.set(0, SY, mid + 2);
  scene.add(key, key.target);

  /* cahaya ponsel di antara penonton */
  const phones = STANDS.flatMap((b, i) => getBlock(b.id).seats.filter((q, k) => q.sold && rnd(i * 5000 + k, 210) < 0.09).map((q) => V3(q.x - q.nx * 0.3, q.y + (b.festival ? 1.85 : 1.3), q.z - q.nz * 0.3)));
  const phoneLights = glows(phones, 0.09);
  scene.add(phoneLights);

  let time = 0, wait = 0;
  const pose = () => {
    for (const { o, k, tilt } of heads) o.rotation.set(tilt + (tilt ? -0.5 : 0.25) + Math.sin(time * 0.7 + k * 0.55) * 0.38, 0, Math.sin(time * 0.9 + k * 0.9) * 0.55);
    washes.forEach((w, k) => w.target.position.set(Math.sin(time * 0.5 + k * 2.1) * 20, 0, 2 + Math.cos(time * 0.4 + k * 1.7) * 12));
    band.forEach(({ p, x, z, ry }, k) => {
      const sway = Math.sin(time * 1.6 + k * 1.3);
      crew.move(p, x, z, ry + sway * 0.12, time * (k === 0 ? 1.6 : 7), 0);
    });
    crew.commit();
    instruments.forEach((G, k) => { G.rotation.y = band[k + 1].ry + Math.sin(time * 1.6 + (k + 1) * 1.3) * 0.12; });
  };
  pose();

  return {
    keep: [lights, ...instruments],
    /** `level`: 0 = lampu hall, 1 = pemanasan, 2 = konser penuh */
    setShow(level: 0 | 1 | 2) {
      lights.visible = flare.visible = level > 0;
      phoneLights.visible = level === 2;
      for (const m of colors) m.opacity = level === 2 ? 0.34 : 0.16;
      for (const w of washes) w.intensity = level === 2 ? 4.6 : level * 1.1;
      key.intensity = level ? 5 : 0;
      screen.color.setScalar(level === 2 ? 1.5 : 1);
      side.color.setScalar(level === 2 ? 1.2 : 1);
      edge.color.set(0xd5ea3a).multiplyScalar(level ? 1.8 : 1);
    },
    animate(dt: number, still: boolean) {
      if (still) return false;
      wait += dt;
      if (wait < 1 / 30 - 0.002) return false;
      const before = Math.floor(time * 12);
      time += wait;
      wait = 0;
      crowdTime.value = time;
      pose();
      if (Math.floor(time * 12) !== before) {
        drawScreen(paint, 960, 384, time, font);
        main.needsUpdate = true;
      }
      return true;
    },
  };
}
