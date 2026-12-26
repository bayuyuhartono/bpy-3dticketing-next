/* Pasca-proses: bayangan kontak (GTAO), pendar lampu, dan tone mapping film.
   Di HP dan perangkat yang kewalahan, scene digambar langsung tanpa efek ini. */
import * as T from "three";
import { EffectComposer } from "three/examples/jsm/postprocessing/EffectComposer.js";
import { GTAOPass } from "three/examples/jsm/postprocessing/GTAOPass.js";
import { OutputPass } from "three/examples/jsm/postprocessing/OutputPass.js";
import { RenderPass } from "three/examples/jsm/postprocessing/RenderPass.js";
import { UnrealBloomPass } from "three/examples/jsm/postprocessing/UnrealBloomPass.js";

/* Mutu turun kalau banyak frame telat selama kamera bergerak. Resolusi dulu, efek belakangan. */
const LATE = 20, SAMPLE = 24, SLOW = 34; // ms, frame, ms rata-rata
const WARMUP = 60; // frame awal masih terganggu loading, jangan dinilai
const SETTLE = 220; // ms diam sebelum gambar ditajamkan lagi
const STEPS = [1, 0.83, 0.67];

export const createPost = (renderer: T.WebGLRenderer, scene: T.Scene, cam: T.PerspectiveCamera) => {
  renderer.toneMapping = T.ACESFilmicToneMapping;
  const target = new T.WebGLRenderTarget(1, 1, { type: T.HalfFloatType, samples: 4 });
  const composer = new EffectComposer(renderer, target);
  const ao = new GTAOPass(scene, cam, 2, 2);
  const aoSize = ao.setSize.bind(ao);
  ao.setSize = (w, h) => aoSize(Math.ceil(w / 2), Math.ceil(h / 2)); // setengah resolusi sudah cukup halus
  const bloom = new UnrealBloomPass(new T.Vector2(2, 2), 0, 0.5, 1);
  composer.addPass(new RenderPass(scene, cam));
  composer.addPass(ao);
  composer.addPass(bloom);
  composer.addPass(new OutputPass());

  /* 2 = semua efek, 1 = tanpa GTAO, 0 = langsung */
  let level = matchMedia("(max-width: 760px), (pointer: coarse)").matches ? 0 : 2;
  const cap = level ? 1.5 : 2;
  let full = 1;
  let step = 0, ratio = 0, spent = 0, late = 0, frames = -WARMUP, movedAt = -Infinity, sharp = true;
  /* layar biasa (1x) tidak diturunkan lagi, nanti buram */
  const scaled = (k: number) => Math.max(Math.min(full, 1), full * STEPS[k]);
  const setRatio = (r: number) => {
    if (r === ratio) return;
    ratio = r;
    renderer.setPixelRatio(r);
    composer.setPixelRatio(r);
  };

  const judge = (ms: number) => {
    if (frames < 0) return void frames++;
    spent += ms;
    if (ms > LATE) late++;
    if (++frames < SAMPLE) return;
    if (late > SAMPLE * 0.4) {
      if (step < STEPS.length - 1 && scaled(step + 1) < scaled(step)) step++;
      else if (level && spent / frames > SLOW) level--;
    }
    spent = late = frames = 0;
  };

  return {
    setSize(w: number, h: number) {
      full = Math.min(devicePixelRatio || 1, cap); // bisa berubah kalau jendela pindah monitor
      setRatio(full);
      composer.setSize(w, h);
    },
    /** Kamera sudah berhenti tapi gambarnya masih resolusi rendah: perlu diulang. */
    settled: (now: number) => !sharp && now - movedAt > SETTLE,
    /** `ms` = jarak dari frame sebelumnya kalau kamera bergerak tanpa putus, selain itu 0 */
    render({ now, moving, ms, distance, strength }: { now: number; moving: boolean; ms: number; distance: number; strength: number }) {
      if (ms > 0 && ms < 250) judge(ms);
      if (moving) movedAt = now;
      sharp = now - movedAt > SETTLE || !step;
      setRatio(sharp ? full : scaled(step));
      if (!level) return renderer.render(scene, cam);
      ao.enabled = level === 2 && distance < 120; // dari jauh tidak kelihatan, padahal menggambar scene dua kali
      ao.updateGtaoMaterial({ radius: T.MathUtils.clamp(distance * 0.02, 0.5, 4), thickness: 1.5, distanceExponent: 1.4, scale: 1.2, samples: 12 });
      bloom.strength = strength;
      composer.render();
    },
    dispose() {
      ao.dispose();
      bloom.dispose();
      composer.dispose();
    },
  };
};
