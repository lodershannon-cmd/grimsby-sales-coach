import { redirect } from 'next/navigation'
import { getSessionUser } from '@/lib/auth/session'

/**
 * Grimsby Sales Coach is an internal tool for the D. M. Keith Grimsby sales
 * team. There is no public landing page: signed-in staff go straight to their
 * home screen, everyone else to sign-in.
 */
export const dynamic = 'force-dynamic'

export default async function RootPage() {
  const user = await getSessionUser()
  redirect(user ? '/home' : '/sign-in')
}
