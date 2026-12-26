/* Laga berjalan: pemain lari, bola dioper, papan iklan LED berganti, penonton bergoyang. */
import * as T from "three";
import { rnd } from "@/lib/booking/random";
import { crowdTime } from "./crowd";
import type { Person, createPeople } from "./people";

export type Player = { person: Person; x: number; z: number; /** seberapa jauh dari posisinya */ reach?: number };
export type Board = { map: T.Texture; step: number };

const PASS = 1.7, BOARD = 4;

export const createMatch = (
  crew: ReturnType<ReturnType<typeof createPeople>["build"]>,
  players: Player[],
  ball: T.Object3D,
  { reach, speed, height, arc }: { reach: number; speed: number; height: number; arc: number },
  boards: Board[],
) => {
  /* pemain bergerak pelan, jadi tidak perlu 60 fps */
  const frame = 1 / (innerWidth <= 760 ? 20 : 30);
  let time = 0, pending = 0, turn = 0;
  const place = (i: number, t: number) => {
    const p = players[i], r = p.reach ?? reach, w = (speed / r) * (0.7 + rnd(i, 44) * 0.5), a = rnd(i, 43) * 6.28;
    return { x: p.x + Math.sin(t * w + a) * r, z: p.z + Math.sin(t * w * 0.73 + a * 2) * r };
  };
  const target = (n: number) => Math.floor(rnd(n, 41) * players.length);
  const heading = players.map(() => 0), phase = players.map((_, i) => rnd(i, 45) * 6.28);

  const step = (dt: number) => {
    const n = Math.floor(time / PASS), k = (time % PASS) / PASS;
    const from = place(target(n), n * PASS), to = place(target(n + 1), (n + 1) * PASS);
    ball.position.set(T.MathUtils.lerp(from.x, to.x, k), height + Math.sin(k * Math.PI) * arc, T.MathUtils.lerp(from.z, to.z, k));
    ball.rotation.x += dt * 9;
    players.forEach((p, i) => {
      const a = place(i, time), b = place(i, time + 0.05), vx = (b.x - a.x) / 0.05, vz = (b.z - a.z) / 0.05, v = Math.hypot(vx, vz);
      const stride = Math.min(1, v / 3.2);
      /* pelan: menghadap bola; kencang: menghadap arah lari */
      const want = v > 0.9 ? Math.atan2(vx, vz) : Math.atan2(ball.position.x - a.x, ball.position.z - a.z);
      const turnBy = Math.atan2(Math.sin(want - heading[i]), Math.cos(want - heading[i]));
      heading[i] += dt ? turnBy * Math.min(1, dt * 6) : turnBy;
      phase[i] += dt * (3 + v * 2.4);
      crew.move(p.person, a.x, a.z, heading[i], phase[i], stride);
    });
    crew.commit();
  };
  step(0);

  return (dt: number, still: boolean) => {
    if (still) return false;
    pending += dt;
    if (pending < frame - 0.002) return false;
    time += pending;
    crowdTime.value = time;
    step(pending);
    pending = 0;
    const next = Math.floor(time / BOARD);
    if (next !== turn) {
      turn = next;
      for (const b of boards) b.map.offset.x += b.step;
    }
    return true;
  };
};
