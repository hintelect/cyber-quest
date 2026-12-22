import { useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { boxUV, merge, paint, paintFn, rbox, rng, xf } from "./geo";
import { box, clothMat, cylg, rod, sph, stripe } from "./clothKit";
import { cached, Instanced, type Placement } from "./props";
import { UVS, useMats } from "./materials";
import {
  BEACH_SPOTS,
  BOATS,
  HUTS,
  PALMS,
  PIER,
  SAND_BUOYS,
  SEA_BUOYS,
  WATER_Y,
} from "../data/browsingLayout";

/** Canvas compass rose (north = top of the canvas = -Z once laid flat). Cyrillic cardinal letters. */
export function compassRoseTexture() {
  return cached("browsing:compassRoseTex", () => {
    const S = 512;
    const c = document.createElement("canvas");
    c.width = c.height = S;
    const g = c.getContext("2d")!;
    const draw = () => {
      const m = S / 2;
      const bg = g.createRadialGradient(m, m, 10, m, m, m);
      bg.addColorStop(0, "#2d7fd0");
      bg.addColorStop(0.8, "#0f4a92");
      bg.addColorStop(1, "#0a3570");
      g.fillStyle = bg;
      g.beginPath();
      g.arc(m, m, m - 2, 0, Math.PI * 2);
      g.fill();
      g.strokeStyle = "#e8f1ff";
      g.lineWidth = 12;
      g.beginPath();
      g.arc(m, m, m - 14, 0, Math.PI * 2);
      g.stroke();
      g.lineWidth = 3;
      g.beginPath();
      g.arc(m, m, m * 0.66, 0, Math.PI * 2);
      g.stroke();
      // ticks
      for (let i = 0; i < 72; i++) {
        const a = (i / 72) * Math.PI * 2;
        const r0 = m - 30;
        const r1 = i % 6 === 0 ? m - 62 : m - 46;
        g.lineWidth = i % 6 === 0 ? 5 : 2.5;
        g.beginPath();
        g.moveTo(m + Math.sin(a) * r0, m - Math.cos(a) * r0);
        g.lineTo(m + Math.sin(a) * r1, m - Math.cos(a) * r1);
        g.stroke();
      }
      const star = (
        n: number,
        rOut: number,
        rIn: number,
        off: number,
        fillA: string,
        fillB: string,
      ) => {
        for (let i = 0; i < n; i++) {
          const a = off + (i / n) * Math.PI * 2;
          const aL = a - Math.PI / n;
          const aR = a + Math.PI / n;
          const pt = (ang: number, r: number) => [
            m + Math.sin(ang) * r,
            m - Math.cos(ang) * r,
          ];
          const tip = pt(a, rOut);
          const l = pt(aL, rIn);
          const r = pt(aR, rIn);
          const ctr = [m, m];
          g.fillStyle = fillA;
          g.beginPath();
          g.moveTo(ctr[0], ctr[1]);
          g.lineTo(l[0], l[1]);
          g.lineTo(tip[0], tip[1]);
          g.closePath();
          g.fill();
          g.fillStyle = fillB;
          g.beginPath();
          g.moveTo(ctr[0], ctr[1]);
          g.lineTo(r[0], r[1]);
          g.lineTo(tip[0], tip[1]);
          g.closePath();
          g.fill();
        }
      };
      star(4, m * 0.5, m * 0.12, Math.PI / 4, "#9fc4ee", "#c8defa");
      star(4, m * 0.72, m * 0.14, 0, "#ffffff", "#cfdcf0");
      g.fillStyle = "#e8344f";
      g.beginPath();
      g.moveTo(m, m - m * 0.72);
      g.lineTo(m - m * 0.14 * 0.7, m - m * 0.14);
      g.lineTo(m + m * 0.14 * 0.7, m - m * 0.14);
      g.closePath();
      g.fill();
      g.fillStyle = "#ffffff";
      g.strokeStyle = "#0a2a5a";
      g.lineWidth = 6;
      g.font = "800 62px Nunito, Arial, sans-serif";
      g.textAlign = "center";
      g.textBaseline = "middle";
      const lbl: [string, number, number][] = [
        ["С", m, 86],
        ["И", S - 84, m],
        ["Ю", m, S - 86],
        ["З", 84, m],
      ];
      for (const [t, x, y] of lbl) {
        g.strokeText(t, x, y);
        g.fillText(t, x, y);
      }
      g.fillStyle = "#ffd23a";
      g.beginPath();
      g.arc(m, m, 15, 0, Math.PI * 2);
      g.fill();
    };
    draw();
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = 8;
    // the webfont may not be ready yet: redraw with it once it loads
    document.fonts
      .load("800 62px Nunito", "СИЮЗ")
      .then(() => {
        g.clearRect(0, 0, S, S);
        draw();
        t.needsUpdate = true;
      })
      .catch(() => {});
    return t;
  });
}

// ---------------------------------------------------------------- palm trees

function frustum(
  a: THREE.Vector3,
  b: THREE.Vector3,
  r0: number,
  r1: number,
  color: string,
) {
  const len = a.distanceTo(b);
  const g = new THREE.CylinderGeometry(r1, r0, len, 8, 1);
  g.applyQuaternion(
    new THREE.Quaternion().setFromUnitVectors(
      new THREE.Vector3(0, 1, 0),
      b.clone().sub(a).normalize(),
    ),
  );
  const mid = a.clone().add(b).multiplyScalar(0.5);
  g.translate(mid.x, mid.y, mid.z);
  return paint(g, color);
}

/** One feather-like palm frond: a folded strip that rises, then droops. */
function frond(
  crown: THREE.Vector3,
  az: number,
  len: number,
  el: number,
  droop: number,
  tint: number,
) {
  const N = 9;
  const pos: number[] = [];
  const col: number[] = [];
  const idx: number[] = [];
  const dir = new THREE.Vector3(Math.cos(az), 0, Math.sin(az));
  const side = new THREE.Vector3(-Math.sin(az), 0, Math.cos(az));
  const c0 = new THREE.Color("#1f6e2a");
  const c1 = new THREE.Color("#3fb03a");
  const c2 = new THREE.Color("#8ad84a");
  const c = new THREE.Color();
  for (let i = 0; i <= N; i++) {
    const t = i / N;
    const p = crown
      .clone()
      .addScaledVector(dir, len * t * Math.cos(el))
      .add(
        new THREE.Vector3(0, len * t * Math.sin(el) - droop * len * t * t, 0),
      );
    let w =
      0.5 * Math.pow(Math.sin(Math.PI * Math.min(1, 0.1 + t * 0.92)), 0.8);
    if (i % 2 === 1) w *= 0.6;
    const lo = w * 0.5;
    const L = p
      .clone()
      .addScaledVector(side, w)
      .add(new THREE.Vector3(0, -lo, 0));
    const M = p.clone().add(new THREE.Vector3(0, 0.05, 0));
    const R = p
      .clone()
      .addScaledVector(side, -w)
      .add(new THREE.Vector3(0, -lo, 0));
    pos.push(L.x, L.y, L.z, M.x, M.y, M.z, R.x, R.y, R.z);
    if (t < 0.5) c.copy(c0).lerp(c1, t * 2);
    else c.copy(c1).lerp(c2, (t - 0.5) * 2);
    c.multiplyScalar(tint);
    for (let k = 0; k < 3; k++) col.push(c.r, c.g, c.b);
    if (i < N) {
      const a = i * 3;
      const b = (i + 1) * 3;
      idx.push(
        a,
        b,
        a + 1,
        a + 1,
        b,
        b + 1,
        a + 1,
        b + 1,
        a + 2,
        a + 2,
        b + 1,
        b + 2,
      );
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute("color", new THREE.Float32BufferAttribute(col, 3));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}

function buildPalm(seed: number, lean: number, fronds: number) {
  const rand = rng(seed);
  const parts: THREE.BufferGeometry[] = [];
  const H = 4.7;
  const N = 9;
  const pts: THREE.Vector3[] = [];
  for (let i = 0; i <= N; i++) {
    const t = i / N;
    pts.push(
      new THREE.Vector3(lean * t * t * 1.6, t * H, 0.3 * Math.sin(t * 2.6)),
    );
  }
  for (let i = 0; i < N; i++) {
    const t0 = i / N;
    const t1 = (i + 1) / N;
    const r0 = 0.27 - 0.12 * t0 + (i === 0 ? 0.06 : 0);
    const r1 = 0.27 - 0.12 * t1;
    parts.push(
      frustum(pts[i], pts[i + 1], r0, r1, i % 2 ? "#8e6a43" : "#a47b4f"),
    );
  }
  const crown = pts[N].clone();
  parts.push(sph(0.2, [crown.x, crown.y, crown.z], "#7a5a36", [1, 0.8, 1]));
  for (let k = 0; k < fronds; k++) {
    const az = (k / fronds) * Math.PI * 2 + (rand() - 0.5) * 0.35;
    parts.push(
      frond(
        crown,
        az,
        2.5 + rand() * 0.9,
        0.45 + rand() * 0.4,
        1.0 + rand() * 0.6,
        0.85 + rand() * 0.3,
      ),
    );
  }
  for (let k = 0; k < 3; k++) {
    const az = (k / 3) * Math.PI * 2 + 0.5;
    parts.push(
      sph(
        0.13,
        [
          crown.x + Math.cos(az) * 0.2,
          crown.y - 0.25,
          crown.z + Math.sin(az) * 0.2,
        ],
        "#6b4a26",
      ),
    );
  }
  return merge(parts);
}

export function Palms() {
  const items = useMemo(() => {
    const out: Placement[][] = [[], [], []];
    PALMS.forEach(([x, z, s], i) =>
      out[i % 3].push({ x, z, s, rotY: (i * 2.399) % (Math.PI * 2) }),
    );
    return out;
  }, []);
  const geos = [
    cached("browsing:palm0", () => buildPalm(11, 1, 10)),
    cached("browsing:palm1", () => buildPalm(23, -0.8, 9)),
    cached("browsing:palm2", () => buildPalm(37, 0.35, 11)),
  ];
  return (
    <>
      {geos.map((g, i) => (
        <Instanced
          key={i}
          geometry={g}
          material={clothMat()}
          items={items[i]}
        />
      ))}
    </>
  );
}

// ---------------------------------------------------------------- beach huts

function buildHut() {
  const rand = rng(19);
  const wall: THREE.BufferGeometry[] = [
    paint(xf(rbox(2.5, 1.9, 2.2, 0.04, 1), [0, 0.95, 0]), "#ffffff"),
  ];
  const roofShape = new THREE.Shape();
  roofShape.moveTo(-1.55, 0);
  roofShape.lineTo(1.55, 0);
  roofShape.lineTo(0, 1.0);
  roofShape.closePath();
  const roofG = new THREE.ExtrudeGeometry(roofShape, {
    depth: 2.7,
    bevelEnabled: false,
  });
  xf(roofG, [0, 1.86, -1.35]);
  const roof = [paint(roofG, "#ffffff")];
  const wood: THREE.BufferGeometry[] = [];
  const trim: THREE.BufferGeometry[] = [];
  const fz = 1.1;
  // porch deck
  const deck = rbox(2.7, 0.12, 1.15, 0.02, 1);
  boxUV(xf(deck, [0, 0.06, 1.55]), UVS.wood, rand() * 3, rand() * 3);
  wood.push(paint(deck, "#ffffff"));
  // door + frame
  trim.push(box(0.9, 1.62, 0.05, [-0.58, 0.83, fz + 0.01], "#ffffff", 0.02));
  trim.push(box(0.72, 1.5, 0.06, [-0.58, 0.8, fz + 0.04], "#8a5a2c", 0.02));
  trim.push(sph(0.04, [-0.4, 0.8, fz + 0.1], "#ffd23a"));
  // window with shutters
  trim.push(box(0.86, 0.76, 0.05, [0.62, 1.2, fz + 0.01], "#ffffff", 0.02));
  trim.push(box(0.68, 0.58, 0.06, [0.62, 1.2, fz + 0.04], "#9fd6ff", 0.02));
  trim.push(box(0.04, 0.58, 0.07, [0.62, 1.2, fz + 0.05], "#ffffff", 0.01));
  for (const sd of [-1, 1])
    trim.push(
      box(0.26, 0.7, 0.04, [0.62 + sd * 0.56, 1.2, fz + 0.03], "#2a8fd8", 0.02),
    );
  // gable round window
  trim.push(
    paint(
      xf(
        new THREE.CylinderGeometry(0.2, 0.2, 0.05, 16),
        [0, 2.25, 1.36],
        [Math.PI / 2, 0, 0],
      ),
      "#9fd6ff",
    ),
  );
  trim.push(
    paint(
      xf(new THREE.TorusGeometry(0.2, 0.03, 6, 16), [0, 2.25, 1.37]),
      "#ffffff",
    ),
  );
  // vertical slats
  for (const x of [-1.12, 0.05, 1.12])
    trim.push(box(0.1, 1.8, 0.03, [x, 0.95, fz + 0.01], "#ffffff", 0.01));
  // ridge cap + front fascia
  trim.push(box(0.16, 0.1, 2.8, [0, 2.88, 0], "#ffffff", 0.02));
  return {
    wall: merge(wall),
    roof: merge(roof),
    wood: merge(wood),
    trim: merge(trim),
  };
}

export function Huts() {
  const m = useMats();
  const g = cached("browsing:hut", buildHut);
  const items = useMemo(
    () => HUTS.map((h) => ({ x: h.x, z: h.z, rotY: h.rotY })),
    [],
  );
  const wallC = useMemo(() => HUTS.map((h) => new THREE.Color(h.wall)), []);
  const roofC = useMemo(() => HUTS.map((h) => new THREE.Color(h.roof)), []);
  return (
    <>
      <Instanced
        geometry={g.wall}
        material={m.painted}
        items={items}
        colors={wallC}
      />
      <Instanced
        geometry={g.roof}
        material={m.painted}
        items={items}
        colors={roofC}
      />
      <Instanced geometry={g.wood} material={m.wood} items={items} />
      <Instanced geometry={g.trim} material={m.painted} items={items} />
    </>
  );
}

// ---------------------------------------------------------------- umbrellas + deck chairs

const UMB: [string, string][] = [
  ["#e8344f", "#ffffff"],
  ["#2a8fd8", "#ffffff"],
  ["#ffd23a", "#ffffff"],
];

function buildUmbrella(a: string, b: string) {
  const pole = cylg(0.035, 0.035, 2.5, [0, 1.25, 0], "#f5ead0", 8);
  const canopy = new THREE.ConeGeometry(1.55, 0.62, 8, 1, true);
  xf(canopy, [0, 2.78, 0]);
  const tip = sph(0.06, [0, 3.12, 0], "#ffc83d");
  const rest = xf(merge([pole, tip]), [0, 0, 0], [0, 0, 0.1]);
  const top = xf(stripe(canopy, 8, a, b), [0, 0, 0], [0, 0, 0.1]);
  return { rest, top };
}

function buildChair(a: string, b: string) {
  const wood = "#a8794a";
  const parts: THREE.BufferGeometry[] = [];
  for (const sx of [-0.27, 0.27]) {
    parts.push(rod([sx, 0.3, 0.38], [sx, 0.3, -0.3], 0.022, wood));
    parts.push(rod([sx, 0.3, -0.3], [sx, 0.95, -0.62], 0.022, wood));
    parts.push(rod([sx, 0.0, 0.34], [sx, 0.3, 0.3], 0.022, wood));
    parts.push(rod([sx, 0.0, -0.46], [sx, 0.3, -0.3], 0.022, wood));
  }
  parts.push(rod([-0.27, 0.62, -0.46], [0.27, 0.62, -0.46], 0.02, wood));
  const rotBack = Math.atan2(-0.65, -0.32);
  for (let i = 0; i < 5; i++) {
    const x = -0.22 + i * 0.11;
    const col = i % 2 ? b : a;
    parts.push(box(0.1, 0.025, 0.7, [x, 0.34, 0.04], col, 0.008, [0.02, 0, 0]));
    parts.push(
      box(0.1, 0.025, 0.76, [x, 0.64, -0.46], col, 0.008, [rotBack, 0, 0]),
    );
  }
  return merge(parts);
}

export function BeachSets() {
  const m = useMats();
  const sets = useMemo(() => {
    return UMB.map((_, v) => {
      const spots = BEACH_SPOTS.filter((s) => s[2] === v);
      return {
        umb: spots.map(([x, z], i) => ({ x, z, rotY: i * 1.7 })),
        chairs: spots.flatMap(([x, z], i) => [
          { x: x - 0.95, z: z + 0.55, rotY: Math.PI + 0.08 + i * 0.05 },
          { x: x + 0.95, z: z + 0.55, rotY: Math.PI - 0.1 - i * 0.04 },
        ]),
      };
    });
  }, []);
  return (
    <>
      {UMB.map(([a, b], v) => {
        const umb = cached(`browsing:umb${v}`, () => buildUmbrella(a, b));
        const chair = cached(`browsing:chair${v}`, () =>
          buildChair(v === 2 ? "#2a8fd8" : a, b),
        );
        return (
          <group key={v}>
            <Instanced
              geometry={umb.rest}
              material={m.painted}
              items={sets[v].umb}
            />
            <Instanced
              geometry={umb.top}
              material={clothMat()}
              items={sets[v].umb}
            />
            <Instanced
              geometry={chair}
              material={m.painted}
              items={sets[v].chairs}
            />
          </group>
        );
      })}
    </>
  );
}

// ---------------------------------------------------------------- buoys

function buildBuoy() {
  return merge([
    cylg(0.31, 0.31, 0.34, [0, 0.17, 0], "#e8344f", 14),
    cylg(0.31, 0.31, 0.3, [0, 0.49, 0], "#ffffff", 14),
    cylg(0.31, 0.27, 0.26, [0, 0.77, 0], "#e8344f", 14),
    paint(xf(new THREE.ConeGeometry(0.27, 0.34, 14), [0, 1.07, 0]), "#ffffff"),
    cylg(0.03, 0.03, 0.24, [0, 1.34, 0], "#555e6b", 8),
    sph(0.09, [0, 1.5, 0], "#ffd23a"),
  ]);
}

export function SandBuoys() {
  const m = useMats();
  const g = cached("browsing:buoy", buildBuoy);
  const items = useMemo(
    () => SAND_BUOYS.map(([x, z], i) => ({ x, z, rotY: i, s: 0.9 })),
    [],
  );
  return <Instanced geometry={g} material={m.painted} items={items} />;
}

const tmp = {
  m: new THREE.Matrix4(),
  q: new THREE.Quaternion(),
  e: new THREE.Euler(),
  p: new THREE.Vector3(),
  s: new THREE.Vector3(1, 1, 1),
};

/** Buoys bobbing in the water (one instanced mesh, matrices updated each frame). */
export function SeaBuoys() {
  const m = useMats();
  const g = cached("browsing:buoy", buildBuoy);
  const ref = useRef<THREE.InstancedMesh>(null);
  useFrame(({ clock }) => {
    const mesh = ref.current;
    if (!mesh) return;
    const t = clock.elapsedTime;
    for (let i = 0; i < SEA_BUOYS.length; i++) {
      const x = SEA_BUOYS[i][0];
      const z = SEA_BUOYS[i][1];
      const ph = i * 1.7;
      tmp.q.setFromEuler(
        tmp.e.set(
          Math.sin(t * 0.9 + ph) * 0.1,
          i,
          Math.sin(t * 0.7 + ph + 1) * 0.12,
        ),
      );
      tmp.p.set(x, WATER_Y - 0.12 + Math.sin(t * 1.3 + ph) * 0.07, z);
      tmp.s.setScalar(i >= 8 ? 0.7 : 1);
      mesh.setMatrixAt(i, tmp.m.compose(tmp.p, tmp.q, tmp.s));
    }
    mesh.instanceMatrix.needsUpdate = true;
  });
  return (
    <instancedMesh
      ref={ref}
      args={[g, m.painted, SEA_BUOYS.length]}
      castShadow
      frustumCulled={false}
    />
  );
}

// ---------------------------------------------------------------- sailboats (bobbing)

function buildBoat(hull: string, sailCol: string) {
  const L = 4.4;
  const s = new THREE.Shape();
  s.moveTo(0, -L / 2);
  s.bezierCurveTo(0.75, -L / 2 + 0.9, 0.9, -0.2, 0.8, L / 2 - 0.5);
  s.lineTo(0.7, L / 2);
  s.lineTo(-0.7, L / 2);
  s.lineTo(-0.8, L / 2 - 0.5);
  s.bezierCurveTo(-0.9, -0.2, -0.75, -L / 2 + 0.9, 0, -L / 2);
  const hullG = new THREE.ExtrudeGeometry(s, {
    depth: 0.5,
    bevelEnabled: true,
    bevelSize: 0.05,
    bevelThickness: 0.05,
    bevelSegments: 2,
    curveSegments: 14,
  });
  hullG.rotateX(-Math.PI / 2);
  hullG.translate(0, -0.3, 0);
  paintFn(hullG, (_x, y, _z, _nx, ny, _nz, out) => {
    if (y > 0.12) out.set("#ffffff");
    else if (ny < -0.5) out.set(hull).multiplyScalar(0.7);
    else out.set(hull);
  });
  const deckG = new THREE.ShapeGeometry(s, 14);
  deckG.rotateX(-Math.PI / 2);
  xf(deckG, [0, 0.27, 0], [0, 0, 0], [0.86, 1, 0.9]);
  paint(deckG, "#d9b27c");
  const solid: THREE.BufferGeometry[] = [
    hullG,
    deckG,
    box(0.9, 0.34, 1.1, [0, 0.45, -0.55], "#f4ead2", 0.05),
    box(0.92, 0.06, 1.14, [0, 0.64, -0.55], hull, 0.02),
    cylg(0.05, 0.06, 4.6, [0, 2.55, 0.55], "#f5ead0", 8),
    rod([0, 0.95, 0.55], [0, 0.95, -1.6], 0.035, "#f5ead0"),
    sph(0.07, [0, 4.88, 0.55], "#ffc83d"),
  ];
  const tri = (pts: [number, number][], x: number, color: string) => {
    const sh = new THREE.Shape();
    sh.moveTo(pts[0][0], pts[0][1]);
    sh.lineTo(pts[1][0], pts[1][1]);
    sh.lineTo(pts[2][0], pts[2][1]);
    sh.closePath();
    const g = new THREE.ShapeGeometry(sh);
    g.rotateY(-Math.PI / 2);
    g.translate(x, 0, 0);
    return paint(g, color);
  };
  const sails = [
    tri(
      [
        [0.5, 1.05],
        [0.5, 4.7],
        [-1.6, 1.1],
      ],
      0.02,
      sailCol,
    ),
    tri(
      [
        [0.62, 1.0],
        [0.62, 4.0],
        [2.05, 0.95],
      ],
      -0.02,
      sailCol === "#ffffff" ? "#ffe6a8" : "#ffffff",
    ),
    tri(
      [
        [0.5, 4.7],
        [0.5, 4.4],
        [-0.05, 4.55],
      ],
      0.0,
      "#e8344f",
    ),
  ];
  return { solid: merge(solid), sails: merge(sails) };
}

/** Mooring lines of one boat, in the boat group's local space (so they bob with it). */
function buildRopes(b: (typeof BOATS)[number]) {
  const side = Math.sign(b.x);
  const c = Math.cos(b.rotY);
  const sn = Math.sin(b.rotY);
  const local = (x: number, y: number, z: number): [number, number, number] => {
    const dx = x - b.x;
    const dz = z - b.z;
    return [
      (dx * c - dz * sn) / b.s,
      (y - WATER_Y) / b.s,
      (dx * sn + dz * c) / b.s,
    ];
  };
  const parts: THREE.BufferGeometry[] = [];
  for (const dz of [-1.3, 1.3]) {
    parts.push(
      rod(
        local(side * 1.65, 0.4, b.z + dz),
        local(b.x - side * 0.7, 0.4, b.z + dz * 0.9),
        0.025 / b.s,
        "#e9d9b0",
      ),
    );
  }
  return merge(parts);
}

export function Boats() {
  const m = useMats();
  const refs = useRef<(THREE.Group | null)[]>([]);
  useFrame(({ clock }) => {
    const t = clock.elapsedTime;
    for (let i = 0; i < BOATS.length; i++) {
      const b = BOATS[i];
      const g = refs.current[i];
      if (!g) continue;
      const k = b.moored ? 1 : 1.4;
      g.position.y = WATER_Y - 0.05 + Math.sin(t * 1.2 + b.ph) * 0.06 * k;
      g.rotation.z = Math.sin(t * 0.9 + b.ph) * 0.045 * k;
      g.rotation.x = Math.sin(t * 1.1 + b.ph + 1) * 0.03 * k;
      g.rotation.y = b.rotY + (b.moored ? 0 : Math.sin(t * 0.25 + b.ph) * 0.06);
    }
  });
  return (
    <>
      {BOATS.map((b, i) => {
        const g = cached(`browsing:boat-${b.hull}-${b.sail}`, () =>
          buildBoat(b.hull, b.sail),
        );
        const rope = b.moored
          ? cached(`browsing:ropes-${i}`, () => buildRopes(b))
          : null;
        return (
          <group
            key={i}
            ref={(el) => {
              refs.current[i] = el;
            }}
            position={[b.x, WATER_Y, b.z]}
            rotation={[0, b.rotY, 0]}
            scale={b.s}
          >
            <mesh geometry={g.solid} material={m.painted} castShadow />
            <mesh geometry={g.sails} material={clothMat()} castShadow />
            {rope && <mesh geometry={rope} material={m.painted} />}
          </group>
        );
      })}
    </>
  );
}

// ---------------------------------------------------------------- pier

function buildPier() {
  const len = PIER.z0 - PIER.z1;
  const zc = (PIER.z0 + PIER.z1) / 2;
  const wood: THREE.BufferGeometry[] = [];
  const dark: THREE.BufferGeometry[] = [];
  const iron: THREE.BufferGeometry[] = [];
  const deck = rbox(PIER.halfW * 2, 0.14, len, 0.02, 1);
  boxUV(xf(deck, [PIER.x, -0.01, zc]), 2.0, 0.3, 0.2);
  wood.push(paint(deck, "#f1d6b0"));
  // edge beams + under-deck cross beams
  for (const sd of [-1, 1])
    dark.push(
      box(0.2, 0.22, len, [sd * (PIER.halfW - 0.05), 0.0, zc], "#6b4a2a", 0.02),
    );
  for (let z = PIER.z0 - 0.4; z > PIER.z1; z -= 1.8)
    dark.push(
      box(PIER.halfW * 2 + 0.3, 0.16, 0.2, [0, -0.17, z], "#5a3d22", 0.02),
    );
  // pilings + railing posts
  for (let z = PIER.z0 - 0.2; z > PIER.z1 + 0.1; z -= 2.4) {
    for (const sd of [-1, 1]) {
      const x = sd * (PIER.halfW - 0.08);
      dark.push(cylg(0.13, 0.15, 2.9, [x, -1.1, z], "#4a3524", 8));
      dark.push(box(0.14, 0.95, 0.14, [x, 0.55, z], "#7a5430", 0.02));
      dark.push(sph(0.1, [x, 1.06, z], "#e8f0fb"));
    }
  }
  // rails
  for (const sd of [-1, 1]) {
    dark.push(
      box(
        0.09,
        0.09,
        len - 0.4,
        [sd * (PIER.halfW - 0.08), 0.95, zc],
        "#e8f0fb",
        0.02,
      ),
    );
    dark.push(
      box(
        0.07,
        0.07,
        len - 0.4,
        [sd * (PIER.halfW - 0.08), 0.6, zc],
        "#2a8fd8",
        0.02,
      ),
    );
  }
  // bollards near the end
  for (const sd of [-1, 1])
    for (const z of [PIER.z1 + 1.5, PIER.z1 + 4.2])
      iron.push(
        cylg(0.1, 0.13, 0.32, [sd * (PIER.halfW - 0.4), 0.2, z], "#2e3445", 10),
      );
  // end lantern post + pennant mast
  iron.push(cylg(0.05, 0.06, 3.4, [0, 1.7, PIER.z1 + 0.45], "#2e3445", 8));
  return { wood: merge(wood), dark: merge(dark), iron: merge(iron) };
}

export function Pier() {
  const m = useMats();
  const g = cached("browsing:pier", buildPier);
  const flag = cached("browsing:pierFlag", () => {
    const sh = new THREE.Shape();
    sh.moveTo(0, 0);
    sh.lineTo(1.3, 0.22);
    sh.lineTo(0, 0.44);
    sh.closePath();
    return new THREE.ShapeGeometry(sh);
  });
  return (
    <>
      <mesh geometry={g.wood} material={m.wood} castShadow receiveShadow />
      <mesh geometry={g.dark} material={m.painted} castShadow receiveShadow />
      <mesh geometry={g.iron} material={m.painted} castShadow />
      <mesh geometry={flag} position={[0.03, 3.0, PIER.z1 + 0.45]} castShadow>
        <meshStandardMaterial
          color="#2a8fd8"
          side={THREE.DoubleSide}
          roughness={0.8}
        />
      </mesh>
    </>
  );
}
