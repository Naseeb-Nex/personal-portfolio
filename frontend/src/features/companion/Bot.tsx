// Ported from lilpix (MIT, 0xdhrv) - Track A Companion
import { useEffect, useLayoutEffect, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import { RoundedBox } from "@react-three/drei";
import {
  BoxGeometry,
  PlaneGeometry,
  Color,
  MathUtils,
  MeshBasicMaterial,
  MeshStandardMaterial,
  Object3D,
  type Group,
  type InstancedMesh,
} from "three";
import { eyeGrids, ledsFor, type ExpressionName, type Leds } from "./expressions.ts";
import { tilt } from "./tilt.ts";
import { SHELLS, type ShellName } from "./shells.ts";

const DEPTH = 12;
const FRONT = DEPTH / 2;

const INK = "#000000";
const EYE = "#f2f2f2";

const SLOTS = [-6.16, -3.5, -0.88];
const EYES = [-2.58, 2.65];
const PIXEL = 0.86;
const EYES_Y = -0.95;

const EAR_HX = 17.7 / 2;
const VENTS = Array.from({ length: 11 }, (_, i) => (i - 5) * 0.73);

const LOOK_X = 1.1;
const LOOK_Y = 0.75;
const TURN_Y = 0.3;
const TURN_X = 0.18;
const CENTER = { x: 0, y: 0 };

const MAX_PIXELS = 96;
const pixelGeometry = new PlaneGeometry(PIXEL, PIXEL).translate(0, 0, 0.06);
const pixelMaterial = new MeshBasicMaterial({
  color: EYE,
  toneMapped: false,
  fog: false,
});
pixelMaterial.color.multiplyScalar(1.25);
const dummy = new Object3D();

const noRaycast = () => null;

const shellMaterial = new MeshStandardMaterial({ roughness: 0.55, metalness: 0.1 });
const ventMaterial = new MeshStandardMaterial({ color: INK, roughness: 0.9 });
const bezelMaterial = new MeshStandardMaterial({ color: INK, roughness: 0.4 });
const ventGeometry = new BoxGeometry(0.04, 6.7, 0.3);
const bezelGeometry = new BoxGeometry(1.75, 1.75, 0.1);
const lensGeometry = new BoxGeometry(1.1, 1.1, 0.06);

function StaticInstances({
  geometry,
  material,
  positions,
}: {
  geometry: BoxGeometry;
  material: MeshStandardMaterial;
  positions: [number, number, number][];
}) {
  const mesh = useRef<InstancedMesh>(null);

  useLayoutEffect(() => {
    positions.forEach((position, i) => {
      dummy.position.set(...position);
      dummy.updateMatrix();
      mesh.current!.setMatrixAt(i, dummy.matrix);
    });
    mesh.current!.instanceMatrix.needsUpdate = true;
  }, [positions]);

  return (
    <instancedMesh ref={mesh} args={[geometry, material, positions.length]} raycast={noRaycast} />
  );
}

const VENT_POSITIONS = VENTS.map((z): [number, number, number] => [EAR_HX + 0.005, 0, z]);
const BEZEL_POSITIONS = SLOTS.map((x): [number, number, number] => [x, 6.2, FRONT + 0.01]);

function EyePixels({ left, right }: { left: string[]; right: string[] }) {
  const mesh = useRef<InstancedMesh>(null);

  useLayoutEffect(() => {
    if (!mesh.current) return;
    let i = 0;
    [left, right].forEach((rows, eye) => {
      const h = rows.length;
      const w = rows[0].length;
      const originX = EYES[eye] - ((w - 1) * PIXEL) / 2;
      const originY = ((h - 1) * PIXEL) / 2;
      rows.forEach((row, r) => {
        for (let c = 0; c < row.length; c++) {
          if (row[c] !== "#") continue;
          dummy.position.set(originX + c * PIXEL, originY - r * PIXEL, 0);
          dummy.updateMatrix();
          mesh.current!.setMatrixAt(i++, dummy.matrix);
        }
      });
    });
    mesh.current.count = i;
    mesh.current.instanceMatrix.needsUpdate = true;
  }, [left, right]);

  return (
    <instancedMesh
      ref={mesh}
      args={[pixelGeometry, pixelMaterial, MAX_PIXELS]}
      raycast={noRaycast}
    />
  );
}

const LED_GLOW = 1.35;
const scratch = new Color();
const ledCache = new Map<string, { color: Color; gain: number }>();

const luminance = (c: Color) => 0.2126 * c.r + 0.7152 * c.g + 0.0722 * c.b;

function ledColor(hex: string) {
  let entry = ledCache.get(hex);
  if (!entry) {
    const color = new Color(hex);
    const gain = Math.min(14, LED_GLOW / luminance(color));
    entry = { color, gain };
    ledCache.set(hex, entry);
  }
  return entry;
}

function ledLevel({ mode, speed }: Leds, t: number, i: number) {
  switch (mode) {
    case "breathe":
      return 0.25 + 0.75 * (0.5 + 0.5 * Math.sin((t * speed + i * 0.15) * Math.PI * 2));
    case "blink":
      return (t * speed) % 1 < 0.5 ? 1 : 0.06;
    case "chase":
      return Math.floor(t * speed) % 3 === i ? 1 : 0.1;
    default:
      return 1;
  }
}

function LedsComponent({ leds, on, base }: { leds: Leds; on: boolean; base: string }) {
  const lenses = useRef<(MeshStandardMaterial | null)[]>([]);
  const applied = useRef<{ leds: Leds; on: boolean } | null>(null);

  useFrame(({ clock }) => {
    const animated = on && leds.mode !== "steady";
    const last = applied.current;
    if (!animated && last && last.leds === leds && last.on === on) return;
    applied.current = { leds, on };

    const t = clock.elapsedTime;
    lenses.current.forEach((material, i) => {
      if (!material) return;
      let color: Color;
      let gain: number;
      if (leds.mode === "rainbow") {
        color = scratch.setHSL((t * leds.speed + i / 3) % 1, 1, 0.5);
        gain = Math.min(14, LED_GLOW / luminance(color));
      } else {
        ({ color, gain } = ledColor(leds.colors[i]));
      }
      material.emissive.copy(color);
      material.emissiveIntensity = gain * (on ? ledLevel(leds, t, i) : 0);
    });
  });

  return (
    <>
      <StaticInstances
        geometry={bezelGeometry}
        material={bezelMaterial}
        positions={BEZEL_POSITIONS}
      />
      {SLOTS.map((x, i) => (
        <mesh key={x} position={[x, 6.2, FRONT + 0.08]} geometry={lensGeometry} raycast={noRaycast}>
          <meshStandardMaterial
            ref={(m) => {
              lenses.current[i] = m;
            }}
            color={base}
            toneMapped={false}
            fog={false}
          />
        </mesh>
      ))}
    </>
  );
}

export type BotProps = {
  expression?: ExpressionName;
  shell?: ShellName;
  leds?: boolean;
  follow?: boolean;
  reducedMotion?: boolean;
  onClick?: () => void;
  gazeOverride?: { x: number; y: number } | null;
};

export function Bot({
  expression = "neutral",
  shell = "graphite",
  leds = true,
  follow = true,
  reducedMotion = false,
  onClick,
  gazeOverride = null,
}: BotProps) {
  const BODY = SHELLS[shell]?.body ?? SHELLS.graphite.body;
  const EYE_COLOR = EYE;
  const body = useRef<Group>(null);
  const eyes = useRef<Group>(null);
  const look = useRef({ x: 0, y: 0 });
  const turn = useRef({ x: 0, y: 0 });
  const [left, right] = eyeGrids(expression);

  useEffect(() => {
    if (eyes.current) eyes.current.scale.y = 0.05;
  }, [expression]);

  useLayoutEffect(() => {
    shellMaterial.color.set(BODY);
  }, [BODY]);

  useLayoutEffect(() => {
    pixelMaterial.color.set(EYE_COLOR).multiplyScalar(1.25);
  }, [EYE_COLOR]);

  useFrame(({ clock, pointer }, delta) => {
    delta = Math.min(delta, 1 / 30);
    if (!eyes.current || !body.current) return;

    const blinking = clock.elapsedTime % 4 > 3.85;
    const openness = blinking ? 0.1 : 1;
    eyes.current.scale.y = MathUtils.damp(eyes.current.scale.y, openness, 18, delta);

    if (reducedMotion) return;
    const target = gazeOverride ? gazeOverride : !follow ? CENTER : tilt.active ? tilt : pointer;
    look.current.x = MathUtils.damp(look.current.x, target.x, 8, delta);
    look.current.y = MathUtils.damp(look.current.y, target.y, 8, delta);
    eyes.current.position.x = look.current.x * LOOK_X;
    eyes.current.position.y = EYES_Y + look.current.y * LOOK_Y;
    turn.current.y = MathUtils.damp(turn.current.y, target.x * TURN_Y, 3, delta);
    turn.current.x = MathUtils.damp(turn.current.x, -target.y * TURN_X, 3, delta);
    body.current.rotation.set(turn.current.x, turn.current.y, 0);
  });

  return (
    <group
      ref={body}
      onClick={(e) => {
        e.stopPropagation();
        onClick?.();
      }}
      onPointerOver={() => (document.body.style.cursor = "pointer")}
      onPointerOut={() => (document.body.style.cursor = "")}
    >
      <mesh visible={false}>
        <boxGeometry args={[17.7, 15.8, DEPTH]} />
      </mesh>

      <RoundedBox
        args={[15.8, 15.8, DEPTH]}
        radius={0.25}
        smoothness={4}
        material={shellMaterial}
        castShadow
        receiveShadow
        raycast={noRaycast}
      />

      <RoundedBox
        args={[17.7, 14, DEPTH - 1]}
        radius={0.25}
        smoothness={4}
        material={shellMaterial}
        castShadow
        raycast={noRaycast}
      />

      <StaticInstances geometry={ventGeometry} material={ventMaterial} positions={VENT_POSITIONS} />

      <mesh position={[0, -1.4, FRONT + 0.01]} raycast={noRaycast}>
        <boxGeometry args={[14.2, 9.8, 0.1]} />
        <meshPhysicalMaterial
          color={INK}
          roughness={0.15}
          clearcoat={1}
          clearcoatRoughness={0.1}
          fog={false}
        />
      </mesh>

      <group ref={eyes} position={[0, EYES_Y, FRONT + 0.12]}>
        <EyePixels left={left} right={right} />
      </group>

      <LedsComponent leds={ledsFor(expression)} on={leds} base={INK} />
    </group>
  );
}
