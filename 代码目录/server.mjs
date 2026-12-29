// 砺声远航 - 生产服务器（静态托管 + 接口转发 + 鉴权注入）
//
// 为什么需要它：
//   前端代码里不再出现 API Key / Secret，也不再出现 flow_id。
//   前端只发功能名（func，如 caseAnalysis），由本服务把 func 映射成
//   真实 flow_id、注入鉴权头，再转发到讯飞星辰。密钥只存在于服务端。
//
// 运行（生产，Node 18+）：
//   node server.mjs
//   会读取同目录 .env（如果存在）里的 XINGCHEN_API_KEY / XINGCHEN_API_SECRET。
//
// 运行（本地开发）：
//   终端1：node server.mjs   （默认 3000 端口，作为 API 网关）
//   终端2：npm run dev       （Vite 会把 /api 转发到 3000）

import http from 'node:http'
import https from 'node:https'
import fs from 'node:fs'
import path from 'node:path'
import zlib from 'node:zlib'
import { fileURLToPath } from 'node:url'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const DIST_DIR = path.join(__dirname, 'dist')
const PORT = process.env.PORT || 3000
const UPSTREAM = 'https://xingchen-api.xf-yun.com'

/* ---------- 极简 .env 解析（无第三方依赖） ---------- */
function loadEnvFile(file) {
  try {
    const content = fs.readFileSync(file, 'utf8')
    for (const line of content.split(/\r?\n/)) {
      const m = line.match(/^\s*([\w.-]+)\s*=\s*(.*?)\s*$/)
      if (m && !process.env[m[1]]) {
        process.env[m[1]] = m[2].replace(/^["']|["']$/g, '')
      }
    }
  } catch { /* 文件不存在则忽略 */ }
}
loadEnvFile(path.join(__dirname, '.env'))

/* ---------- 密钥只从环境变量读取，绝不出现在前端代码 ---------- */
const API_KEY = process.env.XINGCHEN_API_KEY || ''
const API_SECRET = process.env.XINGCHEN_API_SECRET || ''

/* ---------- 调试接口访问令牌（从环境变量 DEBUG_TOKEN 读取，切勿写死提交到 GitHub） ---------- */
const DEBUG_TOKEN = process.env.DEBUG_TOKEN || 'change-this-to-a-real-secret'

/* ---------- 功能名 → 真实 flow_id 映射（唯一机密来源，前端不可见） ---------- */
const FLOW_IDS = {
  caseAnalysis: '7490177430078754816',
  expressionRewrite: '7490178991853469696',
  compliance: '7490499420847378432',
  audienceAdaptation: '7490504053720104960',
  scaffold: '7490902933834719232',
  qa: '7490905454006964224',
  awardCases: '7493402908631797760',
  profileAnalysis: '7494100008653574144',
}

/* ---------- 使用数据记录（每次成功调用记一笔，冲"大规模用户使用数据报告"的10分） ---------- */
// 记录文件写在 Railway 挂载的持久化卷 /data 里（容器重启/重新部署不会丢）。
// 注意：本地开发若无 /data 目录，appendFileSync 会失败，但已被 logUsage 的 try-catch 兜底，不影响接口。
const LOG_FILE = '/data/usage_log.jsonl'

function logUsage(userId, funcName) {
  try {
    const record = {
      userId: userId || 'unknown',
      function: funcName || 'unknown',
      timestamp: new Date().toISOString(),
    }
    fs.appendFileSync(LOG_FILE, JSON.stringify(record) + '\n')
  } catch { /* 记录失败不影响主流程 */ }
}

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.svg': 'image/svg+xml',
  '.ico': 'image/x-icon',
  '.json': 'application/json; charset=utf-8',
  '.woff': 'font/woff',
  '.woff2': 'font/woff2',
  '.txt': 'text/plain; charset=utf-8',
}

function send(res, status, body, headers = {}) {
  res.writeHead(status, headers)
  res.end(body)
}

function readBody(req) {
  return new Promise((resolve) => {
    const chunks = []
    req.on('data', (c) => chunks.push(c))
    req.on('end', () => resolve(Buffer.concat(chunks).toString('utf8')))
  })
}

/* 转发到讯飞星辰：把 func 换成 flow_id，并注入鉴权头 */
function proxy(req, res, rawBody) {
  let body
  try {
    body = JSON.parse(rawBody || '{}')
  } catch {
    return send(res, 400, JSON.stringify({ error: 'invalid json body' }))
  }

  // 先记下功能名（func 马上会被删掉换成 flow_id，所以要提前存）
  const funcName = body.func || body.flow_id || 'unknown'

  // func → flow_id
  if (body.func && FLOW_IDS[body.func]) {
    body.flow_id = FLOW_IDS[body.func]
    delete body.func
  } else if (!body.flow_id) {
    return send(res, 400, JSON.stringify({ error: 'missing func / flow_id' }))
  }

  const payload = JSON.stringify(body)
  const target = UPSTREAM + req.url.replace(/^\/api/, '')

  const upstream = https.request(
    target,
    {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Accept': 'text/event-stream',
        'Authorization': `Bearer ${API_KEY}:${API_SECRET}`,
        'Content-Length': Buffer.byteLength(payload),
      },
    },
    (upRes) => {
      let data = ''
      upRes.setEncoding('utf8')
      upRes.on('data', (c) => (data += c))
      upRes.on('end', () => {
        // 转发成功后、返回结果给前端之前，记录一笔使用数据
        logUsage(body.uid, funcName)
        send(res, upRes.statusCode || 200, data, {
          'Content-Type': 'application/json; charset=utf-8',
        })
      })
    },
  )

  upstream.on('error', (e) => {
    send(res, 502, JSON.stringify({ error: 'upstream error: ' + e.message }))
  })
  upstream.write(payload)
  upstream.end()
}

