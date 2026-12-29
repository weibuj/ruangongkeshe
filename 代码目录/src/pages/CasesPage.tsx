import React, { useState, useEffect } from 'react'
import { Search, Award, ExternalLink, BookOpen, Lightbulb, Filter, Loader2 } from 'lucide-react'
import { apiService } from '../services/api'
import { useAppStore } from '../store/appStore'
import awardCaseData from '../data/71篇_新分类版.json'

interface AwardCase {
  title: string
  award: string
  category: string
  year: string | number
  abstract?: string
  strategies?: string | string[]
  perspective?: string
  sourceUrl?: string
  structure?: { opening: string; body: string; closing: string }
}

/** 本地 71 篇真实案例（分类浏览用，零延迟、不调接口） */
const LOCAL_CASES: AwardCase[] = (awardCaseData as any[]).map((item) => ({
  title: item.title ?? '',
  award: item.award ?? '',
  category: item.category ?? '',
  year: item.year ?? '',
  perspective: item.perspective ?? '',
  sourceUrl: item.sourceUrl ?? '',
  abstract: '',
  strategies: [],
}))

/** 12 个分类：从数据里动态提取，保证与数据完全一致 */
const ALL_CATEGORIES: string[] = ['all', ...Array.from(new Set(LOCAL_CASES.map((c) => c.category).filter(Boolean)))]

/** 每个分类下的案例数 */
const categoryCount = (cat: string) => LOCAL_CASES.filter((c) => c.category === cat).length

/** strategies 后端可能是字符串（或"详见原文"占位），也可能数组，统一转数组 */
function normalizeStrategies(s: any): string[] {
  if (Array.isArray(s)) return s.filter(Boolean)
  if (typeof s === 'string' && s.trim()) {
    return s.split(/[、；;，,]/).map((x) => x.trim()).filter(Boolean)
  }
  return []
}

