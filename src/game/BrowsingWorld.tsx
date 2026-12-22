import { useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import { Billboard } from "@react-three/drei";
import * as THREE from "three";
import { boxUV, merge, paint, paintFn, ribbon, rng, xf, type V3 } from "./geo";
import { box, clothMat, cylg, rod, sph } from "./clothKit";
import { cached, Instanced, useDisposable, type Placement } from "./props";
import { useMats } from "./materials";
import { radialGlow } from "./glowTextures";
import { compassRoseTexture } from "./BrowsingProps";
import {
  EXIT_PORTAL_B,
  ISLAND,
  islandSdf,
  LIGHTHOUSE,
  PADS_B,
  PATHS_B,
  PLAZA_B,
  ROCKS_SAND,
  sandHeight,
  WATER_Y,
} from "../data/browsingLayout";

// ---------------------------------------------------------------- sea

const f = (n: number) => n.toFixed(3);

const SEA_VERT = /* glsl */ `
varying vec3 vWorld;
void main() {
  vec4 w = modelMatrix * vec4(position, 1.0);
  vWorld = w.xyz;
  gl_Position = projectionMatrix * viewMatrix * w;
}`;

const SEA_FRAG = /* glsl */ `
uniform float uTime;
uniform vec3 uShallow;
uniform vec3 uDeep;
uniform vec3 uHaze;
uniform vec3 uSun;
varying vec3 vWorld;
float hash(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float vnoise(vec2 p){
  vec2 i = floor(p); vec2 f = fract(p); f = f*f*(3.0-2.0*f);
  return mix(mix(hash(i), hash(i+vec2(1.0,0.0)), f.x), mix(hash(i+vec2(0.0,1.0)), hash(i+vec2(1.0,1.0)), f.x), f.y);
}
float sdIsland(vec2 p){
  vec2 q = abs(p - vec2(${f(ISLAND.cx)}, ${f(ISLAND.cz)})) - vec2(${f(ISLAND.hx - ISLAND.r)}, ${f(ISLAND.hz - ISLAND.r)});
  return length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - ${f(ISLAND.r)};
}
void main() {
  vec2 p = vWorld.xz;
  float t = uTime;
  // analytic gradient of a sum of travelling sine waves
  vec2 g = vec2(0.0);
  g += vec2(0.95, 0.31) * cos(dot(vec2(0.95, 0.31), p) * 0.55 + t * 0.9) * 0.055;
  g += vec2(-0.37, 0.93) * cos(dot(vec2(-0.37, 0.93), p) * 0.95 + t * 1.2) * 0.057;
  g += vec2(0.7, 0.7) * cos(dot(vec2(0.7, 0.7), p) * 1.7 + t * 1.7) * 0.068;
  g += vec2(-0.9, -0.43) * cos(dot(vec2(-0.9, -0.43), p) * 3.1 + t * 2.1) * 0.078;
  vec2 np = p * 2.4 + vec2(t * 0.35, -t * 0.25);
  g += (vec2(vnoise(np), vnoise(np + 7.3)) - 0.5) * 0.14;
  vec3 n = normalize(vec3(-g.x, 1.0, -g.y));
  vec3 V = normalize(cameraPosition - vWorld);

  float dIsl = sdIsland(p) - 0.48;
  float dRock = length(p - vec2(${f(LIGHTHOUSE.x)}, ${f(LIGHTHOUSE.z)})) - ${f(LIGHTHOUSE.moundR)};
  float dd = min(dIsl, dRock);

  float k = smoothstep(0.0, 13.0, dd);
  vec3 col = mix(uShallow, uDeep, pow(k, 0.65));
  col *= 1.0 - 0.18 * smoothstep(12.0, 90.0, dd);
  float fres = pow(1.0 - clamp(dot(n, V), 0.0, 1.0), 4.0);
  col = mix(col, uHaze * 1.05, clamp(fres * 0.8 + 0.05, 0.0, 1.0));
  vec3 R = reflect(-uSun, n);
  float spec = pow(max(dot(R, V), 0.0), 110.0);
  col += vec3(1.0, 0.95, 0.8) * spec * 2.4;

  // foam: a broken wash line that laps in and out, plus a soft white edge
  float nz = vnoise(p * 1.3 + vec2(t * 0.2, -t * 0.15));
  float lap = 0.55 + 0.4 * sin(t * 0.8 + nz * 5.0 + dd * 0.5);
  float front = smoothstep(0.22, 0.0, abs(dd - lap)) * smoothstep(0.3, 0.6, nz + 0.25);
  float lap2 = 1.9 + 0.6 * sin(t * 0.6 + nz * 3.0 + 1.5);
  float front2 = smoothstep(0.18, 0.0, abs(dd - lap2)) * smoothstep(0.45, 0.7, nz + 0.1) * 0.5;
  float edge = smoothstep(0.4, 0.0, dd) * (0.55 + 0.45 * nz);
  float foam = clamp(front * 0.9 + front2 + edge, 0.0, 1.0);
  col = mix(col, vec3(0.97, 0.99, 1.0), foam * 0.92);

  float a = mix(0.4, 0.93, smoothstep(0.1, 3.2, dd));
  a = max(a, foam * 0.95);
  float hz = smoothstep(120.0, 560.0, length(cameraPosition - vWorld));
  col = mix(col, uHaze, hz * 0.9);
  a = mix(a, 1.0, hz);
  gl_FragColor = vec4(col, a);
}`;

export function Sea() {
  const mat = useDisposable(
    () =>
      new THREE.ShaderMaterial({
        uniforms: {
          uTime: { value: 0 },
          uShallow: { value: new THREE.Color("#47e2cf") },
          uDeep: { value: new THREE.Color("#0a62b4") },
          uHaze: { value: new THREE.Color("#bddcf0") },
          uSun: { value: new THREE.Vector3(22, 32, 14).normalize() },
        },
        vertexShader: SEA_VERT,
        fragmentShader: SEA_FRAG,
        transparent: true,
        depthWrite: false,
      }),
    [],
  );
  useFrame(({ clock }) => {
    mat.uniforms.uTime.value = clock.elapsedTime;
  });
  return (
    <mesh
      rotation={[-Math.PI / 2, 0, 0]}
      position={[0, WATER_Y, 0]}
      material={mat}
      renderOrder={1}
    >
      <planeGeometry args={[1800, 1800]} />
    </mesh>
  );
}

// ---------------------------------------------------------------- sand island

function sandTexture() {
  return cached("browsing:sandTex", () => {
    const c = document.createElement("canvas");
    c.width = c.height = 256;
    const ctx = c.getContext("2d")!;
    ctx.fillStyle = "#f4dfae";
    ctx.fillRect(0, 0, 256, 256);
    const rand = rng(31);
    for (let i = 0; i < 2600; i++) {
      const v = rand();
      ctx.fillStyle =
        v < 0.45
          ? "rgba(200,160,100,0.2)"
          : v < 0.8
            ? "rgba(255,245,215,0.3)"
            : "rgba(150,115,70,0.22)";
      ctx.beginPath();
      ctx.arc(rand() * 256, rand() * 256, 0.6 + rand() * 1.6, 0, Math.PI * 2);
      ctx.fill();
    }
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.anisotropy = 4;
    return t;
  });
}

function buildSand() {
  const W = 70;
  const H = 60;
  const g = new THREE.PlaneGeometry(W, H, 140, 120);
  g.rotateX(-Math.PI / 2);
  g.translate(ISLAND.cx, 0, ISLAND.cz + 1);
  const pos = g.attributes.position;
  const uv = g.attributes.uv;
  const col = new Float32Array(pos.count * 3);
  const dry = new THREE.Color("#e9e2d6");
  const wet = new THREE.Color("#c9a874");
  const deep = new THREE.Color("#9d8a66");
  const c = new THREE.Color();
  const rand = rng(5);
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const z = pos.getZ(i);
    const sd = islandSdf(x, z);
    pos.setY(i, sandHeight(sd));
    uv.setXY(i, x / 9, z / 9);
    const w = THREE.MathUtils.smoothstep(sd, -2.4, 0.5);
    c.copy(dry)
      .lerp(wet, w)
      .lerp(deep, THREE.MathUtils.smoothstep(sd, 0.6, 3.0));
    c.multiplyScalar(0.97 + rand() * 0.06);
    col.set([c.r, c.g, c.b], i * 3);
  }
  g.setAttribute("color", new THREE.BufferAttribute(col, 3));
  g.computeVertexNormals();
  return g;
}

