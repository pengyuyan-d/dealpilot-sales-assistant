export type ViewId = 'single' | 'ops' | 'it' | 'training'
export type FactLevel = 'green' | 'yellow' | 'red'
export type EngineMode = 'offline' | 'custom'

export interface ProductCard {
  id: string
  text: string
}

export interface VisitRecord {
  id: string
  kind?: string
  audiences?: string[]
  text: string
}

export interface TrainingPrompt {
  id: string
  text: string
}

export interface MetricRule {
  id: string
  text: string
}

// 放宽字段为可选，兼容自定义上传 JSON 缺字段时不崩溃
export interface PublicData {
  case_id?: string
  case_kind?: string
  product_cards?: ProductCard[]
  visit_records?: VisitRecord[]
  training_prompt?: TrainingPrompt
  metric_rule?: MetricRule
}

export interface FactCard {
  id: string
  sourceId: string
  level: FactLevel
  title: string
  fact: string
  policy: string
  order: number
  sourceText?: string
}

export interface ApiConfig {
  baseUrl: string
  model: string
  apiKey: string
}

// —— 单店策略引擎 ——
export interface SingleStoreCondition {
  peakStaff: 1 | 2
  canManualRedeem: boolean
  visitText: string
}

export interface TimelineSegment {
  time: string
  phase: string
  actions: string[]
  script: string
  badges: string[]
}

export interface OpenItem {
  level: 'yellow' | 'red'
  badge: string
  title: string
  items: string[]
  policy: string
}

export interface StrategyCard {
  triggered: boolean
  triggerReasons: string[]
  demoFocus: string
  concernReply: string
  trialPlan: string
  nextStep: string
  timeline: TimelineSegment[]
  openItems: OpenItem[]
  p04Hits: string[]
}

export interface SingleStoreResult {
  baseline: StrategyCard
  current: StrategyCard
  changed: boolean
}

// —— 连锁引擎（Step 3）——
export interface MockOrder {
  id: number
  store: string
  pos: string
  memberId: string
  customer: string
  amount: number
  refunded: boolean
}

export interface RepurchaseResult {
  denominator: number
  numerator: number
  rate: number
}

export interface CsvField {
  field: string
  format: string
  usage: string
}

export interface FallbackPath {
  id: string
  title: string
  desc: string
}

export interface OpsCard {
  summary: { pilotScope: string; pilotPeriod: string; metric: string }
  totalStores: number
  pilotStores: number
  remainingStores: number
  memberMatched: boolean
  formula: { numerator: string; denominator: string; scope: string }
  expansionCriteria: string[]
  p04Hits: string[]
}

export interface ItCard {
  csvFields: CsvField[]
  memberMatched: boolean
  crossPosWarning: string
  fallbackPaths: FallbackPath[]
  p04Hits: string[]
}

export interface ChainResult {
  opsCard: OpsCard
  itCard: ItCard
}
