import * as T from "three";
import { canvasTexture } from "@/lib/engine/kit";
import { drawLogo } from "../../logo";
import { SIDES } from "../model";

export {
  V3, add, beams, box, canvasTexture, geometryFrom, glow, mat, palette, put, quads, textTexture, type Beam, type Palette, type Point,
} from "@/lib/engine/kit";

const AD = ["#d2322d", "#f5f5f3", "#2d37a0", "#1d1d22", "#f5f5f3", "#e8541e"];
export const adTexture = (family: string, venueName: string, width: number, seed: number) => {
  const n = Math.max(1, Math.round(width / 4)), labels = ["SURABAYA", venueName, "JAWA TIMUR"];
  return canvasTexture(256 * n, 64, (x) => {
    for (let k = 0; k < n; k++) {
      const c = AD[(k + seed) % 6];
      x.fillStyle = c;
      x.fillRect(k * 256, 0, 256, 64);
      if (c === "#f5f5f3") {
        drawLogo(x, k * 256 + 128, 32, 136);
        continue;
      }
      x.fillStyle = "#fff";
      x.font = `800 38px ${family}`;
      x.textAlign = "center";
      x.textBaseline = "middle";
      x.fillText(labels[(k + seed) % 3], k * 256 + 128, 35, 236);
    }
  });
};

/** grup per sisi: x lokal = u, -z lokal = d */
export const sideGroups = (parent: T.Object3D) =>
  SIDES.map((s) => {
    const g = new T.Group();
    g.position.set(s.c[0], 0, s.c[1]);
    g.rotation.y = Math.atan2(-s.n[0], -s.n[1]);
    parent.add(g);
    return g;
  });