export function SandIsland() {
  const geo = cached("browsing:sandIsland", buildSand);
  const tex = sandTexture();
  return (
    <mesh geometry={geo} receiveShadow>
      <meshStandardMaterial
        map={tex}
        vertexColors
        roughness={1}
        envMapIntensity={0.8}
      />
    </mesh>
  );
}

// ---------------------------------------------------------------- boardwalk, pads, compass inlay

function starPoly(tips: number, rOut: number, rIn: number, off: number) {
  const s = new THREE.Shape();
  for (let j = 0; j < tips * 2; j++) {
    const a = off + (j * Math.PI) / tips;
    const r = j % 2 === 0 ? rOut : rIn;
    const x = Math.sin(a) * r;
    const y = Math.cos(a) * r;
    if (j === 0) s.moveTo(x, y);
    else s.lineTo(x, y);
  }
  s.closePath();
  return s;
}

function flatStar(shape: THREE.Shape, y: number, depth: number, color: string) {
  const g = new THREE.ExtrudeGeometry(shape, { depth, bevelEnabled: false });
  g.rotateX(-Math.PI / 2);
  g.translate(PLAZA_B.x, y, PLAZA_B.z);
  return paint(g, color);
}

function buildBoardwalk() {
  const edge = merge(
    PATHS_B.map((p, i) =>
      ribbon(p.pts, p.w + 0.4, 0.03, "#a07848", 2.2, 10 + i),
    ),
  );
  const top = merge(
    PATHS_B.map((p, i) => ribbon(p.pts, p.w, 0.055, "#f4dcb8", 2.2, 30 + i)),
  );
  const disc: THREE.BufferGeometry[] = [];
  const rim: THREE.BufferGeometry[] = [];
  const inlay: THREE.BufferGeometry[] = [];
  for (const p of PADS_B) {
    const d = new THREE.CylinderGeometry(p.r, p.r, 0.14, 56, 1);
    xf(d, [p.x, 0, p.z]);
    boxUV(d, 2.2, 0.2, 0.4);
    disc.push(paint(d, "#f4dcb8"));
    rim.push(
      paint(
        xf(
          new THREE.TorusGeometry(p.r + 0.02, 0.07, 6, 64),
          [p.x, 0.07, p.z],
          [Math.PI / 2, 0, 0],
        ),
        "#7a5230",
      ),
    );
    if (p.plaza) {
      inlay.push(
        flatStar(starPoly(4, 2.6, 0.65, Math.PI / 4), 0.072, 0.02, "#dfe8f5"),
      );
      inlay.push(flatStar(starPoly(4, 3.45, 0.55, 0), 0.092, 0.02, "#2a8fd8"));
      inlay.push(
        paint(
          xf(
            new THREE.TorusGeometry(3.62, 0.06, 6, 64),
            [p.x, 0.085, p.z],
            [Math.PI / 2, 0, 0],
          ),
          "#dfe8f5",
        ),
      );
      inlay.push(
        paint(
          xf(
            new THREE.TorusGeometry(0.85, 0.05, 6, 40),
            [p.x, 0.12, p.z],
            [Math.PI / 2, 0, 0],
          ),
          "#dfe8f5",
        ),
      );
      inlay.push(
        paint(
          xf(new THREE.CylinderGeometry(0.5, 0.5, 0.04, 28), [p.x, 0.115, p.z]),
          "#ffd23a",
        ),
      );
    }
  }
  return { edge, top, disc: merge(disc), rim: merge(rim), inlay: merge(inlay) };
}

