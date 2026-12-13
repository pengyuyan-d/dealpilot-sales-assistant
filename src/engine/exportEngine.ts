import {
  DEFAULT_SINGLE_STORE_CONDITION,
  MELTDOWN_S01_TEXT,
  evaluateSingleStore,
} from './singleStoreEngine'
import { buildChainResult } from './chainEngine'
import {
  REALISTIC_PILOT_ORDERS,
  calcPilotRepurchase,
  evaluateCsvHealth,
  type CsvHealthReport,
  type PilotOrderRow,
  type PilotRepurchaseSummary,
} from './csvOrderEngine'
import { getTrainingSamples, reviewTraining } from './trainingEngine'
import type { TrainingReview } from './trainingEngine'
import type { ItCard, OpsCard, PublicData, SingleStoreCondition, StrategyCard } from '../types'

const MELTDOWN_CONDITION: SingleStoreCondition = {
  peakStaff: 1,
  canManualRedeem: false,
  visitText: MELTDOWN_S01_TEXT,
}

export interface ExportContext {
  data: PublicData
  chainVisitText: string
  signedMetrics: string[]
  checkedCsvFields: string[]
  datasetKind: 'sandbox5' | 'pilot24' | 'uploaded'
  pilotOrders: PilotOrderRow[]
  csvReport: CsvHealthReport
  activeCustomerLabel?: string
}

function cardToMarkdown(card: StrategyCard): string {
  const l: string[] = []
  l.push(`- 是否调整方案：${card.triggered ? '是（' + card.triggerReasons.join('、') + '）' : '否'}`)
  l.push(`- 演示重心：${card.demoFocus}`)
  l.push(`- 顾虑回应：${card.concernReply}`)
  l.push(`- 试用方案：${card.trialPlan}`)
  l.push(`- 下一步：${card.nextStep}`)
  l.push('')
  l.push('**3 分钟时间轴**')
  for (const seg of card.timeline) {
    l.push(`- ${seg.time} · ${seg.phase}`)
    l.push(`  - 动作：${seg.actions.join(' → ')}`)
    l.push(`  - 话术：${seg.script}`)
  }
  l.push('')
  l.push('**未证实边界与开放项**')
  for (const o of card.openItems) {
    l.push(`- ${o.badge}（${o.level === 'red' ? '红' : '黄'}）${o.title}：${o.items.join('、')} —— ${o.policy}`)
  }
  return l.join('\n')
}

function diffToMarkdown(a: StrategyCard, b: StrategyCard): string {
  const l: string[] = []
  l.push('| 区块 | 修改前（常规 2 人） | 修改后（1 人 · 没空手动核销） |')
  l.push('| --- | --- | --- |')
  l.push(`| 演示重心 | ${a.demoFocus} | ${b.demoFocus} |`)
  l.push(`| 顾虑回应 | ${a.concernReply} | ${b.concernReply} |`)
  l.push(`| 试用方案 | ${a.trialPlan} | ${b.trialPlan} |`)
  l.push(`| 下一步 | ${a.nextStep} | ${b.nextStep} |`)
  return l.join('\n')
}

function opsToMarkdown(c: OpsCard): string {
  const l: string[] = []
  l.push(`- 试点范围：${c.summary.pilotScope}`)
  l.push(`- 试点周期：${c.summary.pilotPeriod}`)
  l.push(`- 核心指标：${c.summary.metric} [S04a]`)
  l.push(`- 分子（复购人数）：${c.formula.numerator}`)
  l.push(`- 分母（复购率）：${c.formula.denominator}`)
  l.push(`- 覆盖范围：${c.formula.scope}`)
  l.push('- 扩店标准：')
  c.expansionCriteria.forEach((e) => l.push(`  - ${e}`))
  if (c.p04Hits.length) l.push(`- 原话命中 [P04] 红线：${c.p04Hits.join('、')}`)
  return l.join('\n')
}

function itToMarkdown(c: ItCard, checked: string[]): string {
  const l: string[] = []
  l.push('- CSV 四字段：')
  c.csvFields.forEach((f) =>
    l.push(`  - ${f.field}（${f.format}）：${f.usage} ${checked.includes(f.field) ? '✓ 已核对' : '✗ 待核对'}`),
  )
  l.push(`- 对不上的风险：${c.crossPosWarning}`)
  l.push('- 解决办法：')
  c.fallbackPaths.forEach((p) => l.push(`  - 路径 ${p.id} · ${p.title}：${p.desc}`))
  if (c.p04Hits.length) l.push(`- 原话命中 [P04] 红线：${c.p04Hits.join('、')}`)
  return l.join('\n')
}

function csvReportToMarkdown(report: CsvHealthReport): string {
  const passRate = report.totalRows ? Math.round((report.validFormatRows / report.totalRows) * 100) : 0
  const mappingPct = Math.round(report.phoneMappingCoverage * 100)
  return [
    `- 数据源：${report.sourceLabel}`,
    `- 订单规模：${report.totalRows} 笔（覆盖 ${report.storeCount} 家门店，识别 ${report.posSystems.length} 套 POS：${report.posSystems.join(' / ') || '未标注'}）`,
    `- 四字段体检：合规率 ${passRate}%（时间异常 ${report.invalidTimeRows}、金额异常 ${report.invalidAmountRows}、空会员 ${report.emptyMemberRows}、缺失列 ${report.missingColumns.length ? report.missingColumns.join('、') : '无'}）`,
    `- 映射与退款：共同标识覆盖率 ${mappingPct}%，退款订单 ${report.refundRows} 笔`,
  ].join('\n')
}

