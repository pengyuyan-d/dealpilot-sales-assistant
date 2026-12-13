import { useMemo, useRef, useState, type ReactNode } from 'react'
import {
  BarChart3,
  Calendar,
  CheckSquare,
  Download,
  Mail,
  Store,
  TrendingUp,
  Upload,
} from 'lucide-react'
import { useAppState } from '../../context/AppStateContext'
import { buildChainResult } from '../../engine/chainEngine'
import {
  calcPilotRepurchase,
  generateCsvTemplateContent,
} from '../../engine/csvOrderEngine'
import { renderBadged } from '../ui/FactBadge'
import FollowUpModal from '../modals/FollowUpModal'
import ViewShell from './ViewShell'
import ChainInput from './ChainInput'

const SIGN_ITEMS = ['有效订单判定', '退款剔除', '去重规则']

function SummaryCol({ icon, label, children }: { icon: ReactNode; label: string; children: ReactNode }) {
  return (
    <div className="rounded-xl border border-slate-200/70 bg-slate-50/70 p-4">
      <div className="flex items-center gap-1.5 text-[11px] font-medium text-slate-500">
        <span className="text-indigo-500">{icon}</span>
        {label}
      </div>
      <div className="mt-1.5 text-[15px] font-semibold tracking-tight text-slate-900">{children}</div>
    </div>
  )
}

function StatTile({
  label,
  value,
  sub,
  highlight = false,
  percent,
}: {
  label: string
  value: ReactNode
  sub?: string
  highlight?: boolean
  percent?: number
}) {
  return (
    <div
      className={`rounded-xl p-4 text-center transition ${
        highlight
          ? 'bg-gradient-to-br from-slate-900 to-indigo-950 text-white shadow-md shadow-indigo-950/15'
          : 'border border-slate-200/80 bg-slate-50/70 text-slate-900'
      }`}
    >
      <div className={`text-[11px] font-medium ${highlight ? 'text-indigo-200' : 'text-slate-500'}`}>{label}</div>
      <div className="mt-1.5 text-2xl font-bold tracking-tight tabular-nums">{value}</div>
      {sub && <div className={`mt-1 text-[11px] ${highlight ? 'text-indigo-200/80' : 'text-slate-400'}`}>{sub}</div>}
      {typeof percent === 'number' && (
        <div className="mx-auto mt-2.5 h-1.5 w-4/5 overflow-hidden rounded-full bg-white/15">
          <div
            className="h-full rounded-full bg-indigo-400 transition-all duration-300"
            style={{ width: `${Math.min(100, Math.max(4, percent))}%` }}
          />
        </div>
      )}
    </div>
  )
}

function Toggle({ label, checked, onChange }: { label: ReactNode; checked: boolean; onChange: (v: boolean) => void }) {
  return (
    <div
      role="switch"
      aria-checked={checked}
      tabIndex={0}
      onClick={() => onChange(!checked)}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault()
          onChange(!checked)
        }
      }}
      className={`flex cursor-pointer select-none items-center gap-2.5 rounded-lg border px-3 py-2 transition ${
        checked
          ? 'border-indigo-200 bg-indigo-50/60'
          : 'border-slate-200/90 bg-slate-50/60 hover:border-slate-300'
      }`}
    >
      <span className={`relative h-5 w-9 shrink-0 rounded-full transition ${checked ? 'bg-indigo-600' : 'bg-slate-300'}`}>
        <span
          className={`absolute top-0.5 h-4 w-4 rounded-full bg-white shadow transition-all ${
            checked ? 'left-[18px]' : 'left-0.5'
          }`}
        />
      </span>
      <span className="text-xs font-medium text-slate-700" onClick={(e) => e.stopPropagation()}>
        {label}
      </span>
    </div>
  )
}

