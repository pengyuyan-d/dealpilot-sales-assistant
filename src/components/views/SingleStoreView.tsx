import { useMemo, useState } from 'react'
import {
  AlertCircle,
  AlertTriangle,
  CheckCircle2,
  Clock,
  Columns2,
  FileText,
  MessageSquareShare,
  PlayCircle,
  Quote,
  RefreshCw,
  RotateCcw,
  SlidersHorizontal,
  Sparkles,
} from 'lucide-react'
import { useAppState } from '../../context/AppStateContext'
import {
  DEFAULT_SINGLE_STORE_CONDITION,
  MELTDOWN_S01_TEXT,
  evaluateSingleStore,
} from '../../engine/singleStoreEngine'
import { callOpenAICompatible } from '../../engine/llmClient'
import { scanRedlines } from '../../engine/trainingEngine'
import { renderBadged } from '../ui/FactBadge'
import FollowUpModal from '../modals/FollowUpModal'
import CouponDemoSandbox from './CouponDemoSandbox'
import type { OpenItem, SingleStoreCondition, TimelineSegment } from '../../types'
import ViewShell from './ViewShell'

type ViewMode = 'card' | 'diff' | 'sandbox'

function SegmentCard({ seg, index, isLast }: { seg: TimelineSegment; index: number; isLast: boolean }) {
  return (
    <div className="relative flex gap-4">
      {/* 左侧时间轴轨道 */}
      <div className="hidden flex-col items-center sm:flex">
        <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full border-2 border-indigo-200 bg-white font-mono text-xs font-bold text-indigo-600 shadow-sm">
          {index + 1}
        </span>
        {!isLast && <div className="my-1.5 w-px flex-1 bg-slate-200/90" />}
      </div>

      {/* 右侧内容卡片 */}
      <div className="flex-1 rounded-xl border border-slate-200/80 bg-white p-5 shadow-[0_1px_3px_rgba(15,23,42,0.04)] transition hover:border-slate-300/80">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2.5">
            <span className="inline-flex items-center gap-1 rounded-md bg-slate-100 px-2 py-0.5 font-mono text-xs font-semibold tabular-nums text-slate-700">
              <Clock className="h-3 w-3 text-slate-400" />
              {seg.time}
            </span>
            <h3 className="text-[15px] font-semibold tracking-tight text-slate-900">{seg.phase}</h3>
          </div>
          <div className="flex flex-wrap gap-1.5">
            {seg.actions.map((a) => (
              <span
                key={a}
                className="rounded-md bg-slate-50 px-2 py-0.5 text-[11px] font-medium text-slate-600 ring-1 ring-slate-200/70"
              >
                {a}
              </span>
            ))}
          </div>
        </div>

        <div className="mt-3.5 flex gap-3 rounded-lg border-l-[3px] border-l-indigo-500 bg-slate-50/80 px-4 py-3">
          <Quote className="mt-0.5 h-4 w-4 shrink-0 text-indigo-300" />
          <p className="text-sm leading-relaxed text-slate-700">{renderBadged(seg.script)}</p>
        </div>
      </div>
    </div>
  )
}

function OpenItemPanel({ item }: { item: OpenItem }) {
  const isRed = item.level === 'red'
  return (
    <div
      className={`rounded-xl border border-l-[3px] bg-white p-4 shadow-[0_1px_3px_rgba(15,23,42,0.04)] ${
        isRed ? 'border-rose-200/80 border-l-rose-500' : 'border-amber-200/80 border-l-amber-500'
      }`}
    >
      <div className="flex items-center gap-2">
        {renderBadged(`[${item.badge}]`)}
        <span className={`text-sm font-semibold ${isRed ? 'text-rose-900' : 'text-amber-900'}`}>{item.title}</span>
      </div>
      <ul className="mt-2.5 space-y-1.5">
        {item.items.map((it) => (
          <li key={it} className="flex items-center gap-2 text-xs text-slate-600">
            <span className={`h-1.5 w-1.5 shrink-0 rounded-full ${isRed ? 'bg-rose-400' : 'bg-amber-400'}`} />
            {it}
          </li>
        ))}
      </ul>
      <p className="mt-3 rounded-md bg-slate-50 px-2.5 py-1.5 text-[11px] font-medium text-slate-500">
        {item.policy}
      </p>
    </div>
  )
}

