/* Isi lapangan dan pinggirnya: pemain, wasit, bench, area teknik, bendera sudut, fotografer, medis. */
import * as T from "three";
import { rnd } from "@/lib/booking/random";
import { createMatch, type Board, type Player } from "../../match";
import { createPeople, type Kit } from "../../people";
import { V3, add, beams, mat, type Beam } from "./sweep";

const HOME: Kit = { shirt: "#0a7a4b", shorts: "#f5f5f5", socks: "#0a7a4b", trim: "#ffd21f", ink: "#ffd21f" };
const AWAY: Kit = { shirt: "#f5f5f5", shorts: "#c8262c", socks: "#f5f5f5", trim: "#c8262c", ink: "#c8262c" };
const REF: Kit = { shirt: "#ffd21f", shorts: "#17181c", socks: "#17181c", trim: "#17181c" };
const STAFF: Kit = { shirt: "#232a3a", shorts: "#232a3a", socks: "#232a3a", long: true, sleeves: true };
const BIB: Kit = { shirt: "#ff7a1a", shorts: "#f5f5f5", socks: "#0c8a57" };
const AWAY_BIB: Kit = { shirt: "#b9f02a", shorts: "#c8262c", socks: "#f5f5f5" };
const MEDIC: Kit = { shirt: "#e53935", shorts: "#232a3a", socks: "#232a3a", long: true };

