/**
 * API 服务层 — 对接讯飞星辰 Workflow API
 * Mock 开关：USE_MOCK = true 用假数据，false 走真实接口
 *
 * 安全说明：前端不再携带 API Key / Secret，也不再携带 flow_id。
 * 前端只发送「功能名」（func，如 caseAnalysis），由服务端 server.mjs
 * （或反向代理）把 func 映射成真实 flow_id 并注入鉴权头，密钥只存在服务端。
 */

import axios, { AxiosInstance } from 'axios'
import { ApiResponse } from '../types'
import {
  mockCaseAnalysis, mockExpressionRewrite, mockComplianceCheck,
  mockAudienceAdaptation, mockScaffoldWriting, mockProfileAnalysis, mockAwardCases,
} from '../data/mockData'

/* ============================================================
   配置
   ============================================================ */

const USE_MOCK = false

/* 生成唯一用户标识：存在 localStorage 里，下次打开还是同一个。
   作为 uid 传给后端，让"谁用了"这个维度可统计（冲大规模用户使用数据报告）。 */
function getUserId(): string {
  let uid = localStorage.getItem('lisheng_uid')
  if (!uid) {
    uid = 'user_' + Math.random().toString(36).slice(2, 10)
    localStorage.setItem('lisheng_uid', uid)
  }
  return uid
}

const API_CONFIG = {
  // Vite 代理路径，开发环境避免跨域
  baseURL: '/api',
}

const MOCK_DELAY = () => Math.random() * 400 + 300

/* ============================================================
   API 类
   ============================================================ */

class ApiService {
  private api: AxiosInstance

  constructor() {
    this.api = axios.create({
      baseURL: API_CONFIG.baseURL,
      timeout: 60000,
      headers: {
        'Content-Type': 'application/json',
        'Accept': 'text/event-stream',
      },
    })
  }

  /** 发送请求并解析返回的 JSON 内容（通用底层） */
  private async postWorkflow(body: Record<string, any>): Promise<any> {
    const { data } = await this.api.post('/workflow/v1/chat/completions', body)
    const parsed = typeof data === 'string' ? JSON.parse(data) : data
    let content = parsed?.choices?.[0]?.delta?.content || parsed?.choices?.[0]?.message?.content
    if (!content) return parsed

    // 去掉 markdown 代码块包裹
    content = content.replace(/^```(?:json)?\s*\n?/i, '').replace(/\n?```\s*$/i, '')

    try { return JSON.parse(content) }
    catch { return { result: content } }
  }

  /** 标准工作流调用：func 为功能名，由服务端映射到真实 flow_id */
  private async callWorkflow(userInput: string, func: string, extraParams?: Record<string, any>): Promise<any> {
    return this.postWorkflow({
      func,
      uid: getUserId(),
      parameters: { AGENT_USER_INPUT: userInput, ...(extraParams || {}) },
      ext: { bot_id: 'lisheng', caller: 'workflow' },
      stream: false,
    })
  }

  /* ============================================================
     1. 案例拆解
     ============================================================ */
  async getCaseAnalysis(studentContent: string): Promise<ApiResponse<any>> {
    if (USE_MOCK) {
      return new Promise(r => setTimeout(() =>
        r({ success: true, data: mockCaseAnalysis, message: 'Mock', code: 200 }), MOCK_DELAY()))
    }
    const result = await this.callWorkflow(studentContent, 'caseAnalysis')
    return { success: true, data: result, message: '分析完成', code: 200 }
  }

  /* ============================================================
     2. 表达改写
     ============================================================ */
  async getExpressionRewrite(text: string, styleType: string): Promise<ApiResponse<any>> {
    if (USE_MOCK) {
      return new Promise(r => setTimeout(() =>
        r({ success: true, data: { ...mockExpressionRewrite, originalText: text }, message: 'Mock', code: 200 }), MOCK_DELAY()))
    }
    const result = await this.callWorkflow(text, 'expressionRewrite', {
      genre_type: styleType,
    })
    return { success: true, data: result, message: '改写完成', code: 200 }
  }

  /* ============================================================
     3. 合规检查
     ============================================================ */
  async checkCompliance(content: string): Promise<ApiResponse<any>> {
    if (USE_MOCK) {
      return new Promise(r => setTimeout(() =>
        r({ success: true, data: { ...mockComplianceCheck, content }, message: 'Mock', code: 200 }), MOCK_DELAY()))
    }
    const result = await this.callWorkflow(content, 'compliance')
    return { success: true, data: result, message: '检查完成', code: 200 }
  }

