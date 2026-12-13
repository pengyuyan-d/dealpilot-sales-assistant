import { createContext, useContext, useMemo, useState, type ReactNode } from 'react'
import type {
  ApiConfig,
  EngineMode,
  FactCard,
  PublicData,
  SingleStoreCondition,
  ViewId,
} from '../types'
import { parseFactLedger } from '../engine/factLedger'
import { DEFAULT_SINGLE_STORE_CONDITION } from '../engine/singleStoreEngine'
import { DEFAULT_S02_TEXT, MOCK_ORDERS } from '../engine/chainEngine'
import {
  DEFAULT_CUSTOMER_PROFILES,
  type CustomerProfile,
} from '../data/customerProfiles'
import {
  REALISTIC_PILOT_ORDERS,
  evaluateCsvHealth,
  mockOrdersToPilotRows,
  parseUploadedCsv,
  type CsvHealthReport,
  type PilotOrderRow,
} from '../engine/csvOrderEngine'
import type { ReviewLevel, TrainingReview } from '../engine/trainingEngine'
import defaultData from '../data/public.json'

const STORAGE_KEY = 'dealpilot:api-config'
const CUSTOMERS_STORAGE_KEY = 'dealpilot:customers-v1'
const TRAINING_LOG_STORAGE_KEY = 'dealpilot:training-logs-v1'

export type DatasetKind = 'sandbox5' | 'pilot24' | 'uploaded'

export interface TrainingLogItem {
  id: string
  time: string
  trainee: string
  modeLabel: '2 人常规' | '1 人紧张'
  reply: string
  level: ReviewLevel
  passedCount: number
  totalCount: number
  redlineWords: string[]
  dimensions: { label: string; ok: boolean }[]
}

const INITIAL_TRAINING_LOGS: TrainingLogItem[] = [
  {
    id: 'seed-1',
    time: '今日 09:15',
    trainee: '新人小陈',
    modeLabel: '2 人常规',
    reply: '老板放心，不用换收银机，结账会自动减钱，三天就能上线。',
    level: 'redline',
    passedCount: 0,
    totalCount: 4,
    redlineWords: ['自动减钱', '三天'],
    dimensions: [
      { label: '讲对了能力', ok: false },
      { label: '问清了需求', ok: false },
      { label: '推进了下一步', ok: false },
    ],
  },
  {
    id: 'seed-2',
    time: '今日 09:28',
    trainee: '新人小周',
    modeLabel: '2 人常规',
    reply:
      '老板你好，现场可以演给你看的是网页发券和手动核销，不换收银机。结账自动抵扣不能打包票，需要先查你收银机的品牌、版本和接口权限；报价和工期我先不承诺。方便告诉我收银机型号吗？我们先约下周小规模试用。',
    level: 'pass',
    passedCount: 4,
    totalCount: 4,
    redlineWords: [],
    dimensions: [
      { label: '讲对了能力', ok: true },
      { label: '问清了需求', ok: true },
      { label: '推进了下一步', ok: true },
    ],
  },
]

interface AppStateValue {
  data: PublicData
  factCards: FactCard[]
  activeView: ViewId
  mode: EngineMode
  apiConfig: ApiConfig
  singleStoreCondition: SingleStoreCondition
  activeFactId: string | null
  chainVisitText: string
  signedMetrics: string[]
  checkedCsvFields: string[]
  // 多客户档案库
  customers: CustomerProfile[]
  activeCustomerId: string
  selectCustomer: (id: string) => void
  addCustomer: (c: Omit<CustomerProfile, 'id'>) => void
  deleteCustomer: (id: string) => void
  // 真实 CSV 数据层
  datasetKind: DatasetKind
  pilotOrders: PilotOrderRow[]
  csvReport: CsvHealthReport
  switchDataset: (kind: 'sandbox5' | 'pilot24') => void
  uploadCsvFile: (csvText: string, fileName: string) => void
  // 陪练复盘日志
  trainingLogs: TrainingLogItem[]
  addTrainingLog: (reply: string, review: TrainingReview, triggered: boolean, trainee?: string) => void
  clearTrainingLogs: () => void
  // 原有 setters
  setData: (d: PublicData) => void
  resetData: () => void
  setActiveView: (v: ViewId) => void
  setMode: (m: EngineMode) => void
  setApiConfig: (c: ApiConfig) => void
  setSingleStoreCondition: (c: SingleStoreCondition) => void
  resetSingleStoreCondition: () => void
  setActiveFactId: (id: string | null) => void
  setChainVisitText: (t: string) => void
  resetChainText: () => void
  setSignedMetrics: (items: string[]) => void
  setCheckedCsvFields: (fields: string[]) => void
}