export function Boardwalk() {
  const m = useMats();
  const g = cached("browsing:browseBoards", buildBoardwalk);
  return (
    <>
      <mesh geometry={g.edge} material={m.wood} receiveShadow />
      <mesh geometry={g.top} material={m.wood} receiveShadow />
      <mesh geometry={g.disc} material={m.wood} receiveShadow />
      <mesh geometry={g.rim} material={m.painted} receiveShadow castShadow />
      <mesh geometry={g.inlay} material={m.painted} receiveShadow />
    </>
  );
}

// ---------------------------------------------------------------- rope fence around the walkable beach

function buildFence() {
  const posts: [number, number][] = [];
  const runs: [number, number][][] = [];
  const add = (run: [number, number][]) => {
    runs.push(run);
    posts.push(...run);
  };
  const X = 21.9;
  const Z0 = -15.2;
  const Z1 = 18.6;
  const line = (
    ax: number,
    az: number,
    bx: number,
    bz: number,
    skip: (x: number, z: number) => boolean,
    step = 2.2,
  ) => {
    const n = Math.max(1, Math.round(Math.hypot(bx - ax, bz - az) / step));
    let cur: [number, number][] = [];
    for (let i = 0; i <= n; i++) {
      const x = ax + ((bx - ax) * i) / n;
      const z = az + ((bz - az) * i) / n;
      if (skip(x, z)) {
        if (cur.length > 1) add(cur);
        else if (cur.length === 1) posts.push(cur[0]);
        cur = [];
      } else cur.push([x, z]);
    }
    if (cur.length > 1) add(cur);
    else if (cur.length === 1) posts.push(cur[0]);
  };
  line(-X, Z0, -X, Z1, () => false);
  line(
    X,
    Z0,
    X,
    Z1,
    (_x, z) => z > EXIT_PORTAL_B.z - 4.6 && z < EXIT_PORTAL_B.z + 4.6,
  );
  line(-X, Z0, X, Z0, (x) => Math.abs(x) < 2.6);
  line(-X, Z1, X, Z1, (x) => Math.abs(x) < 5.6);
  const parts: THREE.BufferGeometry[] = [];
  posts.forEach(([x, z], i) => {
    const col = i % 2 ? "#2a8fd8" : "#eef4fc";
    parts.push(cylg(0.075, 0.09, 1.05, [x, 0.52, z], col, 8));
    parts.push(sph(0.1, [x, 1.08, z], "#ffffff"));
  });
  for (const run of runs) {
    for (let i = 0; i < run.length - 1; i++) {
      const [ax, az] = run[i];
      const [bx, bz] = run[i + 1];
      const mx = (ax + bx) / 2;
      const mz = (az + bz) / 2;
      parts.push(rod([ax, 0.92, az], [mx, 0.74, mz], 0.028, "#e9d9b0"));
      parts.push(rod([mx, 0.74, mz], [bx, 0.92, bz], 0.028, "#e9d9b0"));
    }
  }
  return merge(parts);
}

