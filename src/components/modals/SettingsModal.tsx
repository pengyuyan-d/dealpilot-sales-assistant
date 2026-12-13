import { useState, type ReactNode } from 'react'
import { AlertCircle, Cpu, WifiOff } from 'lucide-react'
import Modal from '../ui/Modal'
import { useAppState } from '../../context/AppStateContext'
import { isApiConfigured } from '../../engine/llmClient'
import type { EngineMode } from '../../types'

function ModeCard({
  active,
  onClick,
  icon,
  title,
  desc,
}: {
  active: boolean
  onClick: () => void
  icon: ReactNode
  title: string
  desc: string
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`rounded-lg border p-3 text-left transition ${
        active ? 'border-indigo-500 bg-indigo-50 ring-1 ring-indigo-500' : 'border-slate-200 bg-white hover:border-slate-300'
      }`}
    >
      <div className="flex items-center gap-2">
        <span className={active ? 'text-indigo-600' : 'text-slate-400'}>{icon}</span>
        <span className="text-sm font-medium text-slate-900">{title}</span>
      </div>
      <p className="mt-1 text-xs leading-relaxed text-slate-500">{desc}</p>
    </button>
  )
}

function Field({
  label,
  value,
  onChange,
  placeholder,
  type = 'text',
}: {
  label: string
  value: string
  onChange: (v: string) => void
  placeholder?: string
  type?: string
}) {
  return (
    <label className="block">
      <span className="mb-1 block text-xs font-medium text-slate-600">{label}</span>
      <input
        type={type}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        className="w-full rounded-md border border-slate-300 px-3 py-2 text-sm text-slate-900 outline-none transition focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500"
      />
    </label>
  )
}

export default function SettingsModal({ onClose }: { onClose: () => void }) {
  const { mode, setMode, apiConfig, setApiConfig } = useAppState()
  const [draftMode, setDraftMode] = useState<EngineMode>(mode)
  const [form, setForm] = useState(apiConfig)
  const update = (k: keyof typeof form, v: string) => setForm((prev) => ({ ...prev, [k]: v }))

  const missingFields = draftMode === 'custom' && !isApiConfigured(form)

  const handleSave = () => {
    setMode(draftMode)
    setApiConfig(form)
    onClose()
  }

  return (
    <Modal title="模型设置" onClose={onClose}>
      <p className="mb-3 text-xs leading-relaxed text-slate-500">
        事实边界、复购口径与红线打分始终由确定性规则引擎锁定；自定义 API 模式负责在规则约束下做角色化措辞润色。部署至 Vercel 时自动通过内置 <code className="rounded bg-slate-100 px-1 font-mono text-[11px]">/api/chat</code> 同源代理解决浏览器 CORS；纯静态预览或未配 Key 时自动回退离线规则模式（离线模式即可完整体验全部功能）。
      </p>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <ModeCard
          active={draftMode === 'offline'}
          onClick={() => setDraftMode('offline')}
          icon={<WifiOff className="h-4 w-4" />}
          title="离线规则模式"
          desc="不依赖外部模型，纯本地规则引擎保底运行，零延迟可复现"
        />
        <ModeCard
          active={draftMode === 'custom'}
          onClick={() => setDraftMode('custom')}
          icon={<Cpu className="h-4 w-4" />}
          title="自定义 API 模式"
          desc="接入 OpenAI 兼容接口实时润色话术，并经红线规则二次校验"
        />
      </div>

      <div className={`mt-4 space-y-3 ${draftMode === 'custom' ? '' : 'pointer-events-none opacity-40'}`}>
        <Field label="Base URL" value={form.baseUrl} onChange={(v) => update('baseUrl', v)} placeholder="https://api.deepseek.com/v1" />
        <Field label="Model" value={form.model} onChange={(v) => update('model', v)} placeholder="deepseek-chat / gpt-4o-mini" />
        <Field label="API Key" value={form.apiKey} onChange={(v) => update('apiKey', v)} placeholder="sk-..." type="password" />
      </div>

      {missingFields && (
        <div className="mt-3 flex items-start gap-2 rounded-md border border-amber-200 bg-amber-50 p-2.5 text-xs text-amber-800">
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" />
          <span>当前凭据未填全。保存后若直接点「重新生成」，系统会显式提示并自动回退到离线规则引擎。</span>
        </div>
      )}

      <div className="mt-5 flex justify-end gap-2">
        <button
          type="button"
          onClick={onClose}
          className="rounded-md border border-slate-200 px-3 py-1.5 text-sm text-slate-700 transition hover:bg-slate-50"
        >
          取消
        </button>
        <button
          type="button"
          onClick={handleSave}
          className="rounded-md bg-indigo-600 px-3 py-1.5 text-sm font-medium text-white transition hover:bg-indigo-700"
        >
          保存
        </button>
      </div>
    </Modal>
  )
}
