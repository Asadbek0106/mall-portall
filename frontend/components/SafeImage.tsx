"use client";

import { useCallback, useState, type ReactNode } from "react";

/** An uploaded picture. When its file cannot be loaded the visitor sees the fallback (or nothing), not a broken icon. */
export default function SafeImage({
  src,
  srcSet,
  sizes,
  alt,
  className,
  lazy = true,
  fallback = null,
}: {
  src: string;
  srcSet?: string;
  sizes?: string;
  alt: string;
  className?: string;
  lazy?: boolean;
  fallback?: ReactNode;
}) {
  const [failed, setFailed] = useState("");
  // The picture may fail before React starts, and then onError never fires: check it once when React takes over.
  const check = useCallback(
    (img: HTMLImageElement | null) => {
      if (img?.complete && img.naturalWidth === 0 && img.currentSrc) setFailed(src);
    },
    [src],
  );
  if (failed === src) return fallback;
  return (
    // Plain <img>: uploaded files come from our own /media/, no image service is configured.
    // eslint-disable-next-line @next/next/no-img-element
    <img ref={check} src={src} srcSet={srcSet} sizes={sizes} alt={alt} className={className} loading={lazy ? "lazy" : undefined} onError={() => setFailed(src)} />
  );
}
