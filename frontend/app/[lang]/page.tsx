import { redirect } from "next/navigation";

// The home page arrives in Stage 4; until then /uz opens the store list.
export default async function LangHome({ params }: { params: Promise<{ lang: string }> }) {
  const { lang } = await params;
  redirect(`/${lang}/stores`);
}
