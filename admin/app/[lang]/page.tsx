import { redirect } from "next/navigation";

// Until the dashboard is built (Stage 13), the start page is the design system.
export default async function Home({ params }: { params: Promise<{ lang: string }> }) {
  const { lang } = await params;
  redirect(`/${lang}/design-system`);
}
