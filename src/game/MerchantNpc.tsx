import { useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { cached } from "./props";
import { useNpcFacing } from "./npc";

const COAT = "#6a2fb0";
const COAT_DARK = "#4a1d80";
const ORANGE = "#ff8a1f";
const GOLD = "#ffc83d";
const SKIN = "#e9b48c";
const HAT = "#2b1646";
const PANTS = "#2a1a3a";
const MUSTACHE = "#2a1a14";
const CYCLE = 9;

const orange = (k: number) => ({
  color: ORANGE,
  emissive: ORANGE,
  emissiveIntensity: k,
  roughness: 0.45,
});

interface Pose {
  rx: number;
  rz: number;
  lx: number;
  lz: number;
  tip: number;
  nod: number;
}
const POSE: Pose = { rx: 0, rz: 0, lx: 0, lz: 0, tip: 0, nod: 0 };

/** Arm targets (x = forward swing, z = inward swing) per gesture phase. Writes into the shared scratch `POSE`. */
function pose(time: number): Pose {
  const ph = time % CYCLE;
  const rub = Math.sin(time * 10) * 0.1;
  const p = POSE;
  if (ph < 3.2 || ph >= 6.8) {
    p.rx = -1.2 + rub;
    p.rz = -0.62;
    p.lx = -1.2 - rub;
    p.lz = 0.62;
    p.tip = 0;
    p.nod = 0;
  } else if (ph < 4.9) {
    p.rx = -2.85;
    p.rz = -0.5;
    p.lx = 0.45;
    p.lz = 0.2;
    p.tip = 1;
    p.nod = 0.12;
  } else {
    p.rx = -1.5;
    p.rz = -0.12;
    p.lx = 0.4;
    p.lz = 0.22;
    p.tip = 0;
    p.nod = 0;
  }
  return p;
}

const buildCoat = () =>
  new THREE.LatheGeometry(
    [
      [0.0, 1.0],
      [0.15, 0.995],
      [0.2, 0.93],
      [0.19, 0.8],
      [0.2, 0.66],
      [0.255, 0.46],
      [0.305, 0.3],
      [0.315, 0.24],
    ].map(([r, y]) => new THREE.Vector2(r, y)),
    28,
  );

/** Procedural sly merchant "Търговеца": top hat, curled mustache, long purple-orange coat. Local +Z is forward. */
export default function MerchantNpc({
  pos,
  lookAt,
}: {
  pos: { x: number; z: number };
  lookAt: { x: number; z: number };
}) {
  const root = useRef<THREE.Group>(null);
  const body = useRef<THREE.Group>(null);
  const head = useRef<THREE.Group>(null);
  const hat = useRef<THREE.Group>(null);
  const armR = useRef<THREE.Group>(null);
  const armL = useRef<THREE.Group>(null);
  const t = useRef(0.5);
  const arms = useRef({ rx: -1.2, rz: -0.6, lx: -1.2, lz: 0.6, tip: 0 });
  const coat = cached("merchant:coat", buildCoat);

  useNpcFacing(root, pos, lookAt);

  useFrame((_, rawDt) => {
    const dt = Math.min(rawDt, 0.05);
    t.current += dt;
    const time = t.current;
    const p = pose(time);
    const k = 1 - Math.exp(-7 * dt);
    const a = arms.current;
    a.rx += (p.rx - a.rx) * k;
    a.rz += (p.rz - a.rz) * k;
    a.lx += (p.lx - a.lx) * k;
    a.lz += (p.lz - a.lz) * k;
    a.tip += (p.tip - a.tip) * k;
    if (armR.current) {
      armR.current.rotation.x = a.rx;
      armR.current.rotation.z = a.rz;
    }
    if (armL.current) {
      armL.current.rotation.x = a.lx;
      armL.current.rotation.z = a.lz;
    }
    if (body.current) {
      body.current.position.y = Math.sin(time * 1.7) * 0.012;
      body.current.rotation.z = Math.sin(time * 1.0) * 0.03;
      body.current.rotation.x = Math.sin(time * 0.8 + 1) * 0.02;
    }
    if (head.current) {
      head.current.rotation.y = Math.sin(time * 0.6) * 0.22;
      head.current.rotation.z = Math.sin(time * 1.1 + 0.5) * 0.05;
      head.current.rotation.x = p.nod * a.tip;
    }
    if (hat.current) {
      hat.current.position.y = 0.17 + a.tip * 0.07;
      hat.current.rotation.z = 0.09 + a.tip * 0.35;
      hat.current.rotation.x = -a.tip * 0.3;
    }
  });

  return (
    <group ref={root} position={[pos.x, 0.1, pos.z]}>
      <group ref={body}>
        {/* legs + shoes */}
        {[-0.1, 0.1].map((x) => (
          <group key={x} position={[x, 0.58, 0]}>
            <mesh position={[0, -0.3, 0]} castShadow>
              <capsuleGeometry args={[0.07, 0.3, 8, 14]} />
              <meshStandardMaterial color={PANTS} roughness={0.8} />
            </mesh>
            <mesh
              position={[0, -0.5, 0.045]}
              scale={[0.09, 0.07, 0.16]}
              castShadow
            >
              <sphereGeometry args={[1, 20, 14]} />
              <meshStandardMaterial color="#17101f" roughness={0.45} />
            </mesh>
            <mesh position={[0, -0.565, 0.045]} scale={[0.095, 0.02, 0.165]}>
              <sphereGeometry args={[1, 20, 10]} />
              <meshStandardMaterial {...orange(0.6)} />
            </mesh>
          </group>
        ))}
        {/* long coat */}
        <mesh geometry={coat} scale={[1.08, 1, 0.86]} castShadow>
          <meshStandardMaterial
            color={COAT}
            roughness={0.7}
            side={THREE.DoubleSide}
          />
        </mesh>
        {/* shoulders */}
        <mesh position={[0, 0.96, 0]} scale={[1.2, 0.5, 0.9]} castShadow>
          <sphereGeometry args={[0.2, 20, 14]} />
          <meshStandardMaterial color={COAT} roughness={0.7} />
        </mesh>
        {/* orange hem band, front seam, lapels, buttons */}
        <mesh
          position={[0, 0.27, 0]}
          scale={[1.08, 1, 0.86]}
          rotation={[Math.PI / 2, 0, 0]}
        >
          <torusGeometry args={[0.312, 0.022, 8, 36]} />
          <meshStandardMaterial {...orange(0.9)} />
        </mesh>
        <mesh position={[0, 0.62, 0.262]} rotation={[0.1, 0, 0]}>
          <boxGeometry args={[0.03, 0.74, 0.01]} />
          <meshStandardMaterial color={COAT_DARK} roughness={0.8} />
        </mesh>
        {[-1, 1].map((sd) => (
          <mesh
            key={sd}
            position={[sd * 0.075, 0.88, 0.16]}
            rotation={[0.1, sd * 0.28, sd * 0.4]}
          >
            <boxGeometry args={[0.07, 0.24, 0.02]} />
            <meshStandardMaterial {...orange(0.8)} />
          </mesh>
        ))}
        {[0.8, 0.64, 0.48].map((y, i) => (
          <mesh key={y} position={[0, y, 0.2 + i * 0.03]}>
            <sphereGeometry args={[0.018, 10, 8]} />
            <meshStandardMaterial
              color={GOLD}
              emissive={GOLD}
              emissiveIntensity={1.2}
              roughness={0.3}
              metalness={0.6}
            />
          </mesh>
        ))}
        {/* collar */}
        <mesh position={[0, 1.0, -0.01]} rotation={[Math.PI / 2.3, 0, 0]}>
          <torusGeometry args={[0.13, 0.05, 10, 24]} />
          <meshStandardMaterial {...orange(0.7)} />
        </mesh>
        {/* arms */}
        {[
          { ref: armL, x: -0.255, sd: -1 },
          { ref: armR, x: 0.255, sd: 1 },
        ].map((a) => (
          <group key={a.x} ref={a.ref} position={[a.x, 0.95, 0]}>
            <mesh position={[0, -0.1, 0]} castShadow>
              <capsuleGeometry args={[0.068, 0.12, 8, 14]} />
              <meshStandardMaterial color={COAT} roughness={0.7} />
            </mesh>
            <mesh position={[0, -0.27, 0]} castShadow>
              <capsuleGeometry args={[0.058, 0.1, 8, 14]} />
              <meshStandardMaterial color={COAT} roughness={0.7} />
            </mesh>
            <mesh position={[0, -0.345, 0]} rotation={[Math.PI / 2, 0, 0]}>
              <torusGeometry args={[0.06, 0.022, 8, 18]} />
              <meshStandardMaterial {...orange(0.9)} />
            </mesh>
            <mesh position={[0, -0.41, 0.01]} castShadow>
              <sphereGeometry args={[0.052, 14, 10]} />
              <meshStandardMaterial color={SKIN} roughness={0.55} />
            </mesh>
          </group>
        ))}
        {/* head */}
        <group ref={head} position={[0, 1.15, 0]}>
          <mesh position={[0, 0, 0.06]} scale={[1, 1.04, 1]} castShadow>
            <sphereGeometry args={[0.2, 32, 24]} />
            <meshStandardMaterial color={SKIN} roughness={0.55} />
          </mesh>
          {/* ears */}
          {[-1, 1].map((sd) => (
            <mesh key={sd} position={[sd * 0.2, 0, 0.04]} scale={[0.5, 1, 0.8]}>
              <sphereGeometry args={[0.04, 10, 8]} />
              <meshStandardMaterial color={SKIN} roughness={0.55} />
            </mesh>
          ))}
          {/* sly half-lidded eyes + one raised brow */}
          {[-1, 1].map((sd) => (
            <group key={sd} position={[sd * 0.07, 0.035, 0.243]}>
              <mesh scale={[1.25, 0.8, 0.5]}>
                <sphereGeometry args={[0.032, 14, 12]} />
                <meshStandardMaterial color="#f6f2ee" roughness={0.3} />
              </mesh>
              <mesh
                position={[sd * 0.004, -0.004, 0.012]}
                scale={[0.8, 1, 0.5]}
              >
                <sphereGeometry args={[0.02, 12, 10]} />
                <meshStandardMaterial color="#3a1e08" roughness={0.3} />
              </mesh>
              {/* eyelid covering the upper half */}
              <mesh position={[0, 0.012, 0.006]} scale={[1.3, 0.55, 0.6]}>
                <sphereGeometry
                  args={[0.034, 14, 10, 0, Math.PI * 2, 0, Math.PI / 2]}
                />
                <meshStandardMaterial
                  color={SKIN}
                  roughness={0.55}
                  side={THREE.DoubleSide}
                />
              </mesh>
              <mesh
                position={[0, sd > 0 ? 0.062 : 0.048, 0.012]}
                rotation={[0, 0, sd * (sd > 0 ? -0.25 : 0.3)]}
              >
                <boxGeometry args={[0.095, 0.02, 0.022]} />
                <meshStandardMaterial color={MUSTACHE} roughness={0.7} />
              </mesh>
            </group>
          ))}
          {/* nose */}
          <mesh position={[0, -0.012, 0.27]} scale={[0.9, 1.15, 1]}>
            <sphereGeometry args={[0.036, 12, 10]} />
            <meshStandardMaterial color="#dca17a" roughness={0.55} />
          </mesh>
          {/* smirk */}
          <mesh
            position={[0.012, -0.112, 0.252]}
            rotation={[0, 0, Math.PI + 0.18]}
          >
            <torusGeometry args={[0.034, 0.0075, 6, 14, Math.PI * 0.85]} />
            <meshStandardMaterial color="#7a2a1f" roughness={0.6} />
          </mesh>
          {/* curled mustache */}
          {[-1, 1].map((sd) => (
            <group
              key={sd}
              position={[sd * 0.05, -0.068, 0.262]}
              rotation={[0, sd * -0.3, sd * 0.38]}
            >
              <mesh rotation={[0, 0, Math.PI / 2]} scale={[1, 1, 0.8]}>
                <capsuleGeometry args={[0.019, 0.07, 6, 10]} />
                <meshStandardMaterial color={MUSTACHE} roughness={0.8} />
              </mesh>
              <mesh
                position={[sd * 0.07, 0.02, 0]}
                rotation={[0, 0, sd > 0 ? 0.6 : Math.PI - 0.6]}
              >
                <torusGeometry args={[0.022, 0.011, 6, 12, Math.PI * 1.3]} />
                <meshStandardMaterial color={MUSTACHE} roughness={0.8} />
              </mesh>
            </group>
          ))}
          {/* top hat */}
          <group ref={hat} position={[0, 0.17, 0.0]} rotation={[0, 0, 0.09]}>
            <mesh position={[0, 0.01, 0.02]} castShadow>
              <cylinderGeometry args={[0.285, 0.285, 0.03, 32]} />
              <meshStandardMaterial color={HAT} roughness={0.5} />
            </mesh>
            <mesh position={[0, 0.17, 0.02]} castShadow>
              <cylinderGeometry args={[0.16, 0.175, 0.32, 28]} />
              <meshStandardMaterial color={HAT} roughness={0.5} />
            </mesh>
            <mesh position={[0, 0.34, 0.02]}>
              <cylinderGeometry args={[0.162, 0.162, 0.012, 28]} />
              <meshStandardMaterial color="#3a2060" roughness={0.45} />
            </mesh>
            <mesh position={[0, 0.07, 0.02]}>
              <cylinderGeometry args={[0.178, 0.18, 0.07, 28]} />
              <meshStandardMaterial {...orange(1.0)} />
            </mesh>
            <mesh position={[0.06, 0.07, 0.19]}>
              <boxGeometry args={[0.05, 0.06, 0.012]} />
              <meshStandardMaterial
                color={GOLD}
                emissive={GOLD}
                emissiveIntensity={1.4}
                roughness={0.3}
                metalness={0.6}
              />
            </mesh>
          </group>
        </group>
      </group>
    </group>
  );
}
