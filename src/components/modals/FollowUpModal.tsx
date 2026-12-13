import { useMemo, useState } from 'react'
import { Check, Copy, ShieldCheck } from 'lucide-react'
import Modal from '../ui/Modal'
import { useAppState } from '../../context/AppStateContext'
import { evaluateSingleStore } from '../../engine/singleStoreEngine'
import { buildChainResult } from '../../engine/chainEngine'
import { scanRedlines } from '../../engine/trainingEngine'

export type FollowUpChannel = 'single' | 'chain'

export default function FollowUpModal({
  channel,
  onClose,
}: {
  channel: FollowUpChannel
  onClose: () => void
}) {
  const {
    customers,
    activeCustomerId,
    singleStoreCondition,
    chainVisitText,
    signedMetrics,
    checkedCsvFields,
    csvReport,
  } = useAppState()

  const [copied, setCopied] = useState(false)

  const currentCustomer = customers.find((c) => c.id === activeCustomerId)

  const content = useMemo(() => {
    if (channel === 'single') {
      const { current } = evaluateSingleStore(singleStoreCondition)
      const shopName = currentCustomer?.kind === 'single' ? currentCustomer.name : '贵门店'
      const lines = [
        `【会后跟进纪要｜${shopName}】`,
        '',
        '老板您好，感谢刚刚抽出三分钟交流！帮您把今天沟通的要点和下一步整理如下，方便您随时核对：',
        '',
        '1. 今天已确认且无需更换收银机的功能（独立网页即可操作）：',
        '   - 顾客扫码登记会员，店员可在网页创建优惠券、设有效期并发放；',
        current.triggered
          ? '   - 考虑到您午高峰人手紧张，高峰期不建议硬做网页手动核销（避免排队堵单）。'
          : '   - 客人下次到店时，店员可在独立网页手动核销优惠券，全程不碰现有收银机。',
        '',
        '2. 建议的稳妥试用途径：',
        current.triggered
          ? '   - 方案 A（避开午高峰试）：午高峰仅引导客人扫码领券，将手动核销放在下午茶等非高峰时段验证复购；'
          : `   - ${current.trialPlan}`,
        current.triggered
          ? '   - 方案 B（先查收银机再定）：先核实现有收银机能否自动抵扣，确认后再约二次演示。'
          : '',
        '',
        '3. 待进一步核实事项（不作口头承诺，核实后给您书面准话）：',
        '   - 收银端自动抵扣条件：请方便时拍一下现有收银系统的品牌、版本号，我们协助核对接口权限；',
        '   - 商务与排期边界（暂不承诺）：当前资料未提供专属报价、未提供已验证 POS 对接清单、暂未提供上线工期，待核实后再由商务正式提供。',
      ]
      return lines.filter((l, i, arr) => !(l === '' && arr[i - 1] === '')).join('\n')
    }

    const { opsCard, itCard } = buildChainResult(chainVisitText)
    const chainName = currentCustomer?.kind === 'chain' ? currentCustomer.name : '贵连锁总部'
    const allSign = ['有效订单判定', '退款剔除', '去重规则']
    const unsigned = allSign.filter((x) => !signedMetrics.includes(x))
    const allFields = itCard.csvFields.map((f) => f.field)
    const uncheckedFields = allFields.filter((f) => !checkedCsvFields.includes(f))

    const lines = [
      `主题：${chainName} 试点售前会跟进纪要（运营口径 & IT 数据核对）`,
      '',
      '各位负责人好，感谢今天抽空参会！本次围绕「试点复购验证」整理了运营与 IT 双方下一步确认清单：',
      '',
      '一、运营侧 · 试点蓝图与口径确认',
      `- 试点范围与周期：${opsCard.summary.pilotScope}，周期 ${opsCard.summary.pilotPeriod}；`,
      `- 权威复购口径：分子为同一自然月内 ≥2 笔有效订单的去重会员数，分母为同月 ≥1 笔有效订单的去重会员数（仅覆盖 ${opsCard.pilotStores} 家试点门店）；`,
      `- 会前口径确认进度：已确认【${signedMetrics.length ? signedMetrics.join('、') : '暂未勾选'}】；待补充确认【${unsigned.length ? unsigned.join('、') : '已全部确认'}】；`,
      `- 扩店依据：口径对账无误、试点期复购指标达标、且 CSV 导出流程可稳定复制至其余 ${opsCard.remainingStores} 家店。`,
      '',
      '二、IT 侧 · CSV 模板字段与跨系统会员映射',
      `- 必填 4 字段核对：已核对【${checkedCsvFields.length ? checkedCsvFields.join('、') : '暂未核对'}】；待核对【${uncheckedFields.length ? uncheckedFields.join('、') : '全部 4 字段已核对'}】；`,
      `- 当前样本数据体检：已加载「${csvReport.sourceLabel}」（${csvReport.totalRows} 笔订单，格式合规率 ${csvReport.totalRows ? Math.round((csvReport.validFormatRows / csvReport.totalRows) * 100) : 100}%）；`,
      `- 跨系统策略建议：${itCard.fallbackPaths.find((p) => p.title.includes('推荐'))?.desc ?? itCard.fallbackPaths[0].desc}`,
      '',
      '三、边界声明（资料未提供项，核实后正式回复）',
      '- 当前资料未提供客户专属报价、未提供已验证 POS 对接清单、暂未提供上线工期，暂不作口头承诺，待核实后正式回复。',
    ]
    return lines.join('\n')
  }, [
    channel,
    currentCustomer,
    singleStoreCondition,
    chainVisitText,
    signedMetrics,
    checkedCsvFields,
    csvReport,
  ])

  const redlineHits = useMemo(() => scanRedlines(content), [content])
  const redlineCount = redlineHits.length

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(content)
      setCopied(true)
      setTimeout(() => setCopied(false), 1800)
    } catch {
      /* fallback ignore */
    }
  }

  return (
    <Modal
      title={channel === 'single' ? '生成会后微信跟进纪要（单店老板）' : '生成会后跟进邮件（连锁运营 & IT）'}
      onClose={onClose}
      footer={
        <>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-medium text-slate-600 hover:bg-slate-50"
          >
            关闭
          </button>
          <button
            type="button"
            onClick={handleCopy}
            className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 px-3.5 py-1.5 text-xs font-medium text-white shadow-sm transition hover:bg-indigo-700"
          >
            {copied ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
            {copied ? '已复制到剪贴板' : '一键复制发送'}
          </button>
        </>
      }
    >
      <div
        className={`mb-3 flex flex-wrap items-center justify-between gap-2 rounded-lg border px-3 py-2 text-xs ${
          redlineCount === 0
            ? 'border-emerald-200 bg-emerald-50/70 text-emerald-800'
            : 'border-rose-200 bg-rose-50/70 text-rose-800'
        }`}
      >
        <span className="inline-flex items-center gap-1.5 font-medium">
          <ShieldCheck className={`h-4 w-4 ${redlineCount === 0 ? 'text-emerald-600' : 'text-rose-600'}`} />
          {redlineCount === 0
            ? '红线合规审计通过 · 检测到 0 条越界承诺'
            : `检测到 ${redlineCount} 处潜在红线词（${redlineHits.map((h) => h.word).join('、')}），请核对后再发送`}
        </span>
        <span className={redlineCount === 0 ? 'text-[11px] text-emerald-700/80' : 'text-[11px] text-rose-700/80'}>
          自动同步当前人手条件、已签口径与 CSV 核对进度
        </span>
      </div>
      <pre className="max-h-[420px] overflow-auto whitespace-pre-wrap rounded-xl border border-slate-200 bg-slate-50/80 p-4 font-sans text-xs leading-relaxed text-slate-700">
        {content}
      </pre>
    </Modal>
  )
}
