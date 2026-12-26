/* Orang di lapangan dan sekitarnya: satu instanced mesh per bentuk ruas tubuh. */
import * as T from "three";
import { rnd } from "@/lib/booking/random";
import { V3, mat } from "@/lib/engine/kit";
import { drawLogo } from "./logo";
import { HEADS, createHuman, humansReady, printTexture, tintOf } from "./human";
import { figure, shapes, type Pose, type Role, type Segment, type Shape } from "./figure";

/** `long` = celana panjang, `sleeves` = lengan panjang, `bare` = singlet basket, `ink` = warna nomor punggung */
export type Kit = { shirt: string; shorts: string; socks: string; long?: boolean; sleeves?: boolean; bare?: boolean; trim?: string; ink?: string };
type Slot = { shape: Shape; index: number };
export type Person = { at: T.Matrix4; kit: Kit; skin: string; pose: Pose; segments: Segment[]; slots: Slot[]; moving: boolean; shadow: number };

const SKIN = ["#a9714b", "#8d5a3b", "#c08a62", "#b87d55"], HAIR = ["#17120f", "#1f1813", "#0f0d0c"];
const UP = V3(0, 1, 0), SHAPES: Shape[] = ["limb", "torso", "ball"];
const placed = (x: number, y: number, z: number, ry: number, size: number) =>
  new T.Matrix4().compose(V3(x, y, z), new T.Quaternion().setFromAxisAngle(UP, ry), V3(size, size, size));

const colorOf = (role: Role, { kit, skin }: Pick<Person, "kit" | "skin">, hair: string) => {
  switch (role) {
    case "shirt": return kit.shirt;
    case "sleeve": return kit.bare ? skin : kit.shirt;
    case "forearm": return kit.sleeves ? kit.shirt : skin;
    case "shorts": return kit.shorts;
    case "thigh": return kit.long ? kit.shorts : skin;
    case "sock": return kit.long ? kit.shorts : kit.socks;
    case "shoe": return kit.long ? "#1a1a1c" : "#e9e9ea";
    case "hair": return hair;
    default: return skin;
  }
};

type Parts = { pose(p: Person, phase: number, stride: number): void; commit(): void };

/** Model manusia bertekstur dan bertulang. */
const buildModels = (scene: T.Scene, people: Person[]): Parts => {
  const numbers = new Map<Kit, number>(), models = new Map<Person, ReturnType<typeof createHuman>>();
  people.forEach((p, i) => {
    const { kit } = p, basket = !!kit.bare;
    let print: T.Texture | undefined;
    if (kit.ink) {
      const n = (numbers.get(kit) ?? 0) + 1;
      numbers.set(kit, n);
      const dark = new T.Color(kit.shirt).getHSL({ h: 0, s: 0, l: 0 }).l < 0.6;
      print = printTexture(basket ? n * 3 + 1 : n + 1, kit.ink, (x, cx, cy, w) => drawLogo(x, cx, cy, w, dark), basket);
    }
    const human = createHuman({
      body: basket ? "basket" : "soccer", look: kit, head: Math.floor(rnd(i, 124) * HEADS.length), tint: tintOf(rnd(i, 125)), print, moving: p.moving,
    });
    human.pose(p.pose);
    p.at.decompose(human.root.position, human.root.quaternion, human.root.scale);
    scene.add(human.root);
    models.set(p, human);
  });
  return {
    pose(p, phase, stride) {
      const human = models.get(p)!;
      human.pose(p.pose, phase, stride);
      p.at.decompose(human.root.position, human.root.quaternion, human.root.scale);
    },
    commit() {},
  };
};

/** Bentuk sederhana untuk kerumunan jauh, atau kalau model tidak bisa dimuat. */
const buildShapes = (scene: T.Scene, people: Person[]): Parts => {
  const geometry = shapes(12), color = new T.Color(), m = new T.Matrix4();
  /* yang bergerak dipisah: peta bayangan tidak digambar ulang tiap frame */
  const make = (moving: boolean) => {
    const group = people.filter((p) => p.moving === moving);
    return Object.fromEntries(SHAPES.map((shape) => {
      const count = group.reduce((a, p) => a + p.segments.filter((s) => s.shape === shape).length, 0);
      const im = new T.InstancedMesh(geometry[shape], mat(0xffffff, { roughness: 0.78 }), count);
      let i = 0;
      for (const p of group) {
        const hair = HAIR[Math.floor(rnd(i, 123) * HAIR.length)];
        p.segments.forEach((s, k) => {
          if (s.shape !== shape) return;
          p.slots[k] = { shape, index: i };
          im.setMatrixAt(i, m.multiplyMatrices(p.at, s.matrix));
          im.setColorAt(i++, color.set(colorOf(s.role, p, hair)));
        });
      }
      im.castShadow = !moving;
      im.receiveShadow = true;
      im.frustumCulled = !moving;
      scene.add(im);
      return [shape, im];
    })) as unknown as Record<Shape, T.InstancedMesh>;
  };
  make(false);
  const live = make(true);
  return {
    pose(p, phase, stride) {
      figure(p.pose, phase, stride).forEach((s, k) => {
        const { shape, index } = p.slots[k];
        live[shape].setMatrixAt(index, m.multiplyMatrices(p.at, s.matrix));
      });
    },
    commit() {
      for (const im of Object.values(live)) im.instanceMatrix.needsUpdate = true;
    },
  };
};

export const createPeople = (size = 1.06, simple = false) => {
  const people: Person[] = [];

  const person = (x: number, z: number, ry: number, kit: Kit, pose: Pose = "stand", y = 0, moving = false) => {
    const n = people.length, tall = size * (0.96 + rnd(n, 121) * 0.08);
    const p: Person = {
      at: placed(x, y, z, ry, tall), kit, moving, shadow: 0, slots: [],
      skin: SKIN[Math.floor(rnd(n, 122) * SKIN.length)],
      pose,
      segments: figure(pose),
    };
    people.push(p);
    return p;
  };

  /** Panggil sekali setelah semua orang ditambahkan. */
  const build = (scene: T.Scene) => {
    const m = new T.Matrix4();
    const parts = !simple && humansReady() ? buildModels(scene, people) : buildShapes(scene, people);

    /* bayangan lembut di kaki pemain, ikut bergerak */
    const movers = people.filter((p) => p.moving);
    const blobs = new T.InstancedMesh(
      new T.CircleGeometry(0.5, 20).rotateX(-Math.PI / 2),
      new T.MeshBasicMaterial({ color: 0x000000, transparent: true, opacity: 0.3, depthWrite: false }),
      movers.length,
    );
    blobs.frustumCulled = false;
    movers.forEach((p, i) => {
      p.shadow = i;
      blobs.setMatrixAt(i, m.makeTranslation(p.at.elements[12], p.at.elements[13] + 0.06, p.at.elements[14]));
    });
    scene.add(blobs);

    return {
      move(p: Person, x: number, z: number, ry: number, phase: number, stride: number) {
        const tall = V3().setFromMatrixScale(p.at).x;
        p.at = placed(x, p.at.elements[13], z, ry, tall);
        parts.pose(p, phase, stride);
        blobs.setMatrixAt(p.shadow, m.makeTranslation(x, p.at.elements[13] + 0.06, z));
      },
      commit() {
        parts.commit();
        blobs.instanceMatrix.needsUpdate = true;
      },
    };
  };

  return { person, build };
};
