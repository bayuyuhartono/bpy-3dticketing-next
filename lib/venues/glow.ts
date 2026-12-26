/* Pendar lampu sorot, hanya dinyalakan saat malam. */
import * as T from "three";
import { canvasTexture } from "@/lib/engine/kit";

export const glows = (positions: T.Vector3[], size: number) => {
  const map = canvasTexture(64, 64, (x) => {
    const g = x.createRadialGradient(32, 32, 0, 32, 32, 32);
    g.addColorStop(0, "#ffffff");
    g.addColorStop(0.2, "#fff3d0cc");
    g.addColorStop(1, "#fff3d000");
    x.fillStyle = g;
    x.fillRect(0, 0, 64, 64);
  });
  const points = new T.Points(
    new T.BufferGeometry().setFromPoints(positions),
    new T.PointsMaterial({ map, size, transparent: true, depthWrite: false, blending: T.AdditiveBlending, fog: false }),
  );
  points.visible = false;
  return points;
};
