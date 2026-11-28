import Link from "next/link";

export default function Footer() {
  return (
    <footer className="bg-white border-t border-stone-200">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-10">
          <div className="md:col-span-2">
            <div className="mb-4">
              <img
                src="/logo.png"
                alt="NamBuyer"
                className="h-9 w-auto"
              />
            </div>
            <p className="text-stone-500 text-sm leading-relaxed max-w-sm">
              Namibia&apos;s marketplace for bargain, urgent-sale and accident-damaged cars. Buy below market, sell fast.
            </p>
            <p className="text-stone-400 text-xs leading-relaxed max-w-sm mt-3">
              NamBuyer connects buyers and sellers. We do not own or guarantee the cars listed. Always view the car and
              check the registration papers and roadworthiness before you pay.
            </p>
            <div className="mt-4 flex flex-wrap gap-x-3 gap-y-1 text-xs text-stone-500 max-w-sm">
              {["toyota", "volkswagen", "nissan", "ford", "mercedes-benz", "bmw"].map((m) => (
                <Link key={m} href={`/make/${m}`} className="hover:text-stone-900 capitalize">
                  {m.replace("-", " ")}
                </Link>
              ))}
              {["windhoek", "walvis-bay", "swakopmund", "oshakati"].map((t) => (
                <Link key={t} href={`/town/${t}`} className="hover:text-stone-900 capitalize">
                  {t.replace("-", " ")}
                </Link>
              ))}
            </div>
            <div className="flex gap-3 mt-6">
              <a href="https://www.facebook.com/profile.php?id=100063598640071" target="_blank" rel="noopener noreferrer" className="w-10 h-10 rounded-lg border border-stone-200 flex items-center justify-center text-stone-500 hover:text-stone-900 hover:bg-stone-50 transition-colors">
                <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 24 24">
                  <path d="M9 8h-3v4h3v12h5v-12h3.642l.358-4h-4v-1.667c0-.955.192-1.333 1.115-1.333h2.885v-5h-3.808c-3.596 0-5.192 1.583-5.192 4.615v3.385z" />
                </svg>
              </a>
              <a href="https://wa.me/264813214813" target="_blank" rel="noopener noreferrer" className="w-10 h-10 rounded-lg border border-stone-200 flex items-center justify-center text-stone-500 hover:text-stone-900 hover:bg-stone-50 transition-colors">
                <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 24 24">
                  <path d="M.057 24l1.687-6.163c-1.041-1.804-1.588-3.849-1.587-5.946.003-6.556 5.338-11.891 11.893-11.891 3.181.001 6.167 1.24 8.413 3.488 2.245 2.248 3.481 5.236 3.48 8.414-.003 6.557-5.338 11.892-11.893 11.892-1.99-.001-3.951-.5-5.688-1.448l-6.305 1.654zm6.597-3.807c1.676.995 3.276 1.591 5.392 1.592 5.448 0 9.886-4.434 9.889-9.885.002-5.462-4.415-9.89-9.881-9.892-5.452 0-9.887 4.434-9.889 9.884-.001 2.225.651 3.891 1.746 5.634l-.999 3.648 3.742-.981zm11.387-5.464c-.074-.124-.272-.198-.57-.347-.297-.149-1.758-.868-2.031-.967-.272-.099-.47-.149-.669.149-.198.297-.768.967-.941 1.165-.173.198-.347.223-.644.074-.297-.149-1.255-.462-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.297-.347.446-.521.151-.172.2-.296.3-.495.099-.198.05-.372-.025-.521-.075-.148-.669-1.611-.916-2.206-.242-.579-.487-.501-.669-.51l-.57-.01c-.198 0-.52.074-.792.372s-1.04 1.016-1.04 2.479 1.065 2.876 1.213 3.074c.149.198 2.095 3.2 5.076 4.487.709.306 1.263.489 1.694.626.712.226 1.36.194 1.872.118.571-.085 1.758-.719 2.006-1.413.248-.695.248-1.29.173-1.414z" />
                </svg>
              </a>
            </div>
          </div>

          <div>
            <h3 className="text-xs font-semibold text-stone-400 uppercase tracking-wider mb-4">
              Links
            </h3>
            <div className="space-y-3">
              <Link
                href="/cars"
                className="block text-stone-600 hover:text-stone-900 text-sm transition-colors"
              >
                Browse cars
              </Link>
              <Link
                href="/sell"
                className="block text-stone-600 hover:text-stone-900 text-sm transition-colors"
              >
                Sell your car
              </Link>
              <Link
                href="/how-it-works"
                className="block text-stone-600 hover:text-stone-900 text-sm transition-colors"
              >
                How it works
              </Link>
              <Link
                href="/about"
                className="block text-stone-600 hover:text-stone-900 text-sm transition-colors"
              >
                About us
              </Link>
              <Link
                href="/account"
                className="block text-stone-600 hover:text-stone-900 text-sm transition-colors"
              >
                My account
              </Link>
            </div>
          </div>

          <div>
            <h3 className="text-xs font-semibold text-stone-400 uppercase tracking-wider mb-4">
              Contact
            </h3>
            <div className="space-y-3 text-sm text-stone-600">
              <p className="flex items-center gap-2">
                <svg className="w-4 h-4 text-stone-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z" />
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 11a3 3 0 11-6 0 3 3 0 016 0z" />
                </svg>
                Online, across Namibia
              </p>
              <p className="flex items-center gap-2">
                <svg className="w-4 h-4 text-stone-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 8l7.89 5.26a2 2 0 002.22 0L21 8M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" />
                </svg>
                info@nambuyer.com
              </p>
              <p className="flex items-center gap-2">
                <svg className="w-4 h-4 text-stone-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 5a2 2 0 012-2h3.28a1 1 0 01.948.684l1.498 4.493a1 1 0 01-.502 1.21l-2.257 1.13a11.042 11.042 0 005.516 5.516l1.13-2.257a1 1 0 011.21-.502l4.493 1.498a1 1 0 01.684.949V19a2 2 0 01-2 2h-1C9.716 21 3 14.284 3 6V5z" />
                </svg>
                +264 81 321 4813
              </p>
            </div>
          </div>
        </div>

        <div className="border-t border-stone-200 mt-10 pt-8 flex flex-col sm:flex-row items-center justify-between gap-4">
          <p className="text-xs text-stone-400">
            &copy; {new Date().getFullYear()} NamBuyer. All rights
            reserved.
          </p>
          <div className="flex flex-wrap items-center justify-center gap-x-5 gap-y-2 text-xs text-stone-500">
            <Link href="/safety" className="hover:text-stone-900">Safety tips</Link>
            <Link href="/terms" className="hover:text-stone-900">Terms of Use</Link>
            <Link href="/privacy" className="hover:text-stone-900">Privacy Policy</Link>
            <span className="text-stone-400">Built in Namibia, for Namibians.</span>
          </div>
        </div>
      </div>
    </footer>
  );
}
