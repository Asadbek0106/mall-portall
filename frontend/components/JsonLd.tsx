import { jsonLdHtml } from "../lib/jsonLd";

/** One schema.org block in the page (server component; search engines read it, people never see it). */
export default function JsonLd({ data }: { data: Record<string, unknown> }) {
  return <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLdHtml(data) }} />;
}
