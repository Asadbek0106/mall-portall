"use client";

// Sky, sun or moon, stars, fog and all lights. Fades between the day and the night palette (daynight.ts) over about
// half a second, and writes the eased "how night" value into the shared env ref for windows and lamps.
import { useFrame, useThree } from "@react-three/fiber";
import { useLayoutEffect, useMemo, useRef, type MutableRefObject } from "react";
import { BackSide, Color, DirectionalLight, Fog, Group, HemisphereLight, InstancedMesh, Mesh, MeshBasicMaterial, Object3D, ShaderMaterial, Vector3 } from "three";

import { approach, mix, PALETTES, type TimeOfDay } from "../../lib/demo3d/daynight";
import { qualitySettings, type Quality } from "../../lib/demo3d/quality";
import { rng } from "../../lib/demo3d/texture-data";
import type { Env } from "./env";

const SKY_VERTEX = /* glsl */ `
  varying vec3 vDir;
  void main() {
    vDir = normalize(position);
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;
const SKY_FRAGMENT = /* glsl */ `
  uniform vec3 uTop;
  uniform vec3 uHorizon;
  varying vec3 vDir;
  void main() {
    float h = clamp(vDir.y, 0.0, 1.0);
    gl_FragColor = vec4(mix(uHorizon, uTop, pow(h, 0.55)), 1.0);
    #include <colorspace_fragment>
  }
