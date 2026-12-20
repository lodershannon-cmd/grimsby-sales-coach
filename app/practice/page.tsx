/**
 * Grimsby Sales Coach — Practice (role-play) workflow page
 *
 * Staff types a scenario AND their reply. Coach scores it 1-5, gives
 * specific feedback, writes a stronger version, and suggests the next
 * practice scenario.
 */

import Link from 'next/link'
import Header from '@/components/Header'
import PracticeForm from '@/components/workflows/PracticeForm'
import { redirect } from 'next/navigation'
import { getSessionUser, hasAppAccessWithPass } from '@/lib/auth/session'

export const metadata = {
  title: 'Practise a reply — Grimsby Sales Coach',
  description:
    'Role-play customer conversations and get scored, specific feedback before you talk to a real customer.',
}

export default async function PracticePage() {
  const user = await getSessionUser()
  if (!user) redirect('/sign-in?next=/practice')
  if (!(await hasAppAccessWithPass(user))) redirect('/home')
  return (
    <div className="min-h-screen bg-brand-cream">
      <Header backHref="/home" backLabel="Home" />
      <main className="max-w-2xl mx-auto px-4 pb-16">
        <header className="pt-6 pb-4">
          <p className="text-xs uppercase tracking-wide text-gray-500 font-semibold">
            Workflow
          </p>
          <h1 className="text-2xl font-bold text-brand-navy leading-tight mt-1">
            Practise a reply
          </h1>
          <p className="text-sm text-gray-600 mt-2 leading-relaxed">
            Describe a customer scenario, type the reply you would use,
            and get an honest 1-5 score with specific feedback and a
            stronger version. Practise without a customer in the room.
          </p>
        </header>

        <PracticeForm />

        <div className="mt-8 text-center">
          <Link
            href="/home"
            className="text-xs text-brand-navy hover:text-brand-navy-dark underline"
          >
            ← Back to home
          </Link>
        </div>
      </main>
    </div>
  )
}