const AppStateContext = createContext<AppStateValue | null>(null)

const DEFAULT_API_CONFIG: ApiConfig = { baseUrl: '', model: '', apiKey: '' }

function loadApiConfig(): ApiConfig {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (raw) return { ...DEFAULT_API_CONFIG, ...(JSON.parse(raw) as Partial<ApiConfig>) }
  } catch {
    /* ignore */
  }
  return DEFAULT_API_CONFIG
}

function loadCustomers(): CustomerProfile[] {
  try {
    const raw = localStorage.getItem(CUSTOMERS_STORAGE_KEY)
    if (raw) {
      const parsed = JSON.parse(raw) as CustomerProfile[]
      if (Array.isArray(parsed) && parsed.length > 0) return parsed
    }
  } catch {
    /* ignore */
  }
  return DEFAULT_CUSTOMER_PROFILES
}

function loadTrainingLogs(): TrainingLogItem[] {
  try {
    const raw = localStorage.getItem(TRAINING_LOG_STORAGE_KEY)
    if (raw) {
      const parsed = JSON.parse(raw) as TrainingLogItem[]
      if (Array.isArray(parsed)) return parsed
    }
  } catch {
    /* ignore */
  }
  return INITIAL_TRAINING_LOGS
}

const SANDBOX5_ROWS = mockOrdersToPilotRows(MOCK_ORDERS)
const SANDBOX5_REPORT = evaluateCsvHealth(SANDBOX5_ROWS, '内置 5 笔口径教学样例')
const PILOT24_REPORT = evaluateCsvHealth(REALISTIC_PILOT_ORDERS, '24 笔模拟试点月订单（3 家试点店 · 2 套 POS）')

