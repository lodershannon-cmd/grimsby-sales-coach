import Link from 'next/link'
import type { LucideIcon } from 'lucide-react'

/**
 * Grimsby Sales Coach — Quick Action Card
 *
 * One of the 10 cards on /home. Designed for one-tap use on a dealership
 * floor: large target, clear label, calm colour.
 *
 * Forbidden language rule: never use "AI", "chatbot" etc. in the UI strings.
 */

export type QuickActionCardProps = {
  href: string
  icon: LucideIcon
  title: string
  subtitle: string
  badge?: 'new' | 'manager'
}

export default function QuickActionCard({
  href,
  icon: Icon,
  title,
  subtitle,
  badge,
}: QuickActionCardProps) {
  return (
    <Link
      href={href}
      className="block bg-white rounded-2xl border border-gray-100 shadow-sm p-4 hover:shadow-md hover:border-brand-navy/20 transition-all active:scale-[0.98] min-h-[120px]"
    >
      <div className="flex items-start justify-between mb-2">
        <div className="w-10 h-10 rounded-xl bg-brand-navy/10 flex items-center justify-center text-brand-navy">
          <Icon className="w-5 h-5" strokeWidth={2} />
        </div>
        {badge === 'new' && (
          <span className="text-[10px] font-bold uppercase tracking-wide bg-brand-gold/10 text-brand-gold border border-brand-gold/30 rounded-full px-2 py-0.5">
            New
          </span>
        )}
        {badge === 'manager' && (
          <span className="text-[10px] font-bold uppercase tracking-wide bg-red-50 text-red-700 border border-red-200 rounded-full px-2 py-0.5">
            Manager
          </span>
        )}
      </div>
      <h3 className="font-semibold text-sm text-gray-900 leading-snug mb-1">
        {title}
      </h3>
      <p className="text-xs text-gray-500 leading-relaxed">{subtitle}</p>
    </Link>
  )
}
