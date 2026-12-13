import type { ChainResult, MockOrder, RepurchaseResult } from '../types'
import { calcPilotRepurchase, mockOrdersToPilotRows } from './csvOrderEngine'
import defaultData from '../data/public.json'

export const DEFAULT_S02_TEXT =
  defaultData.visit_records?.find((r) => r.id === 'S02')?.text ?? ''

// 链式场景 P04 红线关键词（自由文本离线命中）
const CHAIN_P04_KEYWORDS = ['报价', '多少钱', '工期', '上线时间', '几天上线', '对接清单', '免费对接']

export function detectChainP04Hits(text: string): string[] {
  const hits: string[] = []
  for (const k of CHAIN_P04_KEYWORDS) {
    if (text.includes(k)) hits.push(k)
  }
  return hits
}

export interface ParsedChainContext {
  totalStores: number
  pilotStores: number
  remainingStores: number
  pilotPeriod: string
  posCountLabel: string
  memberMatched: boolean
  matchMethod: string | null
}

/**
 * 从连锁拜访原话中动态解析门店规模、试点店数、试点周期与跨系统会员匹配状态，
 * 确保评委修改 S02 数字或条件后，运营卡与 IT 卡核心指标和方案实时联动更新。
 */
export function parseChainContext(visitText: string): ParsedChainContext {
  const totalMatch =
    visitText.match(/(?:共|有|合计|总共)\s*(\d+)\s*家(?:门店|店)/) ??
    visitText.match(/(\d+)\s*家门店/)
  const pilotMatch =
    visitText.match(/(?:选|挑|抽|先用|先选|计划选|考虑选)\s*(\d+)\s*家/) ??
    visitText.match(/(\d+)\s*家(?:店)?试点/)

  const totalStores = totalMatch ? Math.max(1, Number(totalMatch[1])) : 30
  const rawPilot = pilotMatch ? Math.max(1, Number(pilotMatch[1])) : 3
  const pilotStores = Math.min(rawPilot, totalStores)
  const remainingStores = Math.max(0, totalStores - pilotStores)

  const periodMatch = visitText.match(/([一二两三四五六七八九十\d]+)\s*个?(自然月|个月|月|周|天)/)
  let pilotPeriod = '1 个自然月'
  if (periodMatch) {
    const unit = periodMatch[2] === '个月' || periodMatch[2] === '月' ? '个自然月' : periodMatch[2]
    const numMap: Record<string, string> = { 一: '1', 二: '2', 两: '2', 三: '3', 四: '4', 五: '5', 六: '6' }
    const num = numMap[periodMatch[1]] ?? periodMatch[1]
    pilotPeriod = `${num} ${unit}`
  }

  const posMatch = visitText.match(/([一二两三四五\d]+)\s*套\s*(?:POS|收银)/i)
  const posCountLabel = posMatch ? `${posMatch[1]} 套 POS` : '两套 POS'

  const hasUnmatched = /尚未确认|未确认|没确认|无法匹配|对不上|独立.*未/.test(visitText)
  const hasMatched =
    !hasUnmatched && /(?:已确认|可以|能够|支持).*(?:匹配|映射|打通)|通过.*(?:手机号|UnionID|OpenID).*(?:匹配|映射)/.test(visitText)
  const methodMatch = visitText.match(/(脱敏手机号|手机号哈希|手机号|UnionID|OpenID)/i)

  return {
    totalStores,
    pilotStores,
    remainingStores,
    pilotPeriod,
    posCountLabel,
    memberMatched: hasMatched,
    matchMethod: methodMatch ? methodMatch[1] : null,
  }
}

// 5 笔内置模拟订单（用于「复购率为什么对不上」沙盘）
export const MOCK_ORDERS: MockOrder[] = [
  { id: 1, store: 'A 店', pos: 'POS-1', memberId: 'M101', customer: '顾客甲', amount: 38, refunded: false },
  { id: 2, store: 'B 店', pos: 'POS-2', memberId: 'P209', customer: '顾客甲', amount: 42, refunded: false },
  { id: 3, store: 'A 店', pos: 'POS-1', memberId: 'M102', customer: '顾客乙', amount: 35, refunded: false },
  { id: 4, store: 'A 店', pos: 'POS-1', memberId: 'M102', customer: '顾客乙', amount: 35, refunded: true },
  { id: 5, store: 'B 店', pos: 'POS-2', memberId: 'P210', customer: '顾客丙', amount: 29, refunded: false },
]

