import { useMemo, useState } from 'react'
import { Download, Eye, FileJson, List } from 'lucide-react'
import Modal from '../ui/Modal'
import { useAppState } from '../../context/AppStateContext'
import { buildExportJson, buildExportMarkdown } from '../../engine/exportEngine'

const ITEMS = [
  { title: '① 当前输入 public.json', desc: '官方产品卡与拜访记录原始数据' },
  { title: '② 单店拜访卡 · 修改前（常规 2 人）', desc: '2 人可手动核销 · 3 分钟作战卡' },
  { title: '③ 单店拜访卡 · 修改后（1 人 · 没空手动核销）+ 方案前后对比', desc: '方案怎么调 + 3 区块对比' },
  { title: '④ 连锁运营卡 + 连锁 IT 卡 + CSV 体检与分门店复购实算', desc: '同步当前数据集（5 笔/24 笔/上传 CSV）体检报告、4 组合对账与分门店复购明细' },
  { title: '⑤ 新人陪练材料', desc: '操作任务 + S03 追问 + 踩雷回答/参考话术 + 3 维 4 项点评与合规改写' },
]

function download(filename: string, content: string, mime: string) {
  const blob = new Blob([content], { type: mime })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = filename
  document.body.appendChild(a)
  a.click()
  document.body.removeChild(a)
  URL.revokeObjectURL(url)
}

export default function ExportModal({ onClose }: { onClose: () => void }) {
  const {
    data,
    chainVisitText,
    signedMetrics,
    checkedCsvFields,
    datasetKind,
    pilotOrders,
    csvReport,
    customers,
    activeCustomerId,
  } = useAppState()
  const [tab, setTab] = useState<'list' | 'preview'>('list')

  const activeCustomer = customers.find((c) => c.id === activeCustomerId)
  const activeCustomerLabel = activeCustomer ? `${activeCustomer.code} ${activeCustomer.name}` : undefined

  const exportCtx = useMemo(
    () => ({
      data,
      chainVisitText,
      signedMetrics,
      checkedCsvFields,
      datasetKind,
      pilotOrders,
      csvReport,
      activeCustomerLabel,
    }),
    [data, chainVisitText, signedMetrics, checkedCsvFields, datasetKind, pilotOrders, csvReport, activeCustomerLabel],
  )

  const markdown = useMemo(() => buildExportMarkdown(exportCtx), [exportCtx])

  const handleMd = () => download('DealPilot_验收汇总.md', markdown, 'text/markdown;charset=utf-8')
  const handleJson = () => {
    const json = buildExportJson(exportCtx)
    download('DealPilot_快照.json', JSON.stringify(json, null, 2), 'application/json;charset=utf-8')
  }

  return (
    <Modal
      title="导出验收包"
      onClose={onClose}
      footer={
        <>
          <button
            onClick={handleMd}
            className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 px-3.5 py-1.5 text-sm font-medium text-white transition hover:bg-indigo-700"
          >
            <Download className="h-4 w-4" />
            下载完整验收汇总 (.md)
          </button>
          <button
            onClick={handleJson}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 px-3.5 py-1.5 text-sm text-slate-700 transition hover:bg-slate-50"
          >
            <FileJson className="h-4 w-4" />
            下载结构化快照 (.json)
          </button>
        </>
      }
    >
      <p className="mb-3 text-xs leading-relaxed text-slate-500">
        实时汇总当前引擎输出：包含单店修改前后对比、当前链式数据集（{csvReport.sourceLabel}）的 CSV 体检与分门店复购实算、以及新人 3 维质检点评。
      </p>

      <div className="mb-3 inline-flex rounded-lg border border-slate-200 bg-white p-0.5">
        <button
          onClick={() => setTab('list')}
          className={`inline-flex items-center gap-1.5 rounded-md px-2.5 py-1 text-xs font-medium transition ${
            tab === 'list' ? 'bg-slate-900 text-white' : 'text-slate-600 hover:bg-slate-100'
          }`}
        >
          <List className="h-3.5 w-3.5" />
          5 项清单
        </button>
        <button
          onClick={() => setTab('preview')}
          className={`inline-flex items-center gap-1.5 rounded-md px-2.5 py-1 text-xs font-medium transition ${
            tab === 'preview' ? 'bg-slate-900 text-white' : 'text-slate-600 hover:bg-slate-100'
          }`}
        >
          <Eye className="h-3.5 w-3.5" />
          Markdown 预览
        </button>
      </div>

      {tab === 'list' ? (
        <div className="space-y-2">
          {ITEMS.map((it) => (
            <div key={it.title} className="flex items-center gap-3 rounded-lg border border-slate-200 px-3 py-2.5">
              <span className="h-2 w-2 shrink-0 rounded-full bg-indigo-500" />
              <div className="min-w-0">
                <div className="text-sm font-medium text-slate-800">{it.title}</div>
                <div className="text-xs text-slate-400">{it.desc}</div>
              </div>
            </div>
          ))}
        </div>
      ) : (
        <pre className="max-h-[50vh] overflow-auto rounded-xl bg-slate-900 p-4 text-xs leading-relaxed text-slate-100">
          {markdown}
        </pre>
      )}
    </Modal>
  )
}
