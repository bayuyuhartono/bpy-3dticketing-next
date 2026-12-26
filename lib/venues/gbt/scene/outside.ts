/* Keliling stadion di hari laga: antrean gate, parkir motor, umbul-umbul, pedagang. */
import * as T from "three";
import { rnd } from "@/lib/booking/random";
import { createPeople } from "../../people";
import { carts, flags, motorbikes, type Spot } from "../../street";
import { at, range } from "../geometry";

const spot = (s: number, d: number, turn = 0): Spot => {
  const p = at(s, d);
  return [p.x, p.z, Math.atan2(-p.nx, -p.nz) + turn];
};

export function buildOutside(scene: T.Scene) {
  const { person, build } = createPeople(1.06, true); // jauh dari kamera, cukup bentuk sederhana
  const gates = [3, 7, 11, 15, 19].map((i) => {
    const [a, b] = range(i);
    return (a + b) / 2;
  });
  const near = (s: number) => gates.some((g) => Math.abs(s - g) < 0.022);
  const shirts = ["#0c8a57", "#0c8a57", "#f5f5f5", "#1b1d2a", "#ffd21f", "#24407a"];

  gates.forEach((s, g) => {
    for (const lane of [-0.004, 0.004])
      for (let k = 0; k < 11; k++) {
        const h = g * 100 + k + (lane > 0 ? 50 : 0);
        const [x, z, ry] = spot(s + lane + (rnd(h, 71) - 0.5) * 0.0015, 49 + k * 1.1);
        const shirt = shirts[Math.floor(rnd(h, 72) * shirts.length)];
        person(x, z, ry, { shirt, shorts: "#2b2f3a", socks: "#2b2f3a", long: true });
      }
  });

  const bikes: Spot[] = [], banners: Spot[] = [], stalls: Spot[] = [];
  for (let k = 0; k < 620; k++) {
    const s = k / 620;
    if (near(s)) continue;
    for (const d of [57, 60.5]) if (rnd(k, d) < 0.72) bikes.push(spot(s, d));
  }
  for (let k = 0; k < 64; k++) if (!near(k / 64)) banners.push(spot(k / 64, 52, Math.PI / 2));
  gates.forEach((s) => stalls.push(spot(s - 0.028, 50.5), spot(s + 0.028, 50.5)));

  motorbikes(scene, bikes);
  flags(scene, banners, ["#0c8a57", "#ffd21f", "#f5f5f5"]);
  carts(scene, stalls);
  build(scene);
}
