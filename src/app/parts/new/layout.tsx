import { pageMetadata } from "@/lib/seo";

export const metadata = pageMetadata({
  title: "List car parts free | NamBuyer",
  shareTitle: "List your parts free on NamBuyer",
  description: "Stripping a car or selling a spare part? List it free on NamBuyer, so buyers can search for the exact part they need.",
  path: "/parts/new",
});

export default function NewPartsLayout({ children }: { children: React.ReactNode }) {
  return children;
}
