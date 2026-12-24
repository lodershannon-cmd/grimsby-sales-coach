/**
 * Grimsby Sales Coach — products, from the salesperson's side.
 * Route: /products
 */

import Link from 'next/link'
import Header from '@/components/Header'
import { PRODUCTS, PRODUCTS_INTRO, PRODUCTS_STILL_TO_COME } from '@/lib/content/products'

export const metadata = { title: 'Products — Grimsby Sales Coach' }

function List({ title, items }: { title: string; items: string[] }) {
  return (
    <div className="mt-3">
      <p className="text-xs font-bold uppercase text-brand-navy mb-1">{title}</p>
      <ul className="list-disc pl-5 space-y-1 text-sm text-gray-800">{items.map((i) => <li key={i}>{i}</li>)}</ul>
    </div>
  )
}

export default function ProductsPage() {
  return (
    <div className="min-h-screen bg-brand-cream">
      <Header backHref="/home" backLabel="Home" />
      <main className="max-w-2xl mx-auto px-4 pb-16">
        <section className="pt-8 pb-2">
          <h1 className="text-2xl font-bold text-brand-navy">Products</h1>
          <p className="text-sm text-gray-700 mt-2">{PRODUCTS_INTRO}</p>
        </section>
        <div className="space-y-2 mt-4">
          {PRODUCTS.map((p) => (
            <details key={p.id} id={p.id} className="bg-white rounded-2xl border border-gray-100 shadow-sm p-4">
              <summary className="cursor-pointer">
                <span className="text-base font-bold text-brand-navy">{p.name}</span>
                <span className="block text-xs text-gray-600 mt-1">{p.whatItIs}</span>
              </summary>
              <List title="Benefits to the customer" items={p.benefits} />
              <List title="Who it suits" items={p.suits} />
              <List title="Set it up earlier in the sale" items={p.setItUp} />
              <div className="mt-3">
                <p className="text-xs font-bold uppercase text-brand-navy mb-1">How to sell it</p>
                <ol className="list-decimal pl-5 space-y-1 text-sm text-gray-800">{p.howToSell.map((h) => <li key={h}>{h}</li>)}</ol>
              </div>
              <div className="mt-3 space-y-2">
                {p.say.map((l) => <p key={l} className="text-sm text-gray-900 border-l-4 border-brand-gold pl-3">&ldquo;{l}&rdquo;</p>)}
              </div>
              <div className="mt-3">
                <p className="text-xs font-bold uppercase text-brand-navy mb-1">Questions customers ask</p>
                <div className="space-y-2">
                  {p.faq.map((f) => (
                    <details key={f.q} className="rounded-xl border border-gray-200 p-3">
                      <summary className="text-sm font-semibold text-gray-900 cursor-pointer">&ldquo;{f.q}&rdquo;</summary>
                      <p className="text-sm text-gray-700 mt-2">&ldquo;{f.a}&rdquo;</p>
                    </details>
                  ))}
                </div>
              </div>
              <p className="text-sm text-brand-navy bg-amber-50 border border-amber-200 rounded-xl p-3 mt-3">{p.leaveToTm}</p>
              <p className="text-xs text-gray-600 mt-2"><span className="font-semibold">Pay plan:</span> {p.countsOnPayPlan}</p>
              <div className="bg-red-50 border border-red-200 rounded-xl p-3 mt-3">
                <p className="text-xs font-bold uppercase text-red-800 mb-1">Never</p>
                <ul className="list-disc pl-5 space-y-1 text-sm text-gray-800">{p.never.map((n) => <li key={n}>{n}</li>)}</ul>
              </div>
            </details>
          ))}
        </div>
        <p className="text-[11px] text-amber-700 mt-4">{PRODUCTS_STILL_TO_COME}</p>
        <p className="text-xs text-gray-500 mt-4">Not sure how to bring a product up? <Link href="/coach" className="text-brand-navy underline">Ask the coach</Link>.</p>
      </main>
    </div>
  )
}
