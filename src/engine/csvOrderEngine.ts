import type { MockOrder } from '../types'

export interface PilotOrderRow {
  id: number
  storeCode: string
  storeName: string
  pos: string
  memberId: string
  phoneMask: string // 跨系统共同标识（脱敏手机号）
  orderTime: string
  amount: number
  refunded: boolean
}

export interface CsvHealthReport {
  sourceLabel: string
  totalRows: number
  validFormatRows: number
  missingColumns: string[]
  invalidTimeRows: number
  invalidAmountRows: number
  emptyMemberRows: number
  refundRows: number
  posSystems: string[]
  storeCount: number
  phoneMappingCoverage: number // 0..1
  passed: boolean
}

export interface StoreRepurchaseRow {
  storeCode: string
  storeName: string
  posSet: string[]
  validOrderCount: number
  gmv: number
  denominator: number
  numerator: number
  rate: number
}

export interface PilotRepurchaseSummary {
  totalValidOrders: number
  totalGmv: number
  denominator: number
  numerator: number
  rate: number
  byStore: StoreRepurchaseRow[]
}

export const REQUIRED_CSV_HEADERS = ['门店编号', '会员编号', '订单时间', '实付金额'] as const

/**
 * 24 笔贴近真实餐饮连锁试点月（1 个自然月、3 家试点门店、两套 POS）的模拟订单数据：
 * - 涵盖浦东世纪大道店（POS-1）、静安嘉里店（POS-2）、徐汇美罗城店（POS-1）
 * - 包含跨 POS 同顾客消费（例如 138****1001 在 POS-1 为 M1001、在 POS-2 为 P2001）
 * - 包含 3 笔退款订单（用于真实演示 S04b 退款剔除对分母/分子的影响）
 */
