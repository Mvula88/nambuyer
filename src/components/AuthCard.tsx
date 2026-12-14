import Link from "next/link";

export const authInputClass =
  "w-full bg-stone-50 border border-stone-200 rounded-lg px-4 py-3 text-stone-900 placeholder-stone-400 focus:ring-2 focus:ring-brand-500/40 focus:border-brand-500/40 input-modern text-sm";
export const authLabelClass = "block text-sm font-medium text-stone-700 mb-1.5";
export const authButtonClass =
  "w-full bg-brand-600 hover:bg-brand-700 text-white py-3 rounded-lg font-semibold disabled:bg-stone-300 transition-all";

export default function AuthCard({
  title,
  subtitle,
  children,
}: {
  title: string;
  subtitle: string;
  children: React.ReactNode;
}) {
  return (
    <div className="min-h-screen flex items-center justify-center bg-stone-50 py-8 sm:py-12">
      <div className="w-full max-w-md mx-4">
        <div className="bg-white rounded-2xl border border-stone-200 p-5 sm:p-8">
          <div className="text-center mb-6 sm:mb-8">
            <Link href="/" className="flex justify-center mb-4">
              <img src="/logo.svg" alt="NamBuyer" className="h-10 w-auto" />
            </Link>
            <h1 className="text-[22px] md:text-[28px] font-bold text-stone-900">{title}</h1>
            <p className="text-sm text-stone-500 mt-1 break-words">{subtitle}</p>
          </div>
          {children}
        </div>
      </div>
    </div>
  );
}
