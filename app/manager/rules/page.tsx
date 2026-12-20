/**
 * Grimsby Sales Coach — Dealership rules page
 *
 * Manager-only. Lists active dealership rules and provides an inline
 * editor for creating new ones.
 */

import Link from 'next/link'
import { redirect } from 'next/navigation'
import Header from '@/components/Header'
import RuleEditor from '@/components/manager/RuleEditor'
import RuleListItem, { RuleRow } from '@/components/manager/RuleListItem'
import { getSessionUser } from '@/lib/auth/session'
import { createClient } from '@/lib/supabase/server'

export const metadata = {
  title: 'Dealership rules — Grimsby Sales Coach',
}

export default async function ManagerRulesPage() {
  const user = await getSessionUser()
  if (!user) redirect('/sign-in?next=/manager/rules')
  if (user.role !== 'manager' && user.role !== 'admin') redirect('/manager')
  if (!user.dealership_id) redirect('/manager')

  const supabase = await createClient()
  const { data: rules, error } = await supabase
    .from('dealership_rules')
    .select('id, rule_key, rule_text, active, created_at, updated_at')
    .eq('dealership_id', user.dealership_id)
    .eq('active', true)
    .order('updated_at', { ascending: false })

  if (error) console.error('[manager/rules] read failed', error)

  const rows = (rules ?? []) as RuleRow[]

  return (
    <div className="min-h-screen bg-brand-cream">
      <Header backHref="/manager" backLabel="Dashboard" />
      <main className="max-w-3xl mx-auto px-4 pb-16">
        <header className="pt-6 pb-4">
          <p className="text-xs uppercase tracking-wide text-gray-500 font-semibold">
            Manager · Dealership rules
          </p>
          <h1 className="text-2xl font-bold text-brand-navy leading-tight mt-1">
            Your dealership&apos;s rules
          </h1>
          <p className="text-sm text-gray-600 mt-2 leading-relaxed">
            Rules you write here are quietly added to every coaching response
            for your team — so the coach respects how your dealership actually
            handles part-exchanges, competitor quotes, finance, delivery promises
            and the rest. Hard safety rules (no commercial promises, no fault
            admissions) always win.
          </p>
        </header>

        <section className="mb-6">
          <RuleEditor />
        </section>

        <section>
          <h2 className="text-xs font-semibold text-gray-500 uppercase tracking-wide mb-3">
            {rows.length === 0
              ? 'No active rules yet'
              : `${rows.length} active rule${rows.length === 1 ? '' : 's'}`}
          </h2>
          {rows.length === 0 ? (
            <div className="bg-white rounded-xl border border-gray-100 p-5 text-center">
              <p className="text-sm text-gray-600">
                Rules you add will appear here.
              </p>
              <p className="text-xs text-gray-400 mt-1">
                Examples: how your dealership handles part-exchange valuations,
                competitor quotes, delivery promises, deposit holds, OEM
                programmes that apply.
              </p>
            </div>
          ) : (
            <ul className="space-y-3">
              {rows.map((r) => (
                <li key={r.id}>
                  <RuleListItem rule={r} />
                </li>
              ))}
            </ul>
          )}
        </section>

        <div className="mt-8 text-center">
          <Link
            href="/manager"
            className="text-xs text-brand-navy hover:text-brand-navy-dark underline"
          >
            ← Back to dashboard
          </Link>
        </div>
      </main>
    </div>
  )
}
