import type { FactCard, FactLevel, PublicData } from '../types'

const LEVEL_LABEL: Record<FactLevel, string> = {
  green: '可承诺',
  yellow: '需核实',
  red: '严禁承诺',
}

export function getFactLevelLabel(level: FactLevel): string {
  return LEVEL_LABEL[level] ?? level
}

// 官方 FDE-03 案例的 8 条原子事实权威定义（题目语义的确定性拆解）
const ATOMIC_FACTS: FactCard[] = [
  {
    id: 'P01',
    sourceId: 'P01',
    level: 'green',
    title: '会员登记与发券',
    fact: '顾客可网页扫码登记会员；店员可在独立网页创建优惠券、设置有效期并向选定会员发放。',
    policy: '已确认可演示，可直接承诺。',
    order: 1,
  },
  {
    id: 'P02a',
    sourceId: 'P02',
    level: 'green',
    title: '网页手动核销',
    fact: '店员可在独立网页手动核销优惠券。',
    policy: '已确认可演示，可直接承诺。',
    order: 2,
  },
  {
    id: 'P02b',
    sourceId: 'P02',
    level: 'yellow',
    title: 'POS 自动抵扣',
    fact: '收银端（POS）自动抵扣需核对收银系统品牌、版本及接口权限，当前无验证结果。',
    policy: '转为待核实问题，不得口头承诺。',
    order: 3,
  },
  {
    id: 'P03a',
    sourceId: 'P03',
    level: 'green',
    title: '四字段 CSV 导入与汇总',
    fact: '支持按模板导入含门店编号、会员编号、订单时间、实付金额的 CSV 订单文件，可按门店和日期汇总。',
    policy: '已确认，可直接说明。',
    order: 4,
  },
  {
    id: 'P03b',
    sourceId: 'P03',
    level: 'yellow',
    title: '跨系统会员标识映射',
    fact: '跨系统识别同一会员需客户提供可匹配的会员标识映射，当前未确认能否匹配。',
    policy: '转为待核实问题，需客户提供映射标识。',
    order: 5,
  },
  {
    id: 'S04a',
    sourceId: 'S04',
    level: 'green',
    title: '复购口径权威公式',
    fact: '复购人数 = 同一自然月内至少两笔有效订单的去重会员数；复购率分母 = 同月至少一笔有效订单的去重会员数；全口径只覆盖试点门店。',
    policy: '直接应用该权威口径，不作改动。',
    order: 6,
  },
  {
    id: 'S04b',
    sourceId: 'S04',
    level: 'yellow',
    title: '有效订单 / 退款 / 去重规则',
    fact: '有效订单、退款剔除与去重规则由双方会前确认。',
    policy: '转为会前待确认项，不自行定义。',
    order: 7,
  },
  {
    id: 'P04',
    sourceId: 'P04',
    level: 'red',
    title: '报价 / 对接清单 / 上线工期',
    fact: '资料中未提供客户专属报价、已验证 POS 对接清单与上线工期。',
    policy: '严禁口头承诺；显式转为待收集 / 待内部确认开放项。',
    order: 8,
  },
]

// 每个源卡号贡献的原子事实（按拆解顺序）
const SOURCE_ATOMIC_MAP: Record<string, string[]> = {
  P01: ['P01'],
  P02: ['P02a', 'P02b'],
  P03: ['P03a', 'P03b'],
  S04: ['S04a', 'S04b'],
  P04: ['P04'],
}

const byId = new Map(ATOMIC_FACTS.map((f) => [f.id, f]))

/**
 * 在不修改原始 public.json 结构的前提下，将其解析为原子级事实卡片。
 * 已知源卡按权威语义拆分为 8 条；自定义/未知卡片做兼容兜底，不崩溃。
 */
export function parseFactLedger(data: PublicData | null | undefined): FactCard[] {
  if (!data) return []
  const result: FactCard[] = []
  let fallbackOrder = 1000

  const pushAtomic = (id: string, sourceText: string) => {
    const t = byId.get(id)
    if (!t) return
    result.push({ ...t, sourceText })
  }

  for (const card of data.product_cards ?? []) {
    const ids = SOURCE_ATOMIC_MAP[card.id]
    if (ids?.length) {
      ids.forEach((id) => pushAtomic(id, card.text))
    } else {
      result.push({
        id: card.id,
        sourceId: card.id,
        level: 'yellow',
        title: `未识别能力卡 ${card.id}`,
        fact: card.text || '（空）',
        policy: '未匹配内置分级规则，默认按「需核实」处理，请人工确认。',
        order: fallbackOrder++,
        sourceText: card.text,
      })
    }
  }

  const metric = data.metric_rule
  if (metric) {
    const ids = SOURCE_ATOMIC_MAP[metric.id]
    if (ids?.length) {
      ids.forEach((id) => pushAtomic(id, metric.text))
    } else {
      result.push({
        id: metric.id,
        sourceId: metric.id,
        level: 'yellow',
        title: `未识别指标规则 ${metric.id}`,
        fact: metric.text || '（空）',
        policy: '未匹配内置分级规则，默认按「需核实」处理。',
        order: fallbackOrder++,
        sourceText: metric.text,
      })
    }
  }

  return result.sort((a, b) => a.order - b.order)
}