function combosToMarkdown(rows: PilotOrderRow[]): string {
  const combos: [boolean, boolean][] = [
    [false, false],
    [true, false],
    [false, true],
    [true, true],
  ]
  const l: string[] = []
  l.push('| 剔除退款 [S04b] | 打通映射 [P03b] | 有效订单 | 实付 GMV | 分母 | 分子 | 复购率 |')
  l.push('| --- | --- | --- | --- | --- | --- | --- |')
  for (const [exclude, merge] of combos) {
    const r = calcPilotRepurchase(rows, exclude, merge)
    l.push(
      `| ${exclude ? '开' : '关'} | ${merge ? '开' : '关'} | ${r.totalValidOrders} | ¥${r.totalGmv.toFixed(1)} | ${r.denominator} | ${r.numerator} | ${(r.rate * 100).toFixed(1)}% |`,
    )
  }
  return l.join('\n')
}

function storeBreakdownToMarkdown(summary: PilotRepurchaseSummary): string {
  const l: string[] = []
  l.push('| 试点门店 | POS 体系 | 有效订单 | 实付 GMV | 活跃会员（分母） | 复购人数（分子） | 复购率 |')
  l.push('| --- | --- | --- | --- | --- | --- | --- |')
  for (const st of summary.byStore) {
    l.push(
      `| ${st.storeName} | ${st.posSet.join('/')} | ${st.validOrderCount} | ¥${st.gmv.toFixed(1)} | ${st.denominator} | ${st.numerator} | ${(st.rate * 100).toFixed(1)}% |`,
    )
  }
  return l.join('\n')
}

function reviewBlock(label: string, text: string, review: TrainingReview): string {
  const l: string[] = []
  l.push(`**${label}**`)
  l.push(`> ${text}`)
  if (review.redlineHits.length) {
    l.push(`- 红线命中：${review.redlineHits.map((h) => `${h.word}（${h.factId}）`).join('、')}`)
    review.redlineHits.forEach((h) => l.push(`  - 合规改写「${h.word}」→ ${h.rewrite}`))
  } else {
    l.push('- 红线命中：无')
  }
  review.points.forEach((p) => l.push(`- ${p.passed ? '✓' : '✗'} [${p.dimension}] ${p.title}：${p.evidence}`))
  l.push('')
  return l.join('\n')
}

