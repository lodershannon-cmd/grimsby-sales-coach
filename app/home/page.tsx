/**
 * Grimsby Sales Coach — Authenticated home screen
 *
 * What the staff member sees after signing in. Project mandate:
 *
 *   "Do not open to a blank chat box. The home screen must ask: 'What do
 *   you need help with at the dealership today?' Show practical quick-action
 *   cards. The first useful action must be possible in one tap."
 *
 * Until Week 3 builds the dedicated workflow pages (/follow-up, /objection,
 * /complaint, /habit, /sales-process, /practice, /check-wording), every
 * card routes to /coach with a category query param so the existing
 * coaching flow handles the situation. Once the workflow pages exist,
 * we swap the hrefs.
 */

import { redirect } from 'next/navigation'
import Link from 'next/link'
import { Suspense } from 'react'
import {
  MessageSquareWarning,
  Send,
  Car,
  Banknote,
  AlertOctagon,
  Handshake,
  PackageCheck,
  ShieldQuestion,
  PenLine,
  GraduationCap,
  Lightbulb, PhoneCall, HelpCircle, ListChecks } from 'lucide-react'
import QuickActionCard from '@/components/QuickActionCard'
import Header from '@/components/Header'
import HomeRecentCoaching from '@/components/HomeRecentCoaching'
import HomeSavedReplies from '@/components/HomeSavedReplies'
import HomeApprovedTemplates from '@/components/HomeApprovedTemplates'
import HomeManagerBanner from '@/components/HomeManagerBanner'
import WelcomeGuide from '@/components/WelcomeGuide'
import { getSessionUser } from '@/lib/auth/session'
import { createClient as createServerSupabase } from '@/lib/supabase/server'

/** Thin skeleton while Supabase data loads below-the-fold */
function SectionSkeleton({ rows = 2 }: { rows?: number }) {
  return (
    <div className="mt-6 space-y-2 animate-pulse">
      <div className="h-3 w-24 bg-gray-200 rounded" />
      {Array.from({ length: rows }).map((_, i) => (
        <div key={i} className="h-14 bg-gray-100 rounded-xl" />
      ))}
    </div>
  )
}

const QUICK_ACTIONS = [
  {
    href: '/process',
    icon: ListChecks,
    title: 'Sales process',
    subtitle: 'Every step from enquiry to handover, the Grimsby way.',
    badge: 'new' as const,
  },
  {
    href: '/scripts',
    icon: PhoneCall,
    title: 'Call scripts',
    subtitle: 'K.I.T, renewals, prospecting and after-delivery calls.',
    badge: 'new' as const,
  },
  {
    href: '/help',
    icon: HelpCircle,
    title: 'Help: which system for what',
    subtitle: 'Logging calls, securing a car, getting access.',
    badge: 'new' as const,
  },
  {
    href: '/objection',
    icon: MessageSquareWarning,
    title: 'Handle an objection',
    subtitle: 'Get a calm, professional response in seconds.',
  },
  {
    href: '/coach?category=objection_handling',
    icon: Lightbulb,
    title: "Customer didn't commit — why?",
    subtitle: 'Debrief what happened. Find what you missed. Know your next move.',
  },
  {
    href: '/follow-up',
    icon: Send,
    title: 'Write a follow-up',
    subtitle: 'Professional text or email wording.',
  },
  {
    href: '/sales-process?stage=test_drive',
    icon: Car,
    title: 'Prepare for a test drive',
    subtitle: 'Checklist and what to confirm first.',
  },
  {
    href: '/coach?category=finance_question',
    icon: Banknote,
    title: 'Hand over to the Transaction Manager',
    subtitle: 'How to introduce the Transaction Manager when finance comes up.',
    badge: 'manager' as const,
  },
  {
    href: '/complaint',
    icon: AlertOctagon,
    title: 'Respond to a complaint',
    subtitle: 'Lower the temperature, escalate properly.',
    badge: 'manager' as const,
  },
  {
    href: '/practice',
    icon: Handshake,
    title: 'Practise a customer greeting',
    subtitle: 'First-impression wording you can use today.',
  },
  {
    href: '/sales-process?stage=delivery_handover',
    icon: PackageCheck,
    title: 'Prepare for delivery',
    subtitle: 'Handover checklist + customer briefing.',
  },
  {
    href: '/manager-help',
    icon: ShieldQuestion,
    title: 'Ask for manager help',
    subtitle: 'Buy time professionally. Never bluff.',
  },
  {
    href: '/check-wording',
    icon: PenLine,
    title: 'Check my wording',
    subtitle: 'Paste a draft, get a safer version.',
    badge: 'new' as const,
  },
  {
    href: '/habit',
    icon: GraduationCap,
    title: 'Learn a dealership habit',
    subtitle: 'Punctuality, presentation, the basics.',
    badge: 'new' as const,
  },
]

