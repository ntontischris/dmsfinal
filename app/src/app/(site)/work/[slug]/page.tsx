import type { Metadata, Viewport } from "next";
import { notFound } from "next/navigation";

import { getSiteWork, getSiteWorkSlugs } from "@/modules/website";
import { CasePage } from "@/site/case/case-page";
import { siteMedia } from "@/site/media";
import { SITE_THEME_COLOR } from "@/site/styles/theme-color";

// Σελίδα έργου (#292): στατική, ξαναχτίζεται όταν αλλάζει κάτι στις Δουλειές (revalidatePath) ή το αργότερο σε 5′.
// Μη δημοσιευμένο ή χωρίς Συναίνεση έργο δίνει 404.
export const revalidate = 300;

interface PageProps {
  params: Promise<{ slug: string }>;
}

export async function generateStaticParams(): Promise<{ slug: string }[]> {
  const slugs = await getSiteWorkSlugs();
  return slugs.map((slug) => ({ slug }));
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const work = await getSiteWork((await params).slug);
  if (!work) return {};
  const title = `${work.clientName} · Case study · Devre Media`;
  const description = work.description ?? work.lead;
  return {
    title: { absolute: title },
    description,
    icons: { icon: [{ url: "/site/favicon-32.png", sizes: "32x32", type: "image/png" }], apple: "/site/favicon-180.png" },
    openGraph: { title, description, type: "article", images: [siteMedia(work.cover.key)] },
  };
}

export const viewport: Viewport = { themeColor: SITE_THEME_COLOR };

export default async function Page({ params }: PageProps) {
  const work = await getSiteWork((await params).slug);
  if (!work) notFound();
  return <CasePage work={work} />;
}
