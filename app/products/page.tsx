/**
 * Grimsby Sales Coach — Products
 * Route: /products
 *
 * From the Grimsby value-added products guide v2. What the salesperson says
 * carries no figures; prices and how to pay sit in "Transaction Manager
 * presents this" boxes. Items marked † in the guide show "check before quoting".
 */

import Link from 'next/link'
import Header from '@/components/Header'
import {
  PRODUCTS,
  PRODUCTS_INTRO,
  PRODUCTS_SOURCE,
  PRODUCT_RULES,
  TM_FINANCE_RULE,
  TM_PRODUCT_LINES,
  INSURANCE_FAQ,
  PRODUCTS_STILL_TO_CONFIRM,
  CHECK_NOTE,
  type ProductFaq,
} from '@/lib/content/products'

export const metadata = { title: 'Products — Grimsby Sales Coach' }

function CheckTag() {
  return (
    <span className="ml-1 inline-block text-[10px] font-semibold text-amber-800 bg-amber-100 border border-amber-200 rounded px-1.5 py-0.5 align-middle">
      Check before quoting
    </span>
  )
}

function List({ title, items }: { title: string; items: string[] }) {
  if (items.length === 0) return null
  return (
    <div className="mt-3">
      <p className="text-xs font-bold uppercase text-brand-navy mb-1">{title}</p>
      <ul className="list-disc pl-5 space-y-1 text-sm text-gray-800">
        {items.map((i) => (
          <li key={i}>{i}</li>
        ))}
      </ul>
    </div>
  )
}

function TmBox({ children }: { children: React.ReactNode }) {
  return (
    <div className="mt-3 rounded-xl border border-brand-navy/30 bg-blue-50 p-3">
      <p className="text-[11px] font-bold uppercase text-brand-navy mb-1">
        Transaction Manager presents this — for your knowledge, do not quote it
      </p>
      <div className="text-sm text-gray-800 space-y-1">{children}</div>
    </div>
  )
}

