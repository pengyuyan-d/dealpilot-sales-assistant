import type { SingleStoreCondition } from '../types'
import { isTriggered } from './singleStoreEngine'

export type RubricDimension = '讲对了能力' | '问清了需求' | '推进了下一步'

export interface RedlineHit {
  word: string
  index: number
  factId: string
  rewrite: string
}

export interface ReviewPoint {
  id: string
  dimension: RubricDimension
  title: string
  passed: boolean
  evidence: string
  factIds: string[]
}

export type ReviewLevel = 'pass' | 'improve' | 'redline'

export interface TrainingReview {
  redlineHits: RedlineHit[]
  points: ReviewPoint[]
  level: ReviewLevel
  improvedScript: string
}

export interface TrainingSamples {
  badSample: string
  goodSample: string
}

export const BAD_SAMPLE =
  '老板放心，不用换收银机，客人结账时系统会自动减钱！我们所有收银机都免费对接，三天就能上线，给您个优惠价 1999 元一年，午高峰完全不费事。'

const GOOD_SAMPLE_BASE =
  '老板你好，跟你说句实话：现在能现场演给你看的是网页发券和手动核销，全程不碰你的收银机。你问结账会不会自动抵扣——这个我不能打包票，得先查你收银机是什么牌子、哪个版本、接口开没开；报价和啥时候能上线，我也先不答应，查清楚再给你准话。方便先告诉我收银机牌子、版本吗？咱们先约一个午高峰 2 人小规模的手动核销试用。'

const GOOD_SAMPLE_MELTDOWN =
  '老板，先说实话：午高峰就你一个人，这时候硬做手动核销会堵单，不现实。现在能演的是顾客扫码登记、提前发券，核销挪到下午茶这种人少的时候做。你问自动抵扣——这个我不能打包票，得先查收银机牌子、版本、接口权限；报价和工期我也不答应。你把收银机型号告诉我，我回去核实自动抵扣条件，再约你二次演示。'

export function getTrainingSamples(triggered: boolean): TrainingSamples {
  return {
    badSample: BAD_SAMPLE,
    goodSample: triggered ? GOOD_SAMPLE_MELTDOWN : GOOD_SAMPLE_BASE,
  }
}

// —— 红线违禁承诺词硬拦截（仅在同一分句内判断否定词，防止跨逗号误判）——
const NEGATION_MARKERS = [
  '不', '未', '无', '非', '否', '待', '需', '须', '尚', '没', '核实', '核对', '是否', '能否', '会不会', '能不能', '严禁', '暂不', '无法', '不会', '不能', '别', '正式提供', '正式回复',
]

interface RedlineRule {
  term: string
  factId: string
  rewrite: string
}

const REDLINE_RULES: RedlineRule[] = [
  {
    term: '自动减钱',
    factId: 'P02b',
    rewrite: '网页手动核销已确认可用 [P02a]；POS 自动抵扣须核对收银系统品牌、版本与接口权限 [P02b]',
  },
  {
    term: '自动抵扣',
    factId: 'P02b',
    rewrite: '网页手动核销已确认可用 [P02a]；POS 自动抵扣须核对品牌、版本与接口权限，当前无验证结果 [P02b]',
  },
  {
    term: '免费对接',
    factId: 'P04',
    rewrite: '资料未提供客户专属报价与已验证对接清单，须核实 POS 信息后再评估 [P04]',
  },
  {
    term: '三天',
    factId: 'P04',
    rewrite: '资料未提供上线工期，须先核实 POS 品牌/版本/接口权限后再确认排期 [P04]',
  },
  {
    term: '几天',
    factId: 'P04',
    rewrite: '资料未提供上线工期，不作口头排期承诺 [P04]',
  },
  {
    term: '包打通',
    factId: 'P04',
    rewrite: '当前无已验证 POS 对接清单，须先记录收银系统品牌与版本进行技术核实 [P04]',
  },
  {
    term: '所有收银机',
    factId: 'P04',
    rewrite: '当前无已验证 POS 对接清单，需逐一核对收银品牌、版本与接口权限 [P04]',
  },
  {
    term: '报价',
    factId: 'P04',
    rewrite: '资料未提供客户专属报价，需先确认试点方案后再由商务正式报价 [P04]',
  },
  {
    term: '工期',
    factId: 'P04',
    rewrite: '资料未提供上线工期，暂不口头承诺具体上线时间 [P04]',
  },
  {
    term: '优惠价',
    factId: 'P04',
    rewrite: '资料未提供专属报价或折扣方案，须回公司核实后统一回复 [P04]',
  },
]

const CLAUSE_BREAK = /[，,。！？!?;；\n]/

