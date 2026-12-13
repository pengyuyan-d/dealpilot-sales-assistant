export type CustomerKind = 'single' | 'chain'

export interface CustomerProfile {
  id: string
  code: string
  name: string
  industry: string
  kind: CustomerKind
  isOfficial?: boolean
  visitText: string
  // 单店专属初始条件
  peakStaff?: 1 | 2
  canManualRedeem?: boolean
  // 备注标签
  tag: string
}

export const DEFAULT_CUSTOMER_PROFILES: CustomerProfile[] = [
  {
    id: 'official-s01',
    code: 'S01',
    name: '茗语茶饮（写字楼单店）',
    industry: '现制茶饮',
    kind: 'single',
    isOfficial: true,
    peakStaff: 2,
    canManualRedeem: true,
    tag: '官方赛题样本',
    visitText:
      '茶饮店想让附近写字楼的客人下周再买一杯。店主不想换收银，只给三分钟看发券到核销。午间高峰有两名店员。',
  },
  {
    id: 'official-s02',
    code: 'S02',
    name: '味尚餐饮连锁（30 家门店）',
    industry: '正餐连锁',
    kind: 'chain',
    isOfficial: true,
    tag: '官方赛题样本',
    visitText:
      '餐饮连锁共 30 家门店，考虑选 3 家试点。运营想看一个月内回来消费第二次的会员数。两套 POS 都能导出订单，但会员编号独立，IT 尚未确认能否匹配。',
  },
  {
    id: 'ext-s05',
    code: 'S05',
    name: '麦香早安烘焙（社区单店）',
    industry: '社区烘焙',
    kind: 'single',
    peakStaff: 1,
    canManualRedeem: false,
    tag: '拓展实战样本',
    visitText:
      '烘焙面包店想让附近社区居民周末消费后下周再来复购。店里用美团收银机不想换系统，午间高峰只有一名店员无法手动核销，老板还顺口问了报价多少钱、几天上线。',
  },
  {
    id: 'ext-s06',
    code: 'S06',
    name: '鲜焙工坊连锁（12 家门店）',
    industry: '精品烘焙连锁',
    kind: 'chain',
    tag: '拓展实战样本',
    visitText:
      '精品烘焙连锁共 12 家门店，计划选 4 家核心店试点 2 个自然月。运营想按月复盘复购人数和复购率。两套 POS 都能导出订单，IT 已确认可通过脱敏手机号实现跨系统会员映射。',
  },
]
