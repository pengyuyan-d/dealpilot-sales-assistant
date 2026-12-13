export default function MaterialCard({
  id,
  kind,
  audiences,
  text,
}: {
  id: string
  kind?: string
  audiences?: string[]
  text: string
}) {
  return (
    <div className="rounded-lg border border-slate-200 bg-white p-4">
      <div className="flex flex-wrap items-center gap-2">
        <span className="rounded bg-slate-100 px-1.5 py-0.5 font-mono text-xs font-semibold text-slate-700">{id}</span>
        {kind && (
          <span className="rounded-full bg-indigo-50 px-2 py-0.5 text-[11px] font-medium text-indigo-700">{kind}</span>
        )}
        {audiences && audiences.length > 0 && (
          <span className="text-[11px] text-slate-500">对象：{audiences.join(' / ')}</span>
        )}
      </div>
      <p className="mt-2 text-sm leading-relaxed text-slate-700">{text}</p>
    </div>
  )
}
