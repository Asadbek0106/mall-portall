"use client";

// People walking on the plaza and cars driving on the front road: makes the scene feel alive. Simple shapes, moved by
// writing instance matrices every frame (no React re-render). Their number comes from the quality tier; with
// "prefers-reduced-motion" they stand still.
import { useFrame } from "@react-three/fiber";
import { useEffect, useLayoutEffect, useMemo, useRef } from "react";
import { Color, InstancedMesh, Object3D } from "three";

import { ROW_HALF } from "../../lib/demo3d/data";
import { rng } from "../../lib/demo3d/texture-data";
import { PLAZA } from "./Exterior";

const CLOTHES = ["#2F4E7A", "#B5405A", "#E4C16F", "#3C6E5A", "#7A5C9E", "#D9D2C4", "#1F2228", "#C9803F"];
const SKIN = ["#E8C3A0", "#C99B78", "#A8744F", "#F0D2B6"];
const CAR = ["#E9E9EC", "#1D1F24", "#8B939E", "#B33A3A", "#3A4A66", "#C9C3B6"];

type Walker = { z: number; x0: number; speed: number; clothes: string; skin: string; height: number };
type Car = { z: number; x0: number; speed: number; color: string };

const WALK_SPAN = ROW_HALF + 10; // walkers turn around at the plaza ends
const DRIVE_SPAN = 110; // cars wrap around at the ends of the road

function useReducedMotion() {
  const reduced = useRef(false);
  useEffect(() => {
    reduced.current = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  }, []);
  return reduced;
}

/** x position on a back-and-forth path: walks to one end, turns, walks back. */
function pingPong(t: number, span: number): { x: number; dir: number } {
  const len = span * 2;
  const m = ((t % (len * 2)) + len * 2) % (len * 2);
  return m < len ? { x: -span + m, dir: 1 } : { x: span - (m - len), dir: -1 };
}

function Walkers({ count }: { count: number }) {
  const bodies = useRef<InstancedMesh>(null);
  const heads = useRef<InstancedMesh>(null);
  const reduced = useReducedMotion();
  const dummy = useMemo(() => new Object3D(), []);
  const walkers = useMemo<Walker[]>(() => {
    const r = rng(77);
    return Array.from({ length: count }, (_, i) => ({
      z: PLAZA.frontLanes[i % PLAZA.frontLanes.length] + (r() - 0.5) * 0.5,
      x0: r() * WALK_SPAN * 4,
      speed: (0.9 + r() * 0.6) * (r() > 0.5 ? 1 : -1),
      clothes: CLOTHES[Math.floor(r() * CLOTHES.length)],
      skin: SKIN[Math.floor(r() * SKIN.length)],
      height: 0.9 + r() * 0.2,
    }));
  }, [count]);

  useLayoutEffect(() => {
    const c = new Color();
    walkers.forEach((w, i) => {
      bodies.current?.setColorAt(i, c.set(w.clothes));
      heads.current?.setColorAt(i, c.set(w.skin));
    });
    if (bodies.current?.instanceColor) bodies.current.instanceColor.needsUpdate = true;
    if (heads.current?.instanceColor) heads.current.instanceColor.needsUpdate = true;
  }, [walkers]);

  useFrame(({ clock }) => {
    const t = reduced.current ? 0 : clock.elapsedTime;
    walkers.forEach((w, i) => {
      const { x, dir } = pingPong(w.x0 + t * Math.abs(w.speed) * Math.sign(w.speed), WALK_SPAN);
      // Keep clear of the fountain: step to the plaza edge while passing it.
      const f = PLAZA.fountain;
      const nearFountain = Math.abs(x - f.x) < f.r + 0.8 && Math.abs(w.z - f.z) < f.r + 0.6;
      const z = nearFountain ? f.z - f.r - 0.9 : w.z;
      const bob = reduced.current ? 0 : Math.abs(Math.sin(t * 6 + i)) * 0.05;
      dummy.position.set(x, 0.55 * w.height + bob, z);
      dummy.rotation.set(0, dir > 0 ? Math.PI / 2 : -Math.PI / 2, 0);
      dummy.scale.set(1, w.height, 1);
      dummy.updateMatrix();
      bodies.current?.setMatrixAt(i, dummy.matrix);
      dummy.position.y = 1.25 * w.height + bob;
      dummy.scale.set(1, 1, 1);
      dummy.updateMatrix();
      heads.current?.setMatrixAt(i, dummy.matrix);
    });
    if (bodies.current) bodies.current.instanceMatrix.needsUpdate = true;
    if (heads.current) heads.current.instanceMatrix.needsUpdate = true;
  });

  if (count === 0) return null;
  return (
    <group>
      <instancedMesh ref={bodies} args={[undefined, undefined, count]} castShadow frustumCulled={false}>
        <capsuleGeometry args={[0.2, 0.7, 4, 8]} />
        <meshStandardMaterial roughness={0.85} />
      </instancedMesh>
      <instancedMesh ref={heads} args={[undefined, undefined, count]} castShadow frustumCulled={false}>
        <sphereGeometry args={[0.14, 10, 8]} />
        <meshStandardMaterial roughness={0.7} />
      </instancedMesh>
    </group>
  );
}

