/* Atap yang memudar saat sudut pandang butuh melihat ke dalam. */
import * as T from "three";

export const createFade = (group: T.Object3D, speed = 2) => {
  /* opacity asli tiap material, supaya bisa dipulihkan setelah memudar */
  const materials = new Map<T.Material, { opacity: number; transparent: boolean }>(), casts = new Map<T.Object3D, boolean>();
  group.traverse((o) => {
    if (!(o instanceof T.Mesh)) return;
    casts.set(o, o.castShadow);
    const m = o.material as T.Material;
    materials.set(m, { opacity: m.opacity, transparent: m.transparent });
  });
  let now = 1, solid = true;
  /** `onShadow` dipanggil saat bayangan atap muncul atau hilang. Hasil true = perlu digambar ulang. */
  return (want: number, dt: number, still: boolean, onShadow: () => void) => {
    if (now === want) return false;
    now = still ? want : now + Math.sign(want - now) * Math.min(Math.abs(want - now), dt * speed);
    group.visible = now > 0.01;
    for (const [m, original] of materials) {
      const transparent = now < 1 || original.transparent;
      if (m.transparent !== transparent) {
        m.transparent = transparent;
        m.needsUpdate = true;
      }
      m.opacity = original.opacity * now;
      m.depthWrite = now > 0.6;
    }
    if (now > 0.5 !== solid) {
      solid = !solid;
      for (const [o, cast] of casts) o.castShadow = solid && cast;
      onShadow();
    }
    return true;
  };
};
