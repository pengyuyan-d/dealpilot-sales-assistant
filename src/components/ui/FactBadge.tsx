import type { ReactNode } from 'react'
import { useAppState } from '../../context/AppStateContext'
import { getFactLevelLabel } from '../../engine/factLedger'
import type { FactLevel } from '../../types'

const LEVEL_COLOR: Record<FactLevel, string> = {
  green: 'text-emerald-700 bg-emerald-50/90 ring-emerald-200/90 hover:bg-emerald-100',
  yellow: 'text-amber-700 bg-amber-50/90 ring-amber-200/90 hover:bg-amber-100',
  red: 'text-rose-700 bg-rose-50/90 ring-rose-200/90 hover:bg-rose-100',
}

export default function FactBadge({ id }: { id: string }) {
  const { factCards, setActiveFactId } = useAppState()
  const fact = factCards.find((f) => f.id === id)
  const level: FactLevel = fact?.level ?? 'yellow'
  return (
    <button
      type="button"
      onClick={() => setActiveFactId(id)}
      title={fact ? `${fact.title} · ${getFactLevelLabel(fact.level)}（点击定位溯源）` : id}
      className={`mx-0.5 inline-flex items-center rounded-md px-1.5 py-0.5 align-baseline font-mono text-[10.5px] font-semibold leading-none ring-1 transition ${LEVEL_COLOR[level]}`}
    >
      {id}
    </button>
  )
}

// 匹配 [P01]、[P02a]、[S04b] 这类原子溯源角标
const BADGE_RE = /(\[(?:P|S)\d+[ab]?\])/g

/** 把含 [P01] 等角标的文本渲染成「正文 + 可点击 FactBadge」的节点流。 */
export function renderBadged(text: string): ReactNode {
  const parts = text.split(BADGE_RE)
  return parts.map((part, i) => {
    const m = part.match(/^\[((?:P|S)\d+[ab]?)\]$/)
    if (m) return <FactBadge key={i} id={m[1]} />
    return <span key={i}>{part}</span>
  })
}