function Traffic({ count }: { count: number }) {
  const bodies = useRef<InstancedMesh>(null);
  const cabins = useRef<InstancedMesh>(null);
  const reduced = useReducedMotion();
  const dummy = useMemo(() => new Object3D(), []);
  const cars = useMemo<Car[]>(() => {
    const r = rng(5);
    return Array.from({ length: count }, (_, i) => {
      const east = i % 2 === 0; // right-hand traffic: eastbound on the near lane
      return {
        z: PLAZA.roadZ + (east ? -2 : 2),
        x0: r() * DRIVE_SPAN * 2,
        speed: (7 + r() * 4) * (east ? 1 : -1),
        color: CAR[Math.floor(r() * CAR.length)],
      };
    });
  }, [count]);

  useLayoutEffect(() => {
    const c = new Color();
    cars.forEach((car, i) => bodies.current?.setColorAt(i, c.set(car.color)));
    if (bodies.current?.instanceColor) bodies.current.instanceColor.needsUpdate = true;
  }, [cars]);

  useFrame(({ clock }) => {
    const t = reduced.current ? 0 : clock.elapsedTime;
    cars.forEach((car, i) => {
      const len = DRIVE_SPAN * 2;
      const x = ((((car.x0 + t * car.speed) % len) + len) % len) - DRIVE_SPAN;
      dummy.rotation.set(0, car.speed > 0 ? 0 : Math.PI, 0);
      dummy.position.set(x, 0.62, car.z);
      dummy.scale.set(4.2, 0.75, 1.8);
      dummy.updateMatrix();
      bodies.current?.setMatrixAt(i, dummy.matrix);
      dummy.position.set(x - 0.2 * Math.sign(car.speed), 1.28, car.z);
      dummy.scale.set(2.3, 0.6, 1.6);
      dummy.updateMatrix();
      cabins.current?.setMatrixAt(i, dummy.matrix);
    });
    if (bodies.current) bodies.current.instanceMatrix.needsUpdate = true;
    if (cabins.current) cabins.current.instanceMatrix.needsUpdate = true;
  });

  if (count === 0) return null;
  return (
    <group>
      <instancedMesh ref={bodies} args={[undefined, undefined, count]} castShadow frustumCulled={false}>
        <boxGeometry />
        <meshStandardMaterial roughness={0.3} metalness={0.35} />
      </instancedMesh>
      <instancedMesh ref={cabins} args={[undefined, undefined, count]} castShadow frustumCulled={false}>
        <boxGeometry />
        <meshStandardMaterial color="#1A1E26" roughness={0.15} metalness={0.3} />
      </instancedMesh>
    </group>
  );
}

export default function Life({ walkers, cars }: { walkers: number; cars: number }) {
  return (
    <>
      <Walkers count={walkers} />
      <Traffic count={cars} />
    </>
  );
}