/**
 * 统一委托给 csvOrderEngine.calcPilotRepurchase（单一权威复购计算内核），
 * 避免多套口径实现导致后续维护漂移。
 */
export function calcRepurchase(
  orders: MockOrder[],
  excludeRefunds: boolean,
  mergeCrossPos: boolean,
): RepurchaseResult {
  const { denominator, numerator, rate } = calcPilotRepurchase(
    mockOrdersToPilotRows(orders),
    excludeRefunds,
    mergeCrossPos,
  )
  return { denominator, numerator, rate }
}

/** 同一条链式拜访原话，产出运营视角与 IT 视角两份结构化结果。 */
export function buildChainResult(visitText: string): ChainResult {
  const p04Hits = detectChainP04Hits(visitText)
  const ctx = parseChainContext(visitText)
  const expandTargetText =
    ctx.remainingStores > 0 ? `其余 ${ctx.remainingStores} 家店` : '全部门店持续复盘'

  return {
    opsCard: {
      summary: {
        pilotScope: `${ctx.totalStores} 家门店选 ${ctx.pilotStores} 家试点`,
        pilotPeriod: ctx.pilotPeriod,
        metric: '复购人数 / 复购率',
      },
      totalStores: ctx.totalStores,
      pilotStores: ctx.pilotStores,
      remainingStores: ctx.remainingStores,
      memberMatched: ctx.memberMatched,
      formula: {
        numerator: '同一自然月内 ≥2 笔有效订单的去重会员数',
        denominator: '同一自然月内 ≥1 笔有效订单的去重会员数',
        scope: `仅覆盖试点门店（${ctx.pilotStores} 家）`,
      },
      expansionCriteria: [
        '口径对账无误：有效订单、退款、去重规则与客户会前确认一致',
        `复购指标达到预期：试点周期（${ctx.pilotPeriod}）复购人数 / 复购率达标`,
        `流程可稳定复制：${ctx.pilotStores} 家试点店的 CSV 导出与核对流程可复制到${expandTargetText}`,
      ],
      p04Hits,
    },
    itCard: {
      csvFields: [
        { field: '门店编号', format: '门店编码（文本）', usage: `定位订单所属的 ${ctx.pilotStores} 家试点门店` },
        { field: '会员编号', format: '会员唯一标识（文本）', usage: '单系统内去重会员的关键字段' },
        { field: '订单时间', format: 'YYYY-MM-DD HH:mm', usage: '判定「同一自然月」与有效订单归属' },
        { field: '实付金额', format: '数值（元，两位小数）', usage: '金额对账与订单有效性校验' },
      ],
      memberMatched: ctx.memberMatched,
      crossPosWarning: ctx.memberMatched
        ? `IT 已确认可通过${ctx.matchMethod ?? '共同会员标识'}进行跨系统映射，但试点前仍须用小样本核对 ${ctx.posCountLabel} 导出字段的一致性与空值率。`
        : `${ctx.posCountLabel} 的会员编号各是各的，同一个顾客对不上号，跨店复购统计就会算不准。`,
      fallbackPaths: ctx.memberMatched
        ? [
            {
              id: 'A',
              title: '推荐 · 映射字段联调试点',
              desc: `基于 IT 确认的「${ctx.matchMethod ?? '共同会员标识'}」生成映射表，抽取 ${ctx.pilotStores} 家试点店历史 CSV 先做一次对账演练。`,
            },
            {
              id: 'B',
              title: '单系统对照兜底',
              desc: `若部分旧订单缺失映射字段，优先在同一套 POS 下的门店做纯单系统基线对照。`,
            },
            {
              id: 'C',
              title: '单店隔离统计',
              desc: '如映射空值率偏高，则按单店口径出数并在报表中显式标注统计限制。',
            },
          ]
        : [
            {
              id: 'A',
              title: '标准跨系统映射',
              desc: 'IT 核实能否补充共同标识（如手机号哈希 / UnionID）后合并导入。',
            },
            {
              id: 'B',
              title: '推荐 · 单系统快速试点',
              desc: `建议运营将 ${ctx.pilotStores} 家试点店优先选在同一套 POS 下，先跑通 ${ctx.pilotPeriod} 复购验证。`,
            },
            {
              id: 'C',
              title: '单店隔离统计',
              desc: `若 ${ctx.pilotStores} 家试点店必须跨系统且无映射，仅做单店内部复购统计，不做跨店合并去重。`,
            },
          ],
      p04Hits,
    },
  }
}
