/**
 * Grimsby Sales Coach — Approved templates page
 *
 * Manager-only. Lists active templates for the dealership and surfaces
 * a TemplateEditor (create form) above the list.
 */

import Link from 'next/link'
import { redirect } from 'next/navigation'
import Header from '@/components/Header'
import TemplateEditor from '@/components/manager/TemplateEditor'
import TemplateListItem, {
  TemplateRow,
} from '@/components/manager/TemplateListItem'
import { getSessionUser } from '@/lib/auth/session'
import { createClient } from '@/lib/supabase/server'

export const metadata = {
  title: 'Approved templates — Grimsby Sales Coach',
}

export default async function ManagerTemplatesPage() {
  const user = await getSessionUser()
  if (!user) redirect('/sign-in?next=/manager/templates')
  if (user.role !== 'manager' && user.role !== 'admin') redirect('/manager')
  if (!user.dealership_id) redirect('/manager')

  const supabase = await createClient()
  const { data: templates, error } = await supabase
    .from('manager_templates')
    .select('id, category, title, body, active, created_at, updated_at')
    .eq('dealership_id', user.dealership_id)
    .eq('active', true)
    .order('updated_at', { ascending: false })

  if (error) console.error('[manager/templates] read failed', error)

  const rows = (templates ?? []) as TemplateRow[]

  return (
    <div className="min-h-screen bg-brand-cream">
      <Header backHref="/manager" backLabel="Dashboard" />
      <main className="max-w-3xl mx-auto px-4 pb-16">
        <header className="pt-6 pb-4">
          <p className="text-xs uppercase tracking-wide text-gray-500 font-semibold">
            Manager · Approved templates
          </p>
          <h1 className="text-2xl font-bold text-brand-navy leading-tight mt-1">
            Approved wording for your team
          </h1>
          <p className="text-sm text-gray-600 mt-2 leading-relaxed">
            Create reusable wording your sales executives can copy when
            they hit a familiar situation. Your team sees these on their
            home screen.
          </p>
        </header>

        <section className="mb-6">
          <TemplateEditor />
        </section>

        <section>
          <h2 className="text-xs font-semibold text-gray-500 uppercase tracking-wide mb-3">
            {rows.length === 0
              ? 'No templates yet'
              : `${rows.length} active template${rows.length === 1 ? '' : 's'}`}
          </h2>
          {rows.length === 0 ? (
            <div className="bg-white rounded-xl border border-gray-100 p-5 text-center">
              <p className="text-sm text-gray-600">
                Templates you create will appear here.
              </p>
            </div>
          ) : (
            <ul className="space-y-3">
              {rows.map((t) => (
                <li key={t.id}>
                  <TemplateListItem template={t} />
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