export function BeachFence() {
  const m = useMats();
  const g = cached("browsing:browseFence", buildFence);
  return <mesh geometry={g} material={m.painted} castShadow receiveShadow />;
}

// ---------------------------------------------------------------- rocks + far hills

const ROCK_COLORS = ["#8d8a86", "#77746f", "#9b958b", "#6c6a68", "#a39a8a"].map(
  (c) => new THREE.Color(c),
);

function rockGeo() {
  return cached("browsing:rock", () => {
    const rand = rng(88);
    const g = new THREE.IcosahedronGeometry(1, 1);
    const pos = g.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      const k = 0.78 + rand() * 0.4;
      pos.setXYZ(i, pos.getX(i) * k, pos.getY(i) * k * 0.75, pos.getZ(i) * k);
    }
    g.deleteAttribute("uv");
    g.computeVertexNormals();
    return paint(g, "#ffffff");
  });
}

export function SandRocks() {
  const m = useMats();
  const items = useMemo<Placement[]>(
    () =>
      ROCKS_SAND.map(([x, z, s], i) => ({ x, z, y: 0.1, s, rotY: i * 1.3 })),
    [],
  );
  return (
    <Instanced
      geometry={rockGeo()}
      material={m.painted}
      items={items}
      colors={ROCK_COLORS}
    />
  );
}

