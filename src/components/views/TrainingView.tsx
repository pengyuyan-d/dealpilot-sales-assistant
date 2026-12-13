import { useMemo, useState, type ReactNode } from 'react'
import {
  AlertTriangle,
  ArrowRight,
  Award,
  CheckCircle2,
  History,
  MessageCircleQuestion,
  PlayCircle,
  Send,
  Sparkles,
  Trash2,
  UserRound,
  XCircle,
} from 'lucide-react'
import { useAppState } from '../../context/AppStateContext'
import {
  DEFAULT_SINGLE_STORE_CONDITION,
  MELTDOWN_S01_TEXT,
  isTriggered,
} from '../../engine/singleStoreEngine'
import { getTrainingSamples, reviewTraining } from '../../engine/trainingEngine'
import type { RedlineHit, ReviewPoint, RubricDimension } from '../../engine/trainingEngine'
import { renderBadged } from '../ui/FactBadge'
import CouponDemoSandbox from './CouponDemoSandbox'
import ViewShell from './ViewShell'

const STEPS = [
  { label: '顾客扫码登记', badge: 'P01', tip: '顾客手机扫码填写信息，网页完成会员登记。' },
  { label: '独立网页建券·设有效期·发券', badge: 'P01', tip: '店员在网页创建回流券、设置有效期、发给选定会员。' },
  { label: '独立网页手动核销', badge: 'P02a', tip: '客人到店后，店员在网页手动核销该券，完成闭环。' },
]

const DIMENSIONS: RubricDimension[] = ['讲对了能力', '问清了需求', '推进了下一步']

const LEVEL_META: Record<string, { label: string; cls: string }> = {
  pass: { label: '通过', cls: 'bg-emerald-50 text-emerald-700 ring-emerald-200' },
  improve: { label: '需整改', cls: 'bg-amber-50 text-amber-700 ring-amber-200' },
  redline: { label: '需整改 · 触发红线', cls: 'bg-rose-50 text-rose-700 ring-rose-200' },
}

function renderHighlighted(text: string, hits: RedlineHit[]): ReactNode {
  if (!hits.length) return text
  const sorted = [...hits].sort((a, b) => a.index - b.index)
  const nodes: ReactNode[] = []
  let cursor = 0
  sorted.forEach((h, i) => {
    if (h.index < cursor) return
    if (h.index > cursor) nodes.push(<span key={`t${i}`}>{text.slice(cursor, h.index)}</span>)
    nodes.push(
      <mark key={`h${i}`} className="whitespace-nowrap rounded bg-rose-100 px-1 font-semibold text-rose-700 ring-1 ring-rose-300">
        {text.slice(h.index, h.index + h.word.length)}
      </mark>,
    )
    cursor = h.index + h.word.length
  })
  if (cursor < text.length) nodes.push(<span key="end">{text.slice(cursor)}</span>)
  return nodes
}

function PointRow({ p }: { p: ReviewPoint }) {
  return (
    <div className="flex items-start gap-2.5 rounded-lg border border-slate-200/70 bg-white p-3">
      {p.passed ? (
        <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-500" />
      ) : (
        <XCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-500" />
      )}
      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="rounded bg-slate-100 px-1.5 py-0.5 text-[10px] font-semibold text-slate-600">
            {p.dimension}
          </span>
          <span className="text-xs font-semibold text-slate-900">{p.title}</span>
          {p.factIds.map((id) => (
            <span key={id}>{renderBadged(`[${id}]`)}</span>
          ))}
        </div>
        <p className="mt-1 text-xs leading-relaxed text-slate-500">{p.evidence}</p>
      </div>
    </div>
  )
}

