import { pageMetadata } from "@/lib/seo";

export const metadata = pageMetadata({
  title: "Car parts & cars stripping for parts in Namibia | NamBuyer",
  shareTitle: "Car parts in Namibia - NamBuyer",
  description:
    "Find the part you need: cars being stripped for parts and single parts from sellers across Namibia. Search by car and part, then WhatsApp the seller.",
  path: "/parts",
});

export default function PartsLayout({ children }: { children: React.ReactNode }) {
  return children;
}
