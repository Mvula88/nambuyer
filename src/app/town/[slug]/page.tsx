import type { Metadata } from "next";
import { notFound } from "next/navigation";
import SeoLandingPage from "@/components/SeoLandingPage";
import { townSlugs } from "@/lib/utils";
import { pageMetadata } from "@/lib/seo";

export const revalidate = 300;

export function generateStaticParams() {
  return townSlugs.map((t) => ({ slug: t.slug }));
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const town = townSlugs.find((t) => t.slug === slug);
  if (!town) return {};
  return pageMetadata({
    title: `Bargain & Damaged Cars for Sale in ${town.name} | NamBuyer`,
    description: `Cars below market price in ${town.name}, Namibia: urgent sales, built-up and accident-damaged vehicles. Make an offer or bid on NamBuyer.`,
    path: `/town/${slug}`,
  });
}

export default async function TownPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const town = townSlugs.find((t) => t.slug === slug);
  if (!town) notFound();
  return <SeoLandingPage kind="town" name={town.name} />;
}
