import React, { useState } from 'react'
import { History, Trash2, RotateCcw, ChevronDown } from 'lucide-react'
import { HistoryItem } from '../store/appStore'

interface HistoryPanelProps {
  items: HistoryItem[]
  /** 点击某条历史记录，回看 */
  onLoad: (item: HistoryItem) => void
  /** 删除某一条 */
  onDelete: (id: string) => void
  /** 清空全部 */
  onClear: () => void
}

/** 通用历史记录面板：始终显示一个可展开的「历史记录」按钮，支持回看 / 单删 / 清空 */
export const HistoryPanel: React.FC<HistoryPanelProps> = ({ items, onLoad, onDelete, onClear }) => {
  const [open, setOpen] = useState(false)
  const list = items ?? []

  return (
    <div className="card-padded">
      <div className="flex items-center justify-between">
        <button
          onClick={() => setOpen((o) => !o)}
          className="flex items-center gap-2 text-sm font-semibold text-gray-900 hover:text-primary-600 transition-colors"
        >
          <History size={16} className="text-gray-400" />
          历史记录
          <span className="text-xs text-gray-400">（{list.length} 条）</span>
          <ChevronDown size={16} className={`text-gray-400 transition-transform ${open ? 'rotate-180' : ''}`} />
        </button>
        {list.length > 0 && (
          <button
            onClick={() => { if (window.confirm('确定清空全部历史记录吗？')) onClear() }}
            className="text-xs text-gray-500 hover:text-red-600 flex items-center gap-1"
          >
            <RotateCcw size={12} /> 清空历史
          </button>
        )}
      </div>

      {open && (
        <div className="mt-3">
          {list.length === 0 ? (
            <p className="text-xs text-gray-400 py-2">暂无历史记录，完成一次操作后会自动保存到这里。</p>
          ) : (
            <div className="space-y-2 max-h-64 overflow-y-auto">
              {list.map((item) => (
                <div
                  key={item.id}
                  className="flex items-center gap-2 p-2.5 bg-gray-50 rounded-lg border border-gray-100"
                >
                  <button onClick={() => onLoad(item)} className="flex-1 text-left min-w-0 group">
                    <p className="text-[11px] text-gray-400">
                      {new Date(item.time).toLocaleString('zh-CN', {
                        month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit',
                      })}
                    </p>
                    <p className="text-xs text-gray-700 truncate group-hover:text-primary-600">{item.label}</p>
                  </button>
                  <button
                    onClick={() => onDelete(item.id)}
                    className="p-1.5 text-gray-400 hover:text-red-600 hover:bg-red-50 rounded-lg flex-shrink-0"
                    aria-label="删除"
                  >
                    <Trash2 size={14} />
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  )
}
