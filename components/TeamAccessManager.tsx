'use client'

/**
 * Grimsby Sales Coach — Team access manager (Dealer Principal only)
 *
 * Add a salesperson's email and switch them on or off. Switching someone off
 * locks them out on their next tap, on every device. Row-level security in
 * public.staff_access means only the Dealer Principal can change this list,
 * and nobody can switch the Dealer Principal off from here.
 */

import { useEffect, useState } from 'react'
import { createClient } from '@/lib/supabase/client'
import { AlertTriangle, CheckCircle2, UserPlus } from 'lucide-react'

type JobTitle = 'sales_executive' | 'sales_manager' | 'transaction_manager' | 'dealer_principal'

const JOB_TITLES: Array<{ value: JobTitle; label: string }> = [
  { value: 'sales_executive', label: 'Sales executive' },
  { value: 'sales_manager', label: 'Sales manager' },
  { value: 'transaction_manager', label: 'Transaction Manager' },
]

const JOB_LABEL: Record<JobTitle, string> = {
  sales_executive: 'Sales executive',
  sales_manager: 'Sales manager',
  transaction_manager: 'Transaction Manager',
  dealer_principal: 'Dealer Principal',
}

interface Row {
  email: string
  job_title: JobTitle
  label: string | null
  active: boolean
  is_admin: boolean
  updated_at: string
}

