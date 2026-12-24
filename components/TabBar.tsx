'use client'

/**
 * Bottom tab bar: Coach, Processes, Products, Training, Help.
 * Hidden on sign-in, onboarding and legal pages.
 */

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { MessageCircle, ListChecks, Package, GraduationCap, HelpCircle } from 'lucide-react'

const TABS = [
  { href: '/home', label: 'Coach', icon: MessageCircle, match: ['/home', '/coach', '/follow-up', '/objection', '/complaint', '/practice', '/check-wording', '/habit', '/sales-process', '/saved', '/history'] },
  { href: '/process', label: 'Processes', icon: ListChecks, match: ['/process', '/scripts'] },
  { href: '/products', label: 'Products', icon: Package, match: ['/products'] },
  { href: '/training', label: 'Training', icon: GraduationCap, match: ['/training'] },
  { href: '/help', label: 'Help', icon: HelpCircle, match: ['/help'] },
]

const HIDDEN = ['/', '/sign-in', '/onboard', '/privacy', '/terms', '/auth']

export default function TabBar() {
  const pathname = usePathname() ?? '/'
  if (HIDDEN.some((h) => pathname === h || (h !== '/' && pathname.startsWith(`${h}/`)))) return null
  return (
    <nav
      className="fixed bottom-0 inset-x-0 z-40 bg-white border-t border-gray-200"
      style={{ paddingBottom: 'env(safe-area-inset-bottom)' }}
      aria-label="Main"
    >
      <ul className="max-w-2xl mx-auto grid grid-cols-5">
        {TABS.map((t) => {
          const active = t.match.some((m) => pathname === m || pathname.startsWith(`${m}/`))
          const Icon = t.icon
          return (
            <li key={t.href}>
              <Link
                href={t.href}
                className={`flex flex-col items-center justify-center py-2 text-[11px] font-medium ${active ? 'text-brand-navy' : 'text-gray-500'}`}
                aria-current={active ? 'page' : undefined}
              >
                <Icon className={`w-5 h-5 mb-0.5 ${active ? 'text-brand-gold' : ''}`} aria-hidden />
                {t.label}
              </Link>
            </li>
          )
        })}
      </ul>
    </nav>
  )
}
