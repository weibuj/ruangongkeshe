import React, { useState } from 'react'
import { RadarChart, PolarGrid, PolarAngleAxis, PolarRadiusAxis, Radar, Tooltip, ResponsiveContainer } from 'recharts'
import { Target, TrendingUp, Loader2, FileText, CheckCircle2, AlertCircle, Sparkles, RefreshCw, RotateCcw } from 'lucide-react'
import { apiService } from '../services/api'
import { useAppStore, genId, HistoryItem } from '../store/appStore'
import { HistoryPanel } from '../components/HistoryPanel'
import { ProfileAnalysis } from '../types'

/* 体裁分组（纯文字，无图标） */
const GENRE_GROUPS = [
  { label: '新闻报道类', options: ['消息', '通讯', '特写', '深度报道'] },
  { label: '新闻评论类', options: ['社论', '评论员文章', '述评'] },
  { label: '副刊及其他', options: ['副刊散文'] },
]

/* 维度中文映射：后端返回的维度 key → 中文名（按体裁类别分组的 19 项） */
const DIMENSION_MAP: Record<string, string> = {
  // 新闻报道类
  accuracy: '真实性与准确性',
  completeness: '内容完整与新闻价值',
  structure: '结构与逻辑',
  language: '新闻语言',
  objectivity: '客观性与文体边界',
  detail: '细节真实与精选',
  angle: '角度与以小见大',
  narrative: '描写与抒情',
  factual: '事实准确',
  narrativecompleteness: '叙事完整性',
  depth: '调查与分析深度',
  evidence: '证据链充分性',
  // 新闻评论类
  stance: '立场鲜明度',
  argument: '论证逻辑层次',
  genreappropriateness: '文体规范性',
  // 副刊类
  originality: '创意与独特性',
  emotion: '情感真挚度',
  imagery: '意象与细节',
  languageart: '语言艺术性',
}

const dimensionLabel = (key: string) => DIMENSION_MAP[key] || key

/* 总评档位：优/良/中/差 → 优秀/良好/中等/较差 */
const TIER_TEXT: Record<string, string> = { 优: '优秀', 良: '良好', 中: '中等', 差: '较差' }
const TIER_STYLE: Record<string, { badge: string; text: string }> = {
  优: { badge: 'bg-emerald-50 border-emerald-200', text: 'text-emerald-700' },
  良: { badge: 'bg-blue-50 border-blue-200', text: 'text-blue-700' },
  中: { badge: 'bg-amber-50 border-amber-200', text: 'text-amber-700' },
  差: { badge: 'bg-red-50 border-red-200', text: 'text-red-700' },
}
const tierStyle = (tier: string) =>
  TIER_STYLE[tier] || { badge: 'bg-gray-50 border-gray-200', text: 'text-gray-600' }

/* 示例文本（来自接口文档测试用例，供快速测试） */
const SAMPLE_TEXT: Record<string, string> = {
  消息:
    '《新闻采访与写作》课堂举办朋辈经验分享活动 6月9日上午10时30分，广播电视学专业课堂上，授课教师邀请高年级学生与低年级学生以面对面访谈形式展开经验分享，围绕人物专题稿的采写全过程进行交流。访谈中，受访者详细介绍了采访提纲的撰写过程，从资料查阅、人物分析到问题筛选、逻辑调整。此次课堂创新活动旨在让学生在实践中共同成长。',
  特写:
    '天目湖的夜晚 天目湖的夜晚是安静的，路灯灯光柔和，有淡淡的月光。天空中挂着一轮凸月，亮度柔和，偶尔被薄云笼罩。夜晚的花瓣大多微微闭合，微风里能闻到草木和泥土混合的清新味道。校园里行人很少，操场和篮球场却格外有生命力，慢跑的人坚持、打球的人热血。夜晚的校园褪去白天的忙碌，多了一份宁静与惬意。',
}

interface RadarItem {
  subject: string
  score: number
}