  /* ============================================================
     4. 受众适配
     ============================================================ */
  async getAudienceAdaptation(params: {
    original_text: string
    target_country: string
    media_language: string
    audience_tier: string
    difficulty_level: string
  }): Promise<ApiResponse<any>> {
    if (USE_MOCK) {
      return new Promise(r => setTimeout(() =>
        r({ success: true, data: { ...mockAudienceAdaptation, ...params }, message: 'Mock', code: 200 }), MOCK_DELAY()))
    }
    // 新版请求体（对齐后端工作流变量名）：原文走 AGENT_USER_INPUT，
    // 其余字段 target_country / media_language / audience_tier / difficulty_level 照后端开始节点变量名直发。
    // 注意：后端开始节点没有 original_text 变量，原文只通过 AGENT_USER_INPUT 传入，不要再单独发 original_text。
    const result = await this.callWorkflow(params.original_text, 'audienceAdaptation', {
      target_country: params.target_country,
      media_language: params.media_language,
      audience_tier: params.audience_tier,
      difficulty_level: params.difficulty_level,
    })
    return { success: true, data: result, message: '适配完成', code: 200 }
  }

  /* ============================================================
     5. 脚手架写作
     ============================================================ */
  async getScaffoldWriting(topic: string): Promise<ApiResponse<any>> {
    if (USE_MOCK) {
      return new Promise(r => setTimeout(() =>
        r({ success: true, data: { ...mockScaffoldWriting, topic }, message: 'Mock', code: 200 }), MOCK_DELAY()))
    }
    const result = await this.callWorkflow(topic, 'scaffold')
    return { success: true, data: result, message: '生成完成', code: 200 }
  }

  /* ============================================================
     6. 学情分析（单篇即时评估）
     输入 = 作文全文 + 体裁（消息 / 特写），不做历史累计。
     ============================================================ */
  async getProfileAnalysis(text: string, genre: string): Promise<ApiResponse<any>> {
    if (USE_MOCK) {
      return new Promise(r => setTimeout(() =>
        r({ success: true, data: mockProfileAnalysis, message: 'Mock', code: 200 }), MOCK_DELAY()))
    }
    const result = await this.callWorkflow(text, 'profileAnalysis', { genre })
    return { success: true, data: result, message: '分析完成', code: 200 }
  }

  /* ============================================================
     7. 案例研学 / 获奖范文库（关键词搜索，走 AI 接口）
     说明：分类浏览已改为前端本地实现（真实 71 篇数据在 CasesPage 里），
     本接口只用于「关键词搜索」。AGENT_USER_INPUT 固定传占位 "query"，
     真正生效的是 keyword；category / year 已不再使用，统一传空字符串。
     最终版：接口直接返回完整 7 字段
     [{ title, abstract, strategies, year, award, category, sourceUrl }]，
     前端不需要查表补充，只做字段兜底（缺失字段填空串，避免崩溃）。
     ============================================================ */
  async getAwardCases(keyword?: string): Promise<ApiResponse<any[]>> {
    const kw = keyword?.trim() || ''
    if (USE_MOCK) {
      return new Promise(r => {
        setTimeout(() => {
          let data = [...mockAwardCases]
          if (kw) { const k = kw.toLowerCase(); data = data.filter(c => (c.title || '').toLowerCase().includes(k) || (c.abstract || '').toLowerCase().includes(k)) }
          r({ success: true, data, message: 'Mock', code: 200 })
        }, MOCK_DELAY())
      })
    }
    const result = await this.callWorkflow('query', 'awardCases', {
      keyword: kw,
      category: '',
      year: '',
    })
    // 兼容多种返回：纯数组 / 带 list|cases|data 的对象 / 单个案例对象
    let list: any[] = []
    if (Array.isArray(result)) list = result
    else if (result && typeof result === 'object') {
      list = result.list || result.cases || result.data
      if (!Array.isArray(list) && (result.title || result.sourceUrl)) list = [result]
      if (!Array.isArray(list)) list = []
    }
    // 字段兜底：接口已直接返回 7 字段，这里保证缺失字段为空串/空数组
    const data = list.map((item, i) => ({
      id: i + 1,
      title: item?.title ?? '',
      abstract: item?.abstract ?? '',
      strategies: item?.strategies ?? [],
      year: item?.year ?? '',
      award: item?.award ?? '',
      category: item?.category ?? '',
      sourceUrl: item?.sourceUrl ?? '',
    }))
    return { success: true, data, message: '获取成功', code: 200 }
  }

  /* ============================================================
     8. 智能答疑（多轮对话）
     说明：请求格式与其他功能不同，需要额外传 chat_id 和 history 两个顶层字段。
     ============================================================ */
  async askQuestion(
    question: string,
    chatId: string,
    history?: Array<{ role: string; content: string }>,
  ): Promise<ApiResponse<any>> {
    if (USE_MOCK) {
      return new Promise(r => setTimeout(() =>
        r({ success: true, data: { answer: '这是一个很好的问题！', references: [] }, message: 'Mock', code: 200 }), MOCK_DELAY()))
    }
    const result = await this.postWorkflow({
      func: 'qa',
      uid: getUserId(),
      parameters: { AGENT_USER_INPUT: question },
      ext: { bot_id: 'lisheng', caller: 'workflow' },
      stream: false,
      chat_id: chatId,
      history: history || [],
    })
    return { success: true, data: result, message: '回答成功', code: 200 }
  }
}

export const apiService = new ApiService()
