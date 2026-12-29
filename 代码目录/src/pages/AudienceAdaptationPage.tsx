import React, { useState } from 'react'
import { CheckCircle2, RotateCcw, Upload, Loader2, Globe, ChevronDown } from 'lucide-react'
import { apiService } from '../services/api'
import { useAppStore, genId, HistoryItem } from '../store/appStore'
import { HistoryPanel } from '../components/HistoryPanel'
import { COUNTRIES, COUNTRY_LANGUAGES, DEFAULT_LANGUAGES } from '../data/countries'

const SAMPLE = '中国在抗击疫情中展现了举国力量，这充分证明了我国制度的先进性。'
const MIN_LENGTH = 20

/* 难度等级（讲解分析深度）解释。受众层级已承担「专业度」职责，这里只控制讲解/分析的深浅。 */
const DIFFICULTIES = [
  { value: 1, name: '简要', desc: '概括要点，简明扼要' },
  { value: 2, name: '适中', desc: '常规讲解，详略得当' },
  { value: 3, name: '深入', desc: '深度剖析，详细展开' },
]

const LETTERS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'.split('')

/* 国家下拉选择器（通讯录式）：
   - 无搜索词时按拼音首字母分组展示，右侧提供 A-Z 首字母索引，点击跳转到对应分组
   - 输入搜索词时切换为按中文 / 拼音 / 英文过滤的平铺列表 */
