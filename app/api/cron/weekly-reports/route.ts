import { NextRequest, NextResponse } from 'next/server'
import { createAdminClient } from '@/lib/supabase/admin'
import { buildReportPdf, emailWeeklyReport } from '@/app/api/reports/weekly/route'

/**
 * Grimsby Sales Coach — Weekly Manager Report CRON
 *
 * Triggered by Vercel Cron (see vercel.json): Mondays at 05:30 UTC = 07:30 SAST.
 * On the Hobby plan Vercel may fire it anywhere within that hour (07:00–08:00 SAST).
 *
 * Auth: Vercel Cron automatically sends `Authorization: Bearer <CRON_SECRET>`
 * when the CRON_SECRET env var is set. We reject anything else, so the endpoint
 * cannot be used to trigger mass emails by an outsider.
 *
 * Behaviour: generates the weekly report once per dealership (service-role,
 * no user session) and emails it to every manager/admin of that dealership,
 * from the RESEND_FROM_EMAIL address. UK GDPR-safe — same report as the in-app button.
 */

// PDF render + AI summary per dealership can take several seconds.
export const maxDuration = 60
export const dynamic = 'force-dynamic'

export async function GET(request: NextRequest) {
  const auth = request.headers.get('authorization')
  if (!process.env.CRON_SECRET || auth !== `Bearer ${process.env.CRON_SECRET}`) {
    return NextResponse.json({ error: 'Unauthorised' }, { status: 401 })
  }
  if (!process.env.RESEND_API_KEY) {
    return NextResponse.json({ error: 'Email service not configured' }, { status: 503 })
  }

  const admin = createAdminClient()

  // 1. Managers / admins that belong to a dealership
  const { data: managers, error: profErr } = await admin
    .from('profiles')
    .select('id, role, dealership_id')
    .in('role', ['manager', 'admin'])
    .not('dealership_id', 'is', null)

  if (profErr) {
    console.error('[weekly-cron] profiles query failed:', JSON.stringify(profErr))
    return NextResponse.json(
      {
        error: 'profiles query failed',
        message: profErr.message,
        code: (profErr as { code?: string }).code,
        details: (profErr as { details?: string }).details,
        hint: (profErr as { hint?: string }).hint,
      },
      { status: 500 },
    )
  }

  // 2. Dealership names
  const { data: dealerships } = await admin
    .from('dealerships')
    .select('id, name')
  const nameById = new Map<string, string>()
  for (const d of dealerships ?? []) nameById.set(d.id, d.name ?? 'Your Dealership')

  // 3. Manager emails come from auth, not profiles — paginate to cover all users
  const emailById = new Map<string, string>()
  for (let page = 1; ; page++) {
    const { data, error } = await admin.auth.admin.listUsers({ page, perPage: 200 })
    if (error || !data) break
    for (const u of data.users) if (u.email) emailById.set(u.id, u.email)
    if (data.users.length < 200) break
  }

  // 4. Group managers by dealership
  const byDealership = new Map<string, { name: string; emails: string[] }>()
  for (const m of managers ?? []) {
    const email = m.dealership_id ? emailById.get(m.id) : undefined
    if (!email || !m.dealership_id) continue
    const entry =
      byDealership.get(m.dealership_id) ??
      { name: nameById.get(m.dealership_id) ?? 'Your Dealership', emails: [] }
    entry.emails.push(email)
    byDealership.set(m.dealership_id, entry)
  }

  // 5. Build once per dealership, email each of its managers
  let sent = 0
  let failed = 0
  for (const [dealershipId, { name, emails }] of Array.from(byDealership.entries())) {
    try {
      const built = await buildReportPdf(dealershipId, name, admin)
      for (const to of emails) {
        const { error } = await emailWeeklyReport(to, name, built)
        if (error) {
          failed++
          console.error('[weekly-cron] send failed for', to, error)
        } else {
          sent++
        }
      }
    } catch (err) {
      failed++
      console.error('[weekly-cron] build failed for dealership', dealershipId, err)
    }
  }

  return NextResponse.json({
    ok: true,
    dealerships: byDealership.size,
    sent,
    failed,
    ranAt: new Date().toISOString(),
  })
}
