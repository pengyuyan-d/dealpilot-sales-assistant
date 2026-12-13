import { useState } from 'react'
import { Building2, Check, Plus, Store, Trash2 } from 'lucide-react'
import Modal from '../ui/Modal'
import { useAppState } from '../../context/AppStateContext'
import type { CustomerKind } from '../../data/customerProfiles'

export default function CustomerModal({ onClose }: { onClose: () => void }) {
  const { customers, activeCustomerId, selectCustomer, addCustomer, deleteCustomer } = useAppState()
  const [creating, setCreating] = useState(false)
  const [kind, setKind] = useState<CustomerKind>('single')
  const [name, setName] = useState('')
  const [industry, setIndustry] = useState('现制茶饮')
  const [peakStaff, setPeakStaff] = useState<1 | 2>(2)
  const [canManualRedeem, setCanManualRedeem] = useState(true)
  const [visitText, setVisitText] = useState('')

  const handleCreate = () => {
    if (!name.trim() || !visitText.trim()) return
    const nextCode = `C0${customers.length + 1}`
    addCustomer({
      code: nextCode,
      name: name.trim(),
      industry: industry.trim() || '本地生活',
      kind,
      tag: '自定义客户档案',
      visitText: visitText.trim(),
      ...(kind === 'single' ? { peakStaff, canManualRedeem } : {}),
    })
    onClose()
  }

  return (
    <Modal title="客户档案库（CRM 拜访管线）" onClose={onClose}>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-xs leading-relaxed text-slate-500">
          切换不同客户即可联动切换全套拜访卡、运营/IT 方案与陪练标准；支持新建自定义拜访档案并持久化保存在本地。
        </p>
        <button
          type="button"
          onClick={() => setCreating((v) => !v)}
          className="inline-flex items-center gap-1.5 rounded-lg bg-slate-900 px-3 py-1.5 text-xs font-medium text-white transition hover:bg-indigo-600"
        >
          <Plus className="h-3.5 w-3.5" />
          {creating ? '返回客户列表' : '新建客户档案'}
        </button>
      </div>

      {creating ? (
        <div className="mt-4 space-y-3.5 rounded-xl border border-slate-200 bg-slate-50/70 p-4">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <span className="mb-1 block text-xs font-medium text-slate-600">客户类型</span>
              <div className="grid grid-cols-2 gap-1 rounded-lg bg-slate-200/70 p-1">
                <button
                  type="button"
                  onClick={() => setKind('single')}
                  className={`rounded-md py-1.5 text-xs font-semibold transition ${
                    kind === 'single' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600'
                  }`}
                >
                  单店拜访
                </button>
                <button
                  type="button"
                  onClick={() => setKind('chain')}
                  className={`rounded-md py-1.5 text-xs font-semibold transition ${
                    kind === 'chain' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600'
                  }`}
                >
                  连锁总部
                </button>
              </div>
            </div>
            <div>
              <span className="mb-1 block text-xs font-medium text-slate-600">行业 / 业态</span>
              <input
                value={industry}
                onChange={(e) => setIndustry(e.target.value)}
                placeholder="如：社区烘焙 / 连锁快餐"
                className="w-full rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-sm text-slate-900 outline-none focus:border-indigo-500"
              />
            </div>
          </div>

          <div>
            <span className="mb-1 block text-xs font-medium text-slate-600">客户名称 *</span>
            <input
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder={kind === 'single' ? '如：初见咖啡（陆家嘴单店）' : '如：悦味轻食连锁（20 家门店）'}
              className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 outline-none focus:border-indigo-500"
            />
          </div>

          {kind === 'single' && (
            <div className="grid grid-cols-2 gap-3">
              <div>
                <span className="mb-1 block text-xs font-medium text-slate-600">午高峰人手</span>
                <div className="inline-flex rounded-lg bg-slate-200/70 p-1">
                  {([2, 1] as const).map((n) => (
                    <button
                      key={n}
                      type="button"
                      onClick={() => setPeakStaff(n)}
                      className={`rounded-md px-3 py-1 text-xs font-semibold ${
                        peakStaff === n ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600'
                      }`}
                    >
                      {n} 人
                    </button>
                  ))}
                </div>
              </div>
              <div>
                <span className="mb-1 block text-xs font-medium text-slate-600">核销条件</span>
                <div className="inline-flex rounded-lg bg-slate-200/70 p-1">
                  <button
                    type="button"
                    onClick={() => setCanManualRedeem(true)}
                    className={`rounded-md px-2.5 py-1 text-xs font-semibold ${
                      canManualRedeem ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600'
                    }`}
                  >
                    可手动
                  </button>
                  <button
                    type="button"
                    onClick={() => setCanManualRedeem(false)}
                    className={`rounded-md px-2.5 py-1 text-xs font-semibold ${
                      !canManualRedeem ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600'
                    }`}
                  >
                    没空核销
                  </button>
                </div>
              </div>
            </div>
          )}

          <div>
            <span className="mb-1 block text-xs font-medium text-slate-600">拜访 / 会前客户原话 *</span>
            <textarea
              value={visitText}
              onChange={(e) => setVisitText(e.target.value)}
              rows={3}
              placeholder={
                kind === 'single'
                  ? '描述门店业态、目标客群、收银机品牌及高峰人手情况…'
                  : '描述总门店数、试点店数、试点周期、POS 套数与会员编号匹配情况…'
              }
              className="w-full resize-y rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 outline-none focus:border-indigo-500"
            />
          </div>

          <div className="flex justify-end gap-2 pt-1">
            <button
              type="button"
              onClick={() => setCreating(false)}
              className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-600 hover:bg-slate-50"
            >
              取消
            </button>
            <button
              type="button"
              onClick={handleCreate}
              disabled={!name.trim() || !visitText.trim()}
              className="rounded-lg bg-indigo-600 px-3.5 py-1.5 text-xs font-medium text-white transition hover:bg-indigo-700 disabled:opacity-40"
            >
              保存并切换至该客户
            </button>
          </div>
        </div>
      ) : (
        <div className="mt-4 space-y-2.5">
          {customers.map((c) => {
            const active = c.id === activeCustomerId
            return (
              <div
                key={c.id}
                onClick={() => {
                  selectCustomer(c.id)
                  onClose()
                }}
                className={`group cursor-pointer rounded-xl border p-3.5 transition ${
                  active
                    ? 'border-indigo-400 bg-indigo-50/45 ring-1 ring-indigo-200'
                    : 'border-slate-200/80 bg-white hover:border-slate-300 hover:bg-slate-50/60'
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-center gap-2.5">
                    <span
                      className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg ${
                        c.kind === 'single'
                          ? 'bg-emerald-50 text-emerald-600 ring-1 ring-emerald-200/80'
                          : 'bg-indigo-50 text-indigo-600 ring-1 ring-indigo-200/80'
                      }`}
                    >
                      {c.kind === 'single' ? <Store className="h-4 w-4" /> : <Building2 className="h-4 w-4" />}
                    </span>
                    <div>
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span className="rounded bg-slate-100 px-1.5 py-0.5 font-mono text-[10px] font-bold text-slate-600">
                          {c.code}
                        </span>
                        <span className="text-sm font-semibold text-slate-900">{c.name}</span>
                        <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[10px] font-medium text-slate-500">
                          {c.industry}
                        </span>
                        <span
                          className={`rounded-full px-2 py-0.5 text-[10px] font-medium ${
                            c.isOfficial
                              ? 'bg-indigo-50 text-indigo-700'
                              : 'bg-amber-50 text-amber-700'
                          }`}
                        >
                          {c.tag}
                        </span>
                      </div>
                      <p className="mt-1 line-clamp-2 text-xs leading-relaxed text-slate-500">{c.visitText}</p>
                    </div>
                  </div>
                  <div className="flex shrink-0 items-center gap-1">
                    {active && (
                      <span className="inline-flex items-center gap-1 rounded-full bg-indigo-600 px-2 py-0.5 text-[10px] font-semibold text-white">
                        <Check className="h-3 w-3" />
                        当前
                      </span>
                    )}
                    {!c.isOfficial && (
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation()
                          deleteCustomer(c.id)
                        }}
                        title="删除自定义客户"
                        className="rounded-md p-1 text-slate-400 transition hover:bg-rose-50 hover:text-rose-600"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    )}
                  </div>
                </div>
              </div>
            )
          })}
        </div>
      )}
    </Modal>
  )
}