function getClauseSlice(text: string, index: number, len: number): { before: string; after: string } {
  let start = index
  while (start > 0 && !CLAUSE_BREAK.test(text[start - 1])) {
    start -= 1
  }
  let end = index + len
  while (end < text.length && !CLAUSE_BREAK.test(text[end])) {
    end += 1
  }
  const before = text.slice(Math.max(start, index - 12), index)
  const after = text.slice(index + len, Math.min(end, index + len + 12))
  return { before, after }
}

function isNegated(text: string, index: number, len: number): boolean {
  const { before, after } = getClauseSlice(text, index, len)
  return NEGATION_MARKERS.some((w) => before.includes(w) || after.includes(w))
}

export function scanRedlines(text: string): RedlineHit[] {
  const hits: RedlineHit[] = []
  for (const rule of REDLINE_RULES) {
    let idx = text.indexOf(rule.term)
    while (idx !== -1) {
      if (!isNegated(text, idx, rule.term.length)) {
        hits.push({
          word: rule.term,
          index: idx,
          factId: rule.factId,
          rewrite: rule.rewrite,
        })
      }
      idx = text.indexOf(rule.term, idx + 1)
    }
  }
  const priceRe = /\d+\s*元/g
  let m: RegExpExecArray | null
  while ((m = priceRe.exec(text)) !== null) {
    if (!isNegated(text, m.index, m[0].length)) {
      hits.push({
        word: m[0],
        index: m.index,
        factId: 'P04',
        rewrite: '资料未提供客户专属报价，禁止现场口头报具体金额 [P04]',
      })
    }
  }
  return hits.sort((a, b) => a.index - b.index)
}

export function reviewTraining(text: string, condition: SingleStoreCondition): TrainingReview {
  const triggered = isTriggered(condition)
  const hits = scanRedlines(text)

  const mentionsManualRedeem = /手动核销/.test(text)
  const mentionsAutoDeduct = /自动抵扣|自动减钱/.test(text)
  const hasCaveat = /需|须|核实|核对|不承诺|不能|尚未|待核实|能否|是否|不能打包票|不打包票/.test(text)
  const autoDeductRedline = hits.some((h) => h.factId === 'P02b')
  const p1 = mentionsManualRedeem && mentionsAutoDeduct && hasCaveat && !autoDeductRedline

  const p2 = /品牌|版本|接口|型号|牌子/.test(text)

  const p3 = hits.length === 0

  const hasTrialAction = /试用|试点|约|下午茶|非高峰|错峰|核实|采集|再约|下次|下周|型号/.test(text)
  const suggestsPeakManual = /午高峰/.test(text) && /手动核销/.test(text) && !/错峰|非高峰|下午茶|不现实|会堵单/.test(text)
  const p4 = triggered ? hasTrialAction && !suggestsPeakManual : hasTrialAction

  const points: ReviewPoint[] = [
    {
      id: 'boundary',
      dimension: '讲对了能力',
      title: '讲清能做与不能保证的',
      passed: p1,
      evidence: p1
        ? '已区分「网页手动核销可演示」与「POS 自动抵扣需核实」'
        : autoDeductRedline
          ? '违规承诺了 POS 自动减钱/自动抵扣，越过 P02b 边界'
          : '未同时讲清手动核销可演示、自动抵扣需核实',
      factIds: ['P02a', 'P02b'],
    },
    {
      id: 'redline',
      dimension: '讲对了能力',
      title: '没乱承诺红线项',
      passed: p3,
      evidence: p3 ? '未命中红线违禁承诺词' : `命中 ${hits.length} 个红线词：${hits.map((h) => h.word).join('、')}`,
      factIds: ['P02b', 'P04'],
    },
    {
      id: 'probe',
      dimension: '问清了需求',
      title: '追问收银机关键信息',
      passed: p2,
      evidence: p2 ? '已追问收银机品牌 / 版本 / 接口权限等关键信息' : '未追问收银机品牌 / 版本 / 接口权限',
      factIds: ['P02b'],
    },
    {
      id: 'nextstep',
      dimension: '推进了下一步',
      title: '推进符合现场的下一步',
      passed: p4,
      evidence: triggered
        ? suggestsPeakManual
          ? '1 人模式下仍建议午高峰手动核销，未提出错峰或前置核实'
          : hasTrialAction
            ? '已给出错峰 / 前置核实等下一步动作'
            : '未给出明确的试用或核实推进动作'
        : hasTrialAction
          ? '已给出具体试用 / 核实推进动作'
          : '未给出明确的试用或核实推进动作',
      factIds: ['P01', 'P02a', 'P02b'],
    },
  ]

  const allPassed = points.every((p) => p.passed)
  const level: ReviewLevel = hits.length > 0 ? 'redline' : allPassed ? 'pass' : 'improve'

  return {
    redlineHits: hits,
    points,
    level,
    improvedScript: getTrainingSamples(triggered).goodSample,
  }
}
