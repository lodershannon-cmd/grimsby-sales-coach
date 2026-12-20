'use client'

/**
 * Client boundary for the onboarding wizard on /onboard.
 * Handles the router.push('/home') + router.refresh() after the wizard
 * completes so the RSC tree re-reads the updated session cookies.
 */

import { useRouter } from 'next/navigation'
import OnboardingWizard from '@/components/OnboardingWizard'

export default function OnboardingWizardWrapper() {
  const router = useRouter()

  function handleComplete() {
    router.push('/home')
    router.refresh()
  }

  return <OnboardingWizard onComplete={handleComplete} />
}