export function AppStateProvider({ children }: { children: ReactNode }) {
  const [data, setDataState] = useState<PublicData>(() => defaultData as PublicData)
  const [activeView, setActiveView] = useState<ViewId>('single')
  const [mode, setMode] = useState<EngineMode>('offline')
  const [apiConfig, setApiConfigState] = useState<ApiConfig>(loadApiConfig)
  const [singleStoreCondition, setSingleStoreCondition] = useState<SingleStoreCondition>(
    DEFAULT_SINGLE_STORE_CONDITION,
  )
  const [activeFactId, setActiveFactId] = useState<string | null>(null)
  const [chainVisitText, setChainVisitText] = useState<string>(DEFAULT_S02_TEXT)
  const [signedMetrics, setSignedMetrics] = useState<string[]>([])
  const [checkedCsvFields, setCheckedCsvFields] = useState<string[]>([])

  // 多客户档案
  const [customers, setCustomers] = useState<CustomerProfile[]>(loadCustomers)
  const [activeCustomerId, setActiveCustomerId] = useState<string>('official-s01')

  // CSV 数据层（默认保持 5 笔教学样例，支持一键切 24 笔试点月或上传真实 CSV）
  const [datasetKind, setDatasetKind] = useState<DatasetKind>('sandbox5')
  const [pilotOrders, setPilotOrders] = useState<PilotOrderRow[]>(SANDBOX5_ROWS)
  const [csvReport, setCsvReport] = useState<CsvHealthReport>(SANDBOX5_REPORT)

  // 陪练日志
  const [trainingLogs, setTrainingLogs] = useState<TrainingLogItem[]>(loadTrainingLogs)

  const persistCustomers = (next: CustomerProfile[]) => {
    setCustomers(next)
    try {
      localStorage.setItem(CUSTOMERS_STORAGE_KEY, JSON.stringify(next))
    } catch {
      /* ignore */
    }
  }

  const selectCustomer = (id: string) => {
    const target = customers.find((c) => c.id === id)
    if (!target) return
    setActiveCustomerId(target.id)
    if (target.kind === 'single') {
      setSingleStoreCondition({
        peakStaff: target.peakStaff ?? 2,
        canManualRedeem: target.canManualRedeem ?? true,
        visitText: target.visitText,
      })
      if (activeView === 'ops' || activeView === 'it') {
        setActiveView('single')
      }
    } else {
      setChainVisitText(target.visitText)
      if (activeView === 'single' || activeView === 'training') {
        setActiveView('ops')
      }
    }
  }

  const addCustomer = (c: Omit<CustomerProfile, 'id'>) => {
    const id = `custom-${Date.now()}`
    const created: CustomerProfile = { ...c, id }
    const next = [...customers, created]
    persistCustomers(next)
    setActiveCustomerId(id)
    if (created.kind === 'single') {
      setSingleStoreCondition({
        peakStaff: created.peakStaff ?? 2,
        canManualRedeem: created.canManualRedeem ?? true,
        visitText: created.visitText,
      })
      setActiveView('single')
    } else {
      setChainVisitText(created.visitText)
      setActiveView('ops')
    }
  }

  const deleteCustomer = (id: string) => {
    const target = customers.find((c) => c.id === id)
    if (!target || target.isOfficial) return
    const next = customers.filter((c) => c.id !== id)
    persistCustomers(next)
    if (activeCustomerId === id) {
      selectCustomer('official-s01')
    }
  }

  const switchDataset = (kind: 'sandbox5' | 'pilot24') => {
    setDatasetKind(kind)
    if (kind === 'sandbox5') {
      setPilotOrders(SANDBOX5_ROWS)
      setCsvReport(SANDBOX5_REPORT)
    } else {
      setPilotOrders(REALISTIC_PILOT_ORDERS)
      setCsvReport(PILOT24_REPORT)
    }
  }

  const uploadCsvFile = (csvText: string, fileName: string) => {
    const { rows, report } = parseUploadedCsv(csvText, fileName)
    setDatasetKind('uploaded')
    setPilotOrders(rows)
    setCsvReport(report)
  }

  const addTrainingLog = (
    reply: string,
    review: TrainingReview,
    triggered: boolean,
    trainee = '当前演练学员',
  ) => {
    const now = new Date()
    const timeStr = `今日 ${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`
    const dims = ['讲对了能力', '问清了需求', '推进了下一步'].map((label) => ({
      label,
      ok: review.points.filter((p) => p.dimension === label).every((p) => p.passed),
    }))
    const item: TrainingLogItem = {
      id: `log-${Date.now()}`,
      time: timeStr,
      trainee,
      modeLabel: triggered ? '1 人紧张' : '2 人常规',
      reply,
      level: review.level,
      passedCount: review.points.filter((p) => p.passed).length,
      totalCount: review.points.length,
      redlineWords: Array.from(new Set(review.redlineHits.map((h) => h.word))),
      dimensions: dims,
    }
    const next = [item, ...trainingLogs].slice(0, 20)
    setTrainingLogs(next)
    try {
      localStorage.setItem(TRAINING_LOG_STORAGE_KEY, JSON.stringify(next))
    } catch {
      /* ignore */
    }
  }

  const clearTrainingLogs = () => {
    setTrainingLogs([])
    try {
      localStorage.setItem(TRAINING_LOG_STORAGE_KEY, JSON.stringify([]))
    } catch {
      /* ignore */
    }
  }

  const factCards = useMemo<FactCard[]>(() => {
    try {
      return parseFactLedger(data)
    } catch {
      return []
    }
  }, [data])

  const value: AppStateValue = {
    data,
    factCards,
    activeView,
    mode,
    apiConfig,
    singleStoreCondition,
    activeFactId,
    chainVisitText,
    signedMetrics,
    checkedCsvFields,
    customers,
    activeCustomerId,
    selectCustomer,
    addCustomer,
    deleteCustomer,
    datasetKind,
    pilotOrders,
    csvReport,
    switchDataset,
    uploadCsvFile,
    trainingLogs,
    addTrainingLog,
    clearTrainingLogs,
    setData: (d) => setDataState(d),
    resetData: () => {
      setDataState(defaultData as PublicData)
      setSingleStoreCondition(DEFAULT_SINGLE_STORE_CONDITION)
      setChainVisitText(DEFAULT_S02_TEXT)
      setActiveCustomerId('official-s01')
    },
    setActiveView,
    setMode,
    setApiConfig: (c) => {
      setApiConfigState(c)
      try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(c))
      } catch {
        /* ignore */
      }
    },
    setSingleStoreCondition,
    resetSingleStoreCondition: () => setSingleStoreCondition(DEFAULT_SINGLE_STORE_CONDITION),
    setActiveFactId,
    setChainVisitText,
    resetChainText: () => setChainVisitText(DEFAULT_S02_TEXT),
    setSignedMetrics,
    setCheckedCsvFields,
  }

  return <AppStateContext.Provider value={value}>{children}</AppStateContext.Provider>
}

export function useAppState(): AppStateValue {
  const ctx = useContext(AppStateContext)
  if (!ctx) throw new Error('useAppState 必须在 AppStateProvider 内使用')
  return ctx
}