export const REALISTIC_PILOT_ORDERS: PilotOrderRow[] = [
  { id: 1, storeCode: 'SH001', storeName: '浦东世纪大道店', pos: 'POS-1', memberId: 'M1001', phoneMask: '138****1001', orderTime: '2026-10-02 12:14', amount: 46.5, refunded: false },
  { id: 2, storeCode: 'SH002', storeName: '静安嘉里店', pos: 'POS-2', memberId: 'P2001', phoneMask: '138****1001', orderTime: '2026-10-09 12:31', amount: 52.0, refunded: false },
  { id: 3, storeCode: 'SH001', storeName: '浦东世纪大道店', pos: 'POS-1', memberId: 'M1002', phoneMask: '139****2042', orderTime: '2026-10-03 11:52', amount: 38.0, refunded: false },
  { id: 4, storeCode: 'SH001', storeName: '浦东世纪大道店', pos: 'POS-1', memberId: 'M1002', phoneMask: '139****2042', orderTime: '2026-10-03 11:58', amount: 38.0, refunded: true },
  { id: 5, storeCode: 'SH001', storeName: '浦东世纪大道店', pos: 'POS-1', memberId: 'M1003', phoneMask: '136****3318', orderTime: '2026-10-04 18:10', amount: 64.0, refunded: false },
  { id: 6, storeCode: 'SH001', storeName: '浦东世纪大道店', pos: 'POS-1', memberId: 'M1003', phoneMask: '136****3318', orderTime: '2026-10-14 18:22', amount: 59.5, refunded: false },
  { id: 7, storeCode: 'SH001', storeName: '浦东世纪大道店', pos: 'POS-1', memberId: 'M1003', phoneMask: '136****3318', orderTime: '2026-10-25 12:40', amount: 42.0, refunded: false },
  { id: 8, storeCode: 'SH002', storeName: '静安嘉里店', pos: 'POS-2', memberId: 'P2002', phoneMask: '137****4409', orderTime: '2026-10-05 12:08', amount: 35.0, refunded: false },
  { id: 9, storeCode: 'SH002', storeName: '静安嘉里店', pos: 'POS-2', memberId: 'P2002', phoneMask: '137****4409', orderTime: '2026-10-19 12:15', amount: 39.0, refunded: false },
  { id: 10, storeCode: 'SH002', storeName: '静安嘉里店', pos: 'POS-2', memberId: 'P2003', phoneMask: '150****5512', orderTime: '2026-10-06 13:02', amount: 44.0, refunded: false },
  { id: 11, storeCode: 'SH003', storeName: '徐汇美罗城店', pos: 'POS-1', memberId: 'M1004', phoneMask: '150****5512', orderTime: '2026-10-16 12:47', amount: 48.0, refunded: false },
  { id: 12, storeCode: 'SH003', storeName: '徐汇美罗城店', pos: 'POS-1', memberId: 'M1005', phoneMask: '158****6620', orderTime: '2026-10-07 12:20', amount: 32.0, refunded: false },
  { id: 13, storeCode: 'SH003', storeName: '徐汇美罗城店', pos: 'POS-1', memberId: 'M1005', phoneMask: '158****6620', orderTime: '2026-10-18 12:35', amount: 36.5, refunded: false },
  { id: 14, storeCode: 'SH003', storeName: '徐汇美罗城店', pos: 'POS-1', memberId: 'M1006', phoneMask: '186****7731', orderTime: '2026-10-08 19:05', amount: 55.0, refunded: false },
  { id: 15, storeCode: 'SH003', storeName: '徐汇美罗城店', pos: 'POS-1', memberId: 'M1006', phoneMask: '186****7731', orderTime: '2026-10-08 19:12', amount: 55.0, refunded: true },
  { id: 16, storeCode: 'SH001', storeName: '浦东世纪大道店', pos: 'POS-1', memberId: 'M1007', phoneMask: '188****8842', orderTime: '2026-10-10 12:18', amount: 29.0, refunded: false },
  { id: 17, storeCode: 'SH002', storeName: '静安嘉里店', pos: 'POS-2', memberId: 'P2004', phoneMask: '188****8842', orderTime: '2026-10-22 12:26', amount: 33.0, refunded: false },
  { id: 18, storeCode: 'SH002', storeName: '静安嘉里店', pos: 'POS-2', memberId: 'P2005', phoneMask: '135****9910', orderTime: '2026-10-11 11:45', amount: 41.0, refunded: false },
  { id: 19, storeCode: 'SH002', storeName: '静安嘉里店', pos: 'POS-2', memberId: 'P2005', phoneMask: '135****9910', orderTime: '2026-10-11 11:51', amount: 41.0, refunded: true },
  { id: 20, storeCode: 'SH003', storeName: '徐汇美罗城店', pos: 'POS-1', memberId: 'M1008', phoneMask: '131****2204', orderTime: '2026-10-12 12:55', amount: 49.0, refunded: false },
  { id: 21, storeCode: 'SH001', storeName: '浦东世纪大道店', pos: 'POS-1', memberId: 'M1009', phoneMask: '133****3307', orderTime: '2026-10-15 12:11', amount: 37.5, refunded: false },
  { id: 22, storeCode: 'SH001', storeName: '浦东世纪大道店', pos: 'POS-1', memberId: 'M1009', phoneMask: '133****3307', orderTime: '2026-10-27 12:04', amount: 40.0, refunded: false },
  { id: 23, storeCode: 'SH003', storeName: '徐汇美罗城店', pos: 'POS-1', memberId: 'M1010', phoneMask: '139****4415', orderTime: '2026-10-20 18:40', amount: 62.0, refunded: false },
  { id: 24, storeCode: 'SH002', storeName: '静安嘉里店', pos: 'POS-2', memberId: 'P2006', phoneMask: '152****5528', orderTime: '2026-10-24 12:33', amount: 34.0, refunded: false },
]

export function mockOrdersToPilotRows(orders: MockOrder[]): PilotOrderRow[] {
  const phoneMap: Record<string, string> = {
    顾客甲: '138****0001',
    顾客乙: '139****0002',
    顾客丙: '136****0003',
  }
  return orders.map((o) => ({
    id: o.id,
    storeCode: o.store,
    storeName: o.store,
    pos: o.pos,
    memberId: o.memberId,
    phoneMask: phoneMap[o.customer] ?? o.customer,
    orderTime: `2026-10-0${o.id} 12:1${o.id}`,
    amount: o.amount,
    refunded: o.refunded,
  }))
}

