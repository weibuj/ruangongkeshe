/**
 * 全局工作区状态（zustand + persist）
 *
 * 目的：解决「切换页面/标签页后，各功能的输入与分析结果消失」的问题。
 * 之前每个页面用 useState 保存输入和结果，组件一卸载（切路由或切 tab）就丢。
 * 现在统一搬到这里，用 localStorage 持久化，切换页面、刷新都不丢。
 *
 * 说明：
 * - 只持久化「输入 + 结果 + 历史记录 + 关键进度」这些有意义的数据；
 *   loading / error / isThinking 等瞬时态仍留在页面内的 useState。
 * - QaPage 的消息时间戳统一用 number（Date.now()），避免 Date 被 JSON
 *   序列化成字符串后调用 toLocaleTimeString 报错。
 * - 提供 reset(key)：把某个功能页的状态恢复到全新初始值（清空重来）。
 * - 每个功能都带 history 字段保存「历史记录」，自动追加、可单删、可清空。
 */

import { create } from 'zustand'
import { persist, createJSONStorage } from 'zustand/middleware'

/* 智能答疑的欢迎语（首次进入时显示） */
const WELCOME =
  '你好！我是砺声远航的AI学伴\n\n' +
  '我可以帮你解答国际传播领域的各种问题，包括：\n' +
  '· 跨文化传播策略\n· 新闻稿写作技巧\n· 合规检查要点\n· 受众分析方法\n· 获奖范文解读\n\n' +
  '我不会直接给你答案，而是引导你思考，帮助你真正理解和掌握知识。\n\n请问你今天想了解什么？'

export interface QaMessage {
  id: number
  role: 'user' | 'assistant'
  content: string
  references?: { title: string; source?: string }[]
  timestamp: number
}

/* 一条历史记录：
   - 分析类功能：label = 输入摘要，result = 完整结果
   - 答疑功能：label = 首问摘要，chatId/messages/turnHistory = 归档的整段对话 */
export interface HistoryItem {
  id: string
  time: number
  label: string
  /** 分析类功能：完整结果；答疑：未用 */
  result?: any
  /** 分析类功能：当时的输入（用于回看时还原） */
  input?: any
  chatId?: string
  messages?: QaMessage[]
  turnHistory?: { role: string; content: string }[]
}

/* 案例拆解的复盘思考：可保存多条，每条关联到某一次分析（historyId） */
export interface ReflectionItem {
  id: string
  time: number
  content: string
  /** 关联的历史记录 id（哪一次分析时保存的） */
  historyId: string
}

/* 各功能切片的持久化状态 */
export interface CaseAnalysisSlice { studentContent: string; result: any; reflections: ReflectionItem[]; currentHistoryId: string; history: HistoryItem[] }
export interface ExpressionRewriteSlice { originalText: string; styleType: string; result: any; history: HistoryItem[] }
export interface ComplianceSlice { content: string; result: any; history: HistoryItem[] }
export interface AudienceSlice {
  content: string
  targetCountry: string
  mediaLanguage: string
  audienceTier: string
  difficulty: number
  result: any
  history: HistoryItem[]
}
export interface ProfileSlice { genre: string; text: string; result: any; history: HistoryItem[] }
export interface ScaffoldSlice {
  topic: string
  currentStage: number
  draftContent: string
  apiStages: any[] | null
  history: HistoryItem[]
}
export interface QaSlice {
  chatId: string
  messages: QaMessage[]
  /** 后端多轮上下文用到的轮次历史（role/content），区别于下面的 history（归档对话） */
  turnHistory: { role: string; content: string }[]
  history: HistoryItem[]
}
export interface CasesSlice {
  searchQuery: string
  selectedCategory: string
  cases: any[]
  selectedCase: number | null
  history: HistoryItem[]
}

export type SliceKey = 'caseAnalysis' | 'expressionRewrite' | 'compliance' | 'audience' | 'profile' | 'scaffold' | 'qa' | 'cases'

