import type { Metadata } from "next";
import { notFound } from "next/navigation";
import SeoLandingPage from "@/components/SeoLandingPage";
import { makeSlugs } from "@/lib/utils";
import { pageMetadata } from "@/lib/seo";

export const revalidate = 300;

export function generateStaticParams() {
  return makeSlugs.map((m) => ({ slug: m.slug }));
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const make = makeSlugs.find((m) => m.slug === slug);
  if (!make) return {};
  return pageMetadata({
    title: `${make.name} Bargains & Damaged ${make.name} Cars for Sale in Namibia | NamBuyer`,
    description: `Buy ${make.name} cars below market price in Namibia: urgent sales, built-up and accident-damaged ${make.name} vehicles. Make an offer on NamBuyer.`,
    path: `/make/${slug}`,
  });
}

export default async function MakePage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const make = makeSlugs.find((m) => m.slug === slug);
  if (!make) notFound();
  return <SeoLandingPage kind="make" name={make.name} />;
}
