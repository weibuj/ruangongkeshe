import { useSearchParams } from 'react-router-dom'
import { Info } from 'lucide-react'
import { CaseAnalysisPage } from './CaseAnalysisPage'
import { ExpressionRewritePage } from './ExpressionRewritePage'
import { CompliancePage } from './CompliancePage'
import { AudienceAdaptationPage } from './AudienceAdaptationPage'

export const WorkshopPage: React.FC = () => {
  const [searchParams, setSearchParams] = useSearchParams()
  const activeTab = searchParams.get('tab') || 'case-analysis'

  const tabs = [
    { id: 'case-analysis', label: '案例拆解' },
    { id: 'expression-rewrite', label: '表达改写' },
    { id: 'compliance', label: '合规检查' },
    { id: 'audience', label: '受众适配' },
  ]

  const renderContent = () => {
    switch (activeTab) {
      case 'case-analysis': return <CaseAnalysisPage />
      case 'expression-rewrite': return <ExpressionRewritePage />
      case 'compliance': return <CompliancePage />
      case 'audience': return <AudienceAdaptationPage />
      default: return <CaseAnalysisPage />
    }
  }

  return (
    <div className="space-y-5">
      <div>
        <h1 className="page-title">习作工坊</h1>
        <p className="text-sm text-gray-500 mt-1">整合四项基础功能，从学习到实践，全面提升国际传播能力</p>
      </div>

      <div className="ai-notice">
        <Info size={16} className="text-blue-500 flex-shrink-0 mt-0.5" />
        <span><strong>本内容由AI辅助生成，仅供学习参考，需学生自主修改完善。</strong>建议使用流程：案例拆解 → 表达改写 → 合规检查 → 受众适配</span>
      </div>

      <div className="card p-0 overflow-hidden">
        <div className="flex border-b border-gray-200">
          {tabs.map(tab => (
            <button key={tab.id} onClick={() => setSearchParams({ tab: tab.id })}
              className={`flex-1 flex items-center justify-center gap-1.5 px-4 py-3 text-sm font-medium transition-all duration-200 relative ${activeTab === tab.id ? 'text-primary-700 bg-blue-50/50' : 'text-gray-600 hover:text-gray-900 hover:bg-gray-50'}`}>
              <img src={`/icon-${tab.id === 'case-analysis' ? 'case' : tab.id === 'expression-rewrite' ? 'rewrite' : tab.id === 'compliance' ? 'compliance' : 'audience'}.png`}
                alt="" className="w-9 h-9 object-contain flex-shrink-0" />
              {tab.label}
              {activeTab === tab.id && <div className="absolute bottom-0 left-0 right-0 h-0.5 bg-blue-600 rounded-full" />}
            </button>
          ))}
        </div>
        <div className="p-5">{renderContent()}</div>
      </div>
    </div>
  )
}
