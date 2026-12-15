// Demo stores have no photos yet: show the first letter on a bronze block instead.
export default function StorePhoto({ name, url, large = false }: { name: string; url: string; large?: boolean }) {
  const className = large ? "photo photo-large" : "photo";
  if (url) {
    // Plain <img>: photo hosting is not decided yet (Stage 4), so next/image domains are not configured.
    // eslint-disable-next-line @next/next/no-img-element
    return <img src={url} alt="" className={className} />;
  }
  return (
    <div className={`${className} photo-placeholder`} aria-hidden="true">
      {name.trim().charAt(0).toUpperCase()}
    </div>
  );
}
