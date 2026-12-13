import type { ReactNode } from 'react'

export default function ViewShell({
  title,
  subtitle,
  eyebrow,
  headerRight,
  note,
  children,
}: {
  title: string
  subtitle?: string
  eyebrow?: string
  headerRight?: ReactNode
  note?: string
  children: ReactNode
}) {
  return (
    <div className="mx-auto max-w-[920px] px-5 py-7 sm:px-8">
      <div className="mb-6 flex flex-wrap items-end justify-between gap-4 border-b border-slate-200/70 pb-5">
        <div>
          {eyebrow && (
            <div className="mb-1.5 inline-flex items-center gap-1.5 rounded-full bg-indigo-50/90 px-2.5 py-0.5 text-[11px] font-semibold tracking-wide text-indigo-700 ring-1 ring-indigo-200/70">
              {eyebrow}
            </div>
          )}
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">{title}</h1>
          {subtitle && <p className="mt-1 text-sm text-slate-500">{subtitle}</p>}
        </div>
        {headerRight && <div className="shrink-0">{headerRight}</div>}
      </div>
      {children}
      {note && (
        <div className="mt-6 rounded-xl border border-dashed border-slate-300 bg-white/70 px-4 py-3 text-xs text-slate-500">
          {note}
        </div>
      )}
    </div>
  )
}
