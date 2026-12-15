import type { Dictionary } from "../lib/i18n";

export default function ErrorNotice({ t }: { t: Dictionary }) {
  return (
    <section className="notice" role="alert">
      <h1>{t.error.title}</h1>
      <p>{t.error.text}</p>
    </section>
  );
}
