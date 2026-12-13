import { useRef, useState } from 'react'
import { RotateCcw, Upload } from 'lucide-react'
import Modal from '../ui/Modal'
import { useAppState } from '../../context/AppStateContext'
import type { PublicData } from '../../types'

export default function DataModal({ onClose }: { onClose: () => void }) {
  const { data, setData, resetData } = useAppState()
  const [error, setError] = useState<string | null>(null)
  const [notice, setNotice] = useState<string | null>(null)
  const fileRef = useRef<HTMLInputElement>(null)

  const handleFile = (file: File) => {
    setError(null)
    setNotice(null)
    const reader = new FileReader()
    reader.onload = () => {
      try {
        const parsed = JSON.parse(reader.result as string) as PublicData
        if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
          throw new Error('JSON 顶层必须是对象')
        }
        setData(parsed)
        setNotice('已加载自定义案例数据')
      } catch (e) {
        setError(e instanceof Error ? e.message : 'JSON 解析失败，请检查文件格式')
      }
    }
    reader.onerror = () => setError('文件读取失败')
    reader.readAsText(file)
  }

  const handleReset = () => {
    resetData()
    setNotice('已恢复默认案例数据')
    setError(null)
  }

  return (
    <Modal
      title="案例数据（public.json）"
      onClose={onClose}
      footer={
        <button
          onClick={handleReset}
          className="inline-flex items-center gap-1.5 rounded-md border border-slate-200 px-3 py-1.5 text-sm text-slate-700 transition hover:bg-slate-50"
        >
          <RotateCcw className="h-4 w-4" />
          恢复默认
        </button>
      }
    >
      <div className="mb-3 flex items-center gap-3">
        <button
          onClick={() => fileRef.current?.click()}
          className="inline-flex items-center gap-1.5 rounded-md bg-indigo-600 px-3 py-1.5 text-sm font-medium text-white transition hover:bg-indigo-700"
        >
          <Upload className="h-4 w-4" />
          上传 .json
        </button>
        <input
          ref={fileRef}
          type="file"
          accept=".json,application/json"
          className="hidden"
          onChange={(e) => {
            const f = e.target.files?.[0]
            if (f) handleFile(f)
            e.target.value = ''
          }}
        />
        <span className="text-xs text-slate-400">上传后替换全局数据；解析失败会给出提示，不影响当前数据</span>
      </div>

      {error && <div className="mb-3 rounded-md bg-rose-50 px-3 py-2 text-xs text-rose-700 ring-1 ring-rose-200">{error}</div>}
      {notice && (
        <div className="mb-3 rounded-md bg-emerald-50 px-3 py-2 text-xs text-emerald-700 ring-1 ring-emerald-200">{notice}</div>
      )}

      <pre className="max-h-[50vh] overflow-auto rounded-lg bg-slate-900 p-4 text-xs leading-relaxed text-slate-100">
        {JSON.stringify(data, null, 2)}
      </pre>
    </Modal>
  )
}
