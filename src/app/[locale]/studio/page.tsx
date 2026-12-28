import { setRequestLocale } from "next-intl/server";
import { CakeStudioClient } from "@/components/studio/CakeStudioClient";

export const dynamic = "force-dynamic";

export default async function StudioPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  setRequestLocale(locale);
  return <CakeStudioClient />;
}