function buildHills() {
  const rand = rng(1234);
  const parts: THREE.BufferGeometry[] = [];
  const cols = ["#6a9c8c", "#5c8f7f", "#78a893", "#6a9a76"];
  for (let i = 0; i < 14; i++) {
    const a = (i / 14) * Math.PI * 2 + rand() * 0.3;
    const r = 240 + rand() * 70;
    for (let k = 0; k < 3; k++) {
      const w = 50 + rand() * 60;
      const h = 12 + rand() * 20;
      const d = 30 + rand() * 20;
      const g = new THREE.SphereGeometry(1, 16, 10);
      xf(
        g,
        [
          Math.sin(a) * r + (rand() - 0.5) * 70,
          -3,
          -Math.cos(a) * r + (rand() - 0.5) * 70,
        ],
        [0, rand() * 3, 0],
        [w, h, d],
      );
      const base = new THREE.Color(cols[(i + k) % cols.length]);
      const top = new THREE.Color("#8dbf78");
      paintFn(g, (_x, y, _z, _nx, ny, _nz, out) => {
        out
          .copy(base)
          .lerp(
            top,
            THREE.MathUtils.smoothstep(ny, 0.6, 0.95) * 0.5 + (y > 8 ? 0.1 : 0),
          );
      });
      parts.push(g);
    }
  }
  return merge(parts);
}

export function FarHills() {
  const geo = cached("browsing:hills", buildHills);
  return (
    <mesh geometry={geo}>
      <meshStandardMaterial vertexColors roughness={1} />
    </mesh>
  );
}

// ---------------------------------------------------------------- lighthouse (backdrop, not enterable)

const LH = LIGHTHOUSE;
const GLOW_COLOR = new THREE.Color(2.0, 1.6, 0.9);
const TOWER = { r0: 2.7, r1: 1.7, y0: 1.7, y1: 16.8 };
const towerR = (y: number) =>
  TOWER.r0 + ((TOWER.r1 - TOWER.r0) * (y - TOWER.y0)) / (TOWER.y1 - TOWER.y0);
/** Direction (angle about +Y, 0 = +Z) from the lighthouse towards the spawn camera. */
const FACE = Math.atan2(0 - LH.x, 14 - LH.z);

