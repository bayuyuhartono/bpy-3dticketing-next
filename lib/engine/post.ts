/* Pasca-proses: bayangan kontak (GTAO), pendar lampu, dan tone mapping film.
   Di HP dan perangkat yang kewalahan, scene digambar langsung tanpa efek ini. */
import * as T from "three";
import { EffectComposer } from "three/examples/jsm/postprocessing/EffectComposer.js";
import { GTAOPass } from "three/examples/jsm/postprocessing/GTAOPass.js";
import { OutputPass } from "three/examples/jsm/postprocessing/OutputPass.js";
import { RenderPass } from "three/examples/jsm/postprocessing/RenderPass.js";
import { UnrealBloomPass } from "three/examples/jsm/postprocessing/UnrealBloomPass.js";

const SLOW = 34, SAMPLE = 45; // rata-rata ms per frame, selama sekian frame berturut-turut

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
  let spent = 0, frames = 0;

  return {
    setSize(w: number, h: number) {
      composer.setPixelRatio(Math.min(renderer.getPixelRatio(), 1.5));
      composer.setSize(w, h);
    },
    /** `ms` = jarak dari frame sebelumnya kalau berurutan, supaya mutu bisa turun sendiri */
    render(distance: number, strength: number, ms: number) {
      if (level && ms > 0 && ms < 250) {
        spent += ms;
        if (++frames === SAMPLE) {
          if (spent / frames > SLOW) level--;
          spent = frames = 0;
        }
      }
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
