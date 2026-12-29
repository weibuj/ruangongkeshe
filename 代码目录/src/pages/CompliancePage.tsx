import React, { useState } from 'react'
import { AlertOctagon, AlertTriangle, Info, CheckCircle, RotateCcw, Upload, Loader2 } from 'lucide-react'
import { apiService } from '../services/api'
import { useAppStore, genId, HistoryItem } from '../store/appStore'
import { HistoryPanel } from '../components/HistoryPanel'

const SAMPLE = '我国成功控制了疫情，证明了我国制度的绝对优越性，这是西方民主制度永远做不到的。'

export const CompliancePage: React.FC = () => {
  const [collapsedRisks, setCollapsedRisks] = useState<number[]>([])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const content = useAppStore(s => s.compliance.content)
  const result = useAppStore(s => s.compliance.result)
  const history = useAppStore(s => s.compliance.history)
  const update = useAppStore(s => s.update)
  const reset = useAppStore(s => s.reset)
  const addHistory = useAppStore(s => s.addHistory)
  const removeHistory = useAppStore(s => s.removeHistory)
  const clearHistory = useAppStore(s => s.clearHistory)

  const handleCheck = async () => {
    if (!content.trim()) return
    setLoading(true); setError('')
    try {
      const res = await apiService.checkCompliance(content)
      if (res.success) {
        update('compliance', { result: res.data })
        addHistory('compliance', {
          id: genId(), time: Date.now(),
          label: content.trim().slice(0, 40) || '（无内容）',
          input: { content }, result: res.data,
        })
      } else setError('检查失败')
    }
    catch (e: any) { setError(e?.message || '请求失败') } finally { setLoading(false) }
  }

  const loadHistory = (item: HistoryItem) => {
    update('compliance', { content: item.input?.content ?? '', result: item.result })
    setCollapsedRisks([])
    setError('')
  }

  const useSample = () => { update('compliance', { content: SAMPLE, result: null }); setError('') }
  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]; if (!file) return
    const reader = new FileReader(); reader.onload = () => update('compliance', { content: reader.result as string, result: null }); reader.readAsText(file)
  }

  const toggleRisk = (idx: number) =>
    setCollapsedRisks(prev => (prev.includes(idx) ? prev.filter(i => i !== idx) : [...prev, idx]))

  const handleReset = () => {
    reset('compliance')
    setCollapsedRisks([])
    setError('')
  }

  const risks = result?.risks || []

  return (
    <div className="space-y-5">
      <div className="flex items-center gap-3 text-xs text-gray-600 bg-white/60 backdrop-blur-md rounded-lg px-4 py-2.5 border border-white/60">
        <span className="w-5 h-5 rounded-full bg-blue-500 text-white flex items-center justify-center text-[10px] font-bold">1</span> 输入文本
        <span className="text-gray-300">→</span>
        <span className="w-5 h-5 rounded-full bg-gray-300 text-white flex items-center justify-center text-[10px] font-bold">2</span> 点击检查
        <span className="text-gray-300">→</span>
        <span className="w-5 h-5 rounded-full bg-gray-300 text-white flex items-center justify-center text-[10px] font-bold">3</span> 查看风险报告
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        <div className="lg:col-span-2 space-y-5">
          <div className="card-padded">
            <div className="flex items-center justify-between mb-3">
              <div className="flex items-center gap-2">
                <span className="w-6 h-6 rounded-full bg-blue-500 text-white flex items-center justify-center text-xs font-bold">1</span>
                <img src="/合规检查-输入检查内容.PNG" alt="" className="h-5 w-auto" />
                <h3 className="text-sm font-semibold text-gray-900">输入检查内容</h3>
              </div>
              <div className="flex gap-2">
                <button onClick={useSample} className="btn-ghost btn-sm text-blue-600 font-medium">试用示例</button>
                <label className="btn-ghost btn-sm text-gray-500 cursor-pointer"><Upload size={14} /> 上传<input type="file" className="hidden" accept=".txt,.md" onChange={handleFileUpload} /></label>
                <button onClick={handleReset} className="btn-ghost btn-sm text-gray-500"><RotateCcw size={14} /> 清空</button>
              </div>
            </div>
            <textarea value={content} onChange={e => update('compliance', { content: e.target.value, result: null })} className="textarea" rows={4} placeholder="输入需要检查的文本，或点击「试用示例」快速体验…" />
            <div className="flex items-center justify-between mt-3">
              <span className="text-xs text-gray-400">{content.length} 字</span>
              <button onClick={handleCheck} disabled={loading || !content.trim()} className="btn-primary">
                {loading ? <><Loader2 size={16} className="animate-spin" /> 检查中…</> : <><span className="w-5 h-5 rounded-full bg-white/20 flex items-center justify-center text-[10px] font-bold mr-1">2</span> 开始合规检查</>}
              </button>
            </div>
            {error && <p className="text-xs text-red-600 mt-2">{error}</p>}
          </div>

          {result && (
            <>
              <div className="flex items-center gap-2 text-sm text-green-600 font-medium"><span className="w-6 h-6 rounded-full bg-green-500 text-white flex items-center justify-center text-xs font-bold">3</span> 检查结果</div>
              <div className="grid grid-cols-4 gap-3">
                <div className="card-padded bg-red-50 border border-red-200 text-center">
                  <p className="text-xs text-red-700 font-medium">高风险</p><p className="text-3xl font-bold text-red-600 mt-1">{risks.filter((r: any) => r.type === 'high').length}</p>
                </div>
                <div className="card-padded bg-yellow-50 border border-yellow-200 text-center">
                  <p className="text-xs text-yellow-700 font-medium">中风险</p><p className="text-3xl font-bold text-yellow-600 mt-1">{risks.filter((r: any) => r.type === 'medium').length}</p>
                </div>
                <div className="card-padded bg-blue-50 border border-blue-200 text-center">
                  <p className="text-xs text-blue-700 font-medium">低风险</p><p className="text-3xl font-bold text-blue-600 mt-1">{risks.filter((r: any) => r.type === 'low').length}</p>
                </div>
                <div className="card-padded bg-green-50 border border-green-200 text-center">
                  <p className="text-xs text-green-700 font-medium">合规评分</p><p className="text-3xl font-bold text-green-600 mt-1">{risks.length > 0 ? Math.max(30, 100 - risks.length * 25) : 95}</p>
                </div>
              </div>
              {risks.map((risk: any, idx: number) => {
                const iconMap: any = { high: AlertOctagon, medium: AlertTriangle, low: Info }
                const Icon = iconMap[risk.type] || Info
                return (
                  <div key={idx} className={`card overflow-hidden border-l-4 ${risk.type === 'high' ? 'border-l-red-500' : risk.type === 'medium' ? 'border-l-yellow-500' : 'border-l-blue-500'}`}>
                    <button onClick={() => toggleRisk(idx)}
                      className="w-full flex items-start gap-3 p-4 text-left hover:bg-gray-50/50">
                      <Icon size={20} className={risk.type === 'high' ? 'text-red-600 mt-0.5' : risk.type === 'medium' ? 'text-yellow-600 mt-0.5' : 'text-blue-600 mt-0.5'} />
                      <div>
                        <span className={`inline-flex px-2 py-0.5 rounded-full text-[11px] font-semibold ${risk.type === 'high' ? 'bg-red-50 text-red-600' : risk.type === 'medium' ? 'bg-amber-50 text-amber-600' : 'bg-blue-50 text-blue-600'}`}>{risk.typeName || risk.type}</span>
                        <h4 className="font-semibold text-gray-900 text-sm mt-1">{risk.issue}</h4>
                        <p className="text-xs text-gray-600 mt-1">{risk.reason}</p>
                      </div>
                    </button>
                    {!collapsedRisks.includes(idx) && (
                      <div className="px-4 pb-4 border-t border-gray-100 space-y-3 pt-3 bg-gray-50/50">
                        {risk.theory && <div className="p-3 bg-white/80 rounded-lg border text-xs text-gray-600">理论依据：{risk.theory}</div>}
                        {risk.solution && <div className="p-3 bg-white/80 rounded-lg border text-xs text-gray-600">改写建议：{risk.solution}</div>}
                        {risk.reference && <div className="p-3 bg-white/80 rounded-lg border text-xs text-gray-600">参考资料：{risk.reference}</div>}
                      </div>
                    )}
                  </div>
                )
              })}
            </>
          )}
        </div>

        <div className="space-y-4">
          <HistoryPanel
            items={history}
            onLoad={loadHistory}
            onDelete={(id) => removeHistory('compliance', id)}
            onClear={() => clearHistory('compliance')}
          />
          <div className="card-padded bg-blue-50/70 border-l-4 border-blue-500">
            <div className="flex items-center gap-2 mb-2">
              <img src="/合规检查-右侧边栏-总体判断.PNG" alt="" className="h-5 w-auto" />
              <h4 className="text-sm font-semibold text-gray-900">合规指南</h4>
            </div>
            <p className="text-xs text-gray-700">输入文本后点击「开始合规检查」，系统将进行三层校验并标注风险等级。{result && risks.length === 0 ? '未发现合规风险。' : ''}</p>
          </div>
          <div className="card-padded">
            <div className="flex items-center gap-2 mb-3">
              <img src="/合规检查-右侧边栏-伦理规范检查清单.PNG" alt="" className="h-5 w-auto" />
              <h4 className="text-sm font-semibold text-gray-900">伦理规范清单</h4>
            </div>
            {[
              { text: '避免绝对化表述和制度比较' }, { text: '尊重其他国家的制度和文化差异' },
              { text: '使用具体数据和事实支撑观点' }, { text: '避免直接攻击或贬低他国' }, { text: '体现互相尊重的理念' },
            ].map((item, idx) => (
              <div key={idx} className="flex items-start gap-2.5 mb-2">
                <CheckCircle size={16} className="text-green-500 mt-0.5 flex-shrink-0" />
                <span className="text-xs text-green-700">{item.text}</span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  )
}
