import React, { useState, useRef, useEffect } from 'react'
import { Send, User, Paperclip, BookOpen, Loader2, RotateCcw } from 'lucide-react'
import { apiService } from '../services/api'
import { useAppStore, genId, genChatId, HistoryItem } from '../store/appStore'
import { HistoryPanel } from '../components/HistoryPanel'

interface Reference {
  title: string
  source?: string
}

interface Message {
  id: number
  role: 'user' | 'assistant'
  content: string
  references?: Reference[]
  timestamp: number
}

/** 轻量 Markdown 渲染（标题 / 加粗 / 列表 / 段落），兼容后端返回的 answer */
function renderInline(text: string): React.ReactNode {
  const parts = text.split(/(\*\*[^*]+\*\*)/g)
  return parts.map((p, i) =>
    /^\*\*[^*]+\*\*$/.test(p) ? <strong key={i} className="font-semibold">{p.slice(2, -2)}</strong> : p,
  )
}

function renderMarkdown(text: string): React.ReactNode[] {
  const nodes: React.ReactNode[] = []
  let listBuffer: React.ReactNode[] = []
  let inList = false
  const flushList = () => {
    if (inList) {
      nodes.push(<ul key={`ul-${nodes.length}`} className="mt-1 space-y-1 pl-1">{listBuffer}</ul>)
      listBuffer = []
      inList = false
    }
  }

  text.split('\n').forEach((line, i) => {
    const t = line.trim()
    if (/^###\s+/.test(t)) { flushList(); nodes.push(<p key={i} className="font-semibold mt-2">{renderInline(t.replace(/^###\s+/, ''))}</p>) }
    else if (/^##\s+/.test(t)) { flushList(); nodes.push(<p key={i} className="font-semibold mt-2">{renderInline(t.replace(/^##\s+/, ''))}</p>) }
    else if (/^#\s+/.test(t)) { flushList(); nodes.push(<p key={i} className="font-semibold mt-1">{renderInline(t.replace(/^#\s+/, ''))}</p>) }
    else if (/^([-*•·]|\d+[.、])\s+/.test(t)) {
      inList = true
      listBuffer.push(<li key={i} className="flex gap-1.5"><span className="text-primary-400">·</span><span>{renderInline(t.replace(/^([-*•·]|\d+[.、])\s+/, ''))}</span></li>)
    }
    else if (t === '') { flushList() }
    else { flushList(); nodes.push(<p key={i}>{renderInline(t)}</p>) }
  })
  flushList()
  return nodes
}

export const QaPage: React.FC = () => {
  const [input, setInput] = useState('')
  const [isThinking, setIsThinking] = useState(false)
  const chatId = useAppStore(s => s.qa.chatId)
  const messages = useAppStore(s => s.qa.messages)
  const turnHistory = useAppStore(s => s.qa.turnHistory)
  const history = useAppStore(s => s.qa.history)
  const update = useAppStore(s => s.update)
  const reset = useAppStore(s => s.reset)
  const upsertHistory = useAppStore(s => s.upsertHistory)
  const removeHistory = useAppStore(s => s.removeHistory)
  const clearHistory = useAppStore(s => s.clearHistory)
  const idRef = useRef(messages.length)
  const messagesEndRef = useRef<HTMLDivElement>(null)

  const quickQuestions = [
    '如何避免新闻稿中的绝对化表述？',
    '国际传播中"共情前置"是什么意思？',
    '东西方受众的阅读习惯有什么差异？',
    '如何判断一段文字是否适合国际传播？',
  ]

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' })
  }

  useEffect(() => {
    scrollToBottom()
  }, [messages, isThinking])

  const handleSend = async () => {
    const q = input.trim()
    if (!q || isThinking) return

    const userMsg: Message = { id: idRef.current++, role: 'user', content: q, timestamp: Date.now() }
    update('qa', { messages: [...messages, userMsg] })
    setInput('')
    setIsThinking(true)

    try {
      const res = await apiService.askQuestion(q, chatId, turnHistory)
      let answer = ''
      let references: Reference[] = []
      if (res.success && res.data) {
        answer = res.data.answer || res.data.result || ''
        references = res.data.references || []
      }
      if (!answer) answer = '抱歉，我暂时没能给出回答，请换个问法再试试。'

      const assistantMsg: Message = { id: idRef.current++, role: 'assistant', content: answer, references, timestamp: Date.now() }
      // 把本轮问答追加进轮次历史，供下一轮使用
      const nextMessages = [...messages, userMsg, assistantMsg]
      const nextTurnHistory = [...turnHistory, { role: 'user', content: q }, { role: 'assistant', content: answer }]
      update('qa', { messages: nextMessages, turnHistory: nextTurnHistory })
      // 当前对话实时归档到历史记录（按 chatId 去重更新），无需手动点「新对话」也能看到
      upsertHistory('qa', {
        id: genId(),
        time: Date.now(),
        label: q.slice(0, 40),
        chatId,
        messages: nextMessages,
        turnHistory: nextTurnHistory,
      })
    } catch (e: any) {
      update('qa', {
        messages: [...messages, userMsg, {
          id: idRef.current++,
          role: 'assistant',
          content: `抱歉，连接 AI 服务失败：${e?.message || '网络错误'}。请稍后重试。`,
          timestamp: Date.now(),
        }],
      })
    } finally {
      setIsThinking(false)
    }
  }

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault()
      handleSend()
    }
  }

  const handleNewChat = () => {
    if (window.confirm('确定要开启新对话吗？当前对话将被归档到历史记录。')) {
      // 若当前对话有实质内容（超过欢迎语），先归档（已归档过的话会按 chatId 更新，不重复）
      if (messages.length > 1) {
        const firstUser = messages.find((m) => m.role === 'user')
        upsertHistory('qa', {
          id: genId(),
          time: Date.now(),
          label: firstUser ? firstUser.content.slice(0, 40) : '对话记录',
          chatId,
          messages,
          turnHistory,
        })
      }
      reset('qa')
      setInput('')
      setIsThinking(false)
      idRef.current = 1
    }
  }

  const loadHistory = (item: HistoryItem) => {
    if (!item.messages?.length) return
    update('qa', {
      chatId: item.chatId ?? genChatId(),
      messages: item.messages,
      turnHistory: item.turnHistory ?? [],
    })
    idRef.current = item.messages.length
    setInput('')
    setIsThinking(false)
  }

  return (
    <div className="space-y-5">
      <div>
        <h1 className="page-title">智能答疑</h1>
        <p className="text-sm text-gray-500 mt-1">
          AI学伴：24小时启发式答疑
        </p>
      </div>

      <div className="max-w-5xl mx-auto space-y-4">
        <HistoryPanel
          items={history}
          onLoad={loadHistory}
          onDelete={(id) => removeHistory('qa', id)}
          onClear={() => clearHistory('qa')}
        />
        {/* 聊天区域 */}
        <div className="card overflow-hidden flex flex-col h-[calc(100vh-230px)] min-h-[560px]">
          {/* 对话头部 */}
          <div className="flex items-center justify-between px-5 py-3 border-b border-gray-100">
            <span className="text-sm font-medium text-gray-700">对话</span>
            <button onClick={handleNewChat} className="btn-ghost btn-sm text-gray-500"><RotateCcw size={14} /> 新对话</button>
          </div>

          {/* 消息列表 */}
          <div className="flex-1 overflow-y-auto p-5 space-y-4">
            {messages.map((msg) => (
              <div
                key={msg.id}
                className={`flex gap-3 ${msg.role === 'user' ? 'justify-end' : ''}`}
              >
                {/* AI头像 */}
                {msg.role === 'assistant' && (
                  <div className="w-8 h-8 rounded-lg overflow-hidden flex-shrink-0">
                    <img src="/ai-assistant.png" alt="AI助手" className="w-full h-full object-cover" />
                  </div>
                )}

                {/* 消息气泡 */}
                <div
                  className={`max-w-[80%] px-4 py-3 rounded-2xl text-sm leading-relaxed ${
                    msg.role === 'user'
                      ? 'bg-primary-600 text-white rounded-br-lg'
                      : 'bg-gray-100 text-gray-800 rounded-bl-lg'
                  }`}
                >
                  {msg.role === 'user' ? (
                    <p className="whitespace-pre-wrap">{msg.content}</p>
                  ) : (
                    <div className="space-y-1">{renderMarkdown(msg.content)}</div>
                  )}

                  {/* 参考资料 */}
                  {msg.role === 'assistant' && msg.references && msg.references.length > 0 && (
                    <div className="mt-2 pt-2 border-t border-gray-200">
                      <p className="text-[11px] font-medium text-gray-500 mb-1 flex items-center gap-1">
                        <BookOpen size={11} /> 参考资料
                      </p>
                      {msg.references.map((ref, i) => (
                        <p key={i} className="text-[11px] text-primary-600 leading-snug">
                          · {ref.title}{ref.source ? `（${ref.source}）` : ''}
                        </p>
                      ))}
                    </div>
                  )}

                  <p
                    className={`text-[10px] mt-1.5 ${
                      msg.role === 'user' ? 'text-primary-200' : 'text-gray-400'
                    }`}
                  >
                    {new Date(msg.timestamp).toLocaleTimeString('zh-CN', {
                      hour: '2-digit',
                      minute: '2-digit',
                    })}
                  </p>
                </div>

                {/* 用户头像 */}
                {msg.role === 'user' && (
                  <div className="w-8 h-8 bg-gradient-to-br from-gray-400 to-gray-500 rounded-lg flex items-center justify-center flex-shrink-0">
                    <User size={16} className="text-white" />
                  </div>
                )}
              </div>
            ))}

            {/* 思考中 */}
            {isThinking && (
              <div className="flex gap-3">
                <div className="w-8 h-8 rounded-lg overflow-hidden flex-shrink-0">
                  <img src="/ai-assistant.png" alt="AI助手" className="w-full h-full object-cover" />
                </div>
                <div className="bg-gray-100 rounded-2xl rounded-bl-lg px-4 py-3">
                  <div className="flex items-center gap-1.5">
                    <Loader2 size={14} className="text-primary-500 animate-spin" />
                    <span className="text-sm text-gray-500">思考中...</span>
                  </div>
                </div>
              </div>
            )}

            <div ref={messagesEndRef} />
          </div>

          {/* 快捷提问 */}
          {messages.length <= 1 && (
            <div className="px-5 pb-2">
              <p className="text-xs text-gray-400 mb-2">试试这些问题：</p>
              <div className="flex flex-wrap gap-2">
                {quickQuestions.map((q) => (
                  <button
                    key={q}
                    onClick={() => setInput(q)}
                    className="text-xs px-3 py-1.5 bg-gray-100 hover:bg-primary-50 hover:text-primary-700
                             text-gray-600 rounded-full transition-colors"
                  >
                    {q}
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* 输入区 */}
          <div className="border-t border-gray-200 p-4">
            <div className="flex items-end gap-2.5">
              {/* 文件上传按钮 */}
              <label className="flex-shrink-0 p-2.5 text-gray-400 hover:text-blue-500 hover:bg-blue-50 rounded-xl cursor-pointer transition-colors" title="上传文件">
                <Paperclip size={20} />
                <input type="file" className="hidden" accept=".txt,.doc,.docx,.pdf,.md" onChange={(e) => {
                  const file = e.target.files?.[0]
                  if (file) setInput(prev => prev + `\n[已上传文件：${file.name}]`)
                }} />
              </label>

              {/* 输入框 */}
              <div className="flex-1 relative">
                <textarea
                  value={input}
                  onChange={(e) => setInput(e.target.value)}
                  onKeyDown={handleKeyDown}
                  className="input min-h-[44px] max-h-[120px] py-2.5 pr-3 resize-none"
                  placeholder="输入你的问题..."
                  rows={1}
                />
              </div>

              {/* 发送按钮 */}
              <button
                onClick={handleSend}
                disabled={!input.trim() || isThinking}
                className="btn-primary px-5 py-2.5 rounded-xl flex-shrink-0 flex items-center gap-1.5"
              >
                <Send size={17} />
                <span className="text-sm">发送</span>
              </button>
            </div>
            <p className="text-[10px] text-gray-400 mt-2.5 text-center">
              AI学伴采用启发式引导，不会直接给出答案。Enter 发送，Shift+Enter 换行，支持上传 txt/doc/pdf 文件
            </p>
          </div>
        </div>
      </div>
    </div>
  )
}