function FaqList({ items }: { items: ProductFaq[] }) {
  return (
    <div className="space-y-2">
      {items.map((f) => (
        <details key={f.q} className="rounded-xl border border-gray-200 p-3 bg-white">
          <summary className="text-sm font-semibold text-gray-900 cursor-pointer">
            &ldquo;{f.q}&rdquo;
            {f.check && <CheckTag />}
          </summary>
          <p className="text-sm text-gray-700 mt-2">
            <span className="text-[11px] font-bold uppercase text-gray-500 block mb-0.5">You say</span>
            &ldquo;{f.a}&rdquo;
          </p>
          {f.tm && (
            <p className="text-sm text-gray-700 mt-2 border-l-4 border-brand-navy/40 pl-3">
              <span className="text-[11px] font-bold uppercase text-brand-navy block mb-0.5">
                Transaction Manager&apos;s answer
              </span>
              {f.tm}
            </p>
          )}
          {f.check && <p className="text-[11px] text-amber-800 mt-2">{CHECK_NOTE}</p>}
        </details>
      ))}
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

        <details className="mt-4 bg-white rounded-2xl border border-gray-100 shadow-sm p-4">
          <summary className="cursor-pointer text-base font-bold text-brand-navy">How every product is sold</summary>
          <List title="The rules" items={PRODUCT_RULES} />
          <TmBox>
            <p className="font-semibold">The finance rule</p>
            <ul className="list-disc pl-5 space-y-1">
              {TM_FINANCE_RULE.map((l) => (
                <li key={l}>{l}</li>
              ))}
            </ul>
            <p className="font-semibold mt-2">Transaction Manager&apos;s words</p>
            {TM_PRODUCT_LINES.map((l) => (
              <p key={l} className="border-l-4 border-brand-navy/40 pl-3">&ldquo;{l}&rdquo;</p>
            ))}
          </TmBox>
        </details>

        <div className="space-y-2 mt-4">
          {PRODUCTS.map((p) => (
            <details key={p.id} id={p.id} className="bg-white rounded-2xl border border-gray-100 shadow-sm p-4">
              <summary className="cursor-pointer">
                <span className="text-base font-bold text-brand-navy">{p.name}</span>
                <span className="block text-xs text-gray-600 mt-1">{p.whatItIs}</span>
              </summary>

              {(p.price || p.howToPay) && (
                <TmBox>
                  {p.price && (
                    <p>
                      <span className="font-semibold">Price:</span> {p.price}
                    </p>
                  )}
                  {p.howToPay && (
                    <p>
                      <span className="font-semibold">How to pay:</span> {p.howToPay}
                    </p>
                  )}
                </TmBox>
              )}

              {p.features.length > 0 && (
                <div className="mt-3">
                  <p className="text-xs font-bold uppercase text-brand-navy mb-1">Key features</p>
                  <ul className="list-disc pl-5 space-y-1 text-sm text-gray-800">
                    {p.features.map((f) => (
                      <li key={f.text}>
                        {f.text}
                        {f.check && <CheckTag />}
                      </li>
                    ))}
                  </ul>
                </div>
              )}
              <List title="Benefits to the customer" items={p.benefits} />
              <List title="Who it suits" items={p.suits} />
              <List title="Set it up earlier in the sale" items={p.setItUp} />
              <div className="mt-3">
                <p className="text-xs font-bold uppercase text-brand-navy mb-1">How to sell it</p>
                <ol className="list-decimal pl-5 space-y-1 text-sm text-gray-800">
                  {p.howToSell.map((h) => (
                    <li key={h}>{h}</li>
                  ))}
                </ol>
              </div>
              <div className="mt-3 space-y-2">
                {p.say.map((l) => (
                  <p key={l} className="text-sm text-gray-900 border-l-4 border-brand-gold pl-3">
                    &ldquo;{l}&rdquo;
                  </p>
                ))}
              </div>
              <div className="mt-3">
                <p className="text-xs font-bold uppercase text-brand-navy mb-1">Questions customers ask</p>
                <FaqList items={p.faq} />
              </div>
              <p className="text-sm text-brand-navy bg-amber-50 border border-amber-200 rounded-xl p-3 mt-3">{p.leaveToTm}</p>
              <p className="text-xs text-gray-600 mt-2">
                <span className="font-semibold">Pay plan:</span> {p.countsOnPayPlan}
              </p>
              {p.customerLink && (
                <p className="text-xs text-gray-600 mt-1">
                  <span className="font-semibold">Customer link:</span> {p.customerLink}
                </p>
              )}
              <div className="bg-red-50 border border-red-200 rounded-xl p-3 mt-3">
                <p className="text-xs font-bold uppercase text-red-800 mb-1">Never</p>
                <ul className="list-disc pl-5 space-y-1 text-sm text-gray-800">
                  {p.never.map((n) => (
                    <li key={n}>{n}</li>
                  ))}
                </ul>
              </div>
            </details>
          ))}
        </div>

        <details className="mt-4 bg-white rounded-2xl border border-gray-100 shadow-sm p-4">
          <summary className="cursor-pointer text-base font-bold text-brand-navy">
            Questions that apply to every insurance product
          </summary>
          <div className="mt-3">
            <FaqList items={INSURANCE_FAQ} />
          </div>
        </details>

        <div className="mt-4 rounded-2xl border border-amber-200 bg-amber-50 p-4">
          <p className="text-xs font-bold uppercase text-amber-900 mb-1">Still to confirm with Todd Lepley</p>
          <ul className="list-disc pl-5 space-y-1 text-sm text-gray-800">
            {PRODUCTS_STILL_TO_CONFIRM.map((s) => (
              <li key={s}>{s}</li>
            ))}
          </ul>
        </div>

        <p className="text-[11px] text-gray-500 mt-4">{PRODUCTS_SOURCE}</p>
        <p className="text-xs text-gray-500 mt-2">
          Not sure how to bring a product up? <Link href="/coach" className="text-brand-navy underline">Ask the coach</Link>.
        </p>
      </main>
    </div>
  )
}