export default function TrainingView() {
  const {
    data,
    singleStoreCondition,
    setSingleStoreCondition,
    trainingLogs,
    addTrainingLog,
    clearTrainingLogs,
  } = useAppState()

  const [completed, setCompleted] = useState<boolean[]>([false, false, false])
  const [showSandbox, setShowSandbox] = useState(false)
  const [traineeName, setTraineeName] = useState('新人小李')
  const [reply, setReply] = useState('')
  const [submitted, setSubmitted] = useState(false)

  const triggered = isTriggered(singleStoreCondition)
  const samples = getTrainingSamples(triggered)
  const s03 = data.training_prompt?.text ?? ''

  const review = useMemo(
    () => (submitted ? reviewTraining(reply, singleStoreCondition) : null),
    [submitted, reply, singleStoreCondition],
  )

  const uniqueRewrites = useMemo(() => {
    if (!review) return []
    const seen = new Set<string>()
    return review.redlineHits.filter((h) => {
      const key = `${h.word}|${h.factId}`
      if (seen.has(key)) return false
      seen.add(key)
      return true
    })
  }, [review])

  // 主管晨会统计数据
  const coachingStats = useMemo(() => {
    const total = trainingLogs.length
    const passed = trainingLogs.filter((l) => l.level === 'pass').length
    const passRate = total ? Math.round((passed / total) * 100) : 0
    const wordCounts = new Map<string, number>()
    for (const l of trainingLogs) {
      for (const w of l.redlineWords) {
        wordCounts.set(w, (wordCounts.get(w) ?? 0) + 1)
      }
    }
    const topRedlines = Array.from(wordCounts.entries())
      .sort((a, b) => b[1] - a[1])
      .slice(0, 3)
    return { total, passed, passRate, topRedlines }
  }, [trainingLogs])

  const toggleStep = (i: number) =>
    setCompleted((prev) => prev.map((v, idx) => (idx === i ? !v : v)))

  const markStepDone = (i: number) =>
    setCompleted((prev) => prev.map((v, idx) => (idx === i ? true : v)))

  const switchCondition = (c: typeof DEFAULT_SINGLE_STORE_CONDITION) => setSingleStoreCondition(c)

  const handleSubmitReview = (textToReview = reply) => {
    if (!textToReview.trim()) return
    setSubmitted(true)
    const evaluated = reviewTraining(textToReview, singleStoreCondition)
    addTrainingLog(textToReview, evaluated, triggered, traineeName.trim() || '当前学员')
  }

  const totalExecSteps = triggered ? 2 : 3
  const doneExecSteps = completed.filter((v, i) => v && !(triggered && i === 2)).length

  return (
    <ViewShell
      eyebrow="S01 晨会陪练 · 操作 + 沟通双考"
      title="新人陪练室"
      subtitle="主管用同一单店案例演练「产品操作实操」与「店主追问拆弹」，自动沉淀团队质检复盘数据"
      headerRight={
        <div className="inline-flex items-center gap-1 rounded-xl bg-slate-200/70 p-1">
          <button
            onClick={() => switchCondition(DEFAULT_SINGLE_STORE_CONDITION)}
            className={`rounded-lg px-2.5 py-1 text-xs font-semibold transition ${
              !triggered ? 'bg-white text-emerald-700 shadow-sm' : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            2 人常规
          </button>
          <button
            onClick={() =>
              switchCondition({ peakStaff: 1, canManualRedeem: false, visitText: MELTDOWN_S01_TEXT })
            }
            className={`rounded-lg px-2.5 py-1 text-xs font-semibold transition ${
              triggered ? 'bg-white text-rose-700 shadow-sm' : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            1 人紧张
          </button>
        </div>
      }
    >
      <div className="space-y-5">
        {/* 第 1 步 · 产品操作模拟（含可展开互动实操沙盒） */}
        <div className="rounded-xl border border-slate-200/80 bg-white p-5 shadow-[0_1px_3px_rgba(15,23,42,0.04)]">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <div className="text-sm font-semibold text-slate-900">第 1 步 · 产品操作模拟任务（发券 → 核销）</div>
              <p className="mt-0.5 text-xs text-slate-400">
                当前与单店拜访卡同步为「{triggered ? '午高峰 1 人紧张' : '午高峰 2 人常规'}」，支持打开下方实操沙盒真点演示
              </p>
            </div>
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() => setShowSandbox((v) => !v)}
                className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1 text-xs font-medium transition ${
                  showSandbox
                    ? 'border-indigo-300 bg-indigo-50 text-indigo-700'
                    : 'border-slate-200 bg-white text-slate-700 hover:border-indigo-300 hover:text-indigo-700'
                }`}
              >
                <PlayCircle className="h-3.5 w-3.5" />
                {showSandbox ? '收起实操沙盒' : '打开 3 步实操沙盒'}
              </button>
              <div className="flex items-center gap-2">
                <div className="h-1.5 w-16 overflow-hidden rounded-full bg-slate-100">
                  <div
                    className="h-full rounded-full bg-emerald-500 transition-all duration-300"
                    style={{ width: `${Math.round((doneExecSteps / totalExecSteps) * 100)}%` }}
                  />
                </div>
                <span className="font-mono text-xs font-semibold tabular-nums text-slate-500">
                  {doneExecSteps}/{totalExecSteps}
                </span>
              </div>
            </div>
          </div>

          <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-3">
            {STEPS.map((s, i) => {
              const isBlocked = triggered && i === 2
              return (
                <div
                  key={s.label}
                  role="button"
                  tabIndex={0}
                  onClick={() => toggleStep(i)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault()
                      toggleStep(i)
                    }
                  }}
                  className={`cursor-pointer rounded-xl border p-3.5 text-left transition ${
                    isBlocked
                      ? 'border-rose-200 bg-rose-50/60'
                      : completed[i]
                        ? 'border-emerald-200 bg-emerald-50/50 shadow-sm'
                        : 'border-slate-200/80 bg-slate-50/40 hover:border-slate-300 hover:bg-white'
                  }`}
                >
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span
                      className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-full text-[11px] font-bold ${
                        isBlocked
                          ? 'bg-rose-500 text-white'
                          : completed[i]
                            ? 'bg-emerald-500 text-white'
                            : 'bg-slate-200 text-slate-600'
                      }`}
                    >
                      {isBlocked ? '!' : completed[i] ? '✓' : i + 1}
                    </span>
                    <span className="text-xs font-semibold text-slate-800">{s.label}</span>
                    <span onClick={(e) => e.stopPropagation()}>{renderBadged(`[${s.badge}]`)}</span>
                  </div>
                  <p className={`mt-2 text-xs leading-relaxed ${isBlocked ? 'text-rose-700' : 'text-slate-500'}`}>
                    {isBlocked
                      ? '午高峰单人不可执行：操作演示改为仅展示步骤 ①②，核销改为错峰或前置核实 POS。'
                      : s.tip}
                  </p>
                </div>
              )
            })}
          </div>

          {showSandbox && (
            <div className="mt-4">
              <CouponDemoSandbox triggered={triggered} onStepComplete={markStepDone} />
            </div>
          )}
        </div>

        {/* 第 2 步 · S03 追问与质检 */}
        <div className="rounded-xl border border-slate-200/80 bg-white p-5 shadow-[0_1px_3px_rgba(15,23,42,0.04)]">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <span className="flex h-6 w-6 items-center justify-center rounded-md bg-indigo-50 text-indigo-600">
                <MessageCircleQuestion className="h-3.5 w-3.5" />
              </span>
              <span className="text-sm font-semibold text-slate-900">第 2 步 · 店主 S03 追问与主管质检点评</span>
            </div>
            <label className="flex items-center gap-1.5 text-xs text-slate-500">
              <span>演练学员：</span>
              <input
                value={traineeName}
                onChange={(e) => setTraineeName(e.target.value)}
                className="w-24 rounded-md border border-slate-200 bg-slate-50 px-2 py-0.5 text-xs font-medium text-slate-700 outline-none focus:border-indigo-400 focus:bg-white"
              />
            </label>
          </div>

          {/* 情景对话气泡 */}
          <div className="mt-4 flex items-start gap-3">
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-slate-900 text-white shadow-sm">
              <UserRound className="h-4 w-4" />
            </span>
            <div className="flex-1 rounded-2xl rounded-tl-sm border border-slate-200/80 bg-slate-50/90 px-4 py-3">
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-xs font-semibold text-slate-800">茶饮店老板</span>
                <span className="rounded bg-slate-200/70 px-1.5 py-0.5 font-mono text-[10px] font-medium text-slate-600">
                  S03 现场追问
                </span>
              </div>
              <p className="mt-1 text-sm font-medium leading-relaxed text-slate-900">「{s03}」</p>
              {triggered && (
                <p className="mt-1.5 inline-flex items-center gap-1 rounded-md bg-rose-50 px-2 py-0.5 text-xs font-medium text-rose-700 ring-1 ring-rose-200/80">
                  <AlertTriangle className="h-3 w-3" />
                  追加约束：午高峰只有一位店员，手动核销忙不过来
                </p>
              )}
            </div>
          </div>

          <textarea
            value={reply}
            onChange={(e) => setReply(e.target.value)}
            rows={3}
            placeholder="输入学员对店主的回复（可点击下方快捷按钮快速体验踩雷拦截与参考示范）…"
            className="mt-4 w-full resize-y rounded-lg border border-slate-200 bg-slate-50/50 px-3.5 py-2.5 text-sm leading-relaxed text-slate-900 outline-none transition focus:border-indigo-500 focus:bg-white focus:ring-2 focus:ring-indigo-500/15"
          />

          <div className="mt-3 flex flex-wrap items-center gap-2">
            <button
              onClick={() => {
                setReply(samples.badSample)
                handleSubmitReview(samples.badSample)
              }}
              className="inline-flex items-center gap-1.5 rounded-lg border border-rose-200 bg-rose-50/60 px-3 py-1.5 text-xs font-medium text-rose-700 transition hover:bg-rose-100/70 sm:text-sm"
            >
              <AlertTriangle className="h-3.5 w-3.5" />
              试试踩雷回答
            </button>
            <button
              onClick={() => {
                setReply(samples.goodSample)
                handleSubmitReview(samples.goodSample)
              }}
              className="inline-flex items-center gap-1.5 rounded-lg border border-emerald-200 bg-emerald-50/60 px-3 py-1.5 text-xs font-medium text-emerald-700 transition hover:bg-emerald-100/70 sm:text-sm"
            >
              <Sparkles className="h-3.5 w-3.5" />
              填入参考话术
            </button>
            <button
              onClick={() => handleSubmitReview()}
              className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 px-3.5 py-1.5 text-xs font-medium text-white shadow-sm transition hover:bg-indigo-700 sm:text-sm"
            >
              <Send className="h-3.5 w-3.5" />
              提交主管质检
            </button>
          </div>
          <p className="mt-2 text-xs text-slate-400">
            点评严格对齐赛题 3 维框架（讲对了能力 / 问清了需求 / 推进了下一步），提交后自动归档至下方晨会复盘台。
          </p>

          {review && (
            <div className="mt-5 rounded-xl border border-slate-200/80 bg-slate-50/80 p-4">
              {/* 总评 + 赛题 3 维达成卡 */}
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className={`rounded-full px-3 py-1 text-xs font-semibold ring-1 ${LEVEL_META[review.level].cls}`}>
                  总评：{LEVEL_META[review.level].label}
                </span>
                <span className="text-xs tabular-nums text-slate-400">
                  通过项 {review.points.filter((p) => p.passed).length}/{review.points.length}
                </span>
              </div>

              <div className="mt-3 grid grid-cols-1 gap-2.5 sm:grid-cols-3">
                {DIMENSIONS.map((dim) => {
                  const dimPoints = review.points.filter((p) => p.dimension === dim)
                  const ok = dimPoints.every((p) => p.passed)
                  return (
                    <div
                      key={dim}
                      className={`flex items-center justify-between rounded-lg border border-l-[3px] bg-white px-3 py-2 text-xs font-semibold ${
                        ok
                          ? 'border-emerald-200/80 border-l-emerald-500 text-emerald-800'
                          : 'border-rose-200/80 border-l-rose-500 text-rose-800'
                      }`}
                    >
                      <span>{dim}</span>
                      <span className="font-mono">{ok ? '✓ 达成' : '✗ 待改'}</span>
                    </div>
                  )
                })}
              </div>

              {/* 原话标红 + 逐条合规改写 */}
              {review.redlineHits.length > 0 && (
                <div className="mt-3.5 rounded-xl border border-rose-200 bg-white p-3.5 shadow-sm">
                  <div className="text-xs font-semibold text-rose-700">原话红线词标红与合规改写</div>
                  <p className="mt-1.5 text-sm leading-relaxed text-slate-800">{renderHighlighted(reply, review.redlineHits)}</p>
                  <div className="mt-3 space-y-2 border-t border-rose-100 pt-2.5">
                    {uniqueRewrites.map((h) => (
                      <div key={`${h.word}-${h.factId}`} className="flex flex-wrap items-start gap-2 text-xs">
                        <span className="rounded bg-rose-100 px-1.5 py-0.5 font-semibold text-rose-700 line-through">
                          {h.word}
                        </span>
                        <ArrowRight className="mt-0.5 h-3.5 w-3.5 shrink-0 text-slate-400" />
                        <span className="flex-1 leading-relaxed text-slate-700">{renderBadged(h.rewrite)}</span>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              <div className="mt-3.5 space-y-2">
                {review.points.map((p) => (
                  <PointRow key={p.id} p={p} />
                ))}
              </div>

              <div className="mt-3.5 rounded-xl border border-emerald-200/80 bg-emerald-50/70 p-3.5">
                <div className="text-xs font-semibold text-emerald-900">改进示范话术（可直接照读）</div>
                <p className="mt-1.5 text-sm leading-relaxed text-slate-700">{review.improvedScript}</p>
              </div>
            </div>
          )}
        </div>

        {/* 主管晨会演练复盘台（数据沉淀） */}
        <div className="rounded-xl border border-slate-200/80 bg-white p-5 shadow-[0_1px_3px_rgba(15,23,42,0.04)]">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3.5">
            <div className="flex items-center gap-2">
              <span className="flex h-6 w-6 items-center justify-center rounded-md bg-slate-100 text-slate-600">
                <History className="h-3.5 w-3.5" />
              </span>
              <div>
                <div className="text-sm font-semibold text-slate-900">晨会演练复盘台（主管质检档案）</div>
                <div className="text-[11px] text-slate-400">自动沉淀历次新人演练成绩与团队高频踩雷词，点击任意记录可回放质检</div>
              </div>
            </div>
            {trainingLogs.length > 0 && (
              <button
                type="button"
                onClick={clearTrainingLogs}
                className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-xs text-slate-500 transition hover:border-rose-200 hover:text-rose-600"
              >
                <Trash2 className="h-3 w-3" />
                清空记录
              </button>
            )}
          </div>

          <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-3">
            <div className="rounded-xl border border-slate-200/70 bg-slate-50/70 p-3.5">
              <div className="text-[11px] text-slate-500">累计质检次数</div>
              <div className="mt-1 text-xl font-bold tabular-nums text-slate-900">{coachingStats.total} 次</div>
            </div>
            <div className="rounded-xl border border-slate-200/70 bg-slate-50/70 p-3.5">
              <div className="flex items-center justify-between text-[11px] text-slate-500">
                <span>团队一次通过率</span>
                <Award className="h-3.5 w-3.5 text-emerald-500" />
              </div>
              <div className="mt-1 text-xl font-bold tabular-nums text-emerald-600">{coachingStats.passRate}%</div>
            </div>
            <div className="rounded-xl border border-slate-200/70 bg-slate-50/70 p-3.5">
              <div className="text-[11px] text-slate-500">高频踩雷红线词 TOP</div>
              <div className="mt-1.5 flex flex-wrap gap-1.5">
                {coachingStats.topRedlines.length > 0 ? (
                  coachingStats.topRedlines.map(([word, count]) => (
                    <span
                      key={word}
                      className="rounded-md bg-rose-50 px-2 py-0.5 text-[11px] font-semibold text-rose-700 ring-1 ring-rose-200/80"
                    >
                      {word} ×{count}
                    </span>
                  ))
                ) : (
                  <span className="text-xs text-slate-400">暂无红线违规记录</span>
                )}
              </div>
            </div>
          </div>

          <div className="mt-4 space-y-2">
            {trainingLogs.length === 0 ? (
              <p className="rounded-lg border border-dashed border-slate-200 py-6 text-center text-xs text-slate-400">
                暂无演练记录。在上方点击「提交主管质检」即可自动归档。
              </p>
            ) : (
              trainingLogs.slice(0, 6).map((item) => (
                <div
                  key={item.id}
                  onClick={() => {
                    setReply(item.reply)
                    setSubmitted(true)
                  }}
                  className="cursor-pointer rounded-xl border border-slate-200/80 bg-slate-50/40 px-3.5 py-2.5 transition hover:border-indigo-200 hover:bg-indigo-50/20"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-xs font-semibold text-slate-800">{item.trainee}</span>
                      <span className="rounded bg-slate-200/70 px-1.5 py-0.5 text-[10px] font-medium text-slate-600">
                        {item.modeLabel}
                      </span>
                      <span className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ring-1 ${LEVEL_META[item.level].cls}`}>
                        {LEVEL_META[item.level].label}（{item.passedCount}/{item.totalCount}）
                      </span>
                    </div>
                    <span className="font-mono text-[11px] tabular-nums text-slate-400">{item.time}</span>
                  </div>
                  <p className="mt-1 line-clamp-1 text-xs text-slate-500">「{item.reply}」</p>
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </ViewShell>
  )
}
