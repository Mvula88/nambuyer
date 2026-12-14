import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";

export const LAST_UPDATED = "28 November 2026";

export default function LegalPage({ title, intro, children }: { title: string; intro?: string; children: React.ReactNode }) {
  return (
    <div className="min-h-screen bg-white">
      <Navbar />
      <main className="pt-[88px] md:pt-28 pb-12 md:pb-20">
        <article className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 break-words">
          <h1 className="text-[22px] md:text-[28px] leading-tight font-bold text-ink">{title}</h1>
          <p className="text-xs text-stone-400 mt-2">Last updated {LAST_UPDATED}</p>
          {intro && <p className="mt-3 md:mt-5 text-[14px] md:text-[16px] text-stone-600 leading-relaxed">{intro}</p>}
          <div className="mt-6 sm:mt-8 space-y-7 sm:space-y-8 text-[14px] md:text-[15px] leading-relaxed text-stone-700">{children}</div>
        </article>
      </main>
      <Footer />
    </div>
  );
}

export function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section>
      <h2 className="text-[16px] md:text-[18px] font-semibold text-ink mb-2">{title}</h2>
      <div className="space-y-3">{children}</div>
    </section>
  );
}

export function Bullets({ items }: { items: React.ReactNode[] }) {
  return (
    <ul className="list-disc pl-5 space-y-1.5">
      {items.map((item, i) => (
        <li key={i}>{item}</li>
      ))}
    </ul>
  );
}