`;

const SKY_R = 560;
const SHADOW_HALF_X = 80;
const SHADOW_HALF_Z = 48;

export default function Atmosphere({ mode, quality, envRef }: { mode: TimeOfDay; quality: Quality; envRef: MutableRefObject<Env> }) {
  const q = qualitySettings(quality);
  const camera = useThree((s) => s.camera);
  const day = PALETTES.day;
  const night = PALETTES.night;

  const rig = useRef<Group>(null);
  const sun = useRef<DirectionalLight>(null);
  const fill = useRef<DirectionalLight>(null);
  const hemi = useRef<HemisphereLight>(null);
  const fog = useRef<Fog>(null);
  const disc = useRef<MeshBasicMaterial>(null);
  const discMesh = useRef<Mesh>(null);
  const starMat = useRef<MeshBasicMaterial>(null);
  const starMesh = useRef<InstancedMesh>(null);

  const sky = useMemo(
    () =>
      new ShaderMaterial({
        uniforms: { uTop: { value: new Color(day.skyTop) }, uHorizon: { value: new Color(day.skyHorizon) } },
        vertexShader: SKY_VERTEX,
        fragmentShader: SKY_FRAGMENT,
        side: BackSide,
        depthWrite: false,
        fog: false,
        toneMapped: false,
      }),
    [day.skyTop, day.skyHorizon],
  );

  // Stars are tiny instanced meshes, not THREE.Points: GL point sizes are in pixels and their maximum differs per GPU,
  // while small triangles look the same at every pixel ratio.
  useLayoutEffect(() => {
    const mesh = starMesh.current;
    if (!mesh) return;
    const r = rng(42);
    const o = new Object3D();
    for (let i = 0; i < q.stars; i++) {
      // Upper hemisphere only.
      const a = r() * Math.PI * 2;
      const y = 0.08 + r() * 0.92;
      const k = Math.sqrt(1 - y * y);
      o.position.set(Math.cos(a) * k * (SKY_R - 20), y * (SKY_R - 20), Math.sin(a) * k * (SKY_R - 20));
      o.scale.setScalar(0.6 + r() * 0.9);
      o.updateMatrix();
      mesh.setMatrixAt(i, o.matrix);
    }
    mesh.instanceMatrix.needsUpdate = true;
  }, [q.stars]);

  const c = useMemo(() => ({ a: new Color(), b: new Color(), v: new Vector3(), w: new Vector3() }), []);

  // The shadow camera must cover the whole row and plaza; setting its bounds through props does not rebuild its
  // projection, so do it here once (otherwise only a 10 m square around the origin gets shadows).
  useLayoutEffect(() => {
    const light = sun.current;
    if (!light) return;
    const cam = light.shadow.camera;
    cam.left = -SHADOW_HALF_X;
    cam.right = SHADOW_HALF_X;
    cam.top = SHADOW_HALF_Z;
    cam.bottom = -SHADOW_HALF_Z;
    cam.near = 10;
    cam.far = 280;
    cam.updateProjectionMatrix();
    light.shadow.mapSize.set(q.shadowMapSize, q.shadowMapSize);
    light.shadow.map?.dispose();
    light.shadow.map = null; // rebuilt at the new size on the next frame
    light.shadow.needsUpdate = true;
  }, [q.shadowMapSize]);

  useFrame((_, dt) => {
    const e = envRef.current;
    e.night = approach(e.night, mode === "night" ? 1 : 0, 2, dt);
    const k = e.night;

    sky.uniforms.uTop.value.set(day.skyTop).lerp(c.b.set(night.skyTop), k);
    sky.uniforms.uHorizon.value.set(day.skyHorizon).lerp(c.b.set(night.skyHorizon), k);
    if (fog.current) fog.current.color.set(day.fog).lerp(c.b.set(night.fog), k);
    if (hemi.current) {
      hemi.current.color.set(day.hemiSky).lerp(c.b.set(night.hemiSky), k);
      hemi.current.groundColor.set(day.hemiGround).lerp(c.b.set(night.hemiGround), k);
      hemi.current.intensity = mix(day.hemiIntensity, night.hemiIntensity, k);
    }
    c.v.set(...day.sunPosition).lerp(c.w.set(...night.sunPosition), k);
    if (sun.current) {
      sun.current.color.set(day.sun).lerp(c.b.set(night.sun), k);
      sun.current.intensity = mix(day.sunIntensity, night.sunIntensity, k);
      sun.current.position.copy(c.v);
    }
    if (fill.current) {
      fill.current.color.set(day.fill).lerp(c.b.set(night.fill), k);
      fill.current.intensity = mix(day.fillIntensity, night.fillIntensity, k);
    }
    if (disc.current) disc.current.color.set(day.body).lerp(c.b.set(night.body), k);
    if (discMesh.current) discMesh.current.position.copy(c.v).normalize().multiplyScalar(SKY_R - 60);
    if (starMat.current) {
      starMat.current.opacity = mix(day.stars, night.stars, k);
      starMat.current.visible = starMat.current.opacity > 0.01; // not drawn by day at all
    }
    // The sky follows the camera, so it never slides or ends.
    rig.current?.position.copy(camera.position);
  });

  return (
    <>
      <fog ref={fog} attach="fog" args={[day.fog, 170, 640]} />
      <hemisphereLight ref={hemi} args={[day.hemiSky, day.hemiGround, day.hemiIntensity]} />
      <directionalLight
        ref={sun}
        position={day.sunPosition}
        intensity={day.sunIntensity}
        color={day.sun}
        castShadow={q.shadows}
        shadow-bias={-0.0005}
        shadow-normalBias={0.06}
      />
      <directionalLight ref={fill} position={[50, 30, -60]} intensity={day.fillIntensity} color={day.fill} />
      <group ref={rig} renderOrder={-10}>
        <mesh material={sky} frustumCulled={false} renderOrder={-10}>
          <sphereGeometry args={[SKY_R, 24, 16]} />
        </mesh>
        <mesh ref={discMesh} frustumCulled={false} renderOrder={-9}>
          <sphereGeometry args={[20, 16, 12]} />
          <meshBasicMaterial ref={disc} color={day.body} fog={false} toneMapped={false} depthWrite={false} />
        </mesh>
        {q.stars > 0 && (
          <instancedMesh key={q.stars} ref={starMesh} args={[undefined, undefined, q.stars]} frustumCulled={false} renderOrder={-9}>
            <icosahedronGeometry args={[1.1, 0]} />
            <meshBasicMaterial ref={starMat} color="#ffffff" transparent opacity={0} fog={false} depthWrite={false} toneMapped={false} />
          </instancedMesh>
        )}
      </group>
    </>
  );
}
