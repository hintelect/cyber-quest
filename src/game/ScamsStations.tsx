import { useRef } from "react";
import { useFrame } from "@react-three/fiber";
import { Text } from "@react-three/drei";
import * as THREE from "three";
import { boxUV, merge, paint, rbox, rng, xf } from "./geo";
import { cached, useDisposable } from "./props";
import { UVS, useMats } from "./materials";
import { starShape } from "./shapes";
import { radialGlow } from "./glowTextures";
import { box, clothMat, cylg, plane, sph } from "./clothKit";
import { FONT_CYR, FONT_LAT } from "./fonts";
import { ARCADE, SHOP, TENT } from "../data/scamsLayout";

type V3 = [number, number, number];

const cyl = (
  r0: number,
  r1: number,
  h: number,
  p: V3,
  color: string,
  seg = 14,
  r3: V3 = [0, 0, 0],
) => paint(xf(new THREE.CylinderGeometry(r0, r1, h, seg), p, r3), color);
const shapeGeo = (s: THREE.Shape, p: V3, color: string, r3: V3 = [0, 0, 0]) =>
  paint(xf(new THREE.ShapeGeometry(s), p, r3), color);
const triShape = (w: number, h: number) => {
  const s = new THREE.Shape();
  s.moveTo(-w / 2, -h / 2);
  s.lineTo(w / 2, -h / 2);
  s.lineTo(0, h / 2);
  s.closePath();
  return s;
};

const textProps = {
  color: "#ffffff",
  anchorX: "center" as const,
  anchorY: "middle" as const,
  outlineWidth: 0.012,
  outlineColor: "#10182b",
};

// scratch colours for the flashing pop-up borders
const RED = new THREE.Color("#ff3b3b");
const YELLOW = new THREE.Color("#ffd23a");

// ---------------------------------------------------------------- M11: arcade booth with flashing pop-up windows

interface PopupSpec {
  x: number;
  y: number;
  w: number;
  h: number;
  title: string;
  ph: number;
  period: number;
}
const POPUPS: PopupSpec[] = [
  { x: -1.3, y: 0.45, w: 1.5, h: 1.0, title: "#2f56d9", ph: 0.0, period: 3.1 },
  { x: 0.95, y: 0.15, w: 1.7, h: 1.12, title: "#e8344f", ph: 0.8, period: 3.7 },
  { x: -0.3, y: -0.5, w: 1.6, h: 1.0, title: "#ff8a1f", ph: 1.6, period: 2.9 },
  { x: 1.45, y: 0.7, w: 1.2, h: 0.8, title: "#9b4dff", ph: 2.3, period: 4.1 },
  { x: -1.55, y: -0.7, w: 1.3, h: 0.9, title: "#2fa84f", ph: 2.9, period: 3.3 },
  { x: 0.05, y: 0.62, w: 1.4, h: 0.95, title: "#e8344f", ph: 1.1, period: 3.9 },
];

function buildPopup(s: PopupSpec) {
  const { w, h } = s;
  const z = 0.004;
  const parts: THREE.BufferGeometry[] = [
    plane(w, h, [0, 0, 0], "#f2f5ff"),
    plane(w, 0.2, [0, h / 2 - 0.1, z], s.title),
    plane(0.15, 0.15, [w / 2 - 0.12, h / 2 - 0.1, z * 2], "#e8344f"),
    paint(
      xf(
        new THREE.PlaneGeometry(0.1, 0.02),
        [w / 2 - 0.12, h / 2 - 0.1, z * 3],
        [0, 0, Math.PI / 4],
      ),
      "#ffffff",
    ),
    paint(
      xf(
        new THREE.PlaneGeometry(0.1, 0.02),
        [w / 2 - 0.12, h / 2 - 0.1, z * 3],
        [0, 0, -Math.PI / 4],
      ),
      "#ffffff",
    ),
    shapeGeo(triShape(0.5, 0.44), [-w / 2 + 0.36, 0.03, z * 2], "#ffc83d"),
    plane(0.045, 0.17, [-w / 2 + 0.36, 0.06, z * 3], "#3a2a10"),
    plane(0.05, 0.05, [-w / 2 + 0.36, -0.07, z * 3], "#3a2a10"),
    plane(w * 0.5, 0.06, [0.2, 0.12, z * 2], "#aab4cf"),
    plane(w * 0.42, 0.06, [0.16, 0.0, z * 2], "#aab4cf"),
    plane(w * 0.56, 0.22, [0, -h / 2 + 0.2, z * 2], "#2fd06a"),
    plane(w * 0.3, 0.05, [0, -h / 2 + 0.2, z * 3], "#ffffff"),
  ];
  return {
    body: merge(parts),
    border: new THREE.PlaneGeometry(w + 0.07, h + 0.07),
  };
}