export function buildExportMarkdown(ctx: ExportContext): string {
  const baseline = evaluateSingleStore(DEFAULT_SINGLE_STORE_CONDITION).current
  const meltdown = evaluateSingleStore(MELTDOWN_CONDITION).current
  const chain = buildChainResult(ctx.chainVisitText)

  const samplesBase = getTrainingSamples(false)
  const samplesMelt = getTrainingSamples(true)

  const currentAlignedSummary = calcPilotRepurchase(ctx.pilotOrders, true, true)
  const pilot24Summary = calcPilotRepurchase(REALISTIC_PILOT_ORDERS, true, true)
  const pilot24Report = evaluateCsvHealth(REALISTIC_PILOT_ORDERS, '24 笔模拟试点月订单（3 家试点店 · 2 套 POS）')

  const l: string[] = []
  l.push('# 「销策通 · DealPilot」验收汇总')
  l.push('')
  l.push(
    `> 生成时间：${new Date().toLocaleString('zh-CN')} · 当前客户：${ctx.activeCustomerLabel ?? '官方赛题样本'} · 当前链式数据集：${ctx.csvReport.sourceLabel}`,
  )
  l.push('')

  l.push('## ① 当前输入 public.json')
  l.push('')
  l.push('```json')
  l.push(JSON.stringify(ctx.data, null, 2))
  l.push('```')
  l.push('')

  l.push('## ② 单店拜访卡 · 修改前（常规 2 人 · 可手动核销）')
  l.push('')
  l.push(cardToMarkdown(baseline))
  l.push('')

  l.push('## ③ 单店拜访卡 · 修改后（1 人 · 没空手动核销）与方案前后对比')
  l.push('')
  l.push(cardToMarkdown(meltdown))
  l.push('### 3 区块方案前后对比')
  l.push('')
  l.push(diffToMarkdown(baseline, meltdown))
  l.push('')

  l.push('## ④ 连锁运营卡 + 连锁 IT 卡（含 CSV 体检与分门店复购实算）')
  l.push('')
  l.push('### 连锁运营卡')
  l.push(opsToMarkdown(chain.opsCard))
  l.push('')
  l.push(`### 当前加载数据集体检（${ctx.csvReport.sourceLabel}）`)
  l.push(csvReportToMarkdown(ctx.csvReport))
  l.push('')
  l.push('### 4 种开关组合对账表（基于当前数据集）')
  l.push('')
  l.push(combosToMarkdown(ctx.pilotOrders))
  l.push('')
  l.push('### 分门店复购实算明细（剔除退款=开 · 跨 POS 映射=开）')
  l.push('')
  l.push(storeBreakdownToMarkdown(currentAlignedSummary))
  l.push('')

  if (ctx.datasetKind === 'sandbox5') {
    l.push('### 附：24 笔模拟试点月订单（3 家试点店 · 2 套 POS）体检与分门店基准')
    l.push(csvReportToMarkdown(pilot24Report))
    l.push('')
    l.push(combosToMarkdown(REALISTIC_PILOT_ORDERS))
    l.push('')
    l.push(storeBreakdownToMarkdown(pilot24Summary))
    l.push('')
  }

  l.push('### 连锁 IT 卡')
  l.push(itToMarkdown(chain.itCard, ctx.checkedCsvFields))
  l.push('')
  l.push(`- 开会前要对准的口径已勾选：${ctx.signedMetrics.length ? ctx.signedMetrics.join('、') : '（未勾选）'}`)
  l.push('')

  l.push('## ⑤ 新人陪练材料')
  l.push('')
  l.push('### 操作任务（3 步）')
  l.push('- ① 顾客扫码登记 [P01]')
  l.push('- ② 独立网页建券·设有效期·发券 [P01]')
  l.push('- ③ 独立网页手动核销 [P02a]（1 人没空时不可执行，改为错峰或先查收银机）')
  l.push('')
  l.push('### S03 店主追问')
  l.push(`> ${ctx.data.training_prompt?.text ?? ''}`)
  l.push('')
  l.push('### 2 人常规 · 踩雷回答 / 参考话术与 3 维 4 项点评')
  l.push(reviewBlock('踩雷回答', samplesBase.badSample, reviewTraining(samplesBase.badSample, DEFAULT_SINGLE_STORE_CONDITION)))
  l.push(reviewBlock('参考话术', samplesBase.goodSample, reviewTraining(samplesBase.goodSample, DEFAULT_SINGLE_STORE_CONDITION)))
  l.push('### 1 人紧张 · 踩雷回答 / 参考话术与 3 维 4 项点评')
  l.push(reviewBlock('踩雷回答', samplesMelt.badSample, reviewTraining(samplesMelt.badSample, MELTDOWN_CONDITION)))
  l.push(reviewBlock('参考话术', samplesMelt.goodSample, reviewTraining(samplesMelt.goodSample, MELTDOWN_CONDITION)))

  return l.join('\n')
}

function buildComboMatrix(rows: PilotOrderRow[]) {
  return [false, true].flatMap((exclude) =>
    [false, true].map((merge) => ({
      excludeRefunds: exclude,
      mergeCrossPos: merge,
      summary: calcPilotRepurchase(rows, exclude, merge),
    })),
  )
}

export function buildExportJson(ctx: ExportContext): unknown {
  const baseline = evaluateSingleStore(DEFAULT_SINGLE_STORE_CONDITION).current
  const meltdown = evaluateSingleStore(MELTDOWN_CONDITION).current
  const chain = buildChainResult(ctx.chainVisitText)
  const samplesBase = getTrainingSamples(false)
  const samplesMelt = getTrainingSamples(true)

  return {
    generatedAt: new Date().toISOString(),
    activeCustomer: ctx.activeCustomerLabel ?? null,
    input: ctx.data,
    singleStore: { baseline, meltdown },
    chain: {
      opsCard: chain.opsCard,
      itCard: chain.itCard,
      activeDataset: {
        kind: ctx.datasetKind,
        csvReport: ctx.csvReport,
        orderCount: ctx.pilotOrders.length,
        comboMatrix: buildComboMatrix(ctx.pilotOrders),
        alignedStoreBreakdown: calcPilotRepurchase(ctx.pilotOrders, true, true).byStore,
      },
      pilot24Reference: {
        csvReport: evaluateCsvHealth(REALISTIC_PILOT_ORDERS, '24 笔模拟试点月订单（3 家试点店 · 2 套 POS）'),
        comboMatrix: buildComboMatrix(REALISTIC_PILOT_ORDERS),
        alignedStoreBreakdown: calcPilotRepurchase(REALISTIC_PILOT_ORDERS, true, true).byStore,
      },
      signedMetrics: ctx.signedMetrics,
      checkedCsvFields: ctx.checkedCsvFields,
    },
    training: {
      base: {
        badSample: samplesBase.badSample,
        goodSample: samplesBase.goodSample,
        badReview: reviewTraining(samplesBase.badSample, DEFAULT_SINGLE_STORE_CONDITION),
        goodReview: reviewTraining(samplesBase.goodSample, DEFAULT_SINGLE_STORE_CONDITION),
      },
      meltdown: {
        badSample: samplesMelt.badSample,
        goodSample: samplesMelt.goodSample,
        badReview: reviewTraining(samplesMelt.badSample, MELTDOWN_CONDITION),
        goodReview: reviewTraining(samplesMelt.goodSample, MELTDOWN_CONDITION),
      },
    },
  }
}
