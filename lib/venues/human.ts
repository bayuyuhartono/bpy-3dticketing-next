/* Model manusia Microsoft Rocketbox (MIT, lihat public/people/LICENSE.txt), sudah diringkas:
   satu rangka 22 tulang, badan bola/basket, dan tiga kepala. Baju diwarnai di shader lewat masker. */
import * as T from "three";
import { V3 } from "@/lib/engine/kit";
import { joints, type Pose } from "./figure";

type Mesh = "soccer" | "basket" | "headA" | "headB" | "headC" | "locks" | "soccerLow" | "headALow" | "headBLow" | "headCLow";
type Bone = { name: string; parent: number; p: [number, number, number]; q: [number, number, number, number] };
type Header = { bones: Bone[]; meshes: Record<Mesh, { verts: number; count: number } & Record<"p" | "n" | "u" | "j" | "w" | "i", number>> };
type Assets = { bones: Bone[]; geometry: Record<Mesh, T.BufferGeometry>; texture: Record<string, T.Texture> };

export const HEADS = ["A", "B", "C"] as const;
let assets: Assets | undefined;
export const humansReady = () => !!assets;

const COLOR = ["soccer", "basket", "headA", "headB", "headC", "locks"];
const DATA = ["soccer-mask", "basket-mask", "soccer-normal", "basket-normal", "headA-normal", "headB-normal", "headC-normal"];

/** Kalau gagal dimuat, orang tetap tampil dengan bentuk sederhana dari figure.ts. */
export const loadHumans = async () => {
  if (assets) return;
  try {
    const loader = new T.TextureLoader();
    const [buffer, ...textures] = await Promise.all([
      fetch("/people/people.bin").then((r) => {
        if (!r.ok) throw new Error(String(r.status));
        return r.arrayBuffer();
      }),
      ...[...COLOR, ...DATA].map((n) => loader.loadAsync(`/people/${n}.webp`)),
    ]);
    const size = new DataView(buffer).getUint32(0, true), base = 4 + size;
    const { bones, meshes } = JSON.parse(new TextDecoder().decode(new Uint8Array(buffer, 4, size))) as Header;
    const geometry = Object.fromEntries(Object.entries(meshes).map(([name, m]) => {
      const g = new T.BufferGeometry();
      g.setAttribute("position", new T.BufferAttribute(Float32Array.from(new Int16Array(buffer, base + m.p, m.verts * 3), (v) => (v / 32767) * 2), 3));
      g.setAttribute("normal", new T.BufferAttribute(new Int8Array(buffer, base + m.n, m.verts * 3), 3, true));
      g.setAttribute("uv", new T.BufferAttribute(new Uint16Array(buffer, base + m.u, m.verts * 2), 2, true));
      g.setAttribute("skinIndex", new T.BufferAttribute(new Uint8Array(buffer, base + m.j, m.verts * 4), 4));
      g.setAttribute("skinWeight", new T.BufferAttribute(new Uint8Array(buffer, base + m.w, m.verts * 4), 4, true));
      g.setIndex(new T.BufferAttribute(new Uint16Array(buffer, base + m.i, m.count), 1));
      return [name, g];
    })) as Record<Mesh, T.BufferGeometry>;
    const texture = Object.fromEntries([...COLOR, ...DATA].map((n, i) => {
      const t = textures[i];
      t.flipY = false;
      t.anisotropy = 4;
      if (COLOR.includes(n)) t.colorSpace = T.SRGBColorSpace;
      return [n, t];
    }));
    assets = { bones, geometry, texture };
  } catch {}
};

/* ---------- Rangka ---------- */
const X = V3(1, 0, 0), ONE = V3(1, 1, 1);
const quat = (q: Bone["q"]) => new T.Quaternion(...q);