function buildLighthouse() {
  const stripes: THREE.BufferGeometry[] = [];
  const bands = 6;
  const bh = (TOWER.y1 - TOWER.y0) / bands;
  for (let i = 0; i < bands; i++) {
    const y0 = TOWER.y0 + i * bh;
    const y1 = y0 + bh;
    const g = new THREE.LatheGeometry(
      [new THREE.Vector2(towerR(y0), y0), new THREE.Vector2(towerR(y1), y1)],
      28,
    );
    stripes.push(paint(g, i % 2 ? "#e8344f" : "#ffffff"));
  }
  const solid: THREE.BufferGeometry[] = [];
  // gallery
  solid.push(cylg(2.35, 2.35, 0.3, [0, 17.0, 0], "#2e3445", 28));
  solid.push(cylg(2.0, 1.7, 0.35, [0, 16.75, 0], "#ffffff", 28));
  solid.push(
    paint(
      xf(
        new THREE.TorusGeometry(2.25, 0.05, 6, 40),
        [0, 17.95, 0],
        [Math.PI / 2, 0, 0],
      ),
      "#2e3445",
    ),
  );
  for (let i = 0; i < 16; i++) {
    const a = (i / 16) * Math.PI * 2;
    solid.push(
      cylg(
        0.04,
        0.04,
        0.95,
        [Math.sin(a) * 2.25, 17.5, Math.cos(a) * 2.25],
        "#2e3445",
        6,
      ),
    );
  }
  // lantern room (mullions) + roof
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    solid.push(
      cylg(
        0.06,
        0.06,
        2.1,
        [Math.sin(a) * 1.32, 18.3, Math.cos(a) * 1.32],
        "#2e3445",
        6,
      ),
    );
  }
  solid.push(cylg(1.38, 1.38, 0.12, [0, 17.25, 0], "#2e3445", 20));
  solid.push(cylg(1.45, 1.45, 0.14, [0, 19.4, 0], "#2e3445", 20));
  solid.push(
    paint(xf(new THREE.ConeGeometry(1.85, 1.5, 20), [0, 20.2, 0]), "#e8344f"),
  );
  solid.push(sph(0.2, [0, 21.1, 0], "#ffc83d"));
  solid.push(cylg(0.04, 0.04, 0.9, [0, 21.5, 0], "#2e3445", 6));
  // door + windows on the camera side
  const onTower = (y: number, w: number, h: number, color: string) => {
    const rr = towerR(y) + 0.03;
    const g = box(w, h, 0.1, [0, y, rr], color, 0.02);
    return xf(g, [0, 0, 0], [0, FACE, 0]);
  };
  solid.push(onTower(3.4, 1.0, 1.8, "#5a3d22"));
  solid.push(onTower(6.6, 0.55, 0.95, "#27324f"));
  solid.push(onTower(13.0, 0.5, 0.9, "#27324f"));
  // keeper's house
  const hx = 4.7;
  const hz = 1.4;
  solid.push(
    box(3.6, 2.1, 2.7, [hx, 1.2 + 1.05, hz], "#ffffff", 0.04, [0, -0.3, 0]),
  );
  const roofS = new THREE.Shape();
  roofS.moveTo(-2.1, 0);
  roofS.lineTo(2.1, 0);
  roofS.lineTo(0, 1.2);
  roofS.closePath();
  const roofG = new THREE.ExtrudeGeometry(roofS, {
    depth: 3.1,
    bevelEnabled: false,
  });
  roofG.translate(0, 0, -1.55);
  solid.push(paint(xf(roofG, [hx, 3.3, hz], [0, -0.3, 0]), "#e8344f"));
  return { stripes: merge(stripes), solid: merge(solid) };
}

function Beam() {
  const grp = useRef<THREE.Group>(null);
  const geo = cached("browsing:beamGeo", () => {
    const LEN = 80;
    const g = new THREE.CylinderGeometry(5.5, 0.25, LEN, 24, 1, true);
    g.translate(0, LEN / 2, 0);
    g.rotateZ(-Math.PI / 2);
    return g;
  });
  const mat = useDisposable(
    () =>
      new THREE.ShaderMaterial({
        uniforms: { uColor: { value: new THREE.Color(2.0, 1.75, 1.1) } },
        vertexShader: /* glsl */ `
          varying float vT; varying vec3 vN; varying vec3 vV;
          void main() {
            vT = position.x / 80.0;
            vec4 mv = modelViewMatrix * vec4(position, 1.0);
            vN = normalize(normalMatrix * normal);
            vV = normalize(-mv.xyz);
            gl_Position = projectionMatrix * mv;
          }`,
        fragmentShader: /* glsl */ `
          uniform vec3 uColor; varying float vT; varying vec3 vN; varying vec3 vV;
          void main() {
            float e = pow(abs(dot(normalize(vN), normalize(vV))), 1.5);
            float a = e * (1.0 - vT) * smoothstep(0.0, 0.05, vT) * 0.5;
            gl_FragColor = vec4(uColor, a);
          }`,
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        side: THREE.DoubleSide,
        toneMapped: false,
      }),
    [],
  );
  useFrame((_, dt) => {
    if (grp.current) grp.current.rotation.y += Math.min(dt, 0.05) * 0.55;
  });
  return (
    <group ref={grp} position={[LH.x, 18.3, LH.z]}>
      <mesh geometry={geo} material={mat} renderOrder={3} />
      <mesh
        geometry={geo}
        material={mat}
        rotation={[0, Math.PI, 0]}
        renderOrder={3}
      />
    </group>
  );
}