export default function TeamAccessManager({ myEmail }: { myEmail: string }) {
  const supabase = createClient()
  const [rows, setRows] = useState<Row[]>([])
  const [loading, setLoading] = useState(true)
  const [email, setEmail] = useState('')
  const [label, setLabel] = useState('')
  const [jobTitle, setJobTitle] = useState<JobTitle>('sales_executive')
  const [busy, setBusy] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [notice, setNotice] = useState<string | null>(null)

  async function load() {
    const { data, error: err } = await supabase
      .from('staff_access')
      .select('email, job_title, label, active, is_admin, updated_at')
      .order('is_admin', { ascending: false })
      .order('active', { ascending: false })
      .order('email')
    if (err) setError('Could not load the team list. Please refresh.')
    setRows((data as Row[]) ?? [])
    setLoading(false)
  }

  useEffect(() => {
    void load()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  async function addPerson(e: React.FormEvent) {
    e.preventDefault()
    setError(null)
    setNotice(null)
    const clean = email.trim().toLowerCase()
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(clean)) {
      setError('Please enter a full email address.')
      return
    }
    setBusy('add')
    const { error: err } = await supabase
      .from('staff_access')
      .upsert({ email: clean, label: label.trim() || null, job_title: jobTitle, active: true }, { onConflict: 'email' })
    setBusy(null)
    if (err) {
      setError('Could not add that person. Please try again.')
      return
    }
    setEmail('')
    setLabel('')
    setJobTitle('sales_executive')
    setNotice(`${clean} is switched on as ${JOB_LABEL[jobTitle]}. They can now sign in with that email.`)
    void load()
  }

  async function setActive(row: Row, active: boolean) {
    setError(null)
    setNotice(null)
    setBusy(row.email)
    const { error: err } = await supabase
      .from('staff_access')
      .update({ active })
      .eq('email', row.email)
    setBusy(null)
    if (err) {
      setError('Could not change access. Please try again.')
      return
    }
    setNotice(active ? `${row.email} is switched on.` : `${row.email} is switched off and locked out.`)
    void load()
  }

  async function setJob(row: Row, value: JobTitle) {
    setError(null)
    setNotice(null)
    setBusy(row.email)
    const { error: err } = await supabase
      .from('staff_access')
      .update({ job_title: value })
      .eq('email', row.email)
    setBusy(null)
    if (err) {
      setError('Could not change the job title. Please try again.')
      return
    }
    setNotice(`${row.email} is now ${JOB_LABEL[value]}.`)
    void load()
  }

  async function remove(row: Row) {
    if (!window.confirm(`Remove ${row.email} from the list completely?`)) return
    setBusy(row.email)
    const { error: err } = await supabase.from('staff_access').delete().eq('email', row.email)
    setBusy(null)
    if (err) {
      setError('Could not remove that person. Please try again.')
      return
    }
    setNotice(`${row.email} has been removed.`)
    void load()
  }

  const onCount = rows.filter((r) => r.active).length

  return (
    <div className="space-y-6">
      <form onSubmit={addPerson} className="bg-white rounded-2xl border border-gray-200 p-5 space-y-3">
        <h2 className="text-base font-bold text-brand-navy flex items-center gap-2">
          <UserPlus className="w-4 h-4" /> Add a salesperson
        </h2>
        <div>
          <label htmlFor="ta_email" className="block text-xs font-semibold text-gray-700 mb-1">
            Their email address
          </label>
          <input
            id="ta_email"
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="name@dmkeith.com"
            className="w-full rounded-xl border border-gray-300 px-4 py-3 text-sm"
          />
        </div>
        <div>
          <label htmlFor="ta_label" className="block text-xs font-semibold text-gray-700 mb-1">
            Name and brand <span className="text-gray-400 font-normal">(optional, only you see this)</span>
          </label>
          <input
            id="ta_label"
            type="text"
            maxLength={60}
            value={label}
            onChange={(e) => setLabel(e.target.value)}
            placeholder="e.g. Sam — Skoda sales executive"
            className="w-full rounded-xl border border-gray-300 px-4 py-3 text-sm"
          />
        </div>
        <div>
          <label htmlFor="ta_job" className="block text-xs font-semibold text-gray-700 mb-1">
            Job title
          </label>
          <select
            id="ta_job"
            value={jobTitle}
            onChange={(e) => setJobTitle(e.target.value as JobTitle)}
            className="w-full rounded-xl border border-gray-300 px-4 py-3 text-sm bg-white"
          >
            {JOB_TITLES.map((j) => (
              <option key={j.value} value={j.value}>
                {j.label}
              </option>
            ))}
          </select>
          <p className="text-[11px] text-gray-500 mt-1">
            Sales managers and Transaction Managers can see every salesperson&apos;s activity and measurements.
          </p>
        </div>
        <button
          type="submit"
          disabled={busy === 'add'}
          className="w-full bg-brand-navy text-white font-bold py-3 rounded-xl text-sm disabled:opacity-40"
        >
          {busy === 'add' ? 'Adding…' : 'Add and switch on'}
        </button>
      </form>

      {error && (
        <div className="flex items-start gap-2 bg-red-50 border border-red-200 rounded-xl px-4 py-3">
          <AlertTriangle className="w-4 h-4 text-red-600 flex-shrink-0 mt-0.5" />
          <p className="text-sm text-red-700">{error}</p>
        </div>
      )}
      {notice && (
        <div className="flex items-start gap-2 bg-blue-50 border border-blue-200 rounded-xl px-4 py-3">
          <CheckCircle2 className="w-4 h-4 text-blue-700 flex-shrink-0 mt-0.5" />
          <p className="text-sm text-blue-800">{notice}</p>
        </div>
      )}

      <div className="bg-white rounded-2xl border border-gray-200">
        <div className="px-5 py-4 border-b border-gray-100">
          <h2 className="text-base font-bold text-brand-navy">Who can sign in</h2>
          <p className="text-xs text-gray-500 mt-0.5">
            {loading ? 'Loading…' : `${onCount} switched on, ${rows.length - onCount} switched off`}
          </p>
        </div>
        <ul className="divide-y divide-gray-100">
          {rows.map((row) => {
            const isMe = row.email === myEmail.toLowerCase()
            return (
              <li key={row.email} className="px-5 py-4 flex items-center gap-3">
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-semibold text-gray-900 truncate">{row.email}</p>
                  <p className="text-xs text-gray-500 truncate">
                    {row.label ?? 'No name added'}
                    {' · '}
                    {JOB_LABEL[row.job_title] ?? 'Sales executive'}
                    {' · '}
                    <span className={row.active ? 'text-green-700 font-semibold' : 'text-gray-500 font-semibold'}>
                      {row.active ? 'On' : 'Off'}
                    </span>
                  </p>
                </div>
                {isMe || row.is_admin ? (
                  <span className="text-xs text-gray-400">Always on</span>
                ) : (
                  <div className="flex items-center gap-2 flex-wrap justify-end">
                    <select
                      aria-label={`Job title for ${row.email}`}
                      value={row.job_title}
                      disabled={busy === row.email}
                      onChange={(e) => setJob(row, e.target.value as JobTitle)}
                      className="rounded-xl border border-gray-300 px-2 py-2 text-xs bg-white disabled:opacity-40"
                    >
                      {JOB_TITLES.map((j) => (
                        <option key={j.value} value={j.value}>
                          {j.label}
                        </option>
                      ))}
                    </select>
                    <button
                      type="button"
                      disabled={busy === row.email}
                      onClick={() => setActive(row, !row.active)}
                      className={`min-w-[96px] py-2 px-3 rounded-xl text-xs font-bold border ${
                        row.active
                          ? 'border-gray-300 text-gray-800 bg-white'
                          : 'border-brand-navy text-white bg-brand-navy'
                      } disabled:opacity-40`}
                    >
                      {row.active ? 'Switch off' : 'Switch on'}
                    </button>
                    <button
                      type="button"
                      disabled={busy === row.email}
                      onClick={() => remove(row)}
                      className="text-xs text-gray-500 underline disabled:opacity-40"
                    >
                      Remove
                    </button>
                  </div>
                )}
              </li>
            )
          })}
          {!loading && rows.length === 0 && (
            <li className="px-5 py-4 text-sm text-gray-500">Nobody added yet.</li>
          )}
        </ul>
      </div>
    </div>
  )
}