const CountrySelect: React.FC<{ value: string; onChange: (en: string) => void }> = ({ value, onChange }) => {
  const [open, setOpen] = useState(false)
  const [query, setQuery] = useState('')
  const boxRef = React.useRef<HTMLDivElement>(null)
  const listRef = React.useRef<HTMLDivElement>(null)

  React.useEffect(() => {
    const onDoc = (e: MouseEvent) => {
      if (boxRef.current && !boxRef.current.contains(e.target as Node)) setOpen(false)
    }
    document.addEventListener('mousedown', onDoc)
    return () => document.removeEventListener('mousedown', onDoc)
  }, [])

  const selected = COUNTRIES.find(c => c.en === value)
  const q = query.trim()

  // 按拼音首字母分组（用于通讯录式展示）
  const groups: Record<string, typeof COUNTRIES> = {}
  for (const c of COUNTRIES) {
    const letter = c.py[0].toUpperCase()
    ;(groups[letter] || (groups[letter] = [])).push(c)
  }

  const filtered = q
    ? COUNTRIES.filter(c => c.zh.includes(q) || c.py.includes(q.toLowerCase()) || c.en.toLowerCase().includes(q.toLowerCase()))
    : COUNTRIES

  // 点击右侧首字母，滚动列表到对应分组
  const jumpTo = (letter: string) => {
    const container = listRef.current
    if (!container) return
    const el = container.querySelector<HTMLElement>(`[data-letter="${letter}"]`)
    if (!el) return
    container.scrollTop += el.getBoundingClientRect().top - container.getBoundingClientRect().top
  }

  const itemCls = (en: string) =>
    `w-full text-left px-3 py-1.5 text-sm hover:bg-blue-50 ${en === value ? 'bg-blue-50 text-blue-700 font-medium' : 'text-gray-700'}`

  return (
    <div ref={boxRef} className="relative">
      <button type="button" onClick={() => { setOpen(o => !o); setQuery('') }}
        className="input w-full text-left flex items-center justify-between">
        <span className={selected ? 'text-gray-900' : 'text-gray-400'}>{selected ? selected.zh : '请选择目标国家'}</span>
        <ChevronDown size={16} className={`text-gray-400 transition-transform ${open ? 'rotate-180' : ''}`} />
      </button>
      {open && (
        <div className="absolute z-20 mt-1 w-full bg-white border border-gray-200 rounded-lg shadow-lg overflow-hidden">
          <div className="p-2 border-b border-gray-100">
            <input autoFocus value={query} onChange={e => setQuery(e.target.value)}
              placeholder="搜索国家：中文 / 拼音 / 英文（如 法 / fa / f）" className="input text-sm" />
          </div>
          <div className="flex">
            {/* 列表区：有搜索词 → 平铺过滤结果；无搜索词 → 按首字母分组 */}
            <div ref={listRef} className="flex-1 max-h-72 overflow-y-auto">
              {q ? (
                <ul className="py-1">
                  {filtered.length === 0 && <li className="px-3 py-2 text-xs text-gray-400">未找到匹配的国家</li>}
                  {filtered.map(c => (
                    <li key={c.en}>
                      <button type="button" onClick={() => { onChange(c.en); setOpen(false); setQuery('') }} className={itemCls(c.en)}>{c.zh}</button>
                    </li>
                  ))}
                </ul>
              ) : (
                LETTERS.filter(l => groups[l]).map(letter => (
                  <div key={letter} data-letter={letter}>
                    <div className="sticky top-0 px-3 py-1 text-xs font-bold text-gray-400 bg-gray-50">{letter}</div>
                    <ul className="pb-1">
                      {groups[letter].map(c => (
                        <li key={c.en}>
                          <button type="button" onClick={() => { onChange(c.en); setOpen(false); setQuery('') }} className={itemCls(c.en)}>{c.zh}</button>
                        </li>
                      ))}
                    </ul>
                  </div>
                ))
              )}
            </div>
            {/* 右侧 A-Z 首字母索引（通讯录式） */}
            {!q && (
              <div className="w-6 shrink-0 border-l border-gray-100 flex flex-col items-center justify-between py-1 select-none">
                {LETTERS.map(letter => (
                  <button key={letter} type="button" disabled={!groups[letter]} onClick={() => jumpTo(letter)}
                    className={`text-[10px] leading-none ${groups[letter] ? 'text-blue-600 font-medium hover:font-bold' : 'text-gray-300 cursor-default'}`}>
                    {letter}
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  )
}

/* 受众层级 T1-T4（中文释义） */
const TIERS = [
  { id: 'T1', name: '决策层', desc: '政策制定者、政府官员、意见领袖' },
  { id: 'T2', name: '专业层', desc: '行业专家、学者、记者' },
  { id: 'T3', name: '大众层', desc: '普通民众、一般受众' },
  { id: 'T4', name: '泛众层', desc: '泛受众、基础认知群体' },
]

export const AudienceAdaptationPage: React.FC = () => {
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const content = useAppStore(s => s.audience.content)
  const targetCountry = useAppStore(s => s.audience.targetCountry)
  const mediaLanguage = useAppStore(s => s.audience.mediaLanguage)
  const audienceTier = useAppStore(s => s.audience.audienceTier)
  const difficulty = useAppStore(s => s.audience.difficulty)
  const result = useAppStore(s => s.audience.result)
  const history = useAppStore(s => s.audience.history)
  const update = useAppStore(s => s.update)
  const reset = useAppStore(s => s.reset)
  const addHistory = useAppStore(s => s.addHistory)
  const removeHistory = useAppStore(s => s.removeHistory)
  const clearHistory = useAppStore(s => s.clearHistory)

  const languageOptions = COUNTRY_LANGUAGES[targetCountry] || DEFAULT_LANGUAGES
  const contentLen = content.trim().length

  const handleCountryChange = (code: string) => {
    const langs = COUNTRY_LANGUAGES[code] || DEFAULT_LANGUAGES
    update('audience', { targetCountry: code, mediaLanguage: langs[0] || '', result: null }) // 自动选中第一个可选语言
  }

  const handleAdapt = async () => {
    const originaltext = content.trim()
    if (originaltext.length < MIN_LENGTH) { setError(`原文内容过短，请至少输入 ${MIN_LENGTH} 字`); return }
    if (!targetCountry) { setError('请选择目标国家'); return }
    if (!mediaLanguage) { setError('请选择媒体语言'); return }
    if (!audienceTier) { setError('请选择受众层级'); return }
    setError('')
    setLoading(true)
    try {
      const res = await apiService.getAudienceAdaptation({
        original_text: originaltext,
        target_country: targetCountry,
        media_language: mediaLanguage,
        audience_tier: audienceTier,
        difficulty_level: String(difficulty),
      })
      if (res.success) {
        update('audience', { result: res.data })
        addHistory('audience', {
          id: genId(), time: Date.now(),
          label: originaltext.trim().slice(0, 40) || '（无内容）',
          input: { content: originaltext, targetCountry, mediaLanguage, audienceTier, difficulty },
          result: res.data,
        })
      }
    } catch (e: any) {
      setError(e?.message || '请求失败，请稍后重试')
    } finally { setLoading(false) }
  }

  const loadHistory = (item: HistoryItem) => {
    update('audience', {
      content: item.input?.content ?? '',
      targetCountry: item.input?.targetCountry ?? '',
      mediaLanguage: item.input?.mediaLanguage ?? '',
      audienceTier: item.input?.audienceTier ?? '',
      difficulty: item.input?.difficulty ?? 1,
      result: item.result,
    })
    setError('')
  }

  const useSample = () => { update('audience', { content: SAMPLE, result: null }); setError('') }
  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]; if (!file) return
    const reader = new FileReader(); reader.onload = () => { update('audience', { content: reader.result as string, result: null }) }; reader.readAsText(file)
  }

  const handleReset = () => {
    reset('audience')
    setError('')
  }

  const strategies = result?.strategies || []

  return (
    <div className="space-y-5">
      <div className="flex items-center gap-3 text-xs text-gray-600 bg-white/60 backdrop-blur-md rounded-lg px-4 py-2.5 border border-white/60">
        <span className="w-5 h-5 rounded-full bg-blue-500 text-white flex items-center justify-center text-[10px] font-bold">1</span> 输入文本
        <span className="text-gray-300">→</span>
        <span className="w-5 h-5 rounded-full bg-gray-300 text-white flex items-center justify-center text-[10px] font-bold">2</span> 选择受众和深度
        <span className="text-gray-300">→</span>
        <span className="w-5 h-5 rounded-full bg-gray-300 text-white flex items-center justify-center text-[10px] font-bold">3</span> 查看适配方案
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        <div className="lg:col-span-2 space-y-5">
          {/* 1. 输入原文 */}
          <div className="card-padded">
            <div className="flex items-center justify-between mb-3">
              <div className="flex items-center gap-2">
                <span className="w-6 h-6 rounded-full bg-blue-500 text-white flex items-center justify-center text-xs font-bold">1</span>
                <img src="/受众适配-输入原文内容.PNG" alt="" className="h-5 w-auto" />
                <h3 className="text-sm font-semibold text-gray-900">输入原文</h3>
              </div>
              <div className="flex gap-2">
                <button onClick={useSample} className="btn-ghost btn-sm text-blue-600 font-medium">试用示例</button>
                <label className="btn-ghost btn-sm text-gray-500 cursor-pointer"><Upload size={14} /> 上传<input type="file" className="hidden" accept=".txt,.md" onChange={handleFileUpload} /></label>
                <button onClick={handleReset} className="btn-ghost btn-sm text-gray-500"><RotateCcw size={14} /> 清空</button>
              </div>
            </div>
            <textarea value={content} onChange={e => { update('audience', { content: e.target.value, result: null }); setError('') }} className="textarea" rows={4} placeholder="输入需要适配受众的文本，或点击「试用示例」快速体验…" />
            <div className="flex items-center justify-between mt-1.5">
              <span className={`text-[11px] ${contentLen > 0 && contentLen < MIN_LENGTH ? 'text-red-500' : 'text-gray-400'}`}>
                {contentLen > 0 && contentLen < MIN_LENGTH ? `已输入 ${contentLen} 字，还需至少 ${MIN_LENGTH - contentLen} 字` : `${contentLen} 字`}
              </span>
            </div>
          </div>

          {/* 2. 选择目标受众和深度 */}
          <div className="card-padded">
            <div className="flex items-center gap-2 mb-4">
              <span className="w-6 h-6 rounded-full bg-gray-500 text-white flex items-center justify-center text-xs font-bold">2</span>
              <Globe size={16} className="text-blue-500" />
              <h3 className="text-sm font-semibold text-gray-900">选择目标受众和深度</h3>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {/* 目标国家 */}
              <div>
                <label className="text-xs font-medium text-gray-700 mb-1.5 block">目标国家 <span className="text-red-500">*</span></label>
                <CountrySelect value={targetCountry} onChange={handleCountryChange} />
              </div>

              {/* 媒体语言 */}
              <div>
                <label className="text-xs font-medium text-gray-700 mb-1.5 block">媒体语言 <span className="text-red-500">*</span></label>
                <select value={mediaLanguage} onChange={e => update('audience', { mediaLanguage: e.target.value, result: null })} className="input" disabled={!targetCountry}>
                  <option value="">{targetCountry ? '请选择媒体语言' : '请先选择目标国家'}</option>
                  {languageOptions.map(lang => (
                    <option key={lang} value={lang}>{lang}</option>
                  ))}
                </select>
              </div>
            </div>

            {/* 受众层级 */}
            <div className="mt-4">
              <label className="text-xs font-medium text-gray-700 mb-1.5 block">受众层级 <span className="text-red-500">*</span></label>
              <div className="grid grid-cols-4 gap-2">
                {TIERS.map(t => (
                  <button key={t.id} title={t.desc} onClick={() => update('audience', { audienceTier: t.id, result: null })}
                    className={`py-2 rounded-lg border-2 transition-all ${audienceTier === t.id ? 'border-primary-500 bg-primary-50 text-primary-700' : 'border-gray-200 text-gray-600 hover:border-primary-200'}`}>
                    <span className="block text-sm font-bold leading-tight">{t.id}</span>
                    <span className="block text-[11px] mt-0.5 leading-tight">{t.name}</span>
                  </button>
                ))}
              </div>
            </div>

            {/* 讲解分析深度 */}
            <div className="mt-4">
              <label className="text-xs font-medium text-gray-700 mb-1.5 block">讲解分析深度</label>
              <div className="grid grid-cols-3 gap-2">
                {DIFFICULTIES.map(d => (
                  <button key={d.value} onClick={() => update('audience', { difficulty: d.value, result: null })}
                    title={d.desc}
                    className={`py-2 px-3 rounded-lg border-2 text-left transition-all ${difficulty === d.value ? 'border-primary-500 bg-primary-50 text-primary-700' : 'border-gray-200 text-gray-600 hover:border-primary-200'}`}>
                    <span className="block text-sm font-bold leading-tight">{d.name}</span>
                    <span className={`block text-[11px] mt-0.5 leading-tight ${difficulty === d.value ? 'text-primary-500' : 'text-gray-400'}`}>{d.desc}</span>
                  </button>
                ))}
              </div>
            </div>
          </div>

          <button onClick={handleAdapt} disabled={loading || !content.trim()} className="btn-primary btn-lg w-full">
            {loading ? <><Loader2 size={18} className="animate-spin" /> 生成适配方案…</> : <>生成适配方案</>}
          </button>

          {error && <p className="text-xs text-red-600">{error}</p>}

          {result && (
            <>
              <div className="flex items-center gap-2 text-sm text-green-600 font-medium"><span className="w-6 h-6 rounded-full bg-green-500 text-white flex items-center justify-center text-xs font-bold">3</span> 适配结果</div>
              {result.analysis && (
                <div className="card-padded bg-blue-50/70 border-l-4 border-blue-500">
                  <h4 className="text-sm font-semibold text-gray-900 mb-2">受众特征分析</h4>
                  <p className="text-xs text-gray-700">{result.analysis}</p>
                </div>
              )}
              {strategies.map((s: any, idx: number) => (
                <div key={idx} className="card-padded">
                  <div className="flex items-center gap-2 mb-3">
                    <img src={['/受众适配-适配策略与调整清单.PNG', '/受众适配-效果规范.PNG', '/受众匹配 1.PNG'][idx] || '/受众匹配 1.PNG'} alt="" className="h-5 w-auto" />
                    <h4 className="font-semibold text-sm text-gray-900">{s.categoryName}</h4>
                  </div>
                  <ul className="space-y-2">
                    {s.adjustments?.map((item: any, i: number) => (
                      <li key={i} className="flex items-start gap-2.5">
                        <CheckCircle2 size={15} className="text-green-500 mt-0.5 flex-shrink-0" />
                        <span className="text-xs text-gray-700">{typeof item === 'string' ? item : item.text}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              ))}
            </>
          )}
        </div>

        <div className="space-y-4">
          <HistoryPanel
            items={history}
            onLoad={loadHistory}
            onDelete={(id) => removeHistory('audience', id)}
            onClear={() => clearHistory('audience')}
          />
          <div className="card-padded">
            <h4 className="text-sm font-semibold text-gray-900 mb-3">效果预览</h4>
            <p className="text-[11px] font-medium text-gray-500 mb-1.5">原文：</p>
            <div className="bg-gray-100 p-3 rounded-lg text-xs text-gray-700 border">{content || '—'}</div>
            {(targetCountry || audienceTier) && (
              <div className="flex flex-wrap gap-1.5 mt-3">
                {targetCountry && <span className="tag-blue text-[10px]">目标：{COUNTRIES.find(c => c.en === targetCountry)?.zh}</span>}
                {mediaLanguage && <span className="tag-blue text-[10px]">语言：{mediaLanguage}</span>}
                {audienceTier && <span className="tag-blue text-[10px]">层级：{audienceTier}</span>}
                <span className="tag text-[10px]">难度：{difficulty}</span>
              </div>
            )}
          </div>
          <div className="card-padded">
            <h4 className="text-sm font-semibold text-gray-900 mb-3">学习路径</h4>
            {['理解目标国家受众的文化心理特点', '对照调整方向分析改写逻辑', '自己动手针对其他受众层级改写'].map((step, i) => (
              <div key={i} className="flex items-center gap-2 mb-2"><span className="w-5 h-5 bg-primary-100 text-primary-700 rounded-full flex items-center justify-center text-[10px] font-bold">{i + 1}</span><span className="text-xs text-gray-700">{step}</span></div>
            ))}
          </div>
        </div>
      </div>
    </div>
  )
}
