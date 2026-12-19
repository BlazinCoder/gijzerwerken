import type { Metadata } from "next";
import { getAllPortfolioSlugs } from "@/data/portfolio";
import DetailView, { detailMetadata } from "@/app/(nl)/portfolio/[slug]/view";

export function generateStaticParams() {
  return getAllPortfolioSlugs().map((slug) => ({ slug }));
}

export async function generateMetadata(
  { params }: { params: Promise<{ slug: string }> },
): Promise<Metadata> {
  const { slug } = await params;
  return detailMetadata(slug, "en");
}

export default async function PortfolioDetailPage(
  { params }: { params: Promise<{ slug: string }> },
) {
  const { slug } = await params;
  return <DetailView slug={slug} lang="en" />;
}
