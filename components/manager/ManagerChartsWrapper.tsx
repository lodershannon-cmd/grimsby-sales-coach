'use client'

/**
 * Grimsby Sales Coach — Manager Charts Wrapper
 *
 * Client component that fetches chart data from /api/dashboard/manager-charts
 * and passes it to ManagerDashboardCharts for rendering.
 *
 * This is a PURE ADDITION — it does not modify any existing manager components.
 * Render it below <ApprovalQueueList /> in app/manager/page.tsx.
 *
 * UK GDPR: No customer PII. Manager view shows team member full names only
 * (manager knows their own team).
 */

import { useEffect, useState, useCallback } from 'react'
import { RefreshCw } from 'lucide-react'
import ManagerDashboardCharts from './ManagerDashboardCharts'

interface ChartData {
  outcomeTrend: {
    date: string
    won: number
    lost: number
    active: number
  }[]
  objectionTrends: {
    category: string
    count: number
    percentOfTotal: number
  }[]
  teamScores: {
    userId: string
    fullName: string
    score: number
    level: string
    interventionRequired: boolean
    recommendedAction: string
  }[]
}

interface ManagerChartsWrapperProps {
  dealershipId: string
}

export default function ManagerChartsWrapper({ dealershipId }: ManagerChartsWrapperProps) {
  const [data, setData] = useState<ChartData | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [lastRefreshed, setLastRefreshed] = useState<Date | null>(null)

  const fetchData = useCallback(async () => {
    setLoading(true)
    setError(null)
    try {
      const res = await fetch('/api/dashboard/manager-charts')
      if (!res.ok) {
        const body = await res.json().catch(() => ({}))
        throw new Error(body.error ?? `Failed to load chart data (${res.status})`)
      }
      const json = await res.json()
      setData(json)
      setLastRefreshed(new Date())
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load chart data')
    } finally {
      setLoading(false)
    }
  }, [])

  // Load on mount
  useEffect(() => {
    fetchData()
  }, [fetchData])

  return (
    <section className="mt-8">
      {/* Section header */}
      <div className="flex items-center justify-between mb-4">
        <div>
          <h2 className="text-base font-semibold text-slate-900">
            Team performance
          </h2>
          <p className="text-xs text-slate-400 mt-0.5">
            Last 30 days · Coaching sessions and lead outcomes
          </p>
        </div>
        <button
          onClick={fetchData}
          disabled={loading}
          className="flex items-center gap-1.5 text-xs text-slate-500 hover:text-slate-800 border border-slate-200 rounded-full px-3 py-1.5 transition-colors disabled:opacity-40"
        >
          <RefreshCw className={`w-3 h-3 ${loading ? 'animate-spin' : ''}`} />
          {lastRefreshed
            ? `Updated ${lastRefreshed.toLocaleTimeString('en-ZA', { hour: '2-digit', minute: '2-digit' })}`
            : 'Refresh'}
        </button>
      </div>

      {/* Error state */}
      {error && !loading && (
        <div className="bg-red-50 border border-red-200 rounded-xl p-4 text-sm text-red-700 mb-4">
          {error}
          <button
            onClick={fetchData}
            className="ml-3 underline text-red-600 hover:text-red-800"
          >
            Retry
          </button>
        </div>
      )}

      {/* Charts */}
      <ManagerDashboardCharts
        outcomeTrend={data?.outcomeTrend ?? []}
        objectionTrends={data?.objectionTrends ?? []}
        teamScores={data?.teamScores ?? []}
        loading={loading}
      />
    </section>
  )
}
