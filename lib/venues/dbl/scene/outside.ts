/* Halaman depan arena di hari laga: antrean masuk, parkir motor, umbul-umbul, pedagang. */
import * as T from "three";
import { rnd } from "@/lib/booking/random";
import { createPeople } from "../../people";
import { carts, flags, motorbikes, type Spot } from "../../street";

export function buildOutside(scene: T.Scene) {
  const { person, build } = createPeople(1.06, true); // jauh dari kamera, cukup bentuk sederhana
  const shirts = ["#1b1d2a", "#24407a", "#f5f5f5", "#c8262c", "#f0b323", "#2a2f86"];
  for (const [lane, z] of [-3.4, -1.2, 1.2, 3.4].entries())
    for (let k = 0; k < 9; k++) {
      const h = lane * 100 + k;
      const shirt = shirts[Math.floor(rnd(h, 81) * shirts.length)];
      person(62.5 + k * 1.15, z + (rnd(h, 82) - 0.5) * 0.5, -Math.PI / 2, { shirt, shorts: "#2b2f3a", socks: "#2b2f3a", long: true });
    }

  const bikes: Spot[] = [];
  for (const side of [-1, 1])
    for (let row = 0; row < 3; row++)
      for (let k = 0; k < 17; k++)
        if (rnd(row * 40 + k, side + 83) < 0.8) bikes.push([62 + k * 0.95, side * (22 + row * 3.4), 0]);
  motorbikes(scene, bikes);
  const banners: Spot[] = [];
  for (let z = -33; z <= 33; z += 6) if (Math.abs(z) > 5) banners.push([79, z, 0]);
  flags(scene, banners, ["#2a2f86", "#e8541e", "#f5f5f3"], 5);
  carts(scene, [[66, -13, 0], [71, -13, 0], [66, 13, 0], [71, 13, 0]]);
  build(scene);
}
