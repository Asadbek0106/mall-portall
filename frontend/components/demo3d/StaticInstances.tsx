"use client";

// Many copies of one shape that never move (windows, trees, lamps, furniture), drawn in one call. The matrices are
// written once. drei's <Instances> makes a scene object per copy (~700 here) and recomputes and re-uploads all of them
// on every frame, which cost a phone its main thread for a picture that does not change.
import { useLayoutEffect, useRef, type ReactNode } from "react";
import { Color, InstancedMesh, Object3D } from "three";

type V3 = [number, number, number];
export type InstancePart = { p: V3; s: V3; c?: string; r?: V3 };

/** Children: one geometry and one material. `c` multiplies the material's colour; without it the colour stays as is. */
export default function StaticInstances({ parts, cast = false, receive = false, children }: { parts: InstancePart[]; cast?: boolean; receive?: boolean; children: ReactNode }) {
  const ref = useRef<InstancedMesh>(null);

  useLayoutEffect(() => {
    const mesh = ref.current;
    if (!mesh) return;
    const o = new Object3D();
    const color = new Color();
    parts.forEach((part, i) => {
      o.position.set(...part.p);
      o.scale.set(...part.s);
      o.rotation.set(...(part.r ?? ([0, 0, 0] as V3)));
      o.updateMatrix();
      mesh.setMatrixAt(i, o.matrix);
      mesh.setColorAt(i, color.set(part.c ?? "#ffffff"));
    });
    mesh.instanceMatrix.needsUpdate = true;
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
  }, [parts]);

  if (parts.length === 0) return null;
  return (
    <instancedMesh ref={ref} args={[undefined, undefined, parts.length]} frustumCulled={false} castShadow={cast} receiveShadow={receive}>
      {children}
    </instancedMesh>
  );
}