function buildMound() {
  const g = new THREE.SphereGeometry(LH.moundR, 36, 16);
  xf(g, [LH.x, 0, LH.z], [0, 0, 0], [1, 0.22, 1]);
  const rand = rng(9);
  return paintFn(g, (_x, _y, _z, _nx, ny, _nz, out) => {
    if (ny > 0.9) out.set("#78b655");
    else out.set("#8a8780").multiplyScalar(0.85 + rand() * 0.3);
  });
}

export function Lighthouse() {
  const m = useMats();
  const g = cached("browsing:lighthouse", buildLighthouse);
  const mound = cached("browsing:lhMound", buildMound);
  const glow = radialGlow();
  const rocks = useMemo<Placement[]>(() => {
    const rand = rng(404);
    return Array.from({ length: 16 }, (_, i) => {
      const a = (i / 16) * Math.PI * 2 + rand() * 0.3;
      const r = 6.2 + rand() * 3.6;
      return {
        x: LH.x + Math.sin(a) * r,
        z: LH.z + Math.cos(a) * r,
        y: -0.35 + rand() * 0.3,
        s: 0.9 + rand() * 1.6,
        rotY: rand() * 6,
      };
    });
  }, []);
  const emblemPos: V3 = [
    LH.x + Math.sin(FACE) * (towerR(9.2) + 0.06),
    9.2,
    LH.z + Math.cos(FACE) * (towerR(9.2) + 0.06),
  ];
  const tex = compassRoseTexture();
  return (
    <>
      <mesh geometry={mound} material={m.painted} castShadow receiveShadow />
      <Instanced
        geometry={rockGeo()}
        material={m.painted}
        items={rocks}
        colors={ROCK_COLORS}
      />
      <group position={[LH.x, 0, LH.z]}>
        <mesh geometry={g.stripes} material={clothMat()} castShadow />
        <mesh geometry={g.solid} material={m.painted} castShadow />
      </group>
      {/* glowing lantern glass */}
      <mesh position={[LH.x, 18.3, LH.z]} material={m.glow}>
        <cylinderGeometry args={[1.28, 1.28, 2.0, 20]} />
      </mesh>
      <Billboard position={[LH.x, 18.3, LH.z]}>
        <mesh renderOrder={2}>
          <planeGeometry args={[11, 11]} />
          <meshBasicMaterial
            map={glow}
            color={GLOW_COLOR}
            transparent
            blending={THREE.AdditiveBlending}
            depthWrite={false}
            toneMapped={false}
          />
        </mesh>
      </Billboard>
      <Beam />
      {/* big compass emblem on the tower */}
      <group position={emblemPos} rotation={[0, FACE, 0]}>
        <mesh>
          <circleGeometry args={[1.55, 40]} />
          <meshBasicMaterial map={tex} toneMapped={false} />
        </mesh>
        <mesh position={[0, 0, 0.0]}>
          <torusGeometry args={[1.6, 0.09, 8, 48]} />
          <meshStandardMaterial
            color="#dfe8f5"
            metalness={0.5}
            roughness={0.35}
          />
        </mesh>
      </group>
    </>
  );
}

// ---------------------------------------------------------------- seagulls (decor)

const GULLS = [
  { r: 14, h: 20, sp: 0.18, ph: 0 },
  { r: 25, h: 27, sp: -0.12, ph: 2 },
  { r: 19, h: 16, sp: 0.15, ph: 4 },
  { r: 34, h: 31, sp: -0.1, ph: 1 },
  { r: 10, h: 13, sp: 0.22, ph: 5 },
];