function Popup({ spec, index }: { spec: PopupSpec; index: number }) {
  const g = cached(`scams:popup-${index}`, () => buildPopup(spec));
  const grp = useRef<THREE.Group>(null);
  // one border material per pop-up, made once per mount
  const borderMat = useDisposable(
    () => new THREE.MeshBasicMaterial({ color: "#ff3b3b", toneMapped: false }),
    [],
  );
  useFrame(({ clock }) => {
    const gr = grp.current;
    if (!gr) return;
    const t = clock.elapsedTime;
    const p = (t + spec.ph) % spec.period;
    const vis = p > 0.35;
    gr.visible = vis;
    if (!vis) return;
    gr.scale.setScalar(Math.min(1, 0.7 + (p - 0.35) * 3));
    borderMat.color.copy(Math.sin(t * 9 + index) > 0 ? RED : YELLOW);
  });
  return (
    <group ref={grp} position={[spec.x, spec.y, 0.02 + index * 0.02]}>
      <mesh
        geometry={g.border}
        material={borderMat}
        position={[0, 0, -0.004]}
      />
      <mesh geometry={g.body}>
        <meshBasicMaterial vertexColors toneMapped={false} />
      </mesh>
    </group>
  );
}

function buildArcade() {
  const frame: THREE.BufferGeometry[] = [
    box(5.6, 0.3, 2.8, [0, 0.15, 0.1], "#3a3f66", 0.05),
    box(4.9, 3.0, 0.5, [0, 2.2, -0.2], "#10163a", 0.06),
    ...[-1, 1].map((sd) =>
      box(0.34, 4.1, 1.1, [sd * 2.75, 2.25, 0.05], "#2a3470", 0.06),
    ),
    box(5.9, 0.8, 1.1, [0, 4.55, 0.05], "#1a2150", 0.08),
    box(4.6, 0.36, 1.4, [0, 1.12, 0.95], "#2a3470", 0.06, [-0.28, 0, 0]),
    box(4.6, 0.9, 0.9, [0, 0.72, 0.8], "#1a2150", 0.05),
    cyl(0.04, 0.04, 0.5, [-1.5, 1.45, 0.82], "#c9ccd8", 8),
    sph(0.12, [-1.5, 1.75, 0.82], "#e8344f"),
    cyl(0.15, 0.15, 0.06, [0.4, 1.31, 0.9], "#ffc83d", 16, [-0.28, 0, 0]),
    cyl(0.15, 0.15, 0.06, [0.9, 1.31, 0.9], "#2aa8ff", 16, [-0.28, 0, 0]),
    cyl(0.15, 0.15, 0.06, [1.4, 1.31, 0.9], "#3ddc4a", 16, [-0.28, 0, 0]),
    cyl(0.15, 0.15, 0.06, [1.9, 1.31, 0.9], "#ff6fb5", 16, [-0.28, 0, 0]),
  ];
  return merge(frame);
}

const NEON: [number, number, number, number][] = [
  [0, 4.17, 5.7, 0.07],
  [-2.75, 2.25, 0.06, 4.0],
  [2.75, 2.25, 0.06, 4.0],
];