const createRig = () => {
  const { bones } = assets!;
  const rest = bones.map((b) => ({ p: V3(...b.p), q: quat(b.q) }));
  const id = (name: string) => bones.findIndex((b) => b.name === name);
  const inverses = rest.map(({ p, q }) => new T.Matrix4().compose(p, q, ONE).invert());
  const offset = bones.map((b, i) => (b.parent < 0 ? rest[i].p : rest[i].p.clone().sub(rest[b.parent].p).applyQuaternion(rest[b.parent].q.clone().invert())));
  const aim = (from: string, to: string) => rest[id(to)].p.clone().sub(rest[id(from)].p).normalize();
  const limbs = (["L", "R"] as const).map((s) => ({
    k: s === "L" ? 1 : -1,
    thigh: { i: id(`${s}_Thigh`), dir: aim(`${s}_Thigh`, `${s}_Calf`) },
    calf: { i: id(`${s}_Calf`), dir: aim(`${s}_Calf`, `${s}_Foot`) },
    foot: id(`${s}_Foot`),
    arm: { i: id(`${s}_UpperArm`), dir: aim(`${s}_UpperArm`, `${s}_Forearm`) },
    fore: { i: id(`${s}_Forearm`), dir: aim(`${s}_Forearm`, `${s}_Hand`) },
  }));
  const chest = id("Spine1"), head = id("Head");
  const turn = bones.map(() => new T.Quaternion()), world = bones.map(() => new T.Quaternion()), target = V3(), inv = new T.Quaternion();

  /** Hitung rotasi lokal tiap tulang untuk satu pose. `turn` = putaran dari posisi istirahat di ruang tubuh. */
  const pose = (list: T.Object3D[], kind: Pose, phase = 0, stride = 0) => {
    const { hip, lean, run, side } = joints(kind, phase, stride);
    const set = new Set<number>([chest, head]);
    turn[chest].setFromAxisAngle(X, lean);
    turn[head].setFromAxisAngle(X, lean * 0.25);
    for (const l of limbs) {
      const j = side(l.k), swing = ({ i, dir }: { i: number; dir: T.Vector3 }, angle: number, out: number) => {
        turn[i].setFromUnitVectors(dir, target.set(out, -Math.cos(angle), Math.sin(angle)).normalize());
        set.add(i);
      };
      swing(l.thigh, j.thigh, l.k * (kind === "sit" ? 0.14 : 0.03));
      swing(l.calf, j.thigh - j.knee, 0);
      swing(l.arm, j.arm + lean * 0.5, l.k * (0.2 + run * 0.08));
      swing(l.fore, j.arm + j.elbow, -l.k * (kind === "stand" || kind === "cheer" ? 0.02 : 0.25));
      turn[l.foot].setFromAxisAngle(X, kind === "kneel" && l.k < 0 ? 1.2 : Math.max(0, j.knee - j.thigh) * 0.8 * run);
      set.add(l.foot);
    }
    bones.forEach((b, i) => {
      if (!set.has(i)) {
        if (b.parent < 0) turn[i].identity();
        else turn[i].copy(turn[b.parent]);
      }
      world[i].multiplyQuaternions(turn[i], rest[i].q);
      if (b.parent < 0) list[i].quaternion.copy(world[i]);
      else list[i].quaternion.multiplyQuaternions(inv.copy(world[b.parent]).invert(), world[i]);
      list[i].position.copy(offset[i]);
    });
    list[0].position.y += kind !== "sit" && kind !== "kneel" ? hip - 0.93 : kind === "sit" ? 0.54 - 0.895 : 0.47 - 0.895;
  };

  const make = () => {
    const list = bones.map(() => new T.Bone());
    bones.forEach((b, i) => { if (b.parent >= 0) list[b.parent].add(list[i]); });
    return { list, skeleton: new T.Skeleton(list, inverses) };
  };
  return { pose, make };
};
let rig: ReturnType<typeof createRig> | undefined;

/* ---------- Material ---------- */
export type Look = { shirt: string; shorts: string; socks: string; trim?: string; long?: boolean; sleeves?: boolean };
const RECT = {
  /* pusat dan ukuran cetakan di UV: punggung (terbalik) lalu dada */
  soccer: [[0.5, 0.285, 0.2, 0.2], [0.5, 0.665, 0.2, 0.2]],
  basket: [[0.5, 0.25, 0.22, 0.22], [0.5, 0.71, 0.22, 0.22]],
} as const;

