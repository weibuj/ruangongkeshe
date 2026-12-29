import React, { useState } from 'react'
import { ArrowRight, Copy, RotateCcw, Upload, Loader2 } from 'lucide-react'
import { apiService } from '../services/api'
import { useAppStore, genId, HistoryItem } from '../store/appStore'
import { HistoryPanel } from '../components/HistoryPanel'

const SAMPLE = '中国新闻奖作为我国新闻界的最高奖项，代表了中国新闻传播的最高水平，充分展现了中国新闻人的社会责任感和专业素养。'

export const ExpressionRewritePage: React.FC = () => {
  const [collapsedVersions, setCollapsedVersions] = useState<number[]>([])
  const [loading, setLoading] = useState(false)
  const originalText = useAppStore(s => s.expressionRewrite.originalText)
  const styleType = useAppStore(s => s.expressionRewrite.styleType)
  const result = useAppStore(s => s.expressionRewrite.result)
  const history = useAppStore(s => s.expressionRewrite.history)
  const update = useAppStore(s => s.update)
  const reset = useAppStore(s => s.reset)
  const addHistory = useAppStore(s => s.addHistory)
  const removeHistory = useAppStore(s => s.removeHistory)
  const clearHistory = useAppStore(s => s.clearHistory)

  const styles = [
    { id: 'news', label: '外宣新闻通稿', desc: '正式、客观、专业严谨' },
    { id: 'video', label: '海外短视频文案', desc: '生动简洁、引人入胜' },
    { id: 'comment', label: '国际评论文章', desc: '深度分析、观点鲜明' },
  ]

  const handleRewrite = async () => {
    if (!originalText.trim()) return
    setLoading(true)
    try {
      const res = await apiService.getExpressionRewrite(originalText, styleType)
      if (res.success) {
        update('expressionRewrite', { result: res.data })
        addHistory('expressionRewrite', {
          id: genId(), time: Date.now(),
          label: originalText.trim().slice(0, 40) || '（无内容）',
          input: { originalText, styleType }, result: res.data,
        })
      }
    }
    catch (e) { console.error(e) } finally { setLoading(false) }
  }

  const loadHistory = (item: HistoryItem) => {
    update('expressionRewrite', {
      originalText: item.input?.originalText ?? '',
      styleType: item.input?.styleType ?? 'news',
      result: item.result,
    })
    setCollapsedVersions([])
  }

  const useSample = () => { update('expressionRewrite', { originalText: SAMPLE, result: null }) }
  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]; if (!file) return
    const reader = new FileReader(); reader.onload = () => update('expressionRewrite', { originalText: reader.result as string, result: null }); reader.readAsText(file)
  }

  const toggleVersion = (idx: number) =>
    setCollapsedVersions(prev => (prev.includes(idx) ? prev.filter(i => i !== idx) : [...prev, idx]))

  const handleReset = () => {
    reset('expressionRewrite')
    setCollapsedVersions([])
  }

  const versions = result?.rewrites || []
  const knowledgePoints = result?.knowledgePoints || []

  return (
    <div className="space-y-5">
      <div className="flex items-center gap-3 text-xs text-gray-600 bg-white/60 backdrop-blur-md rounded-lg px-4 py-2.5 border border-white/60">
        <span className="w-5 h-5 rounded-full bg-blue-500 text-white flex items-center justify-center text-[10px] font-bold">1</span> 输入文本
        <span className="text-gray-300">→</span>
        <span className="w-5 h-5 rounded-full bg-gray-300 text-white flex items-center justify-center text-[10px] font-bold">2</span> 选择体裁
        <span className="text-gray-300">→</span>
        <span className="w-5 h-5 rounded-full bg-gray-300 text-white flex items-center justify-center text-[10px] font-bold">3</span> 查看改写方案
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        <div className="lg:col-span-2 space-y-5">
          <div className="card-padded">
            <div className="flex items-center justify-between mb-3">
              <div className="flex items-center gap-2">
                <span className="w-6 h-6 rounded-full bg-blue-500 text-white flex items-center justify-center text-xs font-bold">1</span>
                <img src="/表达改写-改写内容.PNG" alt="" className="h-5 w-auto" />
                <h3 className="text-sm font-semibold text-gray-900">输入原文</h3>
              </div>
              <div className="flex gap-2">
                <button onClick={useSample} className="btn-ghost btn-sm text-blue-600 font-medium">试用示例</button>
                <label className="btn-ghost btn-sm text-gray-500 cursor-pointer"><Upload size={14} /> 上传<input type="file" className="hidden" accept=".txt,.md" onChange={handleFileUpload} /></label>
                <button onClick={handleReset} className="btn-ghost btn-sm text-gray-500"><RotateCcw size={14} /> 清空</button>
              </div>
            </div>
            <textarea value={originalText} onChange={e => update('expressionRewrite', { originalText: e.target.value, result: null })} className="textarea" rows={4} placeholder="输入需要改写的文本，或点击「试用示例」体验…" />
            <span className="text-xs text-gray-400">{originalText.length} 字</span>
          </div>

          <div className="card-padded">
            <div className="flex items-center gap-2 mb-3">
              <span className="w-6 h-6 rounded-full bg-gray-500 text-white flex items-center justify-center text-xs font-bold">2</span>
              <img src="/表达改写-选择表达题材.PNG" alt="" className="h-5 w-auto" />
              <h3 className="text-sm font-semibold text-gray-900">选择表达体裁</h3>
            </div>
            <div className="grid grid-cols-3 gap-3">
              {styles.map(s => (
                <button key={s.id} onClick={() => update('expressionRewrite', { styleType: s.id, result: null })}
                  className={`p-3 rounded-lg border-2 text-left transition-all ${styleType === s.id ? 'border-primary-500 bg-primary-50' : 'border-gray-200 hover:border-primary-200'}`}>
                  <p className="font-medium text-sm text-gray-900">{s.label}</p><p className="text-[11px] text-gray-500">{s.desc}</p>
                </button>
              ))}
            </div>
          </div>

          <button onClick={handleRewrite} disabled={loading || !originalText.trim()} className="btn-primary btn-lg w-full">
            {loading ? <><Loader2 size={18} className="animate-spin" /> 生成改写方案…</> : <>生成改写方案</>}
          </button>

          {result && <div className="flex items-center gap-2 text-sm text-green-600 font-medium"><span className="w-6 h-6 rounded-full bg-green-500 text-white flex items-center justify-center text-xs font-bold">3</span> 改写结果</div>}
          {versions.map((v: any, idx: number) => (
            <div key={idx} className="card overflow-hidden border-l-gray-300 border">
              <button onClick={() => toggleVersion(idx)} className="w-full flex items-center justify-between p-4 text-left hover:bg-gray-50">
                <div className="flex items-center gap-3">
                  <img src="/表达改写-改写方案.PNG" alt="" className="h-5 w-auto" />
                  <h4 className="font-semibold text-gray-900 text-sm">{v.version}</h4>
                </div>
                <ArrowRight size={16} className={`text-gray-400 transition-transform ${collapsedVersions.includes(idx) ? '' : 'rotate-90'}`} />
              </button>
              {!collapsedVersions.includes(idx) && (
                <div className="px-4 pb-4 border-t border-gray-100 space-y-3 bg-gray-50">
                  <div className="pt-3"><div className="bg-white p-4 rounded-lg border text-sm text-gray-700">{v.content}</div><button className="mt-2 text-xs text-primary-600 flex items-center gap-1"><Copy size={14} />复制</button></div>
                  {v.reasoning && <div className="p-3 bg-white/70 rounded-lg border text-xs text-gray-600">{v.reasoning}</div>}
                  {v.example && <div className="p-3 bg-white/70 rounded-lg border text-xs text-gray-600">{v.example}</div>}
                </div>
              )}
            </div>
          ))}
        </div>

        <div className="space-y-4">
          <HistoryPanel
            items={history}
            onLoad={loadHistory}
            onDelete={(id) => removeHistory('expressionRewrite', id)}
            onClear={() => clearHistory('expressionRewrite')}
          />
          {knowledgePoints.length > 0 && (
            <div className="card-padded">
              <div className="flex items-center gap-2 mb-4">
                <img src="/表达改写-右侧边栏-相关知识点.PNG" alt="" className="h-5 w-auto" />
                <h3 className="section-title mb-0">相关知识点</h3>
              </div>
              {knowledgePoints.map((p: any, idx: number) => (
                <div key={idx} className={idx < knowledgePoints.length - 1 ? 'pb-4 border-b border-gray-100 mb-4' : ''}>
                  <h4 className="font-semibold text-sm text-gray-900 mb-1">{idx + 1}. {p.topic}</h4>
                  <p className="text-xs text-gray-600 mb-2">{p.desc || p.description}</p>
                  {(p.award || p.relatedAwardCase) && <div className="p-2.5 bg-blue-50 rounded-lg text-xs text-blue-800 border border-blue-100 flex items-start gap-2">
                    <img src="/表达改写-右侧边栏-获奖案例.PNG" alt="" className="h-4 w-auto mt-0.5" /><span>{p.award || p.relatedAwardCase}</span>
                  </div>}
                </div>
              ))}
            </div>
          )}
          <div className="card-padded bg-blue-50/70 border-l-4 border-blue-400">
            <div className="flex items-center gap-2 mb-2">
              <img src="/表达改写-右侧边栏-学习建议.PNG" alt="" className="h-5 w-auto" />
              <h4 className="text-sm font-semibold text-gray-900">学习建议</h4>
            </div>
            <ul className="text-xs text-gray-700 space-y-1.5"><li>先写初稿，不要自我审查</li><li>对照改写方案逐句对比学习</li><li>理解每处改写的「为什么」</li><li>用学到的新表达重写一遍</li></ul>
          </div>
        </div>
      </div>
    </div>
  )
}
