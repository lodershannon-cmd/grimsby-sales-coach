'use client'

/**
 * Grimsby Sales Coach — Weekly Report actions
 *
 * Two actions for the manager on /manager/themes:
 *   - Download: GET /api/reports/weekly → PDF blob → browser download.
 *   - Email me: POST /api/reports/weekly → emails the PDF to the signed-in
 *     manager (from the RESEND_FROM_EMAIL address via Resend).
 *
 * No props — the server route resolves the dealership + manager email from
 * the authenticated session.
 */

import { useState } from 'react'
import { Loader2, Download, Mail, Check } from 'lucide-react'

type DownloadState = 'idle' | 'loading' | 'error'
type EmailState = 'idle' | 'loading' | 'sent' | 'error'

export default function WeeklyReportButton() {
  const [dl, setDl] = useState<DownloadState>('idle')
  const [dlError, setDlError] = useState<string | null>(null)

  const [email, setEmail] = useState<EmailState>('idle')
  const [emailMsg, setEmailMsg] = useState<string | null>(null)

  async function handleDownload() {
    setDl('loading')
    setDlError(null)

    try {
      const res = await fetch('/api/reports/weekly', { method: 'GET' })

      if (res.status === 401) {
        setDlError('Sign in as a manager to download the report.')
        setDl('error')
        return
      }
      if (res.status === 403) {
        setDlError('Manager access required.')
        setDl('error')
        return
      }
      if (!res.ok) {
        let msg = 'Could not generate the report. Please try again.'
        try {
          const body = await res.json()
          if (typeof body?.error === 'string') msg = body.error
        } catch { /* keep default */ }
        setDlError(msg)
        setDl('error')
        return
      }

      const blob = await res.blob()
      const url = URL.createObjectURL(blob)
      const today = new Date().toISOString().split('T')[0]
      const a = document.createElement('a')
      a.href = url
      a.download = `grimsby-sales-coach-weekly-${today}.pdf`
      document.body.appendChild(a)
      a.click()
      a.remove()
      URL.revokeObjectURL(url)

      setDl('idle')
    } catch {
      setDlError('Network error — please try again.')
      setDl('error')
    }
  }

  async function handleEmail() {
    setEmail('loading')
    setEmailMsg(null)

    try {
      const res = await fetch('/api/reports/weekly', { method: 'POST' })

      if (res.status === 401) {
        setEmailMsg('Sign in as a manager to email the report.')
        setEmail('error')
        return
      }
      if (res.status === 503) {
        setEmailMsg('Email service not configured yet. Try again later.')
        setEmail('error')
        return
      }
      if (!res.ok) {
        let msg = 'Could not send the report. Please try again.'
        try {
          const body = await res.json()
          if (typeof body?.error === 'string') msg = body.error
        } catch { /* keep default */ }
        setEmailMsg(msg)
        setEmail('error')
        return
      }

      let sentTo = 'your inbox'
      try {
        const body = await res.json()
        if (typeof body?.sentTo === 'string' && body.sentTo) sentTo = body.sentTo
      } catch { /* keep default */ }

      setEmailMsg(`Sent to ${sentTo}.`)
      setEmail('sent')
    } catch {
      setEmailMsg('Network error — please try again.')
      setEmail('error')
    }
  }

  return (
    <div className="flex flex-col items-start gap-2">
      <div className="flex flex-wrap items-center gap-2">
        <button
          onClick={handleDownload}
          disabled={dl === 'loading'}
          className="inline-flex items-center gap-2 text-sm font-semibold text-brand-navy hover:text-brand-navy-dark border border-brand-navy/20 hover:border-brand-navy/40 rounded-full px-3 py-1 transition-colors disabled:opacity-60 disabled:cursor-not-allowed"
        >
          {dl === 'loading' ? (
            <>
              <Loader2 className="w-3.5 h-3.5 animate-spin" />
              Generating…
            </>
          ) : (
            <>
              <Download className="w-3.5 h-3.5" />
              Download weekly report
            </>
          )}
        </button>

        <button
          onClick={handleEmail}
          disabled={email === 'loading'}
          className="inline-flex items-center gap-2 text-sm font-semibold text-brand-navy hover:text-brand-navy-dark border border-brand-navy/20 hover:border-brand-navy/40 rounded-full px-3 py-1 transition-colors disabled:opacity-60 disabled:cursor-not-allowed"
        >
          {email === 'loading' ? (
            <>
              <Loader2 className="w-3.5 h-3.5 animate-spin" />
              Sending…
            </>
          ) : email === 'sent' ? (
            <>
              <Check className="w-3.5 h-3.5" />
              Sent
            </>
          ) : (
            <>
              <Mail className="w-3.5 h-3.5" />
              Email me this report
            </>
          )}
        </button>
      </div>

      {dl === 'error' && dlError && (
        <p className="text-xs text-red-600 pl-1">{dlError}</p>
      )}
      {email === 'sent' && emailMsg && (
        <p className="text-xs text-green-700 pl-1">{emailMsg}</p>
      )}
      {email === 'error' && emailMsg && (
        <p className="text-xs text-red-600 pl-1">{emailMsg}</p>
      )}
    </div>
  )
}
