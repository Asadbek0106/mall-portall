"use client";

// Shared, always-current "how night is it" value (0 = day, 1 = night, eased), kept in a ref so that windows and lamps
// can follow it every frame without re-rendering React.
import { createContext, useContext, type MutableRefObject } from "react";
import { DataTexture, LinearFilter, LinearMipmapLinearFilter, RepeatWrapping, RGBAFormat, SRGBColorSpace } from "three";

import { makeTextureData, type TextureKind } from "../../lib/demo3d/texture-data";

export type Env = { night: number };

export const EnvContext = createContext<MutableRefObject<Env>>({ current: { night: 0 } });

export function useEnv(): MutableRefObject<Env> {
  return useContext(EnvContext);
}

const bytes = new Map<string, ReturnType<typeof makeTextureData>>();

/** A repeating DataTexture made from code. Each caller gets its own texture so each can have its own repeat. */
export function makeTexture(kind: TextureKind, repeatX: number, repeatY: number, size = 128): DataTexture {
  const key = `${kind}:${size}`;
  let src = bytes.get(key);
  if (!src) {
    src = makeTextureData(kind, size);
    bytes.set(key, src);
  }
  const t = new DataTexture(src.data, src.size, src.size, RGBAFormat);
  t.wrapS = RepeatWrapping;
  t.wrapT = RepeatWrapping;
  t.repeat.set(repeatX, repeatY);
  t.colorSpace = SRGBColorSpace;
  t.generateMipmaps = true;
  t.minFilter = LinearMipmapLinearFilter;
  t.magFilter = LinearFilter;
  t.anisotropy = 4;
  t.needsUpdate = true;
  return t;
}
