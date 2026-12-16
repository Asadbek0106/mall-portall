import Link from "next/link";

// not-found pages get no params, so the text is shown in both languages.
export default function NotFound() {
  return (
    <section className="notice">
      <h1>404</h1>
      <p>Bunday sahifa yoʻq. Doʻkonlar roʻyxatiga qayting. · Такой страницы нет. Вернитесь к списку магазинов.</p>
      <p>
        <Link href="/uz/stores">Doʻkonlar</Link> · <Link href="/ru/stores">Магазины</Link>
      </p>
    </section>
  );
}
