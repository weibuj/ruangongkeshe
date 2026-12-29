import React, { useState } from 'react'
import { ChevronDown, RotateCcw, Upload, Loader2, Trash2 } from 'lucide-react'
import { apiService } from '../services/api'
import { useAppStore, genId, HistoryItem, ReflectionItem } from '../store/appStore'
import { HistoryPanel } from '../components/HistoryPanel'

const SAMPLE = '我国疫情防控工作取得了伟大的成就，充分展现了我国制度的优越性和党的领导力量。这一成就凝聚了全社会的共同努力，彰显了中国特色社会主义的强大生命力。'

const img = (name: string) => `/案例拆解-${name}.PNG`

export const CaseAnalysisPage: React.FC = () => {
  const [expandedLayers, setExpandedLayers] = useState<string[]>(['surface', 'narrative', 'strategy', 'theory'])
  const [selectedCase, setSelectedCase] = useState(0)
  const [reflectionDraft, setReflectionDraft] = useState('')
  const [analyzing, setAnalyzing] = useState(false)
  const [error, setError] = useState('')
  const studentContent = useAppStore(s => s.caseAnalysis.studentContent)
  const result = useAppStore(s => s.caseAnalysis.result)
  const reflections = useAppStore(s => s.caseAnalysis.reflections)
  const currentHistoryId = useAppStore(s => s.caseAnalysis.currentHistoryId)
  const history = useAppStore(s => s.caseAnalysis.history)
  const update = useAppStore(s => s.update)
  const reset = useAppStore(s => s.reset)
  const addHistory = useAppStore(s => s.addHistory)
  const removeHistory = useAppStore(s => s.removeHistory)
  const clearHistory = useAppStore(s => s.clearHistory)

  const handleAnalyze = async () => {
    if (!studentContent.trim()) return
    setAnalyzing(true); setError('')
    try {
      const res = await apiService.getCaseAnalysis(studentContent)
      if (res.success && res.data) {
        const id = genId()
        update('caseAnalysis', { result: res.data, currentHistoryId: id })
        addHistory('caseAnalysis', {
          id, time: Date.now(),
          label: studentContent.trim().slice(0, 40) || '（无内容）',
          input: { studentContent }, result: res.data,
        })
      }
      else setError('分析返回异常，请重试')
    } catch (e: any) { setError(e?.message || '请求失败') }
    finally { setAnalyzing(false) }
  }

  const loadHistory = (item: HistoryItem) => {
    update('caseAnalysis', { studentContent: item.input?.studentContent ?? '', result: item.result, currentHistoryId: item.id })
    setExpandedLayers(['surface', 'narrative', 'strategy', 'theory'])
    setError('')
  }

  const useSample = () => { update('caseAnalysis', { studentContent: SAMPLE, result: null, currentHistoryId: '' }); setReflectionDraft(''); setError('') }

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]; if (!file) return
    const reader = new FileReader(); reader.onload = () => { update('caseAnalysis', { studentContent: reader.result as string, result: null, currentHistoryId: '' }); setReflectionDraft('') }; reader.readAsText(file)
  }

  const handleReset = () => {
    reset('caseAnalysis')
    setExpandedLayers(['surface', 'narrative', 'strategy', 'theory'])
    setSelectedCase(0)
    setReflectionDraft('')
    setError('')
  }

  /** 保存一条复盘思考（可多条），关联到当前这次分析（currentHistoryId） */
  const handleSaveReflection = () => {
    const content = reflectionDraft.trim()
    if (!content) return
    if (!studentContent.trim()) { alert('请先输入习作内容，再保存复盘思考'); return }
    update('caseAnalysis', { reflections: [{ id: genId(), time: Date.now(), content, historyId: currentHistoryId }, ...reflections] })
    setReflectionDraft('')
  }

  /** 点击某条思考 → 复现到输入框 */
  const handleRecallReflection = (r: ReflectionItem) => {
    setReflectionDraft(r.content)
  }

  /** 删除某条思考 */
  const handleDeleteReflection = (id: string) => {
    update('caseAnalysis', { reflections: reflections.filter(r => r.id !== id) })
  }

  const defaultLayers = [
    { id: 'surface', level: '第一层：表层文本', color: 'border-l-blue-500 bg-blue-50/50',
      content: '输入文本后点击「开始分析」，AI 将逐层拆解你的习作。', sources: [], questions: [] },
    { id: 'narrative', level: '第二层：叙事框架', color: 'border-l-blue-500 bg-blue-50/50', content: '—', sources: [], questions: [] },
    { id: 'strategy', level: '第三层：跨文化传播策略', color: 'border-l-blue-500 bg-blue-50/50', content: '—', sources: [], questions: [] },
    { id: 'theory', level: '第四层：理论溯源', color: 'border-l-blue-500 bg-blue-50/50', content: '—', sources: [], questions: [] },
  ]
  const colorMap: Record<string, string> = { surface: 'border-l-blue-500 bg-blue-50/50', narrative: 'border-l-blue-500 bg-blue-50/50', strategy: 'border-l-blue-500 bg-blue-50/50', theory: 'border-l-blue-500 bg-blue-50/50' }
  const layers = result?.layers?.map((l: any) => ({
    id: l.level, level: l.levelName || l.level, color: colorMap[l.level] || 'border-l-blue-500 bg-blue-50/50',
    content: l.content || '', sources: l.sources || [], questions: l.thinkingQuestions || l.questions || [],
  })) || defaultLayers

  const awardCases = result?.relatedCases || [{ title: '分析完成后显示对标范文', award: '—', highlight: '—', strategies: [] }]

  return (
    <div className="space-y-5">
      {/* 步骤引导条 */}
      <div className="flex items-center gap-3 text-xs text-gray-600 bg-white/60 backdrop-blur-md rounded-lg px-4 py-2.5 border border-white/60">
        <span className="w-5 h-5 rounded-full bg-blue-500 text-white flex items-center justify-center text-[10px] font-bold">1</span> 输入文本
        <span className="text-gray-300">→</span>
        <span className="w-5 h-5 rounded-full bg-gray-300 text-white flex items-center justify-center text-[10px] font-bold">2</span> 点击分析
        <span className="text-gray-300">→</span>
        <span className="w-5 h-5 rounded-full bg-gray-300 text-white flex items-center justify-center text-[10px] font-bold">3</span> 查看四层拆解
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        <div className="lg:col-span-2 space-y-5">
          {/* 第一步：输入 */}
          <div className="card-padded bg-yellow-50/60 border-l-4 border-yellow-400">
            <div className="flex items-center justify-between mb-3">
              <div className="flex items-center gap-2">
                <span className="w-6 h-6 rounded-full bg-blue-500 text-white flex items-center justify-center text-xs font-bold">1</span>
                <img src={img('学生习作原文')} alt="" className="h-5 w-auto" />
                <h3 className="text-sm font-semibold text-gray-900">输入学生习作</h3>
              </div>
              <div className="flex gap-2">
                <button onClick={useSample} className="btn-ghost btn-sm text-blue-600 font-medium">试用示例</button>
                <label className="btn-ghost btn-sm text-gray-500 cursor-pointer"><Upload size={14} /> 上传<input type="file" className="hidden" accept=".txt,.md" onChange={handleFileUpload} /></label>
                <button onClick={handleReset} className="btn-ghost btn-sm text-gray-500"><RotateCcw size={14} /> 清空</button>
              </div>
            </div>
            <textarea value={studentContent} onChange={e => { update('caseAnalysis', { studentContent: e.target.value, result: null, currentHistoryId: '' }); setReflectionDraft('') }}
              className="textarea bg-white text-sm" rows={4}
              placeholder="输入或粘贴学生的新闻习作，也可以点击「试用示例」快速体验…" />
            <div className="flex items-center justify-between mt-3">
              <span className="text-xs text-gray-400">{studentContent.length} 字</span>
              <button onClick={handleAnalyze} disabled={analyzing || !studentContent.trim()} className="btn-primary">
                {analyzing ? <><Loader2 size={16} className="animate-spin" /> 分析中…</> : <><span className="w-5 h-5 rounded-full bg-white/20 flex items-center justify-center text-[10px] font-bold mr-1">2</span> 开始分析</>}
              </button>
            </div>
            {error && <p className="text-xs text-red-600 mt-2">{error}</p>}
            {result && <p className="text-xs text-green-600 mt-2">分析完成：{result.layers?.length || 0} 层拆解，{result.relatedCases?.length || 0} 个对标范文</p>}
          </div>

          {/* 第三步：结果 */}
          {result && <div className="flex items-center gap-2 text-sm text-green-600 font-medium"><span className="w-6 h-6 rounded-full bg-green-500 text-white flex items-center justify-center text-xs font-bold">3</span> 分析结果</div>}
          <div className="space-y-2">
            {layers.map((layer: any) => {
              const iconFile = layer.id === 'surface' ? '第一层：表层文本' : layer.id === 'narrative' ? '第二层：叙事框架' : layer.id === 'strategy' ? '第三层：跨文化传播策略' : '第四层：理论溯源'
              return (
                <div key={layer.id} className={`card overflow-hidden border ${layer.color} ${!result && layer.id !== 'surface' ? 'opacity-50' : ''}`}>
                  <button onClick={() => setExpandedLayers(prev => prev.includes(layer.id) ? prev.filter(id => id !== layer.id) : [...prev, layer.id])}
                    className="w-full flex items-center justify-between p-4 hover:bg-gray-50/50 text-left">
                    <div className="flex items-center gap-3">
                      <img src={img(iconFile)} alt="" className="h-5 w-auto" />
                      <h4 className="font-semibold text-gray-900 text-sm">{layer.level}</h4>
                      {!result && layer.id === 'surface' && <span className="text-[10px] text-gray-400">（等待分析）</span>}
                    </div>
                    <ChevronDown size={18} className={`text-gray-400 transition-transform ${expandedLayers.includes(layer.id) ? 'rotate-180' : ''}`} />
                  </button>
                  {expandedLayers.includes(layer.id) && (
                    <div className="px-4 pb-4 border-t border-gray-100 space-y-3 bg-gray-50/50">
                      <p className="text-sm text-gray-700 pt-3">{layer.content}</p>
                      {layer.sources?.length > 0 && <div className="bg-white/70 p-3 rounded-lg border text-xs text-gray-600">素材来源：{Array.isArray(layer.sources) ? layer.sources.join('、') : layer.sources}</div>}
                      {layer.questions?.length > 0 && <div className="bg-amber-50/80 p-3 rounded-lg border text-xs text-amber-700">引导思考：{Array.isArray(layer.questions) ? layer.questions.join(' | ') : layer.questions}</div>}
                    </div>
                  )}
                </div>
              )
            })}
          </div>
        </div>

        <div className="space-y-4">
          <HistoryPanel
            items={history}
            onLoad={loadHistory}
            onDelete={(id) => removeHistory('caseAnalysis', id)}
            onClear={() => clearHistory('caseAnalysis')}
          />
          <div className="card-padded">
            <div className="flex items-center gap-2 mb-4">
              <img src={img('获奖范文')} alt="" className="h-5 w-auto" />
              <h3 className="section-title mb-0">获奖范文对标</h3>
            </div>
            {awardCases.map((item: any, idx: number) => (
              <button key={idx} onClick={() => setSelectedCase(idx)}
                className={`w-full p-3 rounded-lg text-left transition-all mb-2 ${selectedCase === idx ? 'bg-primary-50 border-2 border-primary-300' : 'bg-gray-50 border border-gray-200'}`}>
                <p className="font-medium text-gray-900 text-sm">{item.title}</p><p className="text-xs text-gray-500">{item.award}</p>
              </button>
            ))}
            {awardCases[selectedCase] && (
              <div className="mt-3">
                <div className="flex items-center gap-2 mb-2">
                  <img src={img('右侧边栏-亮点分析')} alt="" className="h-4 w-auto" />
                  <span className="text-xs font-medium text-gray-700">亮点分析</span>
                </div>
                <div className="p-3 bg-blue-50/70 rounded-lg border border-blue-200 text-xs text-gray-700">
                  {awardCases[selectedCase].highlight || awardCases[selectedCase].content}
                </div>
              </div>
            )}
          </div>
          <div className="card-padded bg-blue-50/60 border-l-4 border-blue-400">
            <h4 className="text-sm font-semibold text-gray-900 mb-2">复盘思考</h4>
            <textarea value={reflectionDraft} onChange={e => setReflectionDraft(e.target.value)} className="textarea text-xs min-h-[80px]" rows={3} placeholder="看完分析，你有什么收获？…" />
            <button onClick={handleSaveReflection} disabled={!reflectionDraft.trim()} className="btn-primary btn-sm w-full mt-2">保存思考</button>

            {/* 已保存的思考列表：点击复现，可独立删除，同时随历史记录关联 */}
            {reflections.length > 0 && (
              <div className="mt-3">
                <p className="text-xs font-medium text-gray-700 mb-2">已保存的思考（{reflections.length} 条）</p>
                <div className="space-y-2 max-h-56 overflow-y-auto">
                  {reflections.map((r) => (
                    <div key={r.id} className={`flex items-start gap-2 p-2.5 rounded-lg border ${r.historyId === currentHistoryId ? 'bg-white border-green-300' : 'bg-white/70 border-gray-200'}`}>
                      <button onClick={() => handleRecallReflection(r)} className="flex-1 text-left min-w-0" title="点击复现到输入框">
                        <p className="text-[10px] text-gray-400">
                          {new Date(r.time).toLocaleString('zh-CN', { month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit' })}
                        </p>
                        <p className="text-xs text-gray-700 whitespace-pre-wrap line-clamp-3">{r.content}</p>
                      </button>
                      <button onClick={() => handleDeleteReflection(r.id)} className="p-1 text-gray-400 hover:text-red-600 flex-shrink-0" aria-label="删除思考">
                        <Trash2 size={14} />
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}
