import { useState } from 'react'
import { MessageSquareText, RefreshCw, RotateCcw } from 'lucide-react'
import { useAppState } from '../../context/AppStateContext'

export default function ChainInput({ note }: { note: string }) {
  const { chainVisitText, setChainVisitText, resetChainText } = useAppState()
  const [justRegenerated, setJustRegenerated] = useState(false)

  const regenerate = () => {
    setJustRegenerated(true)
    setTimeout(() => setJustRegenerated(false), 1200)
  }

  return (
    <div className="rounded-xl border border-slate-200/80 bg-white p-5 shadow-[0_1px_3px_rgba(15,23,42,0.04)]">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <span className="flex h-6 w-6 items-center justify-center rounded-md bg-indigo-50 text-indigo-600">
            <MessageSquareText className="h-3.5 w-3.5" />
          </span>
          <span className="text-sm font-semibold text-slate-800">连锁客户会前原话（S02）</span>
        </div>
        <span className="text-xs text-slate-400">{note}</span>
      </div>
      <textarea
        value={chainVisitText}
        onChange={(e) => setChainVisitText(e.target.value)}
        rows={3}
        className="mt-3 w-full resize-y rounded-lg border border-slate-200 bg-slate-50/50 px-3.5 py-2.5 text-sm leading-relaxed text-slate-800 outline-none transition focus:border-indigo-500 focus:bg-white focus:ring-2 focus:ring-indigo-500/15"
      />
      <div className="mt-3 flex flex-wrap items-center gap-2">
        <button
          onClick={regenerate}
          className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 px-3.5 py-1.5 text-xs font-medium text-white shadow-sm transition hover:bg-indigo-700 sm:text-sm"
        >
          <RefreshCw className="h-3.5 w-3.5" />
          {justRegenerated ? '已同步重算' : '重新生成'}
        </button>
        <button
          onClick={resetChainText}
          className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-600 transition hover:bg-slate-50 hover:text-slate-900 sm:text-sm"
        >
          <RotateCcw className="h-3.5 w-3.5" />
          重置默认
        </button>
      </div>
    </div>
  )
}
