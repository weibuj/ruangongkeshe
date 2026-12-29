import React, { useState } from 'react'
import { ChevronRight, ChevronLeft, Loader2, Copy, RotateCcw } from 'lucide-react'
import { apiService } from '../services/api'
import { useAppStore, genId, HistoryItem } from '../store/appStore'
import { HistoryPanel } from '../components/HistoryPanel'

const SAMPLE_TOPIC = '如何从跨文化角度讲述中国的科技创新'

const STAGE_INFO: Record<number, { name: string; icon: string }> = {
  1: { name: '选题研判', icon: '/脚手架写作-选题研判.PNG' },
  2: { name: '叙事框架', icon: '/脚手架写作-叙事框架.PNG' },
  3: { name: '素材匹配', icon: '/脚手架写作-素材匹配.PNG' },
  4: { name: '初稿撰写', icon: '/脚手架写作-初稿撰写.PNG' },
  5: { name: '跨文化润色', icon: '/脚手架写作-跨文化润色.PNG' },
}

export const ScaffoldWritingPage: React.FC = () => {
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const topic = useAppStore(s => s.scaffold.topic)
  const currentStage = useAppStore(s => s.scaffold.currentStage)
  const draftContent = useAppStore(s => s.scaffold.draftContent)
  const apiStages = useAppStore(s => s.scaffold.apiStages)
  const history = useAppStore(s => s.scaffold.history)
  const update = useAppStore(s => s.update)
  const reset = useAppStore(s => s.reset)
  const addHistory = useAppStore(s => s.addHistory)
  const removeHistory = useAppStore(s => s.removeHistory)
  const clearHistory = useAppStore(s => s.clearHistory)

  const handleStart = async () => {
    if (!topic.trim()) return
    setLoading(true); setError('')
    try {
      const res = await apiService.getScaffoldWriting(topic)
      if (res.success && res.data) {
        const s = res.data.stages || res.data.result?.stages || []
        if (s.length > 0) {
          update('scaffold', { apiStages: s, currentStage: 0 })
          addHistory('scaffold', {
            id: genId(), time: Date.now(),
            label: topic.trim().slice(0, 40) || '（无内容）',
            input: { topic }, result: { stages: s },
          })
        }
        else setError('未获取到写作阶段，请重试')
      } else setError('获取失败')
    } catch (e: any) { setError(e?.message || '请求失败') }
    finally { setLoading(false) }
  }

  const loadHistory = (item: HistoryItem) => {
    const s = item.result?.stages || []
    update('scaffold', {
      topic: item.input?.topic ?? '',
      apiStages: s,
      currentStage: 0,
      draftContent: item.result?.draft ?? '',
    })
    setError('')
  }

  const handleFinish = () => {
    addHistory('scaffold', {
      id: genId(), time: Date.now(),
      label: `${topic.trim().slice(0, 24) || '写作'}（已完成）`,
      input: { topic },
      result: { stages, draft: draftContent },
    })
    reset('scaffold')
    alert('恭喜！五步写作完成。\n\n你的选题、写作方案和文稿已存入历史记录，可随时回看。\n\n页面已清空，现在可以重新输入选题，开始新的写作。')
  }

  const stages = apiStages || []

  const current = stages[currentStage]
  const isLast = currentStage === stages.length - 1

  const goNext = () => {
    if (!isLast) update('scaffold', { currentStage: currentStage + 1 })
  }
  const goPrev = () => {
    if (currentStage > 0) update('scaffold', { currentStage: currentStage - 1 })
  }

  const handleReset = () => {
    reset('scaffold')
    setError('')
  }

  return (
    <div className="space-y-5 ds-fade">
      <div><h1 className="page-title">脚手架式写作引导</h1><p className="text-sm text-gray-500 mt-1">五步渐进，AI 引导你完成一篇完整的国际传播文稿</p></div>

      <HistoryPanel
        items={history}
        onLoad={loadHistory}
        onDelete={(id) => removeHistory('scaffold', id)}
        onClear={() => clearHistory('scaffold')}
      />

      {/* ===== STEP 0: 输入选题 ===== */}
      {stages.length === 0 && (
        <div className="space-y-5">
          <div className="card-padded text-center">
            <img src="/脚手架写作-选题研判.PNG" alt="" className="h-12 w-auto mx-auto mb-4" />
            <h2 className="text-lg font-bold text-gray-900 mb-2">开始你的写作之旅</h2>
            <p className="text-sm text-gray-500 mb-5">输入一个选题，AI 将为你生成五阶段写作引导方案，逐步带你完成一篇完整的国际传播文稿。</p>

            <textarea value={topic} onChange={e => update('scaffold', { topic: e.target.value })}
              className="textarea text-sm" rows={3}
              placeholder={`例如：${SAMPLE_TOPIC}`} />

            <div className="flex items-center justify-between mt-3">
              <div className="flex items-center gap-3">
                <button onClick={() => update('scaffold', { topic: SAMPLE_TOPIC })} className="text-xs text-blue-600 hover:text-blue-700 font-medium">试用示例选题</button>
                <button onClick={handleReset} className="text-xs text-gray-500 hover:text-gray-700 font-medium">清空</button>
              </div>
              <span className="text-xs text-gray-400">{topic.length} 字</span>
            </div>

            <button onClick={handleStart} disabled={loading || !topic.trim()} className="btn-primary btn-lg w-full mt-4">
              {loading ? <><Loader2 size={18} className="animate-spin" /> 生成引导方案…</> : '开始写作'}
            </button>
            {error && <p className="text-xs text-red-600 mt-2">{error}</p>}
          </div>

          <div className="grid grid-cols-5 gap-2 text-center text-xs text-gray-400">
            {[1,2,3,4,5].map(n => (
              <div key={n} className="p-3 bg-white/60 backdrop-blur-md rounded-lg border border-white/60">
                <img src={STAGE_INFO[n].icon} alt="" className="h-8 w-auto mx-auto mb-1 opacity-40" />
                <p>{STAGE_INFO[n].name}</p>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* ===== WRITING MODE: 五个阶段 ===== */}
      {stages.length > 0 && current && (
        <>
          {/* 进度条 */}
          <div className="card-padded">
            <div className="flex items-center gap-1">
              {stages.map((s: any, idx: number) => (
                <React.Fragment key={idx}>
                  <button onClick={() => update('scaffold', { currentStage: idx })}
                    className={`flex-1 flex flex-col items-center gap-1 p-2 rounded-lg text-[10px] font-medium transition-all ${
                      idx === currentStage ? 'bg-blue-100 text-blue-700 ring-2 ring-blue-300' :
                      idx < currentStage ? 'bg-green-50 text-green-600' : 'bg-gray-50 text-gray-400'}`}>
                    <img src={STAGE_INFO[idx + 1]?.icon} alt="" className={`h-6 w-auto ${idx > currentStage ? 'opacity-30' : ''}`} />
                    <span className="leading-tight text-center">{STAGE_INFO[idx + 1]?.name || s.stageName}</span>
                  </button>
                  {idx < 4 && <ChevronRight size={12} className="text-gray-300 flex-shrink-0" />}
                </React.Fragment>
              ))}
            </div>
            <p className="text-xs text-gray-400 mt-3 text-center">当前：第 {currentStage + 1}/5 步 — {STAGE_INFO[currentStage + 1]?.name}</p>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
            {/* 左侧：引导 */}
            <div className="space-y-4">
              <div className="card-padded">
                <div className="flex items-center gap-2 mb-3">
                  <img src={STAGE_INFO[currentStage + 1]?.icon} alt="" className="h-6 w-auto" />
                  <h3 className="text-lg font-bold text-gray-900">第 {currentStage + 1} 步：{current.stageName || current.name}</h3>
                </div>
                <p className="text-sm text-gray-500 mb-3">{current.description}</p>
                <div className="p-4 bg-blue-50 rounded-lg border border-blue-100">
                  <p className="text-sm text-gray-700 font-medium mb-1">本阶段任务</p>
                  <p className="text-sm text-gray-600">{current.task}</p>
                </div>
              </div>

              {/* 素材 */}
              {current.relatedMaterials?.length > 0 && (
                <div className="card-padded">
                  <h3 className="text-sm font-semibold text-gray-900 mb-3">学习素材</h3>
                  {current.relatedMaterials.map((m: any, i: number) => (
                    <div key={i} className="p-3 bg-gray-50 rounded-lg border border-gray-200 mb-2">
                      <p className="text-xs font-medium text-gray-900">{m.title}</p>
                      <p className="text-xs text-gray-600 mt-1">{m.content || m.preview}</p>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* 右侧：写作区 */}
            <div className="card-padded bg-blue-50/30 border-2 border-blue-200">
              <div className="flex items-center justify-between mb-3">
                <div className="flex items-center gap-2">
                  <img src="/脚手架写作-你的思考与输入.PNG" alt="" className="h-5 w-auto" />
                  <h3 className="text-sm font-semibold text-gray-900">你的文稿</h3>
                </div>
                <span className="text-[10px] text-gray-400 bg-white px-2 py-0.5 rounded-full">第 {currentStage + 1} 步写作</span>
              </div>
              <textarea
                value={draftContent}
                onChange={e => update('scaffold', { draftContent: e.target.value })}
                className="textarea min-h-[60vh] text-sm bg-white"
                placeholder={`根据左侧「${current.stageName || current.name}」的任务引导，在这里开始写作…\n\n你可以将每个阶段的内容都写在这里，逐步积累成完整的文稿。`} />
              <div className="flex items-center justify-between mt-3">
                <span className="text-xs text-gray-400">{draftContent.length} 字</span>
                <button onClick={() => navigator.clipboard.writeText(draftContent)} className="btn-secondary btn-sm"><Copy size={14} /> 复制文稿</button>
              </div>
            </div>
          </div>

          {/* 重新开始 */}
          <div className="flex justify-end">
            <button
              onClick={() => { if (window.confirm('确定要清空选题和已写文稿，重新开始吗？')) handleReset() }}
              className="btn-ghost btn-sm text-gray-500"
            >
              <RotateCcw size={14} /> 重新开始
            </button>
          </div>

          {/* 导航 */}
          <div className="flex gap-3">
            <button onClick={goPrev} disabled={currentStage === 0} className="btn-secondary flex-1"><ChevronLeft size={16} /> 上一步</button>
            {isLast ? (
              <button onClick={handleFinish}
                className="btn-primary flex-[2] bg-green-600 hover:bg-green-700">完成写作</button>
            ) : (
              <button onClick={goNext} className="btn-primary flex-[2]">下一步：{STAGE_INFO[currentStage + 2]?.name} <ChevronRight size={16} /></button>
            )}
          </div>

          {/* 底部状态 */}
          <div className="flex items-center gap-2 text-xs text-gray-400 justify-center">
            <img src="/脚手架写作-右侧边栏底部-各阶段状态.PNG" alt="" className="h-4 w-auto opacity-50" />
            {[1,2,3,4,5].map(n => (
              <span key={n} className={`w-2 h-2 rounded-full ${n <= currentStage + 1 ? 'bg-green-500' : 'bg-gray-300'}`} />
            ))}
            <span>{currentStage + 1}/5 步完成</span>
          </div>
        </>
      )}
    </div>
  )
}
