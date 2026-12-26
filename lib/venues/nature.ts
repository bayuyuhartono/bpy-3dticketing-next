/* Daun, batang, dan rumput. */
import * as T from "three";
import { mergeGeometries, mergeVertices } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { rnd } from "@/lib/booking/random";
import { canvasTexture, mat } from "@/lib/engine/kit";

/** Tajuk tak beraturan berjari-jari kira-kira 1, dari beberapa gumpalan. */
export const canopy = (clumps: number, detail: number) => {
  const list = Array.from({ length: clumps }, (_, i) => {
    const g = new T.IcosahedronGeometry(1, detail);
    const p = g.attributes.position, v = new T.Vector3();
    const size = i ? 0.42 + rnd(i, 101) * 0.24 : 0.74, a = i * 2.4, far = i ? 0.52 : 0;
    for (let k = 0; k < p.count; k++) {
      v.fromBufferAttribute(p, k);
      const q = v.clone().multiplyScalar(5).round();
      v.multiplyScalar(size * (0.84 + rnd(q.x + 50, q.y + 50, q.z + i * 13) * 0.34));
      p.setXYZ(k, v.x + Math.cos(a) * far, v.y + (rnd(i, 102) - 0.35) * far * 1.5, v.z + Math.sin(a) * far);
    }
    g.deleteAttribute("normal");
    const uv = g.attributes.uv;
    for (let k = 0; k < uv.count; k++) uv.setXY(k, uv.getX(k) * 5, uv.getY(k) * 3);
    return g;
  });
  const g = mergeVertices(mergeGeometries(list));
  g.computeVertexNormals();
  return g;
};

export const leafMaterial = () =>
  mat(0xffffff, {
    roughness: 1,
    map: canvasTexture(256, 256, (x) => {
      x.fillStyle = "#b4b4b4";
      x.fillRect(0, 0, 256, 256);
      for (let k = 0; k < 2600; k++) {
        const v = Math.floor(70 + rnd(k, 103) * 185);
        x.fillStyle = `rgb(${v},${v},${Math.floor(v * 0.82)})`;
        x.beginPath();
        x.ellipse(rnd(k, 104) * 256, rnd(k, 105) * 256, 5, 2.2, rnd(k, 106) * 3, 0, 7);
        x.fill();
      }
    }, [1, 1]),
  });

/** Lapisan helai rumput di atas gambar lapangan. */
export const grass = (width: number, depth: number, tile: number) => {
  const map = canvasTexture(512, 512, (x) => {
    for (let k = 0; k < 22000; k++) {
      const X = rnd(k, 107) * 512, Y = rnd(k, 108) * 512, a = rnd(k, 109) * 6.28, l = 3 + rnd(k, 110) * 6;
      x.strokeStyle = k % 2 ? "rgba(214,240,150,.2)" : "rgba(10,40,8,.26)";
      x.beginPath(); x.moveTo(X, Y); x.lineTo(X + Math.cos(a) * l, Y + Math.sin(a) * l); x.stroke();
    }
  }, [width / tile, depth / tile]);
  return new T.Mesh(new T.PlaneGeometry(width, depth).rotateX(-Math.PI / 2), mat(0xffffff, { map, transparent: true, depthWrite: false, roughness: 1 }));
};