export function ArcadeBooth() {
  const m = useMats();
  const frame = cached("scams:arcade", buildArcade);
  const neon = useRef<THREE.MeshStandardMaterial>(null);
  const beacon = useRef<THREE.MeshStandardMaterial>(null);
  const glowTex = radialGlow();
  useFrame(({ clock }) => {
    const t = clock.elapsedTime;
    if (neon.current)
      neon.current.emissiveIntensity = 2.6 + Math.sin(t * 3) * 0.7;
    if (beacon.current)
      beacon.current.emissiveIntensity = Math.sin(t * 7) > 0 ? 4 : 0.4;
  });
  return (
    <group position={[ARCADE.x, 0, ARCADE.z]} rotation={[0, ARCADE.rotY, 0]}>
      <mesh geometry={frame} material={m.painted} castShadow receiveShadow />
      {NEON.map(([x, y, w, h], i) => (
        <mesh key={i} position={[x, y, 0.62]}>
          <boxGeometry args={[w, h, 0.05]} />
          <meshStandardMaterial
            ref={i === 0 ? neon : undefined}
            color="#ff8a1f"
            emissive="#ff8a1f"
            emissiveIntensity={2.6}
            toneMapped={false}
          />
        </mesh>
      ))}
      <group position={[0, 2.2, 0.07]}>
        <mesh>
          <planeGeometry args={[4.5, 2.6]} />
          <meshBasicMaterial color="#17236e" toneMapped={false} />
        </mesh>
        <mesh position={[0, 1.18, 0.003]}>
          <planeGeometry args={[4.5, 0.24]} />
          <meshBasicMaterial color="#c8cfe6" toneMapped={false} />
        </mesh>
        {[-2.05, -1.9, -1.75].map((x, i) => (
          <mesh key={x} position={[x, 1.18, 0.006]}>
            <circleGeometry args={[0.05, 10]} />
            <meshBasicMaterial
              color={["#ff5f57", "#ffbd2e", "#28c840"][i]}
              toneMapped={false}
            />
          </mesh>
        ))}
        {POPUPS.map((p, i) => (
          <Popup key={i} spec={p} index={i} />
        ))}
      </group>
      <mesh position={[0, 5.1, 0.05]}>
        <sphereGeometry args={[0.22, 14, 10]} />
        <meshStandardMaterial
          ref={beacon}
          color="#ff3b3b"
          emissive="#ff2020"
          emissiveIntensity={3}
          toneMapped={false}
        />
      </mesh>
      <mesh position={[0, 5.1, 0.1]} renderOrder={3}>
        <planeGeometry args={[1.6, 1.6]} />
        <meshBasicMaterial
          map={glowTex}
          color="#ff3b3b"
          transparent
          opacity={0.35}
          blending={THREE.AdditiveBlending}
          depthWrite={false}
          toneMapped={false}
        />
      </mesh>
      <Text
        font={FONT_CYR}
        position={[0, 4.55, 0.63]}
        fontSize={0.44}
        {...textProps}
      >
        АРКАДА
      </Text>
    </group>
  );
}

// ---------------------------------------------------------------- M13: shop booth with two screens

function buildShop() {
  const parts: THREE.BufferGeometry[] = [
    box(7.6, 0.3, 2.8, [0, 0.15, 0.2], "#3a3f66", 0.05),
    box(7.2, 3.9, 0.3, [0, 2.4, -0.95], "#242a48", 0.05),
    box(3.4, 2.5, 0.16, [-1.75, 2.5, -0.72], "#0f1430", 0.05),
    box(3.4, 2.5, 0.16, [1.75, 2.5, -0.72], "#0f1430", 0.05),
    ...[-1, 1].map((sd) =>
      box(0.26, 4.5, 0.26, [sd * 3.7, 2.25, 0.7], "#ff8a1f", 0.04),
    ),
    box(6.6, 1.0, 0.8, [0, 0.8, 1.05], "#ff8a1f", 0.05),
    box(6.8, 0.08, 1.0, [0, 1.34, 1.05], "#fff6e6", 0.03),
    box(0.5, 0.4, 0.4, [-2.4, 1.58, 1.0], "#ffd23a", 0.04),
    box(0.52, 0.04, 0.12, [-2.4, 1.79, 1.0], "#e8344f", 0.01),
    box(0.4, 0.5, 0.4, [-1.8, 1.63, 1.1], "#2aa8ff", 0.04),
    box(0.42, 0.04, 0.1, [-1.8, 1.89, 1.1], "#ffffff", 0.01),
    box(0.55, 0.32, 0.4, [2.2, 1.54, 1.0], "#ff6fb5", 0.04),
    box(0.1, 0.34, 0.42, [2.2, 1.54, 1.0], "#fff6e6", 0.01),
  ];
  const cloth: THREE.BufferGeometry[] = [];
  const n = 12;
  const w = 8.0;
  const sw = w / n;
  const yBack = 5.0;
  const yFront = 4.5;
  const zBack = -1.3;
  const zFront = 1.7;
  const len = Math.hypot(zFront - zBack, yFront - yBack);
  const slope = Math.atan2(yBack - yFront, zFront - zBack);
  for (let i = 0; i < n; i++) {
    const x = -w / 2 + sw * (i + 0.5);
    const col = i % 2 ? "#fff6e6" : "#ff8a1f";
    cloth.push(
      paint(
        xf(
          new THREE.BoxGeometry(sw, 0.06, len),
          [x, (yBack + yFront) / 2, (zBack + zFront) / 2],
          [slope, 0, 0],
        ),
        col,
      ),
    );
    cloth.push(
      paint(
        xf(
          new THREE.ConeGeometry(sw * 0.7, 0.38, 4, 1),
          [x, yFront - 0.2, zFront],
          [Math.PI, Math.PI / 4, 0],
        ),
        col,
      ),
    );
  }
  return { solid: merge(parts), cloth: merge(cloth) };
}

