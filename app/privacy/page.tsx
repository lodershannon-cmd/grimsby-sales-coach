import Link from 'next/link'
import type { Metadata } from 'next'

export const metadata: Metadata = {
  title: 'Privacy — Grimsby Sales Coach',
  description: 'How the Grimsby Sales Coach handles information.',
  robots: 'noindex, nofollow',
}

/**
 * DRAFT for D. M. Keith group IT / data protection sign-off before any staff
 * use. Do not treat this page as approved wording.
 */
export default function PrivacyPage() {
  return (
    <div className="min-h-screen bg-brand-cream">
      <main className="max-w-2xl mx-auto px-4 py-12">
        <p className="text-xs uppercase tracking-wide text-gray-500 font-semibold mb-1">Draft — awaiting group sign-off</p>
        <h1 className="text-2xl font-bold text-brand-navy mb-6">Privacy and the Grimsby Sales Coach</h1>
        <div className="space-y-5 text-sm text-gray-700 leading-relaxed">
          <p>The Grimsby Sales Coach is an internal coaching tool for the D. M. Keith Grimsby sales team. It helps you prepare what to say and do. It is not a customer system and must never hold customer information.</p>
          <h2 className="text-base font-bold text-brand-navy">Never type customer details</h2>
          <p>Do not enter customer names, phone numbers, email addresses, postcodes, addresses, registrations, VINs, National Insurance numbers, finance figures or bank details. The coach checks every message and blocks these before anything is processed. Describe the situation instead: &ldquo;a customer with a 2019 Octavia part-exchange&rdquo;.</p>
          <h2 className="text-base font-bold text-brand-navy">What the coach keeps about you</h2>
          <p>Your name, work email, role and site, and the anonymised coaching questions and answers, so your sales manager can review them with you.</p>
          <h2 className="text-base font-bold text-brand-navy">Data protection law</h2>
          <p>D. M. Keith handles personal data under UK GDPR and the Data Protection Act 2018. Questions go to privacy@dmkeith.com.</p>
        </div>
        <div className="mt-10">
          <Link href="/home" className="text-xs text-brand-navy underline">Back to the coach</Link>
        </div>
      </main>
    </div>
  )
}