const server = http.createServer(async (req, res) => {
  const url = new URL(req.url, 'http://localhost')
  const pathname = decodeURIComponent(url.pathname)

  // 接口转发
  if (pathname.startsWith('/api/')) {
    const rawBody = await readBody(req)
    proxy(req, res, rawBody)
    return
  }

  /* ---------- 调试接口（带 token 校验，比赛提交前建议删掉这两个分支） ---------- */
  // 查看使用数据条数：GET /debug/log-count?token=xxx
  if (pathname === '/debug/log-count') {
    if (url.searchParams.get('token') !== DEBUG_TOKEN) {
      return send(res, 403, JSON.stringify({ error: '无权访问，缺少或错误的token' }), { 'Content-Type': 'application/json; charset=utf-8' })
    }
    try {
      const content = fs.readFileSync(LOG_FILE, 'utf-8')
      const lines = content.trim().split('\n').filter((l) => l)
      send(res, 200, JSON.stringify({ count: lines.length, lastFew: lines.slice(-3) }), { 'Content-Type': 'application/json; charset=utf-8' })
    } catch (e) {
      send(res, 200, JSON.stringify({ count: 0, error: e.message }), { 'Content-Type': 'application/json; charset=utf-8' })
    }
    return
  }

  // 导出完整日志下载：GET /debug/export-log?token=xxx
  if (pathname === '/debug/export-log') {
    if (url.searchParams.get('token') !== DEBUG_TOKEN) {
      return send(res, 403, JSON.stringify({ error: '无权访问，缺少或错误的token' }), { 'Content-Type': 'application/json; charset=utf-8' })
    }
    try {
      const content = fs.readFileSync(LOG_FILE)
      send(res, 200, content, {
        'Content-Type': 'application/octet-stream',
        'Content-Disposition': 'attachment; filename=usage_log.jsonl',
      })
    } catch (e) {
      send(res, 500, JSON.stringify({ error: e.message }), { 'Content-Type': 'application/json; charset=utf-8' })
    }
    return
  }

  // 静态文件 + 单页应用回退
  let filePath = path.join(DIST_DIR, pathname === '/' ? 'index.html' : pathname)
  if (!path.extname(filePath)) filePath = path.join(DIST_DIR, 'index.html')

  fs.readFile(filePath, (err, content) => {
    if (err) {
      // 前端路由（如 /profile /qa）刷新时回退到 index.html
      fs.readFile(path.join(DIST_DIR, 'index.html'), (e2, c2) => {
        if (e2) send(res, 404, 'Not Found')
        else send(res, 200, c2, { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-cache' })
      })
      return
    }
    const ext = path.extname(filePath).toLowerCase()
    const type = MIME[ext] || 'application/octet-stream'

    // 缓存策略：
    //  - 带内容哈希的 js/css → 永久缓存（内容变了文件名也会变）
    //  - 图片 → 缓存一周；字体 → 永久缓存
    //  - index.html 等 → 不缓存，保证每次部署后能拿到最新页面
    let cacheControl = 'no-cache'
    if (pathname.startsWith('/assets/')) cacheControl = 'public, max-age=31536000, immutable'
    else if (/\.(png|jpe?g|svg|ico)$/.test(ext)) cacheControl = 'public, max-age=604800'
    else if (/\.(woff2?)$/.test(ext)) cacheControl = 'public, max-age=31536000, immutable'

    // gzip 压缩文本类资源（图片本身已是压缩格式，跳过），大幅减小 js/css/html 传输体积
    const isText = /\.(html|js|css|json|svg|txt)$/.test(ext)
    const acceptGzip = /\bgzip\b/.test(req.headers['accept-encoding'] || '')
    if (isText && acceptGzip && content.length > 1024) {
      zlib.gzip(content, (gzErr, gz) => {
        if (gzErr) return send(res, 200, content, { 'Content-Type': type, 'Cache-Control': cacheControl })
        res.writeHead(200, {
          'Content-Type': type,
          'Cache-Control': cacheControl,
          'Content-Encoding': 'gzip',
          'Vary': 'Accept-Encoding',
          'Content-Length': gz.length,
        })
        res.end(gz)
      })
      return
    }

    send(res, 200, content, { 'Content-Type': type, 'Cache-Control': cacheControl })
  })
})

server.listen(PORT, () => {
  console.log(`砺声远航 服务已启动: http://localhost:${PORT}`)
  if (!API_KEY || !API_SECRET) {
    console.warn('⚠️  未检测到 XINGCHEN_API_KEY / XINGCHEN_API_SECRET，接口鉴权会失败。')
    console.warn('   请在 .env 里配置，或用环境变量传入。')
  }
})
