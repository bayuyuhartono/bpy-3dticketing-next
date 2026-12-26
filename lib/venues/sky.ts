/* Langit prosedural, sekaligus sumber cahaya pantul untuk semua material. */
import * as T from "three";
import { rnd } from "@/lib/booking/random";
import { canvasTexture } from "@/lib/engine/kit";

const smooth = (t: number) => t * t * (3 - 2 * t);
const noise = (x: number, y: number) => {
  const i = Math.floor(x), j = Math.floor(y), u = smooth(x - i), v = smooth(y - j);
  const a = rnd(i, j, 91), b = rnd(i + 1, j, 91), c = rnd(i, j + 1, 91), d = rnd(i + 1, j + 1, 91);
  return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
};
const fbm = (x: number, y: number) => {
  let sum = 0, amp = 0.5;
  for (let k = 0; k < 5; k++, amp /= 2, x = x * 2.03 + 17, y = y * 2.03 + 31) sum += amp * noise(x, y);
  return sum;
};
const rgb = (hex: string) => new T.Color().setStyle(hex, T.LinearSRGBColorSpace).toArray().map((v) => v * 255);

type Colors = { top: string; middle: string; horizon: string; ground: string };

/** Peta equirect: awan diproyeksikan ke bidang datar supaya mengecil ke arah cakrawala. */
export const skyTexture = ({ top, middle, horizon, ground }: Colors, kind: "clouds" | "stars") =>
  canvasTexture(1024, 512, (x, W, H) => {
    const image = x.createImageData(W, H), [a, b, c, g] = [top, middle, horizon, ground].map(rgb);
    for (let j = 0; j < H; j++) {
      const theta = ((j + 0.5) / H) * Math.PI, y = Math.cos(theta), r = Math.sin(theta);
      for (let i = 0; i < W; i++) {
        const o = (j * W + i) * 4, phi = (i / W) * Math.PI * 2;
        let cloud = 0;
        if (kind === "clouds" && y > 0.015) {
          const k = 1.5 / (y + 0.16), n = fbm(Math.cos(phi) * r * k + 40, Math.sin(phi) * r * k + 40);
          cloud = smooth(Math.min(1, Math.max(0, (n - 0.47) / 0.24))) * Math.min(1, y * 7) * 0.92;
        } else if (kind === "stars" && y > 0.12 && rnd(i, j, 92) > 0.9985) cloud = rnd(i, j, 93) * 0.7;
        for (let q = 0; q < 3; q++) {
          const t = Math.min(1, Math.abs(y) * 2.1);
          const base = y < -0.03 ? g[q] : t < 0.45 ? c[q] + ((b[q] - c[q]) * t) / 0.45 : b[q] + ((a[q] - b[q]) * (t - 0.45)) / 0.55;
          image.data[o + q] = base + (250 - base) * cloud;
        }
        image.data[o + 3] = 255;
      }
    }
    x.putImageData(image, 0, 0);
  });

/** Pantulan ruangan tertutup: langit-langit gelap dengan deretan lampu. */
export const hallTexture = () =>
  canvasTexture(512, 256, (x, W, H) => {
    x.fillStyle = "#4b3b2e"; x.fillRect(0, 0, W, H);
    x.fillStyle = "#6d6f78"; x.fillRect(0, H * 0.4, W, H * 0.2);
    x.fillStyle = "#a88355"; x.fillRect(0, H * 0.6, W, H * 0.4);
    x.fillStyle = "#ffffff";
    for (let k = 0; k < 16; k++) x.fillRect(k * 32 + 6, H * 0.2, 20, 12);
  });

export const environmentFrom = (renderer: T.WebGLRenderer, texture: T.Texture) => {
  const pmrem = new T.PMREMGenerator(renderer);
  const map = pmrem.fromEquirectangular(texture).texture;
  pmrem.dispose();
  return map;
};
