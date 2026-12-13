import { useMemo, useRef, useState } from 'react'
import {
  Activity,
  AlertTriangle,
  CheckCircle2,
  Download,
  FileSpreadsheet,
  GitMerge,
  Mail,
  Upload,
} from 'lucide-react'
import { useAppState } from '../../context/AppStateContext'
import { buildChainResult } from '../../engine/chainEngine'
import { generateCsvTemplateContent } from '../../engine/csvOrderEngine'
import { renderBadged } from '../ui/FactBadge'
import FollowUpModal from '../modals/FollowUpModal'
import ViewShell from './ViewShell'
import ChainInput from './ChainInput'

export default function ChainITView() {
  const {
    chainVisitText,
    checkedCsvFields,
    setCheckedCsvFields,
    datasetKind,
    csvReport,
    switchDataset,
    uploadCsvFile,
  } = useAppState()

  const [followUpOpen, setFollowUpOpen] = useState(false)
  const fileInputRef = useRef<HTMLInputElement>(null)

  const { itCard } = useMemo(() => buildChainResult(chainVisitText), [chainVisitText])

  const toggleField = (field: string) =>
    setCheckedCsvFields(
      checkedCsvFields.includes(field) ? checkedCsvFields.filter((x) => x !== field) : [...checkedCsvFields, field],
    )

  const checkProgress = Math.round((checkedCsvFields.length / 4) * 100)
  const formatPassRate = csvReport.totalRows
    ? Math.round((csvReport.validFormatRows / csvReport.totalRows) * 100)
    : 0
  const mappingCoveragePct = Math.round(csvReport.phoneMappingCoverage * 100)

  const handleDownloadTemplate = () => {
    const csv = generateCsvTemplateContent()
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = 'DealPilot_试点月订单模板_24笔.csv'
    a.click()
    URL.revokeObjectURL(url)
  }

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return
    const reader = new FileReader()
    reader.onload = () => {
      uploadCsvFile(String(reader.result ?? ''), file.name)
    }
    reader.readAsText(file, 'utf-8')
    e.target.value = ''
  }

  return (
    <ViewShell
      eyebrow="S02 连锁总部 · IT 技术视角"
      title="连锁 IT 卡"
      subtitle="聚焦 CSV 四字段核对、真实订单样本入库体检、跨 POS 会员映射风险与兜底路径"
      headerRight={
        <div className="flex flex-wrap items-center gap-2">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-slate-100 px-3 py-1 text-xs font-semibold tabular-nums text-slate-700 ring-1 ring-slate-200/80">
            <FileSpreadsheet className="h-3.5 w-3.5 text-indigo-600" />
            CSV 核对 {checkedCsvFields.length}/4
          </span>
          <button
            type="button"
            onClick={() => setFollowUpOpen(true)}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 shadow-sm transition hover:border-indigo-300 hover:text-indigo-700"
          >
            <Mail className="h-3.5 w-3.5" />
            生成会后跟进邮件
          </button>
        </div>
      }
    >
      <div className="space-y-5">
        <ChainInput note="与连锁运营卡实时联动更新" />

        {/* CSV 数据接入体检面板 */}
        <div className="rounded-xl border border-slate-200/80 bg-white p-5 shadow-[0_1px_3px_rgba(15,23,42,0.04)]">
          <div className="flex flex-wrap items-center justify-between gap-2.5 border-b border-slate-100 pb-3.5">
            <div className="flex items-center gap-2">
              <span className="flex h-6 w-6 items-center justify-center rounded-md bg-indigo-50 text-indigo-600">
                <Activity className="h-3.5 w-3.5" />
              </span>
              <div>
                <div className="text-sm font-semibold text-slate-900">CSV 数据接入实时体检</div>
                <div className="text-[11px] text-slate-400">当前体检对象：{csvReport.sourceLabel}（与运营卡同步）</div>
              </div>
            </div>
            <div className="flex flex-wrap items-center gap-1.5">
              <button
                type="button"
                onClick={() => switchDataset('pilot24')}
                className={`rounded-lg border px-2.5 py-1 text-[11px] font-medium transition ${
                  datasetKind === 'pilot24'
                    ? 'border-indigo-300 bg-indigo-50 text-indigo-700'
                    : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
                }`}
              >
                加载 24 笔模拟试点月 CSV
              </button>
              <input
                ref={fileInputRef}
                type="file"
                accept=".csv,text/csv"
                onChange={handleFileChange}
                className="hidden"
              />
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="inline-flex items-center gap-1 rounded-lg bg-slate-900 px-2.5 py-1 text-[11px] font-medium text-white transition hover:bg-indigo-600"
              >
                <Upload className="h-3 w-3" />
                上传真实 CSV 体检
              </button>
              <button
                type="button"
                onClick={handleDownloadTemplate}
                className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-[11px] font-medium text-slate-600 hover:bg-slate-50"
              >
                <Download className="h-3 w-3" />
                模板
              </button>
            </div>
          </div>

          <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
            <div className="rounded-xl border border-slate-200/70 bg-slate-50/70 p-3">
              <div className="text-[11px] text-slate-500">已解析订单数</div>
              <div className="mt-1 text-lg font-bold tabular-nums text-slate-900">{csvReport.totalRows} 笔</div>
              <div className="text-[10px] text-slate-400">覆盖 {csvReport.storeCount} 家门店</div>
            </div>
            <div className="rounded-xl border border-slate-200/70 bg-slate-50/70 p-3">
              <div className="text-[11px] text-slate-500">四字段格式合规率</div>
              <div className={`mt-1 text-lg font-bold tabular-nums ${csvReport.passed ? 'text-emerald-600' : 'text-rose-600'}`}>
                {formatPassRate}%
              </div>
              <div className="text-[10px] text-slate-400">
                时间异常 {csvReport.invalidTimeRows} · 金额异常 {csvReport.invalidAmountRows}
              </div>
            </div>
            <div className="rounded-xl border border-slate-200/70 bg-slate-50/70 p-3">
              <div className="text-[11px] text-slate-500">识别 POS 体系</div>
              <div className="mt-1 text-lg font-bold tabular-nums text-slate-900">{csvReport.posSystems.length} 套</div>
              <div className="truncate text-[10px] text-slate-400">{csvReport.posSystems.join(' / ') || '未标注'}</div>
            </div>
            <div className="rounded-xl border border-slate-200/70 bg-slate-50/70 p-3">
              <div className="text-[11px] text-slate-500">共同标识覆盖率</div>
              <div className="mt-1 text-lg font-bold tabular-nums text-indigo-700">{mappingCoveragePct}%</div>
              <div className="text-[10px] text-slate-400">退款单 {csvReport.refundRows} 笔待确认口径</div>
            </div>
          </div>

          <div
            className={`mt-3 flex items-start gap-2 rounded-lg border px-3.5 py-2.5 text-xs ${
              csvReport.passed
                ? 'border-emerald-200 bg-emerald-50/60 text-emerald-800'
                : 'border-rose-200 bg-rose-50/70 text-rose-800'
            }`}
          >
            {csvReport.passed ? (
              <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
            ) : (
              <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-rose-600" />
            )}
            <span>
              {csvReport.passed
                ? renderBadged('体检通过：四必填字段格式规范，支持按门店和日期直接汇总 [P03a]；跨系统会员合并前请确认映射主键 [P03b]。')
                : `体检发现异常：${
                    csvReport.missingColumns.length ? `缺少必填列（${csvReport.missingColumns.join('、')}）；` : ''
                  }时间异常 ${csvReport.invalidTimeRows} 行、金额异常 ${csvReport.invalidAmountRows} 行、会员编号为空 ${csvReport.emptyMemberRows} 行。`}
            </span>
          </div>
        </div>

        {/* CSV 四字段核对表 */}
        <div className="rounded-xl border border-slate-200/80 bg-white p-5 shadow-[0_1px_3px_rgba(15,23,42,0.04)]">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              {renderBadged('[P03a]')}
              <span className="text-sm font-semibold text-slate-900">CSV 四字段核对表</span>
            </div>
            <div className="flex items-center gap-2.5">
              <div className="h-1.5 w-24 overflow-hidden rounded-full bg-slate-100">
                <div
                  className="h-full rounded-full bg-emerald-500 transition-all duration-300"
                  style={{ width: `${checkProgress}%` }}
                />
              </div>
              <span className="font-mono text-xs font-semibold tabular-nums text-slate-500">
                {checkedCsvFields.length}/4
              </span>
            </div>
          </div>

          <div className="mt-3.5 overflow-x-auto rounded-lg border border-slate-200/80">
            <table className="w-full min-w-[520px] text-xs">
              <thead>
                <tr className="border-b border-slate-200/80 bg-slate-50/90 text-left text-slate-500">
                  <th className="px-3.5 py-2.5 font-semibold">必填字段</th>
                  <th className="px-3.5 py-2.5 font-semibold">建议格式</th>
                  <th className="px-3.5 py-2.5 font-semibold">汇总用途</th>
                  <th className="w-20 px-3.5 py-2.5 text-center font-semibold">核对状态</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {itCard.csvFields.map((f) => {
                  const isChecked = checkedCsvFields.includes(f.field)
                  return (
                    <tr
                      key={f.field}
                      className={`transition ${isChecked ? 'bg-emerald-50/35' : 'hover:bg-slate-50/50'}`}
                    >
                      <td className="px-3.5 py-2.5 font-mono font-semibold text-slate-800">{f.field}</td>
                      <td className="px-3.5 py-2.5 text-slate-600">{f.format}</td>
                      <td className="px-3.5 py-2.5 text-slate-600">{f.usage}</td>
                      <td className="px-3.5 py-2.5 text-center">
                        <input
                          type="checkbox"
                          checked={isChecked}
                          onChange={() => toggleField(f.field)}
                          className="h-4 w-4 cursor-pointer rounded border-slate-300 text-indigo-600"
                        />
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        </div>

        {/* 两套收银系统对不上的风险与解决办法 */}
        <div className="rounded-xl border border-slate-200/80 bg-white p-5 shadow-[0_1px_3px_rgba(15,23,42,0.04)]">
          <div className="flex items-center gap-2">
            {renderBadged('[P03b]')}
            <span className="text-sm font-semibold text-slate-900">跨系统会员匹配风险与兜底路径</span>
          </div>
          <div
            className={`mt-3.5 flex items-start gap-2.5 rounded-lg border p-3.5 text-xs leading-relaxed ${
              itCard.memberMatched
                ? 'border-emerald-200 bg-emerald-50/60 text-emerald-900'
                : 'border-amber-200 bg-amber-50/70 text-amber-900'
            }`}
          >
            {itCard.memberMatched ? (
              <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
            ) : (
              <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" />
            )}
            <span>{itCard.crossPosWarning}</span>
          </div>

          <div className="mt-3.5 grid grid-cols-1 gap-3">
            {itCard.fallbackPaths.map((p) => {
              const isRec = p.title.includes('推荐')
              return (
                <div
                  key={p.id}
                  className={`rounded-xl border p-3.5 transition ${
                    isRec
                      ? 'border-indigo-200 bg-indigo-50/35 ring-1 ring-indigo-100'
                      : 'border-slate-200/80 bg-slate-50/40'
                  }`}
                >
                  <div className="flex items-center gap-2">
                    <span
                      className={`flex h-5 w-5 items-center justify-center rounded-md font-mono text-[11px] font-bold ${
                        isRec ? 'bg-indigo-600 text-white' : 'bg-slate-200 text-slate-700'
                      }`}
                    >
                      {p.id}
                    </span>
                    <span className="text-xs font-semibold text-slate-900">
                      {p.title.replace('推荐 · ', '')}
                    </span>
                    {isRec && (
                      <span className="inline-flex items-center gap-1 rounded-full bg-indigo-100 px-2 py-0.5 text-[10px] font-semibold text-indigo-700">
                        <GitMerge className="h-3 w-3" />
                        推荐方案
                      </span>
                    )}
                  </div>
                  <p className="mt-1.5 pl-7 text-xs leading-relaxed text-slate-600">{p.desc}</p>
                </div>
              )
            })}
          </div>
        </div>

        {/* 底部双栏 */}
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div className="rounded-xl border border-amber-200/80 border-l-[3px] border-l-amber-500 bg-white p-4 shadow-[0_1px_3px_rgba(15,23,42,0.04)]">
            <div className="flex items-center gap-2">
              {renderBadged('[P02b]')}
              <span className="text-sm font-semibold text-amber-900">技术待核实项</span>
            </div>
            <p className="mt-1.5 text-xs text-slate-500">若后续涉及收银自动抵扣，需核实两套 POS 的品牌、版本、接口权限。</p>
            <ul className="mt-3 space-y-1.5 text-xs text-slate-600">
              <li className="flex items-center gap-2">
                <span className="h-1.5 w-1.5 rounded-full bg-amber-400" />
                POS-1 品牌 / 版本 / 接口权限
              </li>
              <li className="flex items-center gap-2">
                <span className="h-1.5 w-1.5 rounded-full bg-amber-400" />
                POS-2 品牌 / 版本 / 接口权限
              </li>
            </ul>
          </div>

          <div className="rounded-xl border border-rose-200/80 border-l-[3px] border-l-rose-500 bg-white p-4 shadow-[0_1px_3px_rgba(15,23,42,0.04)]">
            <div className="flex items-center gap-2">
              {renderBadged('[P04]')}
              <span className="text-sm font-semibold text-rose-900">不能口头答应 · 记下来回去查</span>
            </div>
            <p className="mt-1.5 text-xs text-slate-500">技术待查项：下面这些回去查清楚再谈。</p>
            <ul className="mt-3 space-y-1.5 text-xs text-slate-600">
              <li className="flex items-center gap-2">
                <span className="h-1.5 w-1.5 rounded-full bg-rose-400" />
                已验证 POS 对接清单
              </li>
              <li className="flex items-center gap-2">
                <span className="h-1.5 w-1.5 rounded-full bg-rose-400" />
                上线工期
              </li>
            </ul>
            {itCard.p04Hits.length > 0 && (
              <p className="mt-3 rounded-md bg-rose-50 px-2.5 py-1.5 text-xs font-medium text-rose-700">
                {renderBadged('原话命中 [P04] 红线：')}
                {itCard.p04Hits.join('、')}
              </p>
            )}
          </div>
        </div>
      </div>

      {followUpOpen && <FollowUpModal channel="chain" onClose={() => setFollowUpOpen(false)} />}
    </ViewShell>
  )
}
