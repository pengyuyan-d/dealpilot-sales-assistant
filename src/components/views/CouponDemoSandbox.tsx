import { useState } from 'react'
import {
  AlertTriangle,
  CheckCircle2,
  Monitor,
  QrCode,
  RotateCcw,
  Smartphone,
  Ticket,
} from 'lucide-react'
import { renderBadged } from '../ui/FactBadge'

interface CouponDemoSandboxProps {
  triggered: boolean
  onStepComplete?: (stepIndex: number) => void
}

export default function CouponDemoSandbox({ triggered, onStepComplete }: CouponDemoSandboxProps) {
  const [phone, setPhone] = useState('138****6021')
  const [couponName, setCouponName] = useState('写字楼回流立减 5 元券（7 天有效）')
  const [step, setStep] = useState<0 | 1 | 2 | 3>(0)
  const [offPeakMode, setOffPeakMode] = useState(false)

  const handleStep1 = () => {
    setStep(1)
    onStepComplete?.(0)
  }

  const handleStep2 = () => {
    if (step < 1) return
    setStep(2)
    onStepComplete?.(1)
  }

  const handleStep3 = (asOffPeak = false) => {
    if (step < 2) return
    setOffPeakMode(asOffPeak)
    setStep(3)
    if (!triggered) onStepComplete?.(2)
  }

  const reset = () => {
    setStep(0)
    setOffPeakMode(false)
  }

  return (
    <div className="rounded-xl border border-slate-200/80 bg-white p-5 shadow-[0_1px_3px_rgba(15,23,42,0.04)]">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3.5">
        <div>
          <div className="flex items-center gap-2">
            <span className="flex h-6 w-6 items-center justify-center rounded-md bg-indigo-50 text-indigo-600">
              <Ticket className="h-3.5 w-3.5" />
            </span>
            <span className="text-sm font-semibold text-slate-900">
              现场互动微演示：独立网页「扫码 → 发券 → 核销」3 步沙盒
            </span>
          </div>
          <p className="mt-1 text-xs text-slate-400">
            回应老板原话「先给我看看，发一张券、客人回来用掉它，店员到底要做几步」· 全程不碰收银机
          </p>
        </div>
        <button
          type="button"
          onClick={reset}
          className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-xs font-medium text-slate-600 transition hover:bg-slate-50"
        >
          <RotateCcw className="h-3 w-3" />
          重置演示
        </button>
      </div>

      <div className="mt-4 grid grid-cols-1 gap-4 md:grid-cols-2">
        {/* 左栏：顾客手机端视角 */}
        <div className="rounded-xl border border-slate-200/80 bg-slate-50/70 p-4">
          <div className="flex items-center justify-between">
            <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-700">
              <Smartphone className="h-3.5 w-3.5 text-indigo-500" />
              顾客手机视角
            </span>
            <span className="rounded-full bg-white px-2 py-0.5 font-mono text-[10px] font-medium text-slate-500 ring-1 ring-slate-200/80">
              {step === 0 ? '未扫码' : step === 1 ? '已入会' : step === 2 ? '已领券' : '已核销'}
            </span>
          </div>

          <div className="mt-3 rounded-xl border border-slate-200/80 bg-white p-3.5 shadow-sm">
            {step === 0 ? (
              <div className="flex flex-col items-center py-4 text-center">
                <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-slate-100 text-slate-400">
                  <QrCode className="h-6 w-6" />
                </div>
                <p className="mt-2 text-xs font-medium text-slate-600">等待顾客扫描门店台卡二维码</p>
                <p className="mt-0.5 text-[11px] text-slate-400">无需下载 App，网页端即可完成入会登记</p>
              </div>
            ) : (
              <div className="space-y-3">
                <div className="flex items-center justify-between rounded-lg bg-emerald-50/70 px-3 py-2 ring-1 ring-emerald-200/70">
                  <div>
                    <div className="text-[11px] font-medium text-emerald-700">会员登记成功</div>
                    <div className="font-mono text-xs font-semibold text-slate-900">VIP-1024 · {phone}</div>
                  </div>
                  <CheckCircle2 className="h-4 w-4 text-emerald-600" />
                </div>

                {step >= 2 ? (
                  <div
                    className={`rounded-xl border p-3 transition ${
                      step === 3
                        ? 'border-slate-200 bg-slate-50 opacity-80'
                        : 'border-indigo-200 bg-gradient-to-r from-indigo-50/80 to-white'
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-semibold text-slate-900">{couponName}</span>
                      <span
                        className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ${
                          step === 3
                            ? 'bg-slate-200 text-slate-600'
                            : 'bg-indigo-600 text-white'
                        }`}
                      >
                        {step === 3 ? '已核销' : '待到店使用'}
                      </span>
                    </div>
                    <div className="mt-2 flex items-center justify-between text-[11px] text-slate-500">
                      <span>券码：<strong className="font-mono text-slate-800">CPN-8842</strong></span>
                      <span>有效期：7 天内</span>
                    </div>
                  </div>
                ) : (
                  <div className="rounded-lg border border-dashed border-slate-200 py-3 text-center text-xs text-slate-400">
                    卡包暂无优惠券，等待店员网页发券
                  </div>
                )}
              </div>
            )}
          </div>
        </div>

        {/* 右栏：店员独立网页后台 */}
        <div className="rounded-xl border border-slate-200/80 bg-slate-50/70 p-4">
          <div className="flex items-center justify-between">
            <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-700">
              <Monitor className="h-3.5 w-3.5 text-indigo-500" />
              店员独立网页操作台
            </span>
            <span className="text-[11px] text-slate-400">按顺序点 3 步演示</span>
          </div>

          <div className="mt-3 space-y-2.5">
            {/* 第 1 步 */}
            <div className="rounded-lg border border-slate-200/80 bg-white p-3">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-semibold text-slate-800">
                  ① 顾客扫码入会 {renderBadged('[P01]')}
                </span>
                <input
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  className="w-28 rounded border border-slate-200 px-2 py-0.5 font-mono text-[11px] text-slate-700 outline-none focus:border-indigo-400"
                />
              </div>
              <button
                type="button"
                onClick={handleStep1}
                className={`mt-2 w-full rounded-lg py-1.5 text-xs font-medium transition ${
                  step >= 1
                    ? 'bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200'
                    : 'bg-slate-900 text-white hover:bg-indigo-600'
                }`}
              >
                {step >= 1 ? '✓ 已完成扫码入会（VIP-1024）' : '模拟顾客扫码登记会员'}
              </button>
            </div>

            {/* 第 2 步 */}
            <div className={`rounded-lg border border-slate-200/80 bg-white p-3 transition ${step < 1 ? 'opacity-50' : ''}`}>
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-semibold text-slate-800">
                  ② 网页建券并发放 {renderBadged('[P01]')}
                </span>
              </div>
              <input
                value={couponName}
                onChange={(e) => setCouponName(e.target.value)}
                disabled={step < 1}
                className="mt-1.5 w-full rounded border border-slate-200 px-2 py-1 text-[11px] text-slate-700 outline-none focus:border-indigo-400"
              />
              <button
                type="button"
                disabled={step < 1}
                onClick={handleStep2}
                className={`mt-2 w-full rounded-lg py-1.5 text-xs font-medium transition disabled:cursor-not-allowed ${
                  step >= 2
                    ? 'bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200'
                    : 'bg-indigo-600 text-white hover:bg-indigo-700'
                }`}
              >
                {step >= 2 ? '✓ 已发券至 VIP-1024（CPN-8842）' : '在独立网页一键发券'}
              </button>
            </div>

            {/* 第 3 步 */}
            <div
              className={`rounded-lg border p-3 transition ${
                triggered
                  ? 'border-rose-200 bg-rose-50/50'
                  : 'border-slate-200/80 bg-white'
              } ${step < 2 ? 'opacity-50' : ''}`}
            >
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-semibold text-slate-800">
                  ③ 到店网页手动核销 {renderBadged('[P02a]')}
                </span>
              </div>

              {triggered ? (
                <div className="mt-1.5 space-y-2">
                  <div className="flex items-start gap-1.5 text-[11px] leading-relaxed text-rose-700">
                    <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                    <span>
                      当前为「午高峰 1 人 · 没空手动核销」，高峰现场点核销会堵单！请演练下午茶错峰核销，或先核实 POS 自动抵扣条件 {renderBadged('[P02b]')}。
                    </span>
                  </div>
                  <button
                    type="button"
                    disabled={step < 2}
                    onClick={() => handleStep3(true)}
                    className={`w-full rounded-lg py-1.5 text-xs font-medium transition disabled:cursor-not-allowed ${
                      step === 3
                        ? 'bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200'
                        : 'bg-rose-600 text-white hover:bg-rose-700'
                    }`}
                  >
                    {step === 3
                      ? '✓ 已模拟「下午茶错峰时段」手动核销闭环'
                      : '改为模拟「下午茶非高峰」手动核销'}
                  </button>
                </div>
              ) : (
                <button
                  type="button"
                  disabled={step < 2}
                  onClick={() => handleStep3(false)}
                  className={`mt-2 w-full rounded-lg py-1.5 text-xs font-medium transition disabled:cursor-not-allowed ${
                    step === 3
                      ? 'bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200'
                      : 'bg-emerald-600 text-white hover:bg-emerald-700'
                  }`}
                >
                  {step === 3
                    ? '✓ 核销成功！店员操作仅 2 次点击（全程不碰收银机）'
                    : '点击手动核销券码 CPN-8842'}
                </button>
              )}
              {step === 3 && offPeakMode && (
                <p className="mt-1.5 text-[11px] text-slate-500">
                  演示结论：午高峰仅扫码留资，核销错峰执行；自动抵扣待查收银品牌/版本/接口权限后确认。
                </p>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