export default function ChainOpsView() {
  const {
    chainVisitText,
    signedMetrics,
    setSignedMetrics,
    datasetKind,
    pilotOrders,
    csvReport,
    switchDataset,
    uploadCsvFile,
  } = useAppState()

  const [excludeRefunds, setExcludeRefunds] = useState(false)
  const [mergeCrossPos, setMergeCrossPos] = useState(false)
  const [showAllRows, setShowAllRows] = useState(false)
  const [followUpOpen, setFollowUpOpen] = useState(false)
  const fileInputRef = useRef<HTMLInputElement>(null)

  const { opsCard } = useMemo(() => buildChainResult(chainVisitText), [chainVisitText])
  const summary = useMemo(
    () => calcPilotRepurchase(pilotOrders, excludeRefunds, mergeCrossPos),
    [pilotOrders, excludeRefunds, mergeCrossPos],
  )
  const ratePct = summary.rate * 100
  const rateText = `${ratePct.toFixed(1)}%`

  const toggleSign = (item: string) =>
    setSignedMetrics(
      signedMetrics.includes(item) ? signedMetrics.filter((x) => x !== item) : [...signedMetrics, item],
    )

  const handleDownloadTemplate = () => {
    const csv = generateCsvTemplateContent()
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = 'DealPilot_试点月订单模板_24笔.csv'
    a.click()
    URL.revokeObjectURL(url)
  }

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return
    const reader = new FileReader()
    reader.onload = () => {
      uploadCsvFile(String(reader.result ?? ''), file.name)
    }
    reader.readAsText(file, 'utf-8')
    e.target.value = ''
  }

  const displayedOrders = showAllRows ? pilotOrders : pilotOrders.slice(0, 8)

  const interpretation =
    datasetKind === 'sandbox5'
      ? [
          excludeRefunds ? '已剔除退款订单（订单 #4 不计入有效）' : '未剔除退款订单（订单 #4 被误计入有效）',
          mergeCrossPos ? '已打通跨 POS 映射（M101/P209 识别为同一顾客）' : '未打通跨 POS 映射（M101/P209 被当成两个会员）',
        ].join('；') + '。'
      : `基于「${csvReport.sourceLabel}」共 ${summary.totalValidOrders} 笔有效订单（实付 GMV ¥${summary.totalGmv.toFixed(1)}）：${
          excludeRefunds ? `已剔除 ${csvReport.refundRows} 笔退款单` : `包含 ${csvReport.refundRows} 笔未剔除退款单`
        }，${
          mergeCrossPos ? '已按脱敏手机号合并跨 POS 会员' : '未打通跨 POS 会员映射，跨店同客被拆分计数'
        }。`

  const expandHeader =
    opsCard.remainingStores > 0
      ? `扩店标准（试点后向其余 ${opsCard.remainingStores} 家店推开）`
      : '扩店标准（试点全量复盘与推广条件）'

  return (
    <ViewShell
      eyebrow="S02 连锁总部 · 运营视角"
      title="连锁运营卡"
      subtitle="界定试点范围、周期、权威复购指标口径与扩店依据，支持真实 CSV 导入测算分门店复购"
      headerRight={
        <div className="flex flex-wrap items-center gap-2">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-slate-100 px-3 py-1 text-xs font-semibold tabular-nums text-slate-700 ring-1 ring-slate-200/80">
            <CheckSquare className="h-3.5 w-3.5 text-indigo-600" />
            口径已签 {signedMetrics.length}/{SIGN_ITEMS.length}
          </span>
          <button
            type="button"
            onClick={() => setFollowUpOpen(true)}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 shadow-sm transition hover:border-indigo-300 hover:text-indigo-700"
          >
            <Mail className="h-3.5 w-3.5" />
            生成会后跟进邮件
          </button>
        </div>
      }
    >
      <div className="space-y-5">
        <ChainInput note="修改门店数、试点店数或匹配条件后，将实时同步更新连锁运营卡与 IT 卡" />

        {/* 试点蓝图与扩店依据 */}
        <div className="rounded-xl border border-slate-200/80 bg-white p-5 shadow-[0_1px_3px_rgba(15,23,42,0.04)]">
          <div className="text-sm font-semibold text-slate-900">试点方案与扩店标准</div>
          <div className="mt-3.5 grid grid-cols-1 gap-3 sm:grid-cols-3">
            <SummaryCol icon={<Store className="h-3.5 w-3.5" />} label="试点范围">
              {opsCard.summary.pilotScope}
            </SummaryCol>
            <SummaryCol icon={<Calendar className="h-3.5 w-3.5" />} label="试点周期">
              {opsCard.summary.pilotPeriod}
            </SummaryCol>
            <SummaryCol icon={<BarChart3 className="h-3.5 w-3.5" />} label="核心指标">
              {renderBadged(`${opsCard.summary.metric} [S04a]`)}
            </SummaryCol>
          </div>

          {/* 权威分式口径卡片 */}
          <div className="mt-4 rounded-xl border border-emerald-200/80 bg-emerald-50/40 p-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="text-xs font-semibold text-emerald-900">{renderBadged('复购口径 [S04a]（权威公式）')}</div>
              <span className="rounded-full bg-white px-2.5 py-0.5 text-[11px] font-medium text-emerald-700 ring-1 ring-emerald-200/80">
                {opsCard.formula.scope}
              </span>
            </div>
            <div className="mt-3 rounded-lg bg-white/90 px-4 py-3 ring-1 ring-emerald-100">
              <div className="text-xs text-slate-700">
                <span className="mr-2 inline-block rounded bg-emerald-100/80 px-1.5 py-0.5 text-[10px] font-semibold text-emerald-800">
                  分子 · 复购人数
                </span>
                {opsCard.formula.numerator}
              </div>
              <div className="my-2 border-t border-dashed border-emerald-200" />
              <div className="text-xs text-slate-700">
                <span className="mr-2 inline-block rounded bg-slate-100 px-1.5 py-0.5 text-[10px] font-semibold text-slate-700">
                  分母 · 活跃会员
                </span>
                {opsCard.formula.denominator}
              </div>
            </div>
          </div>

          <div className="mt-4">
            <div className="text-xs font-semibold text-slate-800">{expandHeader}</div>
            <ul className="mt-2 space-y-1.5">
              {opsCard.expansionCriteria.map((c, idx) => (
                <li key={c} className="flex items-start gap-2 text-xs leading-relaxed text-slate-600">
                  <span className="mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded-full bg-indigo-50 font-mono text-[10px] font-semibold text-indigo-600">
                    {idx + 1}
                  </span>
                  {c}
                </li>
              ))}
            </ul>
          </div>
        </div>

        {/* 真实 CSV 数据测算 & 复购口径沙盘 */}
        <div className="rounded-xl border border-slate-200/80 bg-white p-5 shadow-[0_1px_3px_rgba(15,23,42,0.04)]">
          <div className="flex flex-wrap items-center justify-between gap-2.5 border-b border-slate-100 pb-3.5">
            <div className="flex items-center gap-2">
              <span className="flex h-6 w-6 items-center justify-center rounded-md bg-indigo-50 text-indigo-600">
                <TrendingUp className="h-3.5 w-3.5" />
              </span>
              <div>
                <div className="text-sm font-semibold text-slate-900">试点订单复购实算与口径对账沙盒</div>
                <div className="text-[11px] text-slate-400">当前数据：{csvReport.sourceLabel}（共 {pilotOrders.length} 笔）</div>
              </div>
            </div>

            {/* 数据源切换 + 真实 CSV 导入 */}
            <div className="flex flex-wrap items-center gap-1.5">
              <div className="inline-flex rounded-lg bg-slate-100 p-0.5">
                <button
                  type="button"
                  onClick={() => {
                    switchDataset('sandbox5')
                    setShowAllRows(false)
                  }}
                  className={`rounded-md px-2.5 py-1 text-[11px] font-semibold transition ${
                    datasetKind === 'sandbox5' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-500 hover:text-slate-800'
                  }`}
                >
                  5 笔教学样例
                </button>
                <button
                  type="button"
                  onClick={() => {
                    switchDataset('pilot24')
                    setShowAllRows(false)
                  }}
                  className={`rounded-md px-2.5 py-1 text-[11px] font-semibold transition ${
                    datasetKind === 'pilot24' ? 'bg-white text-indigo-700 shadow-sm' : 'text-slate-500 hover:text-slate-800'
                  }`}
                >
                  24 笔模拟试点月
                </button>
              </div>
              <input
                ref={fileInputRef}
                type="file"
                accept=".csv,text/csv"
                onChange={handleFileChange}
                className="hidden"
              />
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-[11px] font-medium text-slate-700 transition hover:border-indigo-300 hover:text-indigo-700"
              >
                <Upload className="h-3 w-3" />
                导入 CSV
              </button>
              <button
                type="button"
                onClick={handleDownloadTemplate}
                className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-[11px] font-medium text-slate-600 transition hover:bg-slate-50"
              >
                <Download className="h-3 w-3" />
                模板
              </button>
            </div>
          </div>

          <div className="mt-3.5 flex flex-wrap gap-3">
            <Toggle label={renderBadged('剔除退款订单 [S04b]')} checked={excludeRefunds} onChange={setExcludeRefunds} />
            <Toggle label={renderBadged('打通跨 POS 会员映射 [P03b]')} checked={mergeCrossPos} onChange={setMergeCrossPos} />
          </div>

          {/* 3 格核心汇总指标 */}
          <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-3">
            <StatTile
              label="分母（≥1 笔有效订单去重会员）"
              value={summary.denominator}
              sub={`有效订单 ${summary.totalValidOrders} 笔`}
            />
            <StatTile
              label="分子（≥2 笔有效订单复购人数）"
              value={summary.numerator}
              sub={`实付 GMV ¥${summary.totalGmv.toFixed(1)}`}
            />
            <StatTile label="当前口径复购率" value={rateText} highlight percent={ratePct} />
          </div>

          {/* 分门店复购对比（直观可视化） */}
          {summary.byStore.length > 0 && (
            <div className="mt-4 rounded-xl border border-slate-200/80 bg-slate-50/50 p-4">
              <div className="flex items-center justify-between text-xs font-semibold text-slate-700">
                <span>试点门店复购表现明细（按单店实时聚合）</span>
                <span className="text-[11px] font-normal text-slate-400">共 {summary.byStore.length} 家门店</span>
              </div>
              <div className="mt-3 space-y-2.5">
                {summary.byStore.map((st) => {
                  const pct = st.rate * 100
                  return (
                    <div key={st.storeCode} className="rounded-lg bg-white px-3.5 py-2.5 ring-1 ring-slate-200/70">
                      <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                        <div className="flex items-center gap-2">
                          <span className="font-semibold text-slate-800">{st.storeName}</span>
                          <span className="rounded bg-slate-100 px-1.5 py-0.5 font-mono text-[10px] text-slate-500">
                            {st.posSet.join('/')}
                          </span>
                        </div>
                        <div className="flex items-center gap-3 text-[11px] tabular-nums text-slate-500">
                          <span>有效单 {st.validOrderCount}</span>
                          <span>实付 ¥{st.gmv.toFixed(0)}</span>
                          <span>复购 {st.numerator}/{st.denominator} 人</span>
                          <span className="font-mono font-bold text-indigo-700">{pct.toFixed(1)}%</span>
                        </div>
                      </div>
                      <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-slate-100">
                        <div
                          className="h-full rounded-full bg-indigo-500 transition-all duration-300"
                          style={{ width: `${Math.min(100, Math.max(3, pct))}%` }}
                        />
                      </div>
                    </div>
                  )
                })}
              </div>
            </div>
          )}

          {/* 订单明细预览表 */}
          <div className="mt-4 overflow-x-auto rounded-lg border border-slate-200/80">
            <table className="w-full min-w-[580px] text-xs">
              <thead>
                <tr className="border-b border-slate-200/80 bg-slate-50/90 text-left text-slate-500">
                  <th className="px-3 py-2 font-semibold">订单</th>
                  <th className="px-3 py-2 font-semibold">门店</th>
                  <th className="px-3 py-2 font-semibold">POS</th>
                  <th className="px-3 py-2 font-semibold">会员编号</th>
                  <th className="px-3 py-2 font-semibold">映射标识</th>
                  <th className="px-3 py-2 font-semibold">订单时间</th>
                  <th className="px-3 py-2 font-semibold">实付</th>
                  <th className="px-3 py-2 font-semibold">状态</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {displayedOrders.map((o) => (
                  <tr
                    key={o.id}
                    className={`transition ${
                      o.refunded && excludeRefunds ? 'bg-slate-50/60 text-slate-400' : 'text-slate-700 hover:bg-slate-50/50'
                    }`}
                  >
                    <td className="px-3 py-2 font-mono tabular-nums">#{o.id}</td>
                    <td className="px-3 py-2">{o.storeName}</td>
                    <td className="px-3 py-2">
                      <span className="rounded bg-slate-100 px-1.5 py-0.5 font-mono text-[11px] text-slate-600">{o.pos}</span>
                    </td>
                    <td className="px-3 py-2 font-mono">{o.memberId}</td>
                    <td className="px-3 py-2 font-mono text-[11px] text-slate-500">{o.phoneMask || '—'}</td>
                    <td className="px-3 py-2 font-mono text-[11px] tabular-nums text-slate-500">{o.orderTime}</td>
                    <td className="px-3 py-2 tabular-nums">¥{Number.isFinite(o.amount) ? o.amount.toFixed(1) : '异常'}</td>
                    <td className="px-3 py-2">
                      {o.refunded ? (
                        <span
                          className={`inline-flex rounded-full px-2 py-0.5 text-[11px] font-medium ${
                            excludeRefunds
                              ? 'bg-slate-100 text-slate-400 line-through'
                              : 'bg-rose-50 text-rose-600 ring-1 ring-rose-200/80'
                          }`}
                        >
                          已退款
                        </span>
                      ) : (
                        <span className="inline-flex rounded-full bg-emerald-50 px-2 py-0.5 text-[11px] font-medium text-emerald-700 ring-1 ring-emerald-200/80">
                          有效
                        </span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {pilotOrders.length > 8 && (
            <div className="mt-2 text-center">
              <button
                type="button"
                onClick={() => setShowAllRows((v) => !v)}
                className="text-xs font-medium text-indigo-600 hover:text-indigo-800"
              >
                {showAllRows ? '收起订单明细' : `展开查看全部 ${pilotOrders.length} 笔订单`}
              </button>
            </div>
          )}

          <div className="mt-3 rounded-lg bg-slate-50 px-3.5 py-2.5 text-xs leading-relaxed text-slate-600">
            <span className="font-semibold text-slate-800">口径解读：</span>
            {interpretation}
          </div>
        </div>

        {/* 底部双栏 */}
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div className="rounded-xl border border-amber-200/80 border-l-[3px] border-l-amber-500 bg-white p-4 shadow-[0_1px_3px_rgba(15,23,42,0.04)]">
            <div className="flex items-center gap-2">
              {renderBadged('[S04b]')}
              <span className="text-sm font-semibold text-amber-900">开会前要先对准的 3 条口径</span>
              <span className="ml-auto font-mono text-[11px] font-semibold text-amber-700">
                {signedMetrics.length}/{SIGN_ITEMS.length}
              </span>
            </div>
            <p className="mt-1.5 text-xs text-slate-500">以下口径须在售前会与客户逐条确认，避免复购率对不上。</p>
            <div className="mt-3 space-y-2">
              {SIGN_ITEMS.map((item) => {
                const checked = signedMetrics.includes(item)
                return (
                  <label
                    key={item}
                    className={`flex cursor-pointer items-center gap-2.5 rounded-lg border px-3 py-2 text-xs font-medium transition ${
                      checked
                        ? 'border-emerald-200 bg-emerald-50/50 text-emerald-900'
                        : 'border-slate-200/80 bg-slate-50/50 text-slate-700 hover:bg-slate-50'
                    }`}
                  >
                    <input
                      type="checkbox"
                      checked={checked}
                      onChange={() => toggleSign(item)}
                      className="h-3.5 w-3.5 rounded border-slate-300 text-indigo-600"
                    />
                    {item}
                  </label>
                )
              })}
            </div>
          </div>

          <div className="rounded-xl border border-rose-200/80 border-l-[3px] border-l-rose-500 bg-white p-4 shadow-[0_1px_3px_rgba(15,23,42,0.04)]">
            <div className="flex items-center gap-2">
              {renderBadged('[P04]')}
              <span className="text-sm font-semibold text-rose-900">不能口头答应 · 记下来回去查</span>
            </div>
            <p className="mt-1.5 text-xs text-slate-500">商务待查项：下面这些回去查清楚再谈，别当场拍胸脯。</p>
            <ul className="mt-3 space-y-1.5 text-xs text-slate-600">
              <li className="flex items-center gap-2">
                <span className="h-1.5 w-1.5 rounded-full bg-rose-400" />
                客户专属报价
              </li>
              <li className="flex items-center gap-2">
                <span className="h-1.5 w-1.5 rounded-full bg-rose-400" />
                上线工期
              </li>
            </ul>
            {opsCard.p04Hits.length > 0 && (
              <p className="mt-3 rounded-md bg-rose-50 px-2.5 py-1.5 text-xs font-medium text-rose-700">
                {renderBadged('原话命中 [P04] 红线：')}
                {opsCard.p04Hits.join('、')}
              </p>
            )}
          </div>
        </div>
      </div>

      {followUpOpen && <FollowUpModal channel="chain" onClose={() => setFollowUpOpen(false)} />}
    </ViewShell>
  )
}