/** Static coloured rectangles of one shop page, merged into a single painted geometry (both screens share it). */
function buildShopPage() {
  return merge([
    plane(3.2, 2.3, [0, 0, 0], "#f3f6ff"),
    plane(2.75, 0.3, [0, 0.88, 0.01], "#eef1fb"),
    plane(3.0, 0.32, [0, 0.46, 0.015], "#2b5cff"),
    plane(1.2, 0.95, [-0.7, -0.12, 0.015], "#dfe6fb"),
    plane(1.3, 0.26, [0.85, -0.5, 0.015], "#2b5cff"),
    ...[-0.82, -0.98, -1.14].map((y, i) =>
      plane(2.6 - i * 0.2, 0.07, [-0.2 - i * 0.1, y, 0.015], "#cfd6ea"),
    ),
  ]);
}

function buildPadlock() {
  return merge([
    box(0.95, 0.75, 0.06, [0, -0.15, 0], "#1fbf5a", 0.06),
    paint(
      xf(new THREE.TorusGeometry(0.27, 0.075, 8, 20, Math.PI), [0, 0.22, 0]),
      "#8dffb8",
    ),
    cyl(0.075, 0.075, 0.06, [-0.27, 0.12, 0], "#8dffb8", 10),
    cyl(0.075, 0.075, 0.06, [0.27, 0.12, 0], "#8dffb8", 10),
    cyl(0.09, 0.09, 0.07, [0, -0.1, 0.01], "#0b4a2a", 14, [Math.PI / 2, 0, 0]),
    box(0.07, 0.24, 0.07, [0, -0.25, 0.01], "#0b4a2a", 0.01),
  ]);
}

function buildGamepad() {
  return merge([
    box(1.2, 0.55, 0.06, [0, 0, 0], "#3a3f66", 0.2),
    cyl(0.22, 0.22, 0.06, [-0.5, -0.2, 0], "#3a3f66", 14, [Math.PI / 2, 0, 0]),
    cyl(0.22, 0.22, 0.06, [0.5, -0.2, 0], "#3a3f66", 14, [Math.PI / 2, 0, 0]),
    box(0.28, 0.08, 0.05, [-0.38, 0.04, 0.04], "#e9eefc", 0.02),
    box(0.08, 0.28, 0.05, [-0.38, 0.04, 0.04], "#e9eefc", 0.02),
    cyl(0.055, 0.055, 0.05, [0.38, 0.14, 0.04], "#3ddc4a", 12, [
      Math.PI / 2,
      0,
      0,
    ]),
    cyl(0.055, 0.055, 0.05, [0.38, -0.06, 0.04], "#ffd23a", 12, [
      Math.PI / 2,
      0,
      0,
    ]),
    cyl(0.055, 0.055, 0.05, [0.28, 0.04, 0.04], "#2aa8ff", 12, [
      Math.PI / 2,
      0,
      0,
    ]),
    cyl(0.055, 0.055, 0.05, [0.48, 0.04, 0.04], "#ff6fb5", 12, [
      Math.PI / 2,
      0,
      0,
    ]),
  ]);
}

