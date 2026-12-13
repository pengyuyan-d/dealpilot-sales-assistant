import { useEffect, useState } from 'react'
import { ChevronLeft, ChevronRight, ShieldCheck } from 'lucide-react'
import { useAppState } from '../../context/AppStateContext'
import { getFactLevelLabel } from '../../engine/factLedger'
import type { FactCard, FactLevel } from '../../types'

type Filter = 'all' | FactLevel

const LEVEL_STYLE: Record<FactLevel, { accent: string; dot: string; badge: string }> = {
  green: {
    accent: 'border-l-emerald-500',
    dot: 'bg-emerald-500',
    badge: 'bg-emerald-50 text-emerald-700 ring-emerald-200/80',
  },
  yellow: {
    accent: 'border-l-amber-500',
    dot: 'bg-amber-500',
    badge: 'bg-amber-50 text-amber-700 ring-amber-200/80',
  },
  red: {
    accent: 'border-l-rose-500',
    dot: 'bg-rose-500',
    badge: 'bg-rose-50 text-rose-700 ring-rose-200/80',
  },
}

function FactCardRow({ card, highlighted }: { card: FactCard; highlighted: boolean }) {
  const s = LEVEL_STYLE[card.level]
  return (
    <div
      id={`fact-${card.id}`}
      className={`rounded-xl border border-l-[3px] bg-white p-3.5 transition-all duration-200 ${s.accent} ${
        highlighted
          ? 'border-indigo-400 bg-indigo-50/40 shadow-md ring-2 ring-indigo-300/60'
          : 'border-slate-200/80 shadow-[0_1px_2px_rgba(15,23,42,0.03)] hover:border-slate-300/90'
      }`}
    >
      <div className="flex items-center justify-between gap-2">
        <div className="flex min-w-0 items-center gap-2">
          <span className={`h-1.5 w-1.5 shrink-0 rounded-full ${s.dot}`} />
          <span className="font-mono text-xs font-bold text-slate-900">{card.id}</span>
          <span className="truncate text-[11px] text-slate-400">源 {card.sourceId}</span>
        </div>
        <span className={`shrink-0 rounded-full px-2 py-0.5 text-[10px] font-medium ring-1 ${s.badge}`}>
          {getFactLevelLabel(card.level)}
        </span>
      </div>
      <p className="mt-2 text-[13px] font-semibold tracking-tight text-slate-800">{card.title}</p>
      <p className="mt-1 text-xs leading-relaxed text-slate-600">{card.fact}</p>
      <div className="mt-2 rounded-md bg-slate-50 px-2.5 py-1.5 text-[11px] leading-relaxed text-slate-500">
        <span className="font-semibold text-slate-700">执行策略：</span>
        {card.policy}
      </div>
    </div>
  )
}

export default function Sidebar() {
  const { factCards, activeFactId, setActiveFactId } = useAppState()
  const [open, setOpen] = useState(true)
  const [filter, setFilter] = useState<Filter>('all')
  const [highlight, setHighlight] = useState<string | null>(null)

  useEffect(() => {
    if (!activeFactId) return
    setOpen(true)
    setFilter('all')
    setHighlight(activeFactId)
    const scrollTimer = setTimeout(() => {
      document.getElementById(`fact-${activeFactId}`)?.scrollIntoView({ behavior: 'smooth', block: 'center' })
    }, 120)
    const clearTimer = setTimeout(() => {
      setHighlight(null)
      setActiveFactId(null)
    }, 1800)
    return () => {
      clearTimeout(scrollTimer)
      clearTimeout(clearTimer)
    }
  }, [activeFactId, setActiveFactId])

  if (!open) {
    return (
      <aside className="flex w-11 shrink-0 flex-col items-center border-r border-slate-200/80 bg-white/80 pt-4">
        <button
          onClick={() => setOpen(true)}
          title="展开事实台账"
          className="flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200/80 bg-white text-slate-500 shadow-sm transition hover:border-indigo-300 hover:text-indigo-600"
        >
          <ChevronRight className="h-4 w-4" />
        </button>
        <span className="mt-4 [writing-mode:vertical-rl] text-[11px] font-medium tracking-widest text-slate-400">
          事实台账
        </span>
      </aside>
    )
  }

  const counts = {
    all: factCards.length,
    green: factCards.filter((f) => f.level === 'green').length,
    yellow: factCards.filter((f) => f.level === 'yellow').length,
    red: factCards.filter((f) => f.level === 'red').length,
  }
  const filtered = filter === 'all' ? factCards : factCards.filter((f) => f.level === filter)
  const filters: { id: Filter; label: string }[] = [
    { id: 'all', label: '全部' },
    { id: 'green', label: '可承诺' },
    { id: 'yellow', label: '需核实' },
    { id: 'red', label: '严禁承诺' },
  ]

  return (
    <aside className="flex w-[320px] shrink-0 flex-col border-r border-slate-200/80 bg-slate-50/70">
      <div className="flex items-center justify-between border-b border-slate-200/80 bg-white px-4 py-3.5">
        <div className="flex items-center gap-2.5">
          <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-indigo-50 text-indigo-600 ring-1 ring-indigo-100">
            <ShieldCheck className="h-4 w-4" />
          </span>
          <div>
            <div className="text-sm font-semibold tracking-tight text-slate-900">产品能力与红线</div>
            <div className="text-[11px] text-slate-400">Fact Ledger · 点击正文角标可溯源</div>
          </div>
        </div>
        <button
          onClick={() => setOpen(false)}
          title="收起"
          className="rounded-lg p-1.5 text-slate-400 transition hover:bg-slate-100 hover:text-slate-700"
        >
          <ChevronLeft className="h-4 w-4" />
        </button>
      </div>

      <div className="px-3.5 py-3">
        <div className="grid grid-cols-4 gap-1 rounded-xl bg-slate-200/60 p-1">
          {filters.map((f) => (
            <button
              key={f.id}
              onClick={() => setFilter(f.id)}
              className={`rounded-lg py-1 text-[11px] font-medium transition ${
                filter === f.id
                  ? 'bg-white text-slate-900 shadow-sm'
                  : 'text-slate-500 hover:text-slate-800'
              }`}
            >
              {f.label} <span className="tabular-nums opacity-70">{counts[f.id]}</span>
            </button>
          ))}
        </div>
      </div>

      <div className="flex-1 space-y-2.5 overflow-y-auto px-3.5 pb-5">
        {filtered.map((f) => (
          <FactCardRow key={f.id} card={f} highlighted={highlight === f.id} />
        ))}
        {filtered.length === 0 && (
          <p className="px-1 py-8 text-center text-xs text-slate-400">无匹配事实卡片</p>
        )}
      </div>
    </aside>
  )
}