export const ProfilePage: React.FC = () => {
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const genre = useAppStore(s => s.profile.genre)
  const text = useAppStore(s => s.profile.text)
  const result = useAppStore(s => s.profile.result) as ProfileAnalysis | null
  const history = useAppStore(s => s.profile.history)
  const update = useAppStore(s => s.update)
  const reset = useAppStore(s => s.reset)
  const addHistory = useAppStore(s => s.addHistory)
  const removeHistory = useAppStore(s => s.removeHistory)
  const clearHistory = useAppStore(s => s.clearHistory)

  const handleAnalyze = async () => {
    const content = text.trim()
    if (!content || loading) return
    setLoading(true)
    setError('')
    update('profile', { result: null })
    try {
      const res = await apiService.getProfileAnalysis(content, genre)
      if (res.success && res.data) {
        update('profile', { result: res.data })
        addHistory('profile', {
          id: genId(), time: Date.now(),
          label: `【${genre}】${content.slice(0, 30) || '（无内容）'}`,
          input: { text: content, genre }, result: res.data,
        })
      } else {
        setError('分析失败，请稍后重试')
      }
    } catch (e: any) {
      setError(e?.message || '请求失败，请检查网络后重试')
    } finally {
      setLoading(false)
    }
  }

  const loadHistory = (item: HistoryItem) => {
    update('profile', { text: item.input?.text ?? '', genre: item.input?.genre ?? '消息', result: item.result })
    setError('')
  }

  const handleReset = () => {
    reset('profile')
    setError('')
  }

  // 根据返回的 performanceScores 动态生成雷达数据（维度标签从 DIMENSION_MAP 翻译）
  const radarData: RadarItem[] = result
    ? Object.entries(result.performanceScores || {}).map(([k, v]) => ({
        subject: dimensionLabel(k),
        score: Number(v) || 0,
      }))
    : []

  const tier = result?.overallTier ? tierStyle(result.overallTier) : null

  return (
    <div className="space-y-6 animate-fade-in">
      <div>
        <h1 className="page-title">学情中心</h1>
        <p className="text-sm text-gray-500 mt-1">
          上传一篇习作，AI 即时评估你的写作能力
        </p>
      </div>

      {/* 输入区 */}
      <div className="card-padded">
        <div className="flex items-center gap-2 mb-3">
          <FileText size={16} className="text-blue-500" />
          <h3 className="section-title mb-0">提交习作</h3>
        </div>

        {/* 体裁选择（纯文字下拉，无图标） */}
        <div className="flex items-center gap-2 mb-3">
          <span className="text-xs text-gray-500">体裁类型：</span>
          <select value={genre} onChange={(e) => update('profile', { genre: e.target.value, result: null })} className="input max-w-xs py-2">
            {GENRE_GROUPS.map((group) => (
              <optgroup key={group.label} label={group.label}>
                {group.options.map((g) => (
                  <option key={g} value={g}>{g}</option>
                ))}
              </optgroup>
            ))}
          </select>
        </div>

        <textarea
          value={text}
          onChange={(e) => update('profile', { text: e.target.value, result: null })}
          className="input min-h-[160px] py-3 resize-y leading-relaxed"
          placeholder="把学生习作的完整正文粘贴到这里……"
        />

        <div className="flex items-center gap-3 mt-3">
          <button
            onClick={handleAnalyze}
            disabled={!text.trim() || loading}
            className="btn-primary px-5 py-2.5 rounded-xl flex items-center gap-2"
          >
            {loading ? <Loader2 size={16} className="animate-spin" /> : <Sparkles size={16} />}
            {loading ? '分析中…' : '开始分析'}
          </button>
          <button
            onClick={() => update('profile', { text: SAMPLE_TEXT[genre] || SAMPLE_TEXT['消息'] || '', result: null })}
            disabled={loading}
            className="btn-secondary px-4 py-2.5 rounded-xl text-sm flex items-center gap-1.5"
          >
            <RefreshCw size={14} />
            填入示例文本
          </button>
          <button
            onClick={handleReset}
            disabled={loading}
            className="btn-secondary px-4 py-2.5 rounded-xl text-sm flex items-center gap-1.5"
          >
            <RotateCcw size={14} />
            清空
          </button>
        </div>
        <p className="text-[11px] text-gray-400 mt-2.5">
          本内容由 AI 辅助生成，仅供学习参考，需学生自主修改完善。
        </p>
        {error && <p className="text-xs text-red-600 mt-2">{error}</p>}
      </div>

      {/* 历史记录 */}
      <HistoryPanel
        items={history}
        onLoad={loadHistory}
        onDelete={(id) => removeHistory('profile', id)}
        onClear={() => clearHistory('profile')}
      />

      {/* 分析结果 */}
      {result && (
        <>
          {/* 总评概览 */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="card-padded flex items-center gap-4">
              <div className="w-12 h-12 rounded-xl bg-blue-50 flex items-center justify-center flex-shrink-0">
                <Target size={22} className="text-blue-600" />
              </div>
              <div>
                <p className="text-sm text-gray-500">体裁</p>
                <p className="text-xl font-bold text-gray-900">{result.genre || genre}</p>
              </div>
            </div>
            <div className="card-padded flex items-center gap-4">
              <div className={`w-12 h-12 rounded-xl border flex items-center justify-center flex-shrink-0 ${tier?.badge || ''}`}>
                <TrendingUp size={22} className={tier?.text || 'text-gray-500'} />
              </div>
              <div>
                <p className="text-sm text-gray-500">综合档位</p>
                <p className={`text-xl font-bold ${tier?.text || 'text-gray-900'}`}>
                  {TIER_TEXT[result.overallTier] || result.overallTier || '—'}
                </p>
              </div>
            </div>
            <div className="card-padded flex items-center gap-4">
              <div className="w-12 h-12 rounded-xl bg-red-50 flex items-center justify-center flex-shrink-0">
                <AlertCircle size={22} className="text-red-500" />
              </div>
              <div>
                <p className="text-sm text-gray-500">待提升知识点</p>
                <p className="text-xl font-bold text-gray-900">{(result.weakTopics || []).length} 项</p>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
            {/* 能力雷达图 */}
            <div className="card-padded">
              <h3 className="section-title flex items-center gap-2">
                <Target size={16} className="text-blue-500" />能力雷达图
              </h3>
              {radarData.length > 0 ? (
                <ResponsiveContainer width="100%" height={280}>
                  <RadarChart data={radarData}>
                    <PolarGrid stroke="#f1f5f9" />
                    <PolarAngleAxis dataKey="subject" tick={{ fontSize: 11, fill: '#64748b' }} />
                    <PolarRadiusAxis angle={90} domain={[0, 100]} tick={{ fontSize: 10, fill: '#94a3b8' }} />
                    <Radar dataKey="score" stroke="#2565fb" fill="#2565fb" fillOpacity={0.12} strokeWidth={2} />
                    <Tooltip />
                  </RadarChart>
                </ResponsiveContainer>
              ) : (
                <p className="text-sm text-gray-400 text-center py-16">暂无评分数据</p>
              )}
            </div>

            {/* 掌握 / 薄弱知识点 */}
            <div className="space-y-4">
              <div className="card-padded">
                <h3 className="section-title flex items-center gap-2 mb-3">
                  <CheckCircle2 size={16} className="text-emerald-500" />已掌握知识点
                </h3>
                {result.masteredTopics?.length ? (
                  <div className="flex flex-wrap gap-1.5">
                    {result.masteredTopics.map((t) => (
                      <span key={t} className="text-xs px-2.5 py-1 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-100">{t}</span>
                    ))}
                  </div>
                ) : (
                  <p className="text-xs text-gray-400">暂无</p>
                )}
              </div>

              <div className="card-padded">
                <h3 className="section-title flex items-center gap-2 mb-3">
                  <AlertCircle size={16} className="text-red-500" />薄弱知识点
                </h3>
                {result.weakTopics?.length ? (
                  <div className="flex flex-wrap gap-1.5">
                    {result.weakTopics.map((t) => (
                      <span key={t} className="text-xs px-2.5 py-1 rounded-full bg-red-50 text-red-700 border border-red-100">{t}</span>
                    ))}
                  </div>
                ) : (
                  <p className="text-xs text-gray-400">暂无</p>
                )}
              </div>
            </div>
          </div>

          {/* 个性化反馈 */}
          {result.feedback && (
            <div className="card-padded bg-blue-50/70 border border-blue-200/60">
              <div className="flex items-center gap-2 mb-2">
                <img src="/学情中心-个性化建议.PNG" alt="" className="h-5 w-auto" />
                <h3 className="font-semibold text-gray-900">个性化反馈</h3>
              </div>
              <p className="text-xs text-gray-700 leading-relaxed whitespace-pre-wrap">{result.feedback}</p>
            </div>
          )}
        </>
      )}

      {/* 空状态 */}
      {!result && !loading && (
        <div className="card-padded text-center py-16">
          <Target size={48} className="text-gray-300 mx-auto mb-3" />
          <p className="text-sm text-gray-500">还没有分析结果</p>
          <p className="text-xs text-gray-400 mt-1">在上方粘贴习作文本并选择体裁，点击「开始分析」查看能力雷达图与反馈</p>
        </div>
      )}
    </div>
  )
}