const TIME_RE = /^\d{4}[-/]\d{1,2}[-/]\d{1,2}(?:[ T]\d{1,2}:\d{2}(?::\d{2})?)?$/

export function evaluateCsvHealth(
  rows: PilotOrderRow[],
  sourceLabel: string,
  missingColumns: string[] = [],
): CsvHealthReport {
  let invalidTimeRows = 0
  let invalidAmountRows = 0
  let emptyMemberRows = 0
  let refundRows = 0
  let mappedRows = 0
  const posSet = new Set<string>()
  const storeSet = new Set<string>()

  for (const r of rows) {
    if (!TIME_RE.test(r.orderTime.trim())) invalidTimeRows += 1
    if (!Number.isFinite(r.amount) || r.amount < 0) invalidAmountRows += 1
    if (!r.memberId.trim()) emptyMemberRows += 1
    if (r.refunded) refundRows += 1
    if (r.phoneMask.trim()) mappedRows += 1
    if (r.pos.trim()) posSet.add(r.pos.trim())
    if (r.storeCode.trim()) storeSet.add(r.storeCode.trim())
  }

  const badRowCount = Math.max(invalidTimeRows, invalidAmountRows, emptyMemberRows)
  const validFormatRows = Math.max(0, rows.length - badRowCount)
  const phoneMappingCoverage = rows.length ? mappedRows / rows.length : 0
  const passed = missingColumns.length === 0 && invalidTimeRows === 0 && invalidAmountRows === 0 && emptyMemberRows === 0

  return {
    sourceLabel,
    totalRows: rows.length,
    validFormatRows,
    missingColumns,
    invalidTimeRows,
    invalidAmountRows,
    emptyMemberRows,
    refundRows,
    posSystems: Array.from(posSet),
    storeCount: storeSet.size,
    phoneMappingCoverage,
    passed,
  }
}

/**
 * 解析用户上传的 CSV 文本，支持中文表头（门店编号、会员编号、订单时间、实付金额）
 * 以及可选扩展列（POS系统、脱敏手机号/共同标识、订单状态/是否退款）。
 */
export function parseUploadedCsv(csvText: string, fileName: string): {
  rows: PilotOrderRow[]
  report: CsvHealthReport
} {
  const clean = csvText.replace(/^\uFEFF/, '').trim()
  const lines = clean.split(/\r?\n/).filter((l) => l.trim().length > 0)
  if (lines.length < 2) {
    return {
      rows: [],
      report: evaluateCsvHealth([], fileName, [...REQUIRED_CSV_HEADERS]),
    }
  }

  const headers = lines[0].split(',').map((h) => h.trim().replace(/^"|"$/g, ''))
  const idxOf = (names: string[]) => headers.findIndex((h) => names.some((n) => h.includes(n)))

  const storeIdx = idxOf(['门店编号', '门店'])
  const storeNameIdx = idxOf(['门店名称'])
  const memberIdx = idxOf(['会员编号', '会员ID', '会员'])
  const timeIdx = idxOf(['订单时间', '下单时间', '时间'])
  const amountIdx = idxOf(['实付金额', '实付', '金额'])
  const posIdx = idxOf(['POS系统', 'POS', '收银'])
  const phoneIdx = idxOf(['脱敏手机号', '手机号', '共同标识', '实际顾客'])
  const statusIdx = idxOf(['订单状态', '是否退款', '状态'])

  const missingColumns: string[] = []
  if (storeIdx === -1) missingColumns.push('门店编号')
  if (memberIdx === -1) missingColumns.push('会员编号')
  if (timeIdx === -1) missingColumns.push('订单时间')
  if (amountIdx === -1) missingColumns.push('实付金额')

  const rows: PilotOrderRow[] = []
  for (let i = 1; i < lines.length; i++) {
    const cols = lines[i].split(',').map((c) => c.trim().replace(/^"|"$/g, ''))
    const storeCode = storeIdx >= 0 ? cols[storeIdx] ?? '' : ''
    const storeName = storeNameIdx >= 0 && cols[storeNameIdx] ? cols[storeNameIdx] : storeCode || `门店${i}`
    const memberId = memberIdx >= 0 ? cols[memberIdx] ?? '' : ''
    const orderTime = timeIdx >= 0 ? cols[timeIdx] ?? '' : ''
    const rawAmount = amountIdx >= 0 ? cols[amountIdx] ?? '' : ''
    const amount = Number(rawAmount.replace(/[¥￥,]/g, ''))
    const pos = posIdx >= 0 && cols[posIdx] ? cols[posIdx] : 'POS-1'
    const phoneMask = phoneIdx >= 0 && cols[phoneIdx] ? cols[phoneIdx] : ''
    const statusRaw = statusIdx >= 0 ? cols[statusIdx] ?? '' : ''
    const refunded = /退款|已退|true|1/i.test(statusRaw)

    rows.push({
      id: i,
      storeCode,
      storeName,
      pos,
      memberId,
      phoneMask,
      orderTime,
      amount: Number.isFinite(amount) ? amount : NaN,
      refunded,
    })
  }

  return {
    rows,
    report: evaluateCsvHealth(rows, fileName, missingColumns),
  }
}