export function buildPitchSide(scene: T.Scene, boards: Board[]) {
  const { person, build } = createPeople();
  const players: Player[] = [];
  const mover = (x: number, z: number, ry: number, kit: Kit, reach?: number) => players.push({ person: person(x, z, ry, kit, "stand", 0, true), x, z, reach });
  const box = (m: T.Material, x: number, y: number, z: number, w: number, h: number, d: number) =>
    add(new T.BoxGeometry(w, h, d), m, scene).position.set(x, y, z);
  const metal = mat(0xd5dade, { roughness: 0.35, metalness: 0.7 }), dark = mat(0x22272c), white = mat(0xffffff);
  const EAST = Math.PI / 2; // menghadap lapangan dari sisi barat

  /* pemain: kiper di indeks 0, semua menghadap ke arah bola */
  const formation = [[0, 50], [-22, 36], [-8, 38], [8, 38], [22, 36], [-14, 22], [0, 25], [14, 22], [-20, 8], [0, 6], [20, 8]];
  formation.forEach(([X, Z], i) => {
    for (const k of [0, 1]) {
      const x = (k ? -X : X) + rnd(i, k) * 4, z = (k ? -Z : Z) + rnd(i, k, 3) * 4;
      const kit = i ? (k ? AWAY : HOME) : { shirt: k ? "#7b3fe4" : "#1d6fd6", shorts: "#17181c", socks: "#17181c" };
      mover(x, z, Math.atan2(-x, -z), kit, i ? undefined : 1.5);
    }
  });
  const ball = add(new T.SphereGeometry(0.24, 12, 8), white, scene, false);
  ball.position.set(1.6, 0.26, -2.4);

  /* wasit tengah dan dua hakim garis beserta benderanya */
  mover(5, 7, -2.5, REF);
  for (const k of [-1, 1]) {
    const x = k * 34.8, z = k * 20;
    person(x, z, -k * EAST, REF);
    box(mat(0xff5a1f), x, 1.55, z + 0.55, 0.05, 0.34, 0.46);
  }

  /* bench dua tim: lantai, kursi, atap bening, pemain cadangan, pelatih, boks minum */
  const glass = mat(0xbfe3f2, { transparent: true, opacity: 0.16, depthWrite: false, roughness: 0.05 });
  for (const [z, seat, bib] of [[-14, "#0c8a57", BIB], [14, "#c8262c", AWAY_BIB]] as const) {
    const X = -37.8, R = 1.75;
    box(dark, X - 0.1, 0.06, z, 2.6, 0.1, 11.2);
    const shell = add(new T.CylinderGeometry(R, R, 11.2, 14, 1, true, Math.PI * 0.75, Math.PI * 0.75).rotateX(Math.PI / 2), glass, scene, false);
    shell.position.set(X, 0.55, z);
    const frame: Beam[] = [];
    const rim = (t: number, dz: number) => V3(X + R * Math.sin(t), 0.55 - R * Math.cos(t), z + dz);
    for (const dz of [-5.6, 0, 5.6]) {
      for (let k = 0; k < 8; k++) frame.push([rim(Math.PI * (0.75 + k * 0.09375), dz), rim(Math.PI * (0.75 + (k + 1) * 0.09375), dz), 0.09]);
      frame.push([V3(X - R, 0, z + dz), V3(X - R, 0.55, z + dz), 0.09]);
    }
    for (const t of [0.75, 1.5]) frame.push([rim(Math.PI * t, -5.6), rim(Math.PI * t, 5.6), 0.09]);
    beams(frame, metal, scene, true);
    const chair = mat(seat);
    for (let k = 0; k < 11; k++) {
      const cz = z - 5 + k;
      box(chair, X - 0.5, 0.5, cz, 0.55, 0.12, 0.7);
      box(chair, X - 0.8, 0.92, cz, 0.12, 0.8, 0.7);
      if (k !== 3 && k !== 9) person(X - 0.5, cz, EAST, k < 6 ? bib : STAFF, "sit");
    }
    person(-35.4, z - 2, EAST, STAFF);
    person(-35.6, z + 2.6, EAST * 0.7, STAFF);
    box(mat(0x1d6fd6), X + 0.9, 0.32, z + 6.4, 0.7, 0.55, 1);
    box(white, X + 0.9, 0.65, z + 6.4, 0.75, 0.1, 1.05);
    for (let k = 0; k < 5; k++) add(new T.CylinderGeometry(0.07, 0.07, 0.34, 8), mat(0x9fd4ff), scene).position.set(X + 1.5, 0.17, z + 5.6 + k * 0.3);
    /* garis putus-putus area teknik */
    const lines: Beam[] = [];
    for (let d = -6; d < 6; d += 1.2) lines.push([V3(-34.9, 0.05, z + d), V3(-34.9, 0.05, z + d + 0.7), 0.12, 0.02]);
    for (const end of [-6, 6]) for (let d = 0; d < 1.6; d += 0.8) lines.push([V3(-34.9 - d, 0.05, z + end), V3(-35.4 - d, 0.05, z + end), 0.12, 0.02]);
    beams(lines, white, scene);
  }

  /* meja wasit cadangan dengan papan pergantian pemain */
  box(mat(0x0b4a3e), -37.2, 0.5, 0, 0.9, 1, 3.4);
  box(dark, -37.1, 1.22, -0.8, 0.12, 0.4, 0.6);
  person(-38.1, -0.7, EAST, STAFF, "sit");
  person(-38.1, 0.7, EAST, STAFF, "sit");
  person(-35.4, 0.4, EAST, REF);
  box(dark, -35.1, 2.35, 0.4, 0.1, 0.55, 0.85);
  box(new T.MeshBasicMaterial({ color: 0x39e06a }), -35.04, 2.35, 0.2, 0.02, 0.34, 0.26);
  box(new T.MeshBasicMaterial({ color: 0xff4436 }), -35.04, 2.35, 0.6, 0.02, 0.34, 0.26);

  /* lorong pemain */
  const canvas = mat(0x0b4a3e);
  const tunnel = add(new T.CylinderGeometry(1.2, 1.2, 4, 14, 1, true, Math.PI * 0.5, Math.PI).rotateX(Math.PI / 2).rotateY(EAST), canvas, scene);
  tunnel.position.set(-44.6, 0.6, 0);
  for (const z of [-1.2, 1.2]) box(canvas, -44.6, 0.3, z, 4, 0.6, 0.08);

  /* bendera sudut */
  const poles: Beam[] = [];
  const flag = mat(0xffd21f);
  for (const x of [-34, 34])
    for (const z of [-52.5, 52.5]) {
      poles.push([V3(x, 0, z), V3(x, 1.7, z), 0.07]);
      box(flag, x, 1.52, z - Math.sign(z) * 0.28, 0.04, 0.34, 0.52);
    }
  beams(poles, white, scene, true);

  /* fotografer dan anak gawang di belakang gawang */
  for (const k of [-1, 1])
    for (const x of [-19, -14, -9, 9, 14, 19]) {
      const z = k * 54.4, ry = k > 0 ? Math.PI : 0, shooter = Math.abs(x) !== 14;
      person(x, z, ry, shooter ? { shirt: "#3b4250", shorts: "#2a2d33", socks: "#2a2d33", long: true } : BIB, "kneel");
      if (!shooter) continue;
      box(dark, x, 1.3, z - k * 0.5, 0.3, 0.24, 0.3);
      box(dark, x, 1.3, z - k * 0.8, 0.14, 0.14, 0.34);
    }

  /* tim medis dengan tandu, dan kamera siaran di atas panggung kecil */
  for (const z of [25, 27.4]) person(-38, z, EAST, MEDIC, "kneel");
  box(mat(0xff7a1a), -36.8, 0.3, 26.2, 0.8, 0.12, 2);
  for (const z of [-27, 0, 27]) {
    const x = z ? -41 : -41.5, zz = z || 7;
    box(dark, x, 0.3, zz, 2, 0.6, 2);
    person(x - 0.55, zz, EAST, STAFF, "stand", 0.6);
    beams([[V3(x + 0.3, 0.6, zz - 0.4), V3(x + 0.2, 1.9, zz), 0.07], [V3(x + 0.3, 0.6, zz + 0.4), V3(x + 0.2, 1.9, zz), 0.07], [V3(x - 0.1, 0.6, zz), V3(x + 0.2, 1.9, zz), 0.07]], metal, scene);
    box(dark, x + 0.25, 2.05, zz, 0.8, 0.42, 0.36);
  }

  return { ball, animate: createMatch(build(scene), players, ball, { reach: 6, speed: 3, height: 0.26, arc: 1.6 }, boards) };
}
