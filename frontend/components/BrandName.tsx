/** "Asadbek Mall" with its last word in the brand yellow, as on the logo. Use only on the dark header and footer:
 *  yellow is not readable on a light background. */
export default function BrandName({ name }: { name: string }) {
  const cut = name.lastIndexOf(" ");
  if (cut < 0) return <span className="brand-name">{name}</span>;
  return (
    <span className="brand-name">
      {name.slice(0, cut)} <span className="brand-accent">{name.slice(cut + 1)}</span>
    </span>
  );
}
