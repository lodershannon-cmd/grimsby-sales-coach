/**
 * Grimsby Sales Coach — Home page: approved templates from dealership
 *
 * Server component. Only renders for signed-in users attached to a
 * dealership with at least one active template. Surfaces up to 5
 * templates with a Copy action.
 */

import Link from 'next/link'
import { createClient } from '@/lib/supabase/server'
import CopyButton from './CopyButton'
import { getSessionUser } from '@/lib/auth/session'

type TemplateRow = {
  id: string
  category: string
  title: string
  body: string
}

function truncate(text: string, max = 160): string {
  if (text.length <= max) return text
  return `${text.slice(0, max).trim()}…`
}

export default async function HomeApprovedTemplates() {
  const user = await getSessionUser()
  if (!user || !user.dealership_id) return null

  const supabase = await createClient()
  const { data: templates, error } = await supabase
    .from('manager_templates')
    .select('id, category, title, body')
    .eq('dealership_id', user.dealership_id)
    .eq('active', true)
    .order('updated_at', { ascending: false })
    .limit(5)

  if (error) {
    console.error('[HomeApprovedTemplates] read failed', error)
    return null
  }

  const rows = (templates ?? []) as TemplateRow[]
  if (rows.length === 0) return null

  const isManager = user.role === 'manager' || user.role === 'admin'

  return (
    <section className="mt-6">
      <div className="flex items-center justify-between mb-3">
        <h2 className="text-xs font-semibold text-gray-500 uppercase tracking-wide">
          Approved by your dealership
        </h2>
        {isManager && (
          <Link
            href="/manager/templates"
            className="text-xs text-brand-navy hover:text-brand-navy-dark"
          >
            Manage →
          </Link>
        )}
      </div>
      <ul className="space-y-2">
        {rows.map((t) => (
          <li key={t.id}>
            <div className="bg-white rounded-xl border border-gray-100 p-4 shadow-sm">
              <div className="flex items-start justify-between gap-3 mb-1">
                <div className="min-w-0">
                  <p className="text-[10px] font-semibold uppercase tracking-wide text-brand-navy">
                    {t.category}
                  </p>
                  <p className="text-sm font-semibold text-gray-900 leading-snug mt-0.5">
                    {t.title}
                  </p>
                </div>
                <CopyButton text={t.body} label="Copy" />
              </div>
              <p className="text-sm text-gray-700 italic leading-relaxed mt-2">
                “{truncate(t.body)}”
              </p>
            </div>
          </li>
        ))}
      </ul>
    </section>
  )
}
