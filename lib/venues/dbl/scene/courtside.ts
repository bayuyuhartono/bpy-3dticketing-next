/* Orang di lapangan dan pinggirnya: pemain, wasit, bangku cadangan, meja petugas, fotografer. */
import * as T from "three";
import { rnd } from "@/lib/booking/random";
import { createMatch, type Board, type Player } from "../../match";
import { createPeople, type Kit } from "../../people";
import { box, mat } from "./kit";

const HOME: Kit = { shirt: "#f6f6f6", shorts: "#f6f6f6", socks: "#f6f6f6", bare: true, trim: "#c8262c", ink: "#c8262c" };
const AWAY: Kit = { shirt: "#2d37a0", shorts: "#2d37a0", socks: "#2d37a0", bare: true, trim: "#ff7a2f", ink: "#ffffff" };
const REF: Kit = { shirt: "#9aa0aa", shorts: "#17181c", socks: "#17181c", long: true };
const STAFF: Kit = { shirt: "#232a3a", shorts: "#232a3a", socks: "#232a3a", long: true, sleeves: true };
const KID: Kit = { shirt: "#e8541e", shorts: "#232a3a", socks: "#f6f6f6" };

export function buildCourtside(scene: T.Scene, boards: Board[]) {
  const { person, build } = createPeople(1.12);
  const players: Player[] = [];
  const mover = (x: number, z: number, kit: Kit) => players.push({ person: person(x, z, x > 0 ? -1.5 : 1.5, kit, "stand", 0, true), x, z });
  for (const [x, z] of [[9.5, 1.2], [7, -3.6], [11.8, 3.4], [5.4, 3], [10.6, -5.2]]) mover(x, z, HOME);
  for (const [x, z] of [[10.6, 0.8], [8.2, -3], [12.2, 2.2], [6.8, 2.6], [11.4, -4]]) mover(x, z, AWAY);
  for (const [x, z] of [[3.5, -6.4], [13, 6.2]]) mover(x, z, REF);
  const ball = new T.Mesh(new T.SphereGeometry(0.16, 14, 10), mat(0xe07a2c));
  ball.position.set(9.75, 2.25, 1.35);
  scene.add(ball);

  /* bangku cadangan di belakang papan, menghadap lapangan (-z); pelatih berdiri di depan */
  for (let k = 0; k < 14; k++) {
    const x = k < 7 ? -12.6 + k * 0.72 : 8.3 + (k - 7) * 0.72;
    if (k % 7 !== 3) person(x, 11.6, Math.PI, k < 7 ? (k < 5 ? HOME : STAFF) : k < 12 ? AWAY : STAFF, "sit");
  }
  for (const [x, z] of [[-8.2, 9.3], [-12.4, 9.5], [8.4, 9.2], [12.1, 9.5]]) person(x, z, Math.PI + (rnd(x, z) - 0.5), STAFF);
  const cup = mat(0x9fd4ff);
  for (const side of [-1, 1]) {
    box(mat(0x1d6fd6), scene, side * 7.6, 0.3, 11.6, 0.8, 0.6, 0.6);
    for (let k = 0; k < 4; k++) box(cup, scene, side * (6.3 + k * 0.25), 0.17, 11.6, 0.14, 0.34, 0.14);
  }

  /* meja petugas: laptop, papan skor meja, dan empat petugas */
  const dark = mat(0x17181c), screen = new T.MeshBasicMaterial({ color: 0x9fd4ff });
  for (const x of [-2.4, -0.8, 0.8, 2.4]) {
    person(x, 11.45, Math.PI, STAFF, "sit");
    box(dark, scene, x, 0.82, 10.75, 0.6, 0.03, 0.4);
    box(dark, scene, x, 0.98, 10.56, 0.6, 0.32, 0.03);
    box(screen, scene, x, 0.98, 10.58, 0.52, 0.25, 0.01);
  }

  /* fotografer dan anak pel di belakang ring */
  for (const side of [-1, 1]) {
    for (const z of [-5.4, -3.6, 3.6, 5.4]) {
      person(side * 16, z, -side * (Math.PI / 2), STAFF, "kneel");
      box(dark, scene, side * 15.6, 0.95, z, 0.34, 0.2, 0.24);
    }
    person(side * 15.6, -8, -side * (Math.PI / 2), KID, "kneel");
    person(side * 15.6, 8, -side * (Math.PI / 2), KID, "kneel");
  }

  return createMatch(build(scene), players, ball, { reach: 2.2, speed: 2.4, height: 1.15, arc: 1.3 }, boards);
}