const clothShader = `
  vec3 kitCloth(vec3 base, vec2 uv, vec3 shirt, vec3 shorts, vec3 trim, vec2 cover, vec3 tint) {
    vec3 k = texture2D(kitMask, uv).rgb;
    float top = smoothstep(.62, .85, k.r), edge = smoothstep(.2, .4, k.r);
    float low = smoothstep(.62, .85, k.g), fore = smoothstep(.2, .4, k.g);
    float sock = smoothstep(.62, .85, k.b), thigh = smoothstep(.2, .4, k.b);
    /* lapisan ditumpuk berurutan; yang bernilai penuh selalu menimpa yang setengah */
    vec3 skin = base.r > base.b * 1.3 ? base * tint : base;
    vec3 color = mix(skin, shirt * .62, fore * cover.y);
    color = mix(color, shorts * .62, thigh * cover.x);
    color = mix(color, base * mix(kitSocks, shorts, cover.x), sock);
    color = mix(color, base * shorts, low);
    color = mix(color, base * trim, edge);
    #ifdef KIT_PRINT
      for (int i = 0; i < 2; i++) {
        vec4 r = kitRect[i];
        vec2 q = (uv - r.xy) / r.zw + .5;
        if (i == 0) q = 1. - q;
        if (q.x > 0. && q.x < 1. && q.y > 0. && q.y < 1.) {
          vec4 ink = texture2D(kitPrint, vec2(q.x, (q.y + float(i)) * .5));
          shirt = mix(shirt, ink.rgb, ink.a);
        }
      }
    #endif
    return mix(color, base * shirt, top);
  }`;
const HEADER = `
  uniform sampler2D kitMask; uniform vec3 kitSocks;
  #ifdef KIT_PRINT
    uniform sampler2D kitPrint; uniform vec4 kitRect[2];
  #endif`;
const TINTS = [[1, 1, 1], [0.8, 0.74, 0.7], [0.92, 0.88, 0.85], [0.66, 0.58, 0.54]] as const;
export const tintOf = (n: number) => TINTS[Math.floor(n * TINTS.length) % TINTS.length];

const surface = (name: string) => {
  const { texture } = assets!;
  return new T.MeshStandardMaterial({
    map: texture[name], normalMap: texture[`${name}-normal`], normalScale: new T.Vector2(1, 1), roughness: 0.72, envMapIntensity: 0.5,
  });
};

const bodyMaterial = (body: "soccer" | "basket", look: Look, tint: readonly number[], print?: T.Texture) => {
  const m = surface(body);
  if (print) m.defines = { ...m.defines, KIT_PRINT: "" };
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, {
      kitMask: { value: assets!.texture[`${body}-mask`] }, kitShirt: { value: new T.Color(look.shirt) }, kitShorts: { value: new T.Color(look.shorts) },
      kitSocks: { value: new T.Color(look.socks) }, kitTrim: { value: new T.Color(look.trim ?? look.shirt) }, kitTint: { value: V3(...(tint as [number, number, number])) },
      kitLong: { value: new T.Vector2(Number(!!look.long), Number(!!look.sleeves)) },
      kitPrint: { value: print ?? null }, kitRect: { value: RECT[body].map((r) => new T.Vector4(...r)) },
    });
    s.fragmentShader = s.fragmentShader
      .replace("#include <common>", `#include <common>\n${HEADER}\nuniform vec3 kitShirt, kitShorts, kitTrim, kitTint; uniform vec2 kitLong;\n${clothShader}`)
      .replace("#include <map_fragment>", "#include <map_fragment>\ndiffuseColor.rgb = kitCloth(diffuseColor.rgb, vMapUv, kitShirt, kitShorts, kitTrim, kitLong, kitTint);");
  };
  m.customProgramCacheKey = () => (print ? "kit-print" : "kit");
  return m;
};

/** Cetakan jersey: nomor di punggung, logo dan nomor kecil di dada. */
export const printTexture = (number: number, ink: string, logo: (x: CanvasRenderingContext2D, cx: number, cy: number, w: number) => void, basket: boolean) => {
  const c = document.createElement("canvas");
  c.width = 256;
  c.height = 512;
  const x = c.getContext("2d")!;
  x.fillStyle = ink;
  x.textAlign = "center";
  x.textBaseline = "middle";
  x.font = '900 190px "Arial Narrow", Arial, sans-serif';
  x.fillText(String(number), 128, 150, 210);
  x.font = '900 34px "Arial Narrow", Arial, sans-serif';
  x.fillText("SURABAYA", 128, 30, 220);
  if (basket) {
    logo(x, 128, 290, 190);
    x.font = '900 150px "Arial Narrow", Arial, sans-serif';
    x.fillText(String(number), 128, 425, 190);
  } else logo(x, 128, 370, 230);
  const t = new T.CanvasTexture(c);
  t.flipY = false;
  t.colorSpace = T.SRGBColorSpace;
  return t;
};

