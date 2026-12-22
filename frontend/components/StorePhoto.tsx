import SafeImage from "./SafeImage";

// Without a photo (or when its file cannot be loaded): the first letter on a bronze block instead.
export default function StorePhoto({ name, url, large = false }: { name: string; url: string; large?: boolean }) {
  const className = large ? "photo photo-large" : "photo";
  const placeholder = (
    <div className={`${className} photo-placeholder`} aria-hidden="true">
      {name.trim().charAt(0).toUpperCase()}
    </div>
  );
  return url ? <SafeImage src={url} alt="" className={className} lazy={false} fallback={placeholder} /> : placeholder;
}
