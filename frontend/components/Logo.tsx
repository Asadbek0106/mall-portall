/** The brand mark: a shopping bag with an "A" on it, drawn in the current text colour. The same drawing is app/icon.svg.
 *  Decorative: the mall's name always stands next to it as text. */
export default function Logo({ size = 44 }: { size?: number }) {
  return (
    <svg className="logo" width={size} height={size} viewBox="0 0 64 64" fill="none" stroke="currentColor" strokeWidth="4" strokeLinejoin="round" strokeLinecap="round" aria-hidden="true" focusable="false">
      <path d="M22 23v-7a10 10 0 0 1 20 0v7" />
      <path d="M21 56h-9a4 4 0 0 1-4-4.6l4-24.8A4 4 0 0 1 16 23h32a4 4 0 0 1 4 3.6l4 24.8a4 4 0 0 1-4 4.6h-9" />
      <path d="M21 56 32 31l11 25M26 46h12" />
    </svg>
  );
}
