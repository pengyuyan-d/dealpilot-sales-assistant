import type { ApiConfig } from '../types'

export interface LlmCallResult {
  ok: boolean
  content?: string
  viaProxy?: boolean
  error?: string
}

export function isApiConfigured(config: ApiConfig): boolean {
  return Boolean(config.baseUrl.trim() && config.model.trim() && config.apiKey.trim())
}

/**
 * 调用 OpenAI 兼容 /chat/completions 接口：
 * 1. 优先尝试同源 Serverless 代理（POST /api/chat，部署于 Vercel 时自动生效，规避浏览器 CORS）；
 * 2. 若当前为纯静态预览环境（/api/chat 返回 404/405），再尝试浏览器直连；
 * 3. 若遇跨域（CORS）或网络失败，返回明确原因并优雅回退到离线确定性规则引擎。
 */
export async function callOpenAICompatible(
  config: ApiConfig,
  systemPrompt: string,
  userPrompt: string,
  timeoutMs = 15000,
): Promise<LlmCallResult> {
  if (!isApiConfigured(config)) {
    return { ok: false, error: '未填全 Base URL / Model / API Key，已自动使用离线规则引擎生成。' }
  }

  const messages = [
    { role: 'system', content: systemPrompt },
    { role: 'user', content: userPrompt },
  ]

  // 1) 优先走同源 /api/chat 代理（Vercel Serverless Function）
  const proxyController = new AbortController()
  const proxyTimer = setTimeout(() => proxyController.abort(), timeoutMs)
  let proxyAvailable = false
  try {
    const proxyRes = await fetch('/api/chat', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        baseUrl: config.baseUrl.trim(),
        model: config.model.trim(),
        apiKey: config.apiKey.trim(),
        temperature: 0.3,
        messages,
      }),
      signal: proxyController.signal,
    })

    if (proxyRes.status !== 404 && proxyRes.status !== 405) {
      proxyAvailable = true
      if (!proxyRes.ok) {
        const errText = await proxyRes.text().catch(() => '')
        return {
          ok: false,
          viaProxy: true,
          error: `同源代理调用失败（HTTP ${proxyRes.status}）${errText ? `：${errText.slice(0, 80)}` : ''}，已回退离线规则引擎。`,
        }
      }
      const json = (await proxyRes.json()) as { choices?: { message?: { content?: string } }[] }
      const content = json.choices?.[0]?.message?.content?.trim()
      if (!content) {
        return { ok: false, viaProxy: true, error: '模型返回为空，已自动回退离线规则引擎。' }
      }
      return { ok: true, viaProxy: true, content }
    }
  } catch {
    // 代理端点不可用，继续尝试直连或给出 CORS 明确说明
  } finally {
    clearTimeout(proxyTimer)
  }

  if (proxyAvailable) {
    return { ok: false, error: '代理请求中断，已回退离线规则引擎。' }
  }

  // 2) 纯静态环境兜底尝试浏览器直连
  const base = config.baseUrl.trim().replace(/\/+$/, '')
  const url = base.endsWith('/chat/completions') ? base : `${base}/chat/completions`

  const controller = new AbortController()
  const timer = setTimeout(() => controller.abort(), timeoutMs)

  try {
    const res = await fetch(url, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${config.apiKey.trim()}`,
      },
      body: JSON.stringify({
        model: config.model.trim(),
        temperature: 0.3,
        messages,
      }),
      signal: controller.signal,
    })

    if (!res.ok) {
      const errText = await res.text().catch(() => '')
      return {
        ok: false,
        error: `API 请求失败（HTTP ${res.status}）${errText ? `：${errText.slice(0, 80)}` : ''}，已回退离线规则引擎。`,
      }
    }

    const json = (await res.json()) as {
      choices?: { message?: { content?: string } }[]
    }
    const content = json.choices?.[0]?.message?.content?.trim()
    if (!content) {
      return { ok: false, error: '模型返回为空，已自动回退离线规则引擎。' }
    }
    return { ok: true, viaProxy: false, content }
  } catch (err) {
    const isAbort = err instanceof Error && err.name === 'AbortError'
    return {
      ok: false,
      error: isAbort
        ? 'API 请求超时，已自动回退离线规则引擎。'
        : '浏览器跨域（CORS）或网络受限：纯静态环境无法直连部分第三方模型接口（部署至 Vercel 可自动启用内置 /api/chat 同源代理），已自动使用离线规则引擎保底生成。',
    }
  } finally {
    clearTimeout(timer)
  }
}
