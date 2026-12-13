/**
 * Vercel Serverless 同源代理（POST /api/chat）
 * 用于解决浏览器直连 OpenAI / DeepSeek / 通义千问 / 商汤等模型接口时的 CORS 跨域限制。
 * 不持久化任何 API Key，仅做单次 HTTPS 转发。
 */
export default async function handler(req, res) {
  if (req.method !== 'POST') {
    res.status(405).json({ error: 'Method Not Allowed' })
    return
  }

  try {
    const body = typeof req.body === 'string' ? JSON.parse(req.body) : req.body || {}
    const { baseUrl, model, apiKey, messages, temperature = 0.3 } = body

    if (!baseUrl || !model || !apiKey || !Array.isArray(messages)) {
      res.status(400).json({ error: 'Missing required fields: baseUrl, model, apiKey, messages' })
      return
    }

    const normalized = String(baseUrl).trim().replace(/\/+$/, '')
    const targetUrl = normalized.endsWith('/chat/completions')
      ? normalized
      : `${normalized}/chat/completions`

    let parsed
    try {
      parsed = new URL(targetUrl)
    } catch {
      res.status(400).json({ error: 'Invalid baseUrl format' })
      return
    }
    if (parsed.protocol !== 'https:') {
      res.status(400).json({ error: 'Only HTTPS baseUrl endpoints are permitted' })
      return
    }

    const controller = new AbortController()
    const timer = setTimeout(() => controller.abort(), 15000)

    try {
      const upstream = await fetch(targetUrl, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${String(apiKey).trim()}`,
        },
        body: JSON.stringify({
          model: String(model).trim(),
          temperature,
          messages,
        }),
        signal: controller.signal,
      })

      const text = await upstream.text()
      res.status(upstream.status)
      res.setHeader('Content-Type', upstream.headers.get('content-type') || 'application/json')
      res.send(text)
    } finally {
      clearTimeout(timer)
    }
  } catch (err) {
    const msg = err && err.name === 'AbortError' ? 'Upstream timeout' : err?.message || 'Proxy request failed'
    res.status(502).json({ error: msg })
  }
}