function ShopPage() {
  const page = cached("scams:shopPage", buildShopPage);
  const padlock = cached("scams:padlock", buildPadlock);
  const pad = cached("scams:gamepad", buildGamepad);
  return (
    <>
      <mesh geometry={page}>
        <meshBasicMaterial vertexColors toneMapped={false} />
      </mesh>
      <mesh geometry={padlock} position={[-1.2, 0.88, 0.04]} scale={0.2}>
        <meshBasicMaterial vertexColors toneMapped={false} />
      </mesh>
      <mesh geometry={pad} position={[-0.7, -0.12, 0.04]} scale={0.8}>
        <meshBasicMaterial vertexColors toneMapped={false} />
      </mesh>
      <Text
        font={FONT_LAT}
        position={[0.12, 0.88, 0.02]}
        fontSize={0.15}
        color="#13204a"
        anchorX="center"
        anchorY="middle"
      >
        https://game-shop.bg
      </Text>
      <Text
        font={FONT_CYR}
        position={[0, 0.46, 0.03]}
        fontSize={0.19}
        color="#ffffff"
        anchorX="center"
        anchorY="middle"
      >
        ГЕЙМ ШОП
      </Text>
      <Text
        font={FONT_CYR}
        position={[0.85, 0.12, 0.03]}
        fontSize={0.16}
        color="#13204a"
        anchorX="center"
        anchorY="middle"
      >
        Геймпад Про
      </Text>
      <Text
        font={FONT_CYR}
        position={[0.85, -0.15, 0.03]}
        fontSize={0.3}
        color="#13204a"
        anchorX="center"
        anchorY="middle"
      >
        19,99 €
      </Text>
      <Text
        font={FONT_CYR}
        position={[0.85, -0.5, 0.03]}
        fontSize={0.1}
        color="#ffffff"
        anchorX="center"
        anchorY="middle"
      >
        В количката
      </Text>
    </>
  );
}

export function ShopBooth() {
  const m = useMats();
  const g = cached("scams:shop", buildShop);
  return (
    <group position={[SHOP.x, 0, SHOP.z]} rotation={[0, SHOP.rotY, 0]}>
      <mesh geometry={g.solid} material={m.painted} castShadow receiveShadow />
      <mesh geometry={g.cloth} material={clothMat()} castShadow />
      {[-1.75, 1.75].map((x) => (
        <group key={x} position={[x, 2.5, -0.62]}>
          <ShopPage />
        </group>
      ))}
      <Text
        font={FONT_CYR}
        position={[0, 0.82, 1.46]}
        fontSize={0.4}
        {...textProps}
      >
        МАГАЗИН
      </Text>
    </group>
  );
}

// ---------------------------------------------------------------- M12: the merchant's tent "Магически подаръци"

const PURPLE = "#6a2fb0";
const PURPLE_D = "#4a1d80";
const ORANGE = "#ff8a1f";
const GIFTS = [
  "#e8344f",
  "#ffd23a",
  "#2aa8ff",
  "#3ddc4a",
  "#ff6fb5",
  "#ff8a1f",
  "#9b4dff",
];

