/* Lapangan, ring basket, papan pinggir lapangan, pemain */
import * as T from "three";
import { rnd } from "@/lib/booking/random";
import type { Board } from "../../match";
import { buildCourtside } from "./courtside";
import { drawLogo } from "../../logo";
import { VENUE_NAME } from "../model";
import { V3, adTexture, beams, box, canvasTexture, glow, mat, put, textTexture, type Palette } from "./kit";

export function buildCourt(scene: T.Scene, font: string, { white, black }: Palette) {
  const FW = 40, FH = 27;
  const court = canvasTexture(2000, 1350, (x, W) => {
    const m = W / FW;
    x.scale(m, m);
    x.translate(FW / 2, FH / 2);
    x.fillStyle = "#2f9bab"; x.fillRect(-20, -13.5, 40, 27);
    x.fillStyle = "#e6b976"; x.fillRect(-17, -10.2, 34, 20.4);
    for (let r = 0; r < 170; r++)
      for (let c = 0; c < 18; c++) {
        x.fillStyle = `rgba(${rnd(r, c) < 0.5 ? "120,70,20" : "255,235,190"},${rnd(r, c, 2) * 0.13})`;
        x.fillRect(-17 + c * 2 - (r % 3) * 0.6, -10.2 + r * 0.12, 2, 0.115);
      }
    const logo = (X: number, Y: number, radius: number, bg: string, text: string, fg: string, size: number) => {
      x.fillStyle = bg;
      x.beginPath(); x.ellipse(X, Y, radius, radius, 0, 0, 7); x.fill();
      x.fillStyle = fg;
      x.font = `800 ${size}px ${font}`;
      x.textAlign = "center";
      x.textBaseline = "middle";
      x.fillText(text, X, Y + size * 0.06);
    };
    logo(-6.2, -0.1, 1.55, "#1d1d22", VENUE_NAME, "#fff", 0.5);
    logo(6.2, -0.1, 1.55, "#f7f5ef", VENUE_NAME, "#1d1d22", 0.5);
    x.fillStyle = "#2d37a0"; x.fillRect(-2.2, 4.6, 4.4, 1.3);
    x.fillStyle = "#fff"; x.font = `800 .8px ${font}`; x.fillText("SURABAYA", 0, 5.3);
    x.strokeStyle = "#fff"; x.lineWidth = 0.07;
    const stroke = (path: () => void) => { x.beginPath(); path(); x.stroke(); };
    x.strokeRect(-14, -7.5, 28, 15);
    stroke(() => { x.moveTo(0, -7.5); x.lineTo(0, 7.5); });
    stroke(() => x.arc(0, 0, 1.8, 0, 7));
    for (const k of [-1, 1]) {
      x.save();
      x.scale(k, 1);
      x.strokeRect(-14, -2.45, 5.8, 4.9);
      stroke(() => x.arc(-8.2, 0, 1.8, -Math.PI / 2, Math.PI / 2));
      x.setLineDash([0.35, 0.3]);
      stroke(() => x.arc(-8.2, 0, 1.8, Math.PI / 2, Math.PI * 1.5));
      x.setLineDash([]);
      const a = Math.asin(6.6 / 6.75);
      stroke(() => { x.moveTo(-14, -6.6); x.lineTo(-12.425 + 6.75 * Math.cos(a), -6.6); x.arc(-12.425, 0, 6.75, -a, a); x.lineTo(-14, 6.6); });
      stroke(() => x.arc(-12.425, 0, 1.25, -Math.PI / 2, Math.PI / 2));
      x.restore();
    }
    drawLogo(x, 0, 0, 3.2); // setelah garis, supaya garis tengah tidak memotong logo
  });
  put(new T.PlaneGeometry(FW, FH).rotateX(-Math.PI / 2), mat(0xffffff, { map: court, roughness: 0.32 }), scene, 0, 0.03, 0, false);
  box(mat(0x4a4d55), scene, 0, -0.12, 0, 72, 0.2, 58, false);

  /* ring basket */
  const orange = mat(0xe8541e);
  for (const k of [-1, 1]) {
    const G = new T.Group();
    G.scale.x = k;
    scene.add(G);
    box(orange, G, 17.1, 0.65, 0, 1.5, 1.3, 0.9);
    beams([[V3(16.9, 1.2, 0), V3(15.6, 3.1, 0), 0.28], [V3(15.6, 3.1, 0), V3(12.95, 3.35, 0), 0.2], [V3(17.3, 1.2, 0), V3(14.2, 3.9, 0), 0.1]], black, G, true);
    put(new T.BoxGeometry(0.05, 1.05, 1.8), mat(0xe9f2f8, { transparent: true, opacity: 0.45 }), G, 12.8, 3.43, 0);
    const line = (y0: number, z0: number, y1: number, z1: number, w: number, x = 12.77): [T.Vector3, T.Vector3, number] => [V3(x, y0, z0), V3(x, y1, z1), w];
    beams([
      line(2.9, -0.9, 2.9, 0.9, 0.07), line(3.96, -0.9, 3.96, 0.9, 0.05), line(2.9, -0.9, 3.96, -0.9, 0.05), line(2.9, 0.9, 3.96, 0.9, 0.05),
      line(3.1, -0.3, 3.1, 0.3, 0.04, 12.76), line(3.55, -0.3, 3.55, 0.3, 0.04, 12.76), line(3.1, -0.3, 3.55, -0.3, 0.04, 12.76), line(3.1, 0.3, 3.55, 0.3, 0.04, 12.76),
    ], white, G);
    put(new T.TorusGeometry(0.225, 0.022, 6, 20).rotateX(Math.PI / 2), orange, G, 12.425, 3.05, 0);
    put(new T.CylinderGeometry(0.22, 0.12, 0.42, 12, 4, true), new T.MeshBasicMaterial({ color: 0xffffff, wireframe: true }), G, 12.425, 2.83, 0, false);
    box(black, G, 13, 4.35, 0, 0.25, 0.55, 0.8);
    const clock = put(new T.PlaneGeometry(0.7, 0.45), glow(0xffffff, { map: textTexture(font, "24", 96, 64, "#0c0c10", "#ff4a2a") }), G, 12.86, 4.35, 0, false);
    clock.rotation.y = -Math.PI / 2;
    if (k < 0) clock.scale.x = -1;
  }

  /* papan pinggir lapangan, meja petugas, bangku pemain */
  const boards: Board[] = [];
  const board = (x: number, z: number, w: number, ry: number, seed: number) => {
    const map = adTexture(font, VENUE_NAME, w, seed);
    map.wrapS = T.RepeatWrapping;
    boards.push({ map, step: 1 / Math.max(1, Math.round(w / 4)) });
    put(new T.PlaneGeometry(w, 0.85), mat(0xffffff, { map, side: T.FrontSide }), scene, x, 0.45, z).rotation.y = ry;
    const back = put(new T.PlaneGeometry(w, 0.85), black, scene, x, 0.45, z);
    back.rotation.y = ry;
    back.translateZ(-0.04);
  };
  board(0, -10.5, 27, 0, 0);
  board(-9.5, 10.5, 8, Math.PI, 2);
  board(9.5, 10.5, 8, Math.PI, 1);
  board(18.6, 0, 14, -Math.PI / 2, 3);
  board(-18.6, 0, 14, Math.PI / 2, 4);
  box(mat(0x2d37a0), scene, 0, 0.4, 10.8, 7, 0.8, 0.8);
  const chair = mat(0x3f6fd8);
  for (let k = 0; k < 14; k++) {
    const x = k < 7 ? -12.6 + k * 0.72 : 8.3 + (k - 7) * 0.72;
    box(chair, scene, x, 0.45, 11.6, 0.5, 0.08, 0.5);
    box(chair, scene, x, 0.75, 11.86, 0.5, 0.55, 0.06);
  }

  return buildCourtside(scene, boards);
}
