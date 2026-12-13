import { ChevronDown, Database, Download, Settings, Users } from 'lucide-react'
import { useAppState } from '../../context/AppStateContext'
import type { ViewId } from '../../types'

const CUSTOMER_GROUPS: {
  groupLabel: string
  tabs: { id: ViewId; label: string }[]
}[] = [
  {
    groupLabel: '单店',
    tabs: [
      { id: 'single', label: '单店拜访卡' },
      { id: 'training', label: '新人陪练室' },
    ],
  },
  {
    groupLabel: '连锁',
    tabs: [
      { id: 'ops', label: '连锁运营卡' },
      { id: 'it', label: '连锁 IT 卡' },
    ],
  },
]

export default function TopNav({
  onOpenCustomers,
  onOpenData,
  onOpenSettings,
  onOpenExport,
}: {
  onOpenCustomers: () => void
  onOpenData: () => void
  onOpenSettings: () => void
  onOpenExport: () => void
}) {
  const { activeView, setActiveView, mode, customers, activeCustomerId } = useAppState()
  const activeCustomer = customers.find((c) => c.id === activeCustomerId) ?? customers[0]

  return (
    <header className="sticky top-0 z-20 flex min-h-[60px] shrink-0 flex-wrap items-center justify-between gap-x-3 gap-y-2 border-b border-slate-200/80 bg-white/90 px-4 py-2 backdrop-blur-md">
      {/* 品牌 + 客户档案切换 + 模式徽章 */}
      <div className="flex shrink-0 items-center gap-2">
        <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-gradient-to-br from-indigo-600 to-slate-900 text-sm font-bold text-white shadow-sm shadow-indigo-500/20">
          销
        </span>
        <div className="flex items-baseline gap-1">
          <span className="whitespace-nowrap text-[15px] font-semibold tracking-tight text-slate-900">
            销策通
          </span>
          <span className="hidden whitespace-nowrap text-xs font-medium text-slate-400 2xl:inline">
            DealPilot
          </span>
        </div>

        {/* CRM 客户档案快速切换器 */}
        <button
          type="button"
          onClick={onOpenCustomers}
          title="切换客户档案或新建拜访客户"
          className="ml-1 inline-flex max-w-[200px] items-center gap-1.5 rounded-lg border border-slate-200/90 bg-slate-50/90 px-2.5 py-1 text-xs font-medium text-slate-700 transition hover:border-indigo-300 hover:bg-indigo-50/40"
        >
          <Users className="h-3.5 w-3.5 shrink-0 text-indigo-600" />
          <span className="font-mono text-[10px] font-bold text-indigo-700">{activeCustomer?.code}</span>
          <span className="truncate">{activeCustomer?.name.split('（')[0]}</span>
          <ChevronDown className="h-3 w-3 shrink-0 text-slate-400" />
        </button>

        <span
          className={`hidden shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full px-2.5 py-0.5 text-[11px] font-medium ring-1 md:inline-flex ${
            mode === 'offline'
              ? 'bg-emerald-50/80 text-emerald-700 ring-emerald-200/80'
              : 'bg-indigo-50/80 text-indigo-700 ring-indigo-200/80'
          }`}
        >
          <span
            className={`h-1.5 w-1.5 rounded-full ${
              mode === 'offline' ? 'bg-emerald-500' : 'bg-indigo-500'
            }`}
          />
          {mode === 'offline' ? '离线规则模式' : '自定义 API 模式'}
        </span>
      </div>

      {/* 客户分组切换 Tab（Apple / Linear 风格胶囊容器） */}
      <nav className="order-3 flex w-full flex-wrap items-center justify-start gap-2 border-t border-slate-100 pt-2 xl:order-2 xl:w-auto xl:flex-1 xl:justify-center xl:border-t-0 xl:pt-0">
        <div className="flex flex-wrap items-center gap-1.5 rounded-xl bg-slate-100/90 p-1 ring-1 ring-slate-200/60">
          {CUSTOMER_GROUPS.map((g, gi) => (
            <div
              key={g.groupLabel}
              className={`flex items-center gap-1 ${gi > 0 ? 'border-l border-slate-200/90 pl-1.5' : ''}`}
            >
              <span className="hidden whitespace-nowrap px-1.5 text-[10px] font-semibold tracking-wide text-slate-400 sm:inline-block">
                {g.groupLabel}
              </span>
              {g.tabs.map((t) => {
                const isActive = activeView === t.id
                return (
                  <button
                    key={t.id}
                    onClick={() => setActiveView(t.id)}
                    className={`whitespace-nowrap rounded-lg px-3 py-1 text-xs font-medium transition-all sm:text-[13px] ${
                      isActive
                        ? 'bg-white text-slate-900 shadow-sm ring-1 ring-slate-200/80'
                        : 'text-slate-500 hover:text-slate-900'
                    }`}
                  >
                    {t.label}
                  </button>
                )
              })}
            </div>
          ))}
        </div>
      </nav>

      {/* 右侧操作 */}
      <div className="order-2 flex shrink-0 items-center gap-1.5 sm:gap-2 xl:order-3">
        <button
          onClick={onOpenData}
          className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-lg border border-slate-200/90 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 shadow-[0_1px_2px_rgba(15,23,42,0.04)] transition hover:border-slate-300 hover:bg-slate-50 sm:px-3 sm:text-[13px]"
        >
          <Database className="h-3.5 w-3.5 text-slate-400" />
          案例数据
        </button>
        <button
          onClick={onOpenSettings}
          className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-lg border border-slate-200/90 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 shadow-[0_1px_2px_rgba(15,23,42,0.04)] transition hover:border-slate-300 hover:bg-slate-50 sm:px-3 sm:text-[13px]"
        >
          <Settings className="h-3.5 w-3.5 text-slate-400" />
          模型设置
        </button>
        <button
          onClick={onOpenExport}
          className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-lg bg-slate-900 px-3 py-1.5 text-xs font-medium text-white shadow-sm transition hover:bg-indigo-600 sm:px-3.5 sm:text-[13px]"
        >
          <Download className="h-3.5 w-3.5" />
          导出验收包
        </button>
      </div>
    </header>
  )
}