export function calcPilotRepurchase(
  rows: PilotOrderRow[],
  excludeRefunds: boolean,
  mergeCrossPos: boolean,
): PilotRepurchaseSummary {
  const valid = rows.filter((r) => (excludeRefunds ? !r.refunded : true))
  const globalCounts = new Map<string, number>()
  let totalGmv = 0

  const storeBuckets = new Map<string, { name: string; pos: Set<string>; orders: PilotOrderRow[] }>()

  for (const r of valid) {
    const key = mergeCrossPos && r.phoneMask.trim() ? r.phoneMask.trim() : r.memberId.trim() || `ANON-${r.id}`
    globalCounts.set(key, (globalCounts.get(key) ?? 0) + 1)
    if (Number.isFinite(r.amount)) totalGmv += r.amount

    const sKey = r.storeCode || r.storeName
    if (!storeBuckets.has(sKey)) {
      storeBuckets.set(sKey, { name: r.storeName || sKey, pos: new Set(), orders: [] })
    }
    const bucket = storeBuckets.get(sKey)!
    if (r.pos) bucket.pos.add(r.pos)
    bucket.orders.push(r)
  }

  let denominator = 0
  let numerator = 0
  globalCounts.forEach((c) => {
    if (c >= 1) denominator += 1
    if (c >= 2) numerator += 1
  })

  const byStore: StoreRepurchaseRow[] = Array.from(storeBuckets.entries()).map(([storeCode, b]) => {
    const counts = new Map<string, number>()
    let gmv = 0
    for (const o of b.orders) {
      const k = mergeCrossPos && o.phoneMask.trim() ? o.phoneMask.trim() : o.memberId.trim() || `ANON-${o.id}`
      counts.set(k, (counts.get(k) ?? 0) + 1)
      if (Number.isFinite(o.amount)) gmv += o.amount
    }
    let den = 0
    let num = 0
    counts.forEach((c) => {
      if (c >= 1) den += 1
      if (c >= 2) num += 1
    })
    return {
      storeCode,
      storeName: b.name,
      posSet: Array.from(b.pos),
      validOrderCount: b.orders.length,
      gmv,
      denominator: den,
      numerator: num,
      rate: den === 0 ? 0 : num / den,
    }
  })

  return {
    totalValidOrders: valid.length,
    totalGmv,
    denominator,
    numerator,
    rate: denominator === 0 ? 0 : numerator / denominator,
    byStore,
  }
}

export function generateCsvTemplateContent(): string {
  const header = '门店编号,门店名称,POS系统,会员编号,脱敏手机号,订单时间,实付金额,订单状态'
  const lines = REALISTIC_PILOT_ORDERS.map(
    (r) =>
      `${r.storeCode},${r.storeName},${r.pos},${r.memberId},${r.phoneMask},${r.orderTime},${r.amount.toFixed(2)},${r.refunded ? '已退款' : '有效'}`,
  )
  return '\uFEFF' + [header, ...lines].join('\n')
}
