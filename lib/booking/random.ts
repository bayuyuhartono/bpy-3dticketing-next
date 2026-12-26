/** Angka acak deterministik 0..1, supaya status kursi selalu sama. */
export const rnd = (a: number, b = 0, c = 0) => {
  let h = (a * 374761393 + b * 668265263 + c * 2147483647 + 1013904223) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
};
export const rupiah = (n: number) => "Rp" + n.toLocaleString("id-ID");