export default async function HomePage({
  searchParams,
}: {
  searchParams: { view?: string }
}) {
  const user = await getSessionUser()

  // Signed-in users who haven't completed onboarding must finish it first
  if (user && !user.onboarding_complete) {
    redirect('/onboard')
  }

  // Managers and admins go straight to their dashboard — the staff coaching
  // grid is not their primary tool. They can pass ?view=staff to see the
  // staff view (e.g. for testing or trying a workflow themselves).
  const isManager = user?.role === 'manager' || user?.role === 'admin'
  const viewingAsStaff = searchParams.view === 'staff'
  if (user && isManager && !viewingAsStaff) {
    redirect('/manager')
  }

  let isAccessAdmin = false
  if (user) {
    const sb = await createServerSupabase()
    const { data } = await sb.rpc('is_access_admin')
    isAccessAdmin = data === true
  }

  const dealershipLabel = user?.dealership_name
    ? ` — ${user.dealership_name}`
    : ''

  return (
    <div className="min-h-screen bg-brand-cream">
      <Header />

      <main className="max-w-2xl mx-auto px-4 pb-16">
        {/* Manager viewing as staff — show a return banner instead of the manager banner */}
        {user && isManager && viewingAsStaff && (
          <div className="pt-4">
            <div className="flex items-center justify-between bg-amber-50 border border-amber-300 rounded-xl px-4 py-3">
              <p className="text-xs font-semibold text-amber-800">
                Viewing as staff member
              </p>
              <Link
                href="/manager"
                className="text-xs font-bold text-amber-900 underline hover:text-amber-700"
              >
                ← Back to manager dashboard
              </Link>
            </div>
          </div>
        )}

        {/* Manager banner — shown only for manager/admin in normal mode */}
        {user && isManager && !viewingAsStaff && (
          <div className="pt-5">
            <HomeManagerBanner
              dealershipId={user.dealership_id}
              dealershipName={user.dealership_name}
              jobTitle={user.job_title}
            />
          </div>
        )}

        {/* Team access — Dealer Principal only */}
        {isAccessAdmin && (
          <div className="pt-4">
            <Link
              href="/team-access"
              className="flex items-center justify-between bg-white border border-gray-200 rounded-xl px-4 py-3 hover:border-brand-navy transition-colors"
            >
              <span className="text-sm font-bold text-brand-navy">Team access</span>
              <span className="text-xs text-gray-500">Switch salespeople on or off →</span>
            </Link>
          </div>
        )}

        {/* Welcome guide — shown once after onboarding, dismissed with one tap */}
        {user && (
          <WelcomeGuide
            role={
              user.role === 'admin'
                ? 'admin'
                : user.role === 'manager'
                  ? 'manager'
                  : 'staff'
            }
          />
        )}

        {/* Greeting */}
        <section className={isManager ? 'pt-2 pb-2' : 'pt-6 pb-2'}>
          <p className="text-xs uppercase tracking-wide text-gray-500 font-semibold">
            {user
              ? `Welcome back, ${user.display_name ?? 'there'}${dealershipLabel}`
              : 'Welcome'}
          </p>
          <h1 className="text-2xl font-bold text-brand-navy mt-1 leading-tight">
            What do you need help with at the dealership today?
          </h1>
        </section>

        {/* Quick actions grid */}
        <section className="mt-5">
          <div className="grid grid-cols-2 gap-3">
            {QUICK_ACTIONS.map((action) => (
              <QuickActionCard key={action.title} {...action} />
            ))}
          </div>
        </section>

        {/* ── Below-the-fold data sections ──────────────────────────────────
             Each wrapped in Suspense so quick-actions paint immediately
             while DB calls resolve in parallel behind the fold.          */}

        {/* Approved templates — dealership-wide; renders only when there are any */}
        <Suspense fallback={null}>
          <HomeApprovedTemplates />
        </Suspense>

        {/* Recent coaching — reads from Supabase for signed-in users */}
        <Suspense fallback={<SectionSkeleton rows={3} />}>
          <HomeRecentCoaching />
        </Suspense>

        {/* Saved replies — only renders for signed-in users with at least one reply */}
        <Suspense fallback={null}>
          <HomeSavedReplies />
        </Suspense>

        {/* Privacy reminder */}
        <section className="mt-6 bg-blue-50 border border-blue-200 rounded-xl p-4">
          <p className="text-xs font-bold text-brand-navy mb-1">
            Customer data cannot be entered or stored
          </p>
          <p className="text-xs text-gray-600 leading-relaxed">
            This platform is built so that no customer personal information can
            enter the system. Names, National Insurance numbers, phone numbers, registration
            numbers, VINs, finance details, and banking details are actively
            detected and blocked. Describe situations by type, not by customer.
            No customer record is ever created.
          </p>
        </section>

        {/* Dealership guide placeholder */}
        <section className="mt-4">
          <Link
            href="/coach"
            className="block bg-brand-navy text-white rounded-xl p-4 hover:bg-brand-navy-dark transition-colors"
          >
            <div className="flex items-center justify-between">
              <div>
                <p className="font-semibold text-sm">Dealership guide</p>
                <p className="text-xs text-blue-200 mt-0.5">
                  Sales process, escalation rules, Grimsby standards
                </p>
              </div>
              <svg
                className="w-5 h-5 text-blue-200"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M9 5l7 7-7 7"
                />
              </svg>
            </div>
          </Link>
        </section>

        {!user && (
          <section className="mt-6 text-center">
            <p className="text-xs text-gray-500 mb-2">
              Want to save your coaching history and manager-approved replies?
            </p>
            <Link
              href="/sign-in"
              className="inline-block text-sm font-semibold text-brand-navy underline hover:text-brand-navy-dark"
            >
              Sign in to save your work
            </Link>
          </section>
        )}
      </main>
    </div>
  )
}