const gBody = new THREE.Object3D();
const gWing = new THREE.Object3D();
const gMat = new THREE.Matrix4();

export function Gulls() {
  const m = useMats();
  const body = cached("browsing:gullBody", () =>
    merge([
      sph(0.13, [0, 0, 0], "#ffffff", [0.9, 0.8, 2.6]),
      sph(0.085, [0, 0.03, 0.34], "#ffffff"),
      paint(
        xf(
          new THREE.ConeGeometry(0.03, 0.12, 6),
          [0, 0.02, 0.44],
          [Math.PI / 2, 0, 0],
        ),
        "#ff9f1c",
      ),
      paint(
        xf(
          new THREE.ConeGeometry(0.07, 0.25, 6),
          [0, -0.01, -0.36],
          [-Math.PI / 2, 0, 0],
        ),
        "#f3f6fa",
      ),
    ]),
  );
  const wing = cached("browsing:gullWing", () =>
    merge([
      box(0.55, 0.018, 0.26, [0.3, 0, 0], "#ffffff", 0.008),
      box(0.4, 0.016, 0.18, [0.75, 0, -0.03], "#d7dee8", 0.008),
      box(0.14, 0.014, 0.12, [1.05, 0, -0.05], "#3a4252", 0.006),
    ]),
  );
  const bodyRef = useRef<THREE.InstancedMesh>(null);
  const leftRef = useRef<THREE.InstancedMesh>(null);
  const rightRef = useRef<THREE.InstancedMesh>(null);
  useFrame(({ clock }) => {
    const bm = bodyRef.current;
    const lm = leftRef.current;
    const rm = rightRef.current;
    if (!bm || !lm || !rm) return;
    const t = clock.elapsedTime;
    for (let i = 0; i < GULLS.length; i++) {
      const gl = GULLS[i];
      const dir = Math.sign(gl.sp);
      const a = gl.ph + t * gl.sp;
      gBody.position.set(
        Math.cos(a) * gl.r,
        gl.h + Math.sin(t * 0.7 + gl.ph) * 0.8,
        -12 + Math.sin(a) * gl.r * 0.75,
      );
      gBody.rotation.set(
        0,
        Math.atan2(-Math.sin(a) * dir, Math.cos(a) * 0.75 * dir),
        -0.25 * dir,
      );
      gBody.scale.setScalar(1.4);
      gBody.updateMatrix();
      bm.setMatrixAt(i, gBody.matrix);
      const flap =
        Math.sin(t * 5 + gl.ph * 3) * 0.35 +
        (Math.sin(t * 0.5 + gl.ph) > 0.6 ? -0.2 : 0);
      gWing.position.set(0.08, 0.02, 0.05);
      gWing.rotation.set(0, 0, flap);
      gWing.updateMatrix();
      rm.setMatrixAt(i, gMat.multiplyMatrices(gBody.matrix, gWing.matrix));
      gWing.position.set(-0.08, 0.02, 0.05);
      gWing.rotation.set(0, 0, Math.PI - flap);
      gWing.updateMatrix();
      lm.setMatrixAt(i, gMat.multiplyMatrices(gBody.matrix, gWing.matrix));
    }
    bm.instanceMatrix.needsUpdate = true;
    lm.instanceMatrix.needsUpdate = true;
    rm.instanceMatrix.needsUpdate = true;
  });
  return (
    <>
      <instancedMesh
        ref={bodyRef}
        args={[body, m.painted, GULLS.length]}
        frustumCulled={false}
      />
      <instancedMesh
        ref={leftRef}
        args={[wing, m.painted, GULLS.length]}
        frustumCulled={false}
      />
      <instancedMesh
        ref={rightRef}
        args={[wing, m.painted, GULLS.length]}
        frustumCulled={false}
      />
    </>
  );
}