function buildTent() {
  const rand = rng(612);
  const { w, d } = TENT;
  const eaveY = 3.1;
  const ridgeY = 4.7;
  const eaveZ = d / 2 + 0.4;
  const n = 12;
  const sw = (w + 0.5) / n;
  const cloth: THREE.BufferGeometry[] = [];
  const solid: THREE.BufferGeometry[] = [];
  const wood: THREE.BufferGeometry[] = [];
  const slope = Math.atan2(ridgeY - eaveY, eaveZ);
  const slen = Math.hypot(eaveZ, ridgeY - eaveY);
  for (let i = 0; i < n; i++) {
    const x = -(w + 0.5) / 2 + sw * (i + 0.5);
    const col = i % 2 ? ORANGE : PURPLE;
    for (const sg of [-1, 1]) {
      cloth.push(
        paint(
          xf(
            new THREE.BoxGeometry(sw, 0.07, slen),
            [x, (ridgeY + eaveY) / 2, (sg * eaveZ) / 2],
            [-sg * slope, 0, 0],
          ),
          col,
        ),
      );
    }
    cloth.push(
      paint(
        xf(
          new THREE.ConeGeometry(sw * 0.7, 0.4, 4, 1),
          [x, eaveY - 0.22, eaveZ],
          [Math.PI, Math.PI / 4, 0],
        ),
        col,
      ),
    );
    cloth.push(
      paint(
        xf(new THREE.BoxGeometry(sw, eaveY, 0.08), [x, eaveY / 2, -d / 2]),
        col,
      ),
    );
  }
  const gable = new THREE.Shape();
  gable.moveTo(-eaveZ, 0);
  gable.lineTo(eaveZ, 0);
  gable.lineTo(0, ridgeY - eaveY);
  gable.closePath();
  for (const sg of [-1, 1]) {
    cloth.push(
      paint(
        xf(
          new THREE.ShapeGeometry(gable),
          [sg * (w / 2 + 0.2), eaveY, 0],
          [0, (sg * Math.PI) / 2, 0],
        ),
        PURPLE_D,
      ),
    );
    cloth.push(
      paint(
        xf(
          new THREE.ShapeGeometry(starShape(0.45, 0.2)),
          [sg * (w / 2 + 0.215), eaveY + 0.6, 0],
          [0, (sg * Math.PI) / 2, 0],
        ),
        "#ffc83d",
      ),
    );
    solid.push(
      box(0.08, eaveY, d, [sg * (w / 2), eaveY / 2, 0], PURPLE_D, 0.02),
    );
    solid.push(
      cyl(
        0.035,
        0.04,
        1.2,
        [sg * (w / 2 + 0.25), ridgeY + 0.35, 0],
        "#fff6e6",
        8,
      ),
    );
    cloth.push(
      shapeGeo(
        new THREE.Shape([
          new THREE.Vector2(0, 0),
          new THREE.Vector2(0.8, 0.2),
          new THREE.Vector2(0, 0.4),
        ]),
        [sg * (w / 2 + 0.25), ridgeY + 0.6, 0],
        ORANGE,
        [0, sg > 0 ? 0 : Math.PI, 0],
      ),
    );
  }
  for (const sx of [-1, 1]) {
    const p = rbox(0.18, eaveY + 0.1, 0.18, 0.03, 1);
    boxUV(p, UVS.wood, rand() * 3, rand() * 3);
    xf(p, [sx * (w / 2 - 0.15), (eaveY + 0.1) / 2, eaveZ - 0.05]);
    wood.push(paint(p, "#ffffff", 0.08, rand));
  }
  solid.push(
    box(5.8, 0.04, 3.9, [0, 0.03, -0.1], PURPLE_D, 0.01),
    box(5.5, 0.045, 3.6, [0, 0.035, -0.1], "#ffb22e", 0.01),
    box(5.3, 0.05, 3.4, [0, 0.04, -0.1], PURPLE, 0.01),
  );
  solid.push(
    box(3.6, 1.0, 0.8, [-1.4, 0.5, 1.0], "#3a1666", 0.05),
    box(3.8, 0.08, 1.0, [-1.4, 1.04, 1.0], "#ffb22e", 0.03),
    box(3.5, 0.12, 0.04, [-1.4, 0.72, 1.42], "#ffb22e", 0.01),
  );
  const gift = (x: number, y: number, z: number, s: number, ci: number) => {
    solid.push(
      box(
        s,
        s * 0.85,
        s,
        [x, y + s * 0.425, z],
        GIFTS[ci % GIFTS.length],
        0.03,
      ),
    );
    solid.push(
      box(s * 1.04, s * 0.88, s * 0.16, [x, y + s * 0.425, z], "#fff6e6", 0.01),
    );
    solid.push(
      box(s * 0.16, s * 0.88, s * 1.04, [x, y + s * 0.425, z], "#fff6e6", 0.01),
    );
    solid.push(sph(s * 0.13, [x, y + s * 0.9, z], "#fff6e6", [1.6, 0.8, 1]));
  };
  gift(-2.6, 1.08, 1.0, 0.42, 0);
  gift(-2.0, 1.08, 1.15, 0.34, 1);
  gift(-1.3, 1.08, 0.95, 0.46, 2);
  gift(-0.5, 1.08, 1.1, 0.36, 4);
  gift(2.1, 0.0, 0.3, 0.8, 5);
  gift(2.9, 0.0, 0.8, 0.6, 3);
  gift(2.2, 0.8, 0.3, 0.46, 6);
  gift(-2.6, 0.0, -1.5, 0.7, 6);
  for (const y of [1.2, 2.0, 2.8]) {
    solid.push(box(5.6, 0.06, 0.5, [0, y, -d / 2 + 0.3], "#5a3a2a", 0.02));
    for (let i = 0; i < 7; i++)
      gift(
        -2.4 + i * 0.8 + rand() * 0.2,
        y + 0.03,
        -d / 2 + 0.3,
        0.3 + rand() * 0.12,
        Math.floor(rand() * 7),
      );
  }
  solid.push(cylg(0.16, 0.22, 0.12, [0.45, 1.14, 1.0], "#ffc83d", 12));
  return { cloth: merge(cloth), solid: merge(solid), wood: merge(wood) };
}

