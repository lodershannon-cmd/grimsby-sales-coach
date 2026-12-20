/**
 * Grimsby Sales Coach — Home screen loading skeleton
 *
 * Shown by Next.js while the home/page.tsx server component is awaiting
 * getSessionUser(). Quick and lightweight — no layout shift on resolve.
 */

export default function HomeLoading() {
  return (
    <div className="min-h-screen bg-brand-cream">
      {/* Nav skeleton */}
      <div className="bg-brand-navy h-14 w-full" />

      <main className="max-w-2xl mx-auto px-4 pb-16 pt-6 animate-pulse">
        {/* Greeting */}
        <div className="h-3 w-20 bg-gray-300 rounded mb-2" />
        <div className="h-7 w-64 bg-gray-300 rounded" />

        {/* Quick action grid */}
        <div className="grid grid-cols-2 gap-3 mt-5">
          {Array.from({ length: 10 }).map((_, i) => (
            <div key={i} className="h-20 bg-white rounded-2xl border border-gray-200 shadow-sm" />
          ))}
        </div>
      </main>
    </div>
  )
}