export default function SingleStoreView() {
  const { singleStoreCondition, setSingleStoreCondition, mode: engineMode, apiConfig } = useAppState()
  const [viewMode, setViewMode] = useState<ViewMode>('card')
  const [generatedAt, setGeneratedAt] = useState(() => new Date())
  const [justRegenerated, setJustRegenerated] = useState(false)
  const [loadingApi, setLoadingApi] = useState(false)
  const [apiNotice, setApiNotice] = useState<{ type: 'warn' | 'ok'; text: string } | null>(null)
  const [aiPolishedNote, setAiPolishedNote] = useState<string | null>(null)
  const [followUpOpen, setFollowUpOpen] = useState(false)

  const result = useMemo(() => evaluateSingleStore(singleStoreCondition), [singleStoreCondition])

  const update = (patch: Partial<SingleStoreCondition>) => {
    setSingleStoreCondition({ ...singleStoreCondition, ...patch })
    setAiPolishedNote(null)
  }

  const applyBaseline = () => {
    setSingleStoreCondition(DEFAULT_SINGLE_STORE_CONDITION)
    setAiPolishedNote(null)
    setApiNotice(null)
  }

  const applyMeltdown = () => {
    setSingleStoreCondition({ peakStaff: 1, canManualRedeem: false, visitText: MELTDOWN_S01_TEXT })
    setAiPolishedNote(null)
    setApiNotice(null)
  }

  const regenerate = async () => {
    setGeneratedAt(new Date())
    setApiNotice(null)
    if (engineMode === 'custom') {
      setLoadingApi(true)
      const sysPrompt =
        '你是 ToB SaaS 地推销售话术润色助手。严格遵守事实边界：只能承诺独立网页扫码入会/发券(P01)和网页手动核销(P02a)；绝不能承诺POS自动抵扣/自动减钱(P02b需核实品牌/版本/接口权限)；绝不能编造报价、已验证对接清单或上线工期(P04)。用120字以内输出一段口语化的3分钟拜访开场与试用衔接话术。'
      const userPrompt = `客户拜访原话：${singleStoreCondition.visitText}\n当前约束：午高峰${singleStoreCondition.peakStaff}人，${singleStoreCondition.canManualRedeem ? '可手动核销' : '无法手动核销'}。\n规则引擎建议方案：${result.current.trialPlan}`
      const res = await callOpenAICompatible(apiConfig, sysPrompt, userPrompt)
      setLoadingApi(false)
      if (!res.ok) {
        setAiPolishedNote(null)
        setApiNotice({ type: 'warn', text: res.error ?? 'API 调用失败，已回退离线规则引擎。' })
      } else if (res.content) {
        const hits = scanRedlines(res.content)
        if (hits.length > 0) {
          setAiPolishedNote(null)
          setApiNotice({
            type: 'warn',
            text: `外部模型输出命中红线词（${hits.map((h) => h.word).join('、')}），已被规则引擎拦截并保持确定性安全话术。`,
          })
        } else {
          setAiPolishedNote(res.content)
          setApiNotice({ type: 'ok', text: `已通过自定义模型（${apiConfig.model}）完成口语化润色，并通过红线校验。` })
        }
      }
    }
    setJustRegenerated(true)
    setTimeout(() => setJustRegenerated(false), 1200)
  }

  const diffBlocks = [
    { label: '演示重心', before: [result.baseline.demoFocus], after: [result.current.demoFocus] },
    { label: '顾虑回应', before: [result.baseline.concernReply], after: [result.current.concernReply] },
    {
      label: '试用方案与下一步',
      before: [result.baseline.trialPlan, `下一步：${result.baseline.nextStep}`],
      after: [result.current.trialPlan, `下一步：${result.current.nextStep}`],
    },
  ]

  const attribution = result.current.triggered
    ? `为什么调：${result.current.triggerReasons.join('、')}。原来「午高峰手动核销」这套行不通了，试用方案改成「避开午高峰试 / 先查收银机再定」两条路。`
    : result.changed
      ? '现场情况或原话有变化，已按新业态/收银机/红线词动态更新话术；重点盯 [P04] 那几项不能口头答应的。'
      : '现在还是常规情况，方案没动。'

  const headerRight = (
    <div className="flex flex-wrap items-center gap-2">
      {result.current.triggered ? (
        <span className="inline-flex items-center gap-1.5 rounded-full bg-rose-50 px-3 py-1 text-xs font-semibold text-rose-700 ring-1 ring-rose-200">
          <AlertTriangle className="h-3.5 w-3.5" />
          方案已熔断调整
        </span>
      ) : (
        <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-3 py-1 text-xs font-semibold text-emerald-700 ring-1 ring-emerald-200">
          <CheckCircle2 className="h-3.5 w-3.5" />
          常规方案可执行
        </span>
      )}
      <button
        type="button"
        onClick={() => setFollowUpOpen(true)}
        className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 shadow-sm transition hover:border-indigo-300 hover:text-indigo-700"
      >
        <MessageSquareShare className="h-3.5 w-3.5" />
        生成会后微信纪要
      </button>
    </div>
  )

  return (
    <ViewShell
      eyebrow="S01 单店客户 · 地推实战"
      title="单店拜访卡"
      subtitle="面向单店老板的 3 分钟结构化作战指引，支持现场约束联动、前后对比与互动演示沙盒"
      headerRight={headerRight}
    >
      {/* 门店现场情况控制台 */}
      <div className="rounded-xl border border-slate-200/80 bg-white p-5 shadow-[0_1px_3px_rgba(15,23,42,0.04)]">
        <div className="flex flex-wrap items-center justify-between gap-2.5 border-b border-slate-100 pb-3.5">
          <div className="flex items-center gap-2">
            <span className="flex h-6 w-6 items-center justify-center rounded-md bg-slate-100 text-slate-600">
              <SlidersHorizontal className="h-3.5 w-3.5" />
            </span>
            <span className="text-sm font-semibold text-slate-800">门店现场条件模拟器</span>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button
              onClick={applyBaseline}
              className="rounded-lg border border-emerald-200 bg-emerald-50/80 px-2.5 py-1 text-xs font-medium text-emerald-700 transition hover:bg-emerald-100"
            >
              常规情况：午高峰 2 人 · 可手动核销
            </button>
            <button
              onClick={applyMeltdown}
              className="rounded-lg border border-rose-200 bg-rose-50/80 px-2.5 py-1 text-xs font-medium text-rose-700 transition hover:bg-rose-100"
            >
              人手紧张：午高峰 1 人 · 没空手动核销
            </button>
          </div>
        </div>

        <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <span className="mb-1.5 block text-xs font-medium text-slate-500">午高峰人手</span>
            <div className="inline-flex rounded-lg bg-slate-100 p-1">
              {([2, 1] as const).map((n) => (
                <button
                  key={n}
                  onClick={() => update({ peakStaff: n })}
                  className={`whitespace-nowrap rounded-md px-3.5 py-1 text-xs font-semibold transition sm:text-sm ${
                    singleStoreCondition.peakStaff === n
                      ? 'bg-white text-slate-900 shadow-sm'
                      : 'text-slate-500 hover:text-slate-800'
                  }`}
                >
                  {n} 人
                </button>
              ))}
            </div>
          </div>
          <div>
            <span className="mb-1.5 block text-xs font-medium text-slate-500">手动核销</span>
            <div className="inline-flex rounded-lg bg-slate-100 p-1">
              <button
                onClick={() => update({ canManualRedeem: true })}
                className={`whitespace-nowrap rounded-md px-3.5 py-1 text-xs font-semibold transition sm:text-sm ${
                  singleStoreCondition.canManualRedeem
                    ? 'bg-white text-slate-900 shadow-sm'
                    : 'text-slate-500 hover:text-slate-800'
                }`}
              >
                可手动核销
              </button>
              <button
                onClick={() => update({ canManualRedeem: false })}
                className={`whitespace-nowrap rounded-md px-3.5 py-1 text-xs font-semibold transition sm:text-sm ${
                  !singleStoreCondition.canManualRedeem
                    ? 'bg-white text-slate-900 shadow-sm'
                    : 'text-slate-500 hover:text-slate-800'
                }`}
              >
                没空手动核销
              </button>
            </div>
          </div>
        </div>

        <div className="mt-4">
          <span className="mb-1.5 block text-xs font-medium text-slate-500">拜访原话（S01，可自由编辑）</span>
          <textarea
            value={singleStoreCondition.visitText}
            onChange={(e) => update({ visitText: e.target.value })}
            rows={3}
            className="w-full resize-y rounded-lg border border-slate-200 bg-slate-50/50 px-3.5 py-2.5 text-sm leading-relaxed text-slate-800 outline-none transition focus:border-indigo-500 focus:bg-white focus:ring-2 focus:ring-indigo-500/15"
          />
        </div>

        <div className="mt-3.5 flex flex-wrap items-center gap-2">
          <button
            onClick={regenerate}
            disabled={loadingApi}
            className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 px-3.5 py-1.5 text-xs font-medium text-white shadow-sm transition hover:bg-indigo-700 disabled:opacity-60 sm:text-sm"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${loadingApi ? 'animate-spin' : ''}`} />
            {loadingApi ? '调用模型中…' : justRegenerated ? '已重算' : '重新生成'}
          </button>
          <button
            onClick={applyBaseline}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-600 transition hover:bg-slate-50 hover:text-slate-900 sm:text-sm"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            恢复默认
          </button>
          <span className="ml-auto text-xs tabular-nums text-slate-400">
            更新于 {generatedAt.toLocaleTimeString('zh-CN')}
          </span>
        </div>

        {apiNotice && (
          <div
            className={`mt-3 flex items-start gap-2 rounded-lg border p-3 text-xs ${
              apiNotice.type === 'warn'
                ? 'border-amber-200 bg-amber-50/80 text-amber-800'
                : 'border-emerald-200 bg-emerald-50/80 text-emerald-800'
            }`}
          >
            {apiNotice.type === 'warn' ? (
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" />
            ) : (
              <Sparkles className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
            )}
            <span>{apiNotice.text}</span>
          </div>
        )}
      </div>

      {/* 三视图分段切换：拜访作战卡 / 方案前后对比 / 现场 3 步演示沙盒 */}
      <div className="mt-6 flex flex-wrap items-center justify-between gap-3">
        <div className="inline-flex flex-wrap rounded-xl bg-slate-200/70 p-1">
          <button
            onClick={() => setViewMode('card')}
            className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-1.5 text-xs font-semibold transition sm:text-sm ${
              viewMode === 'card' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <FileText className="h-4 w-4" />
            拜访作战卡
          </button>
          <button
            onClick={() => setViewMode('diff')}
            className={`relative inline-flex items-center gap-1.5 rounded-lg px-3.5 py-1.5 text-xs font-semibold transition sm:text-sm ${
              viewMode === 'diff' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <Columns2 className="h-4 w-4" />
            方案前后对比
            {result.changed && <span className="h-2 w-2 rounded-full bg-rose-500" />}
          </button>
          <button
            onClick={() => setViewMode('sandbox')}
            className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-1.5 text-xs font-semibold transition sm:text-sm ${
              viewMode === 'sandbox' ? 'bg-white text-indigo-700 shadow-sm' : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <PlayCircle className="h-4 w-4" />
            现场 3 步演示沙盒
          </button>
        </div>
        <span className="hidden text-xs text-slate-400 sm:inline">
          点击正文中的彩色编号可定位左侧权威事实来源
        </span>
      </div>

      {/* 内容区 */}
      <div className="mt-4 space-y-4">
        {viewMode === 'card' && (
          <>
            {aiPolishedNote && (
              <div className="rounded-xl border border-indigo-200/80 bg-indigo-50/50 p-4 shadow-sm">
                <div className="flex items-center gap-1.5 text-xs font-semibold text-indigo-800">
                  <Sparkles className="h-3.5 w-3.5" />
                  AI 角色化润色补充（已通过红线校验）
                </div>
                <p className="mt-1.5 text-sm leading-relaxed text-slate-700">{aiPolishedNote}</p>
              </div>
            )}

            {result.current.triggered && (
              <div className="flex items-start gap-3 rounded-xl border border-rose-200 bg-rose-50/80 p-4 shadow-sm">
                <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-rose-100 text-rose-600">
                  <AlertTriangle className="h-4 w-4" />
                </span>
                <div>
                  <div className="text-sm font-semibold text-rose-900">原方案行不通 · 已自动调整建议</div>
                  <p className="mt-1 text-xs leading-relaxed text-rose-700">
                    触发原因：{result.current.triggerReasons.join('、')}。
                    {renderBadged('午高峰网页手动核销 [P02a] 行不通了，POS 自动抵扣 [P02b] 也不能打包票。')}
                  </p>
                </div>
              </div>
            )}

            {result.current.p04Hits.length > 0 && (
              <div className="rounded-xl border border-rose-200 bg-white px-4 py-3 text-xs text-rose-700 shadow-sm">
                {renderBadged('原话里提到 [P04] 红线：')}
                <span className="font-semibold">{result.current.p04Hits.join('、')}</span>，已归入下方「不能口头答应」清单。
              </div>
            )}

            {/* 3 分钟时间轴 */}
            <div className="space-y-4 pt-1">
              {result.current.timeline.map((seg, idx) => (
                <SegmentCard
                  key={seg.time}
                  seg={seg}
                  index={idx}
                  isLast={idx === result.current.timeline.length - 1}
                />
              ))}
            </div>

            <div className="grid grid-cols-1 gap-4 pt-1 sm:grid-cols-2">
              {result.current.openItems.map((item) => (
                <OpenItemPanel key={item.badge} item={item} />
              ))}
            </div>
          </>
        )}

        {viewMode === 'diff' && (
          <>
            <div className="rounded-xl border border-indigo-200/80 bg-indigo-50/50 p-4 shadow-sm">
              <div className="text-sm font-semibold text-indigo-900">方案变更归因</div>
              <p className="mt-1 text-xs leading-relaxed text-slate-600">{renderBadged(attribution)}</p>
            </div>

            {result.changed ? (
              diffBlocks.map((b) => (
                <div
                  key={b.label}
                  className="rounded-xl border border-slate-200/80 bg-white p-5 shadow-[0_1px_3px_rgba(15,23,42,0.04)]"
                >
                  <div className="mb-3 text-sm font-semibold text-slate-900">{b.label}</div>
                  <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
                    <div className="rounded-lg border border-slate-200/70 bg-slate-50/80 p-3.5">
                      <div className="mb-1.5 inline-flex items-center rounded bg-slate-200/80 px-1.5 py-0.5 text-[10px] font-semibold tracking-wide text-slate-600">
                        修改前 · 常规 2 人
                      </div>
                      <div className="space-y-1.5">
                        {b.before.map((t, i) => (
                          <p key={i} className="text-xs leading-relaxed text-slate-600">
                            {renderBadged(t)}
                          </p>
                        ))}
                      </div>
                    </div>
                    <div className="rounded-lg border border-indigo-200/80 bg-indigo-50/40 p-3.5">
                      <div className="mb-1.5 inline-flex items-center rounded bg-indigo-100 px-1.5 py-0.5 text-[10px] font-semibold tracking-wide text-indigo-700">
                        修改后 · 当前方案
                      </div>
                      <div className="space-y-1.5">
                        {b.after.map((t, i) => (
                          <p key={i} className="text-xs leading-relaxed text-slate-800">
                            {renderBadged(t)}
                          </p>
                        ))}
                      </div>
                    </div>
                  </div>
                </div>
              ))
            ) : (
              <div className="rounded-xl border border-dashed border-slate-300 bg-white/80 p-8 text-center text-sm text-slate-400">
                当前仍为常规 2 人条件。点击上方「人手紧张：午高峰 1 人 · 没空手动核销」即可直观对比方案变化。
              </div>
            )}
          </>
        )}

        {viewMode === 'sandbox' && <CouponDemoSandbox triggered={result.current.triggered} />}
      </div>

      {followUpOpen && <FollowUpModal channel="single" onClose={() => setFollowUpOpen(false)} />}
    </ViewShell>
  )
}
