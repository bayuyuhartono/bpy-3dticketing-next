/* Logo Stagy untuk tekstur 3D. Dimuat dulu sebelum scene dibuat, karena kanvas digambar sekali. */
import light from "@/components/brand/stagy-light.png";
import file from "@/components/brand/stagy.png";

let image: HTMLImageElement | undefined, pale: HTMLImageElement | undefined;

const load = (src: string) => {
  const i = new Image();
  i.src = src;
  return i;
};

export const loadLogo = () => {
  image = load(file.src);
  pale = load(light.src);
  return Promise.all([image.decode(), pale.decode()]).catch(() => {});
};

/** Gambar logo berpusat di (x, y); diam saja kalau gambarnya gagal dimuat. */
export const drawLogo = (ctx: CanvasRenderingContext2D, x: number, y: number, width: number, onDark = false) => {
  const logo = onDark ? pale : image;
  if (!logo?.naturalWidth) return;
  const height = (width * logo.naturalHeight) / logo.naturalWidth;
  ctx.drawImage(logo, x - width / 2, y - height / 2, width, height);
};