/* ---------- Orang tunggal (bertulang) ---------- */
export const createHuman = (o: { body: "soccer" | "basket"; look: Look; head: number; tint: readonly number[]; print?: T.Texture; moving: boolean }) => {
  rig ??= createRig();
  const { geometry, texture } = assets!;
  const root = new T.Group(), { list, skeleton } = rig.make(), name = `head${HEADS[o.head]}` as const;
  root.add(list[0]);
  const put = (g: T.BufferGeometry, m: T.Material) => {
    const mesh = new T.SkinnedMesh(g, m);
    mesh.bind(skeleton, new T.Matrix4());
    mesh.castShadow = !o.moving;
    mesh.receiveShadow = true;
    mesh.frustumCulled = false;
    root.add(mesh);
  };
  put(geometry[o.body], bodyMaterial(o.body, o.look, o.tint, o.print));
  const face = surface(name);
  face.color.setRGB(...(o.tint as [number, number, number]));
  put(geometry[name], face);
  if (name === "headB") put(geometry.locks, new T.MeshStandardMaterial({ map: texture.locks, alphaTest: 0.35, side: T.DoubleSide, roughness: 0.9, envMapIntensity: 0.4 }));
  return { root, pose: (kind: Pose, phase = 0, stride = 0) => rig!.pose(list, kind, phase, stride) };
};

/* ---------- Penonton dekat (posenya dipanggang, instanced) ---------- */
const baked = new Map<string, T.BufferGeometry>();
export const bakedGeometry = (name: "soccerLow" | "headALow" | "headBLow" | "headCLow", pose: Pose) => {
  /* model aslinya 1,80 m; penonton dibuat sekitar 1,66 m */
  const key = `${name} ${pose}`, ready = baked.get(key);
  if (ready) return ready;
  rig ??= createRig();
  const { list, skeleton } = rig.make(), source = assets!.geometry[name];
  rig.pose(list, pose);
  list[0].updateMatrixWorld(true);
  const mesh = new T.SkinnedMesh(source);
  mesh.bind(skeleton, new T.Matrix4());
  const p = source.attributes.position, position = new Float32Array(p.count * 3), v = V3();
  for (let i = 0; i < p.count; i++) mesh.applyBoneTransform(i, v.fromBufferAttribute(p, i)).multiplyScalar(0.92).toArray(position, i * 3);
  const g = new T.BufferGeometry();
  g.setAttribute("position", new T.BufferAttribute(position, 3));
  g.setAttribute("uv", source.attributes.uv);
  g.setIndex(source.index);
  g.computeVertexNormals();
  baked.set(key, g);
  return g;
};

const SEED = `
  varying float vSeed;
  vec3 seedTint() { float s = fract(vSeed * 7.3); return s < .3 ? vec3(1.) : s < .6 ? vec3(.8, .74, .7) : s < .85 ? vec3(.92, .88, .85) : vec3(.66, .58, .54); }`;
type Shader = Parameters<T.Material["onBeforeCompile"]>[0];
/** Warna instance = baju; celana, lengan, dan warna kulit diacak dari posisi kursi. */
export const crowdMaterial = (part: "soccer" | "headA" | "headB" | "headC", sway: (s: Shader) => void) => {
  const m = surface(part), body = part === "soccer";
  m.onBeforeCompile = (s) => {
    sway(s);
    s.vertexShader = s.vertexShader
      .replace("#include <common>", "#include <common>\nvarying float vSeed;")
      .replace("#include <begin_vertex>", "#include <begin_vertex>\nvSeed = fract(sin(dot(instanceMatrix[3].xz, vec2(12.99, 78.23))) * 43758.5);");
    if (body)
      Object.assign(s.uniforms, {
        kitMask: { value: assets!.texture["soccer-mask"] }, kitSocks: { value: new T.Color(0x222222) },
      });
    s.fragmentShader = s.fragmentShader
      .replace("#include <common>", `#include <common>\n${SEED}\n${body ? HEADER + clothShader : ""}`)
      .replace("#include <color_fragment>", body
        ? `vec3 dim = diffuse;
           float s = fract(vSeed * 31.7);
           vec3 pants = s < .3 ? vec3(.02, .022, .03) : s < .6 ? vec3(.03, .05, .1) : s < .8 ? vec3(.09, .07, .05) : vec3(.16, .15, .14);
           float t = fract(vSeed * 17.9);
           vec3 trim = t < .7 ? vColor : t < .85 ? vec3(.75) : vColor * .35;
           diffuseColor.rgb = kitCloth(sampledDiffuseColor.rgb, vMapUv, vColor, pants, trim, vec2(1., step(.72, fract(vSeed * 53.1))), seedTint()) * dim;`
        : "diffuseColor.rgb *= seedTint();");
  };
  m.customProgramCacheKey = () => (body ? "seat-body" : "seat-head");
  return m;
};