const LANTERN_X = [-2.4, -0.8, 0.8, 2.4];

export function MerchantTent() {
  const m = useMats();
  const g = cached("scams:merchantTent", buildTent);
  const ball = useRef<THREE.MeshStandardMaterial>(null);
  const lantern = useRef<THREE.MeshStandardMaterial>(null);
  useFrame(({ clock }) => {
    const t = clock.elapsedTime;
    if (ball.current)
      ball.current.emissiveIntensity = 2.2 + Math.sin(t * 2) * 0.8;
    if (lantern.current)
      lantern.current.emissiveIntensity = 2.6 + Math.sin(t * 3.1) * 0.5;
  });
  return (
    <group position={[TENT.x, 0, TENT.z]} rotation={[0, TENT.rotY, 0]}>
      <mesh geometry={g.cloth} material={clothMat()} castShadow receiveShadow />
      <mesh geometry={g.solid} material={m.painted} castShadow receiveShadow />
      <mesh geometry={g.wood} material={m.wood} castShadow receiveShadow />
      <mesh position={[0.45, 1.42, 1.0]}>
        <sphereGeometry args={[0.2, 20, 16]} />
        <meshStandardMaterial
          ref={ball}
          color="#b99aff"
          emissive="#8a5cff"
          emissiveIntensity={2.4}
          toneMapped={false}
          roughness={0.2}
        />
      </mesh>
      {LANTERN_X.map((x, i) => (
        <group key={x} position={[x, 0, 0.2]}>
          <mesh position={[0, 4.15, 0]}>
            <cylinderGeometry args={[0.008, 0.008, 0.9, 4]} />
            <meshStandardMaterial color="#222222" />
          </mesh>
          <mesh position={[0, 3.55, 0]} scale={[1, 1.2, 1]}>
            <sphereGeometry args={[0.2, 14, 10]} />
            <meshStandardMaterial
              ref={i === 0 ? lantern : undefined}
              color={i % 2 ? "#ffb066" : "#c9a0ff"}
              emissive={i % 2 ? "#ff8a1f" : "#9b4dff"}
              emissiveIntensity={2.6}
              toneMapped={false}
            />
          </mesh>
        </group>
      ))}
      <group position={[0, 2.4, TENT.d / 2 + 0.6]}>
        {[-1.7, 1.7].map((x) => (
          <mesh key={x} position={[x, 0.55, 0]}>
            <cylinderGeometry args={[0.015, 0.015, 1.1, 4]} />
            <meshStandardMaterial color="#222222" />
          </mesh>
        ))}
        <mesh>
          <boxGeometry args={[4.4, 0.8, 0.1]} />
          <meshStandardMaterial
            color="#ffc83d"
            roughness={0.4}
            metalness={0.4}
          />
        </mesh>
        <mesh position={[0, 0, 0.03]}>
          <boxGeometry args={[4.2, 0.62, 0.08]} />
          <meshStandardMaterial color="#2b1646" roughness={0.6} />
        </mesh>
        <Text
          font={FONT_CYR}
          position={[0, 0, 0.09]}
          fontSize={0.3}
          maxWidth={4.0}
          color="#ffc83d"
          anchorX="center"
          anchorY="middle"
          outlineWidth={0.01}
          outlineColor="#1a0c30"
        >
          Магически подаръци
        </Text>
      </group>
    </group>
  );
}