export const CasesPage: React.FC = () => {
  const searchQuery = useAppStore((s) => s.cases.searchQuery)
  const selectedCategory = useAppStore((s) => s.cases.selectedCategory)
  const update = useAppStore((s) => s.update)

  // 搜索相关为瞬时态，留在组件内（不持久化）
  const [searchResults, setSearchResults] = useState<AwardCase[]>([])
  const [searching, setSearching] = useState(false)
  const [searchError, setSearchError] = useState('')
  const [selected, setSelected] = useState<AwardCase | null>(null)

  const isSearching = searchQuery.trim().length > 0

  // 当前展示列表：搜索模式 → AI 搜索结果；浏览模式 → 本地分类筛选结果
  const browseCases = selectedCategory === 'all' ? LOCAL_CASES : LOCAL_CASES.filter((c) => c.category === selectedCategory)
  const displayCases = isSearching ? searchResults : browseCases

  const doSearch = async (kw: string) => {
    if (!kw) { setSearchResults([]); return }
    setSearching(true); setSearchError('')
    try {
      const res = await apiService.getAwardCases(kw)
      if (res.success) {
        setSearchResults(res.data || [])
        setSelected(null)
      } else {
        setSearchError('搜索失败')
      }
    } catch (e: any) {
      setSearchError(e?.message || '请求失败')
    } finally {
      setSearching(false)
    }
  }

  // 关键词输入防抖检索（400ms）；清空关键词则回到本地浏览
  useEffect(() => {
    const kw = searchQuery.trim()
    if (!kw) { setSearchResults([]); setSearching(false); setSelected(null); return }
    const timer = setTimeout(() => doSearch(kw), 400)
    return () => clearTimeout(timer)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [searchQuery])

  const handleCategory = (cat: string) => {
    update('cases', { selectedCategory: cat })
    setSelected(null)
  }

  const openFullArticle = (url?: string) => {
    if (url) window.open(url, '_blank', 'noopener,noreferrer')
    else alert('该案例暂未收录原文链接')
  }

  return (
    <div className="space-y-5">
      <div>
        <h1 className="page-title">案例研学</h1>
        <p className="text-sm text-gray-500 mt-1">
          中国新闻奖国际传播获奖作品库
        </p>
      </div>

      {/* 分类浏览（前端本地，即时筛选） */}
      <div className="card-padded">
        <div className="flex items-center gap-2 mb-2">
          <Filter size={14} className="text-gray-400" />
          <span className="text-xs font-medium text-gray-700">按分类浏览</span>
        </div>
        <div className="flex items-center gap-2 overflow-x-auto pb-1">
          {ALL_CATEGORIES.map((cat) => (
            <button
              key={cat}
              onClick={() => handleCategory(cat)}
              className={`px-3 py-1.5 text-xs rounded-full whitespace-nowrap transition-colors ${
                selectedCategory === cat
                  ? 'bg-primary-600 text-white'
                  : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
              }`}
            >
              {cat === 'all' ? '全部' : cat}
              <span className={`ml-1 ${selectedCategory === cat ? 'text-white/80' : 'text-gray-400'}`}>
                {cat === 'all' ? LOCAL_CASES.length : categoryCount(cat)}
              </span>
            </button>
          ))}
        </div>
      </div>

      {/* 关键词搜索（走 AI 接口） */}
      <div className="card-padded">
        <div className="flex items-center gap-2 mb-2">
          <Search size={14} className="text-gray-400" />
          <span className="text-xs font-medium text-gray-700">关键词搜索</span>
        </div>
        <div className="flex items-center gap-2">
          <div className="relative flex-1">
            <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => update('cases', { searchQuery: e.target.value })}
              placeholder="搜索获奖作品标题 / 关键词..."
              className="input pl-9"
            />
          </div>
          {searchQuery.trim() && (
            <button
              onClick={() => { update('cases', { searchQuery: '' }); setSelected(null); setSearchResults([]); setSearchError('') }}
              className="btn-secondary btn-sm flex-shrink-0"
            >
              清空
            </button>
          )}
        </div>
        {searchError && <p className="text-xs text-red-600 mt-2">{searchError}</p>}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        {/* 案例列表 */}
        <div className="lg:col-span-2 space-y-3">
          {isSearching && (
            <div className="flex items-center justify-between">
              <p className="text-xs text-gray-500">搜索「{searchQuery.trim()}」的结果：{searching ? '检索中…' : `${displayCases.length} 条`}</p>
              <button onClick={() => { update('cases', { searchQuery: '' }); setSelected(null) }} className="text-xs text-blue-600 hover:text-blue-700 font-medium">清除搜索</button>
            </div>
          )}

          {searching && (
            <div className="card-padded text-center py-12">
              <Loader2 size={28} className="animate-spin text-primary-500 mx-auto mb-3" />
              <p className="text-gray-500 text-sm">正在检索获奖作品库...</p>
            </div>
          )}

          {!searching && displayCases.length === 0 && (
            <div className="card-padded text-center py-12">
              <Award size={48} className="text-gray-300 mx-auto mb-3" />
              <p className="text-gray-500 text-sm">{isSearching ? '没有找到匹配的案例' : '该分类下暂无案例'}</p>
              <p className="text-gray-400 text-xs mt-1">尝试调整搜索条件或分类筛选</p>
            </div>
          )}

          {!searching && displayCases.map((item, idx) => {
            const tags = normalizeStrategies(item.strategies)
            const isSelected = selected?.title === item.title && selected?.year === item.year
            return (
              <div
                key={`${item.title}-${idx}`}
                onClick={() => setSelected(item)}
                className={`card-padded cursor-pointer transition-all duration-200 ${
                  isSelected
                    ? 'ring-2 ring-primary-300 shadow-md'
                    : 'hover:shadow-card-hover hover:-translate-y-0.5'
                }`}
              >
                <div className="flex items-start gap-3">
                  <div className="w-10 h-10 bg-amber-50 rounded-lg flex items-center justify-center flex-shrink-0">
                    <Award size={20} className="text-amber-500" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <h3 className="font-semibold text-sm text-gray-900 leading-snug">{item.title}</h3>
                      {item.category && (
                        <span className="text-[10px] px-1.5 py-0.5 rounded bg-gray-100 text-gray-500 flex-shrink-0">
                          {item.category}
                        </span>
                      )}
                      {item.year && <span className="text-[10px] text-gray-400 flex-shrink-0">{item.year}</span>}
                    </div>
                    <p className="text-xs text-amber-600 font-medium mt-0.5">{item.award}</p>
                    {item.perspective && (
                      <p className="text-[11px] text-blue-600 mt-1">视角：{item.perspective}</p>
                    )}
                    {item.abstract && <p className="text-xs text-gray-600 mt-2 line-clamp-2 leading-relaxed">{item.abstract}</p>}
                    {tags.length > 0 && (
                      <div className="flex flex-wrap gap-1 mt-2">
                        {tags.slice(0, 3).map((s) => (
                          <span key={s} className="tag-blue text-[10px]">{s}</span>
                        ))}
                        {tags.length > 3 && <span className="text-[10px] text-gray-400">+{tags.length - 3}</span>}
                      </div>
                    )}
                  </div>
                </div>
              </div>
            )
          })}
        </div>

        {/* 案例详情 */}
        <div className="space-y-4">
          {selected ? (
            <>
              <div className="card-padded">
                <h3 className="text-sm font-semibold text-gray-900 mb-2 flex items-start gap-2">
                  <Award size={16} className="text-amber-500 flex-shrink-0 mt-0.5" />
                  {selected.title}
                </h3>
                <p className="text-xs text-amber-600 font-medium mb-2">{selected.award}</p>

                <div className="flex flex-wrap gap-1.5 mb-3">
                  {selected.category && <span className="tag text-[11px]">{selected.category}</span>}
                  {selected.year && <span className="tag text-[11px]">{selected.year}</span>}
                  {selected.perspective && <span className="tag-blue text-[11px]">视角：{selected.perspective}</span>}
                </div>

                <div className="space-y-3">
                  {/* 结构分析（后端有 structure 字段时才展示） */}
                  {selected.structure && (
                    <div className="p-3 bg-blue-50 rounded-lg border border-blue-100">
                      <p className="text-xs font-medium text-blue-800 mb-2 flex items-center gap-1">
                        <BookOpen size={12} /> 叙事结构
                      </p>
                      <div className="space-y-1">
                        <p className="text-xs text-blue-700"><strong>开篇：</strong>{selected.structure.opening}</p>
                        <p className="text-xs text-blue-700"><strong>主体：</strong>{selected.structure.body}</p>
                        <p className="text-xs text-blue-700"><strong>结尾：</strong>{selected.structure.closing}</p>
                      </div>
                    </div>
                  )}

                  {/* 策略标签 */}
                  {normalizeStrategies(selected.strategies).length > 0 && (
                    <div>
                      <p className="text-xs font-medium text-gray-700 mb-1.5">采用的传播策略：</p>
                      <div className="flex flex-wrap gap-1.5">
                        {normalizeStrategies(selected.strategies).map((s) => (
                          <span key={s} className="tag-blue text-[11px]">{s}</span>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* 作品摘要（搜索结果的 AI 摘要；本地浏览案例无摘要） */}
                  {selected.abstract ? (
                    <div className="flex items-start gap-2 p-3 bg-amber-50 rounded-lg">
                      <Lightbulb size={14} className="text-amber-500 flex-shrink-0 mt-0.5" />
                      <div>
                        <p className="text-xs font-medium text-amber-800 mb-1">作品摘要：</p>
                        <p className="text-xs text-amber-700 leading-relaxed">{selected.abstract}</p>
                      </div>
                    </div>
                  ) : (
                    <div className="flex items-start gap-2 p-3 bg-gray-50 rounded-lg">
                      <BookOpen size={14} className="text-gray-400 flex-shrink-0 mt-0.5" />
                      <p className="text-xs text-gray-500 leading-relaxed">
                        这是 {selected.year} 年获奖的真实范文，点击下方按钮查看完整原文，学习其叙事结构与传播策略。
                      </p>
                    </div>
                  )}

                  <button onClick={() => openFullArticle(selected.sourceUrl)} className="btn-primary btn-sm w-full">
                    <ExternalLink size={14} />
                    查看完整范文
                  </button>
                </div>
              </div>
            </>
          ) : (
            <div className="card-padded text-center py-8">
              <BookOpen size={40} className="text-gray-300 mx-auto mb-3" />
              <p className="text-sm text-gray-500">点击左侧案例</p>
              <p className="text-xs text-gray-400 mt-1">查看详细分析</p>
            </div>
          )}
        </div>
      </div>

    </div>
  )
}