export interface AppState {
  caseAnalysis: CaseAnalysisSlice
  expressionRewrite: ExpressionRewriteSlice
  compliance: ComplianceSlice
  audience: AudienceSlice
  profile: ProfileSlice
  scaffold: ScaffoldSlice
  qa: QaSlice
  cases: CasesSlice
  /** 合并更新某个切片的若干字段（浅合并），用法：update('caseAnalysis', { result }) */
  update: (key: SliceKey, partial: Record<string, any>) => void
  /** 把某个切片恢复到全新初始值，用法：reset('caseAnalysis') */
  reset: (key: SliceKey) => void
  /** 追加一条历史记录（保留全部记录，新的排最前） */
  addHistory: (key: SliceKey, item: HistoryItem) => void
  /** 追加或更新一条历史记录（按 chatId 匹配，用于答疑的自动归档，避免重复） */
  upsertHistory: (key: SliceKey, item: HistoryItem) => void
  /** 删除某一条历史记录 */
  removeHistory: (key: SliceKey, id: string) => void
  /** 清空某个功能的历史记录 */
  clearHistory: (key: SliceKey) => void
}

export const genChatId = () =>
  `chat_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 8)}`

/** 生成一条历史记录的唯一 id */
export const genId = () =>
  `${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 8)}`

/** 生成一份「全新」的初始状态（每次调用 chatId / 欢迎语时间戳都是新的） */
const makeInitial = (): Record<SliceKey, any> => ({
  caseAnalysis: { studentContent: '', result: null, reflections: [], currentHistoryId: '', history: [] },
  expressionRewrite: { originalText: '', styleType: 'news', result: null, history: [] },
  compliance: { content: '', result: null, history: [] },
  audience: { content: '', targetCountry: '', mediaLanguage: '', audienceTier: '', difficulty: 1, result: null, history: [] },
  profile: { genre: '消息', text: '', result: null, history: [] },
  scaffold: { topic: '', currentStage: 0, draftContent: '', apiStages: null, history: [] },
  qa: {
    chatId: genChatId(),
    messages: [{ id: 0, role: 'assistant', content: WELCOME, timestamp: Date.now() }],
    turnHistory: [],
    history: [],
  },
  cases: { searchQuery: '', selectedCategory: 'all', cases: [], selectedCase: null, history: [] },
})

export const useAppStore = create<AppState>()(
  persist(
    (set) => ({
      ...makeInitial(),
      update: (key, partial) =>
        set((s) => {
          const current = (s as any)[key] || {}
          return { [key]: { ...current, ...partial } } as any
        }),
      reset: (key) =>
        set((s) => {
          const current = (s as any)[key] || {}
          // 清空只重置输入/结果/进度，历史记录始终保留
          return { [key]: { ...makeInitial()[key], history: current.history || [] } } as any
        }),
      addHistory: (key, item) =>
        set((s) => {
          const current = (s as any)[key] || {}
          const list = current.history || []
          return { [key]: { ...current, history: [item, ...list] } } as any
        }),
      upsertHistory: (key, item) =>
        set((s) => {
          const current = (s as any)[key] || {}
          const list = current.history || []
          if (item.chatId) {
            const idx = list.findIndex((h: any) => h.chatId === item.chatId)
            if (idx >= 0) {
              const next = [...list]
              next[idx] = item
              return { [key]: { ...current, history: next } } as any
            }
          }
          return { [key]: { ...current, history: [item, ...list] } } as any
        }),
      removeHistory: (key, id) =>
        set((s) => {
          const current = (s as any)[key] || {}
          return { [key]: { ...current, history: (current.history || []).filter((h: any) => h.id !== id) } } as any
        }),
      clearHistory: (key) =>
        set((s) => {
          const current = (s as any)[key] || {}
          return { [key]: { ...current, history: [] } } as any
        }),
    }),
    {
      name: 'lsqh-workspace',
      storage: createJSONStorage(() => localStorage),
      // 兼容旧版本 localStorage：默认浅合并会把老数据里「缺失的新字段」覆盖掉，
      // 导致切片缺 history / qa 缺 turnHistory 时页面崩溃。这里改成按切片深合并，
      // 每个切片先取全新默认值，再用老数据覆盖，确保 history / turnHistory 始终存在。
      merge: (persistedState, currentState) => {
        const base = currentState as any
        const out: any = { ...base }
        const persisted = (persistedState || {}) as any
        for (const key of Object.keys(makeInitial())) {
          const p = persisted[key]
          if (p && typeof p === 'object' && !Array.isArray(p)) {
            out[key] = { ...base[key], ...p }
            // 智能答疑旧版把「轮次历史」存在 history 字段，迁移到 turnHistory
            if (key === 'qa') {
              if (!Array.isArray(p.turnHistory) && Array.isArray(p.history)) {
                out.qa.turnHistory = p.history
                out.qa.history = []
              }
            }
            if (!Array.isArray(out[key].history)) out[key].history = []
          } else {
            out[key] = base[key]
          }
        }
        return out
      },
    },
  ),
)
