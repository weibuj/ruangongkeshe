import { Link } from 'react-router-dom'
import { PenTool, BookOpen, Brain, TrendingUp, ArrowRight, ChevronRight } from 'lucide-react'

export const HomePage: React.FC = () => {
  const features = [
    { title: '习作工坊', desc: '案例拆解 · 表达改写 · 合规检查 · 受众适配', icon: PenTool, link: '/workshop',
      tags: ['4层分层拆解','多体裁改写','三色风险标注','受众自适应'] },
    { title: '案例研学', desc: '获奖范文对标 · 知识诊断 · 自测练习', icon: BookOpen, link: '/cases',
      tags: ['新闻奖作品库','范文对标','策略提取','知识诊断'] },
    { title: '脚手架写作', desc: '五步引导 · 从选题到定稿全流程', icon: Brain, link: '/scaffold',
      tags: ['选题研判','框架搭建','素材匹配','初稿润色'] },
    { title: '学情中心', desc: '能力雷达图 · 薄弱点诊断 · 个性化推荐', icon: TrendingUp, link: '/profile',
      tags: ['五维能力图','进度曲线','薄弱诊断','个性推荐'] },
  ]

  return (
    <div className="space-y-0 -mt-6 -mx-6 animate-fade-in">
      {/* 英雄区（hero 图）——满宽沉浸式主视觉 */}
      <section>
        <img src="/hero图.jpg" alt="砺声远航 - AI 驱动的国际传播学习平台" className="w-full h-[52vh] object-cover object-center" />
      </section>

      <div className="px-6 pt-10 space-y-10 pb-8">
        {/* 快速开始 */}
        <section className="animate-fade-in-up">
          <div className="mb-5"><h2 className="text-xl font-bold text-gray-900">快速开始</h2><p className="text-sm text-gray-500 mt-1">选择你需要的功能，立即开始学习</p></div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            {[
              ['我要改写文稿','进入习作工坊获得改写建议','/workshop'],
              ['我要学写文章','五步脚手架从0到1完成写作','/scaffold'],
              ['我要对标范文','学习获奖作品的结构和策略','/cases'],
              ['我要查看学情','了解学习进度和能力短板','/profile'],
            ].map(([label,desc,link]) => (
              <Link key={link as string} to={link as string} className="glass-card border-l-[3px] border-l-blue-500 p-5 group">
                <p className="font-semibold text-sm text-gray-900 group-hover:text-blue-700 transition-colors">{label}</p>
                <p className="text-xs text-gray-500 mt-1">{desc}</p>
                <ChevronRight size={14} className="text-gray-300 group-hover:text-blue-500 group-hover:translate-x-0.5 transition-all mt-2" />
              </Link>
            ))}
          </div>
        </section>

        {/* 核心功能 */}
        <section className="animate-fade-in-up">
          <div className="mb-5"><h2 className="text-xl font-bold text-gray-900">核心功能模块</h2><p className="text-sm text-gray-500 mt-1">覆盖国际传播学习的完整闭环</p></div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {features.map(f => {
              const Icon = f.icon
              return (
                <Link key={f.title} to={f.link} className="glass-card p-5 flex items-start gap-4 group">
                  <div className="w-11 h-11 rounded-xl bg-blue-50 flex items-center justify-center flex-shrink-0 transition-all duration-300 group-hover:scale-105">
                    <Icon size={22} className="text-blue-600" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <h3 className="font-semibold text-gray-900 text-sm mb-1">{f.title}</h3>
                    <p className="text-xs text-gray-500 mb-2.5">{f.desc}</p>
                    <div className="flex flex-wrap gap-1">{f.tags.map(t => <span key={t} className="tag">{t}</span>)}</div>
                  </div>
                  <ArrowRight size={16} className="text-gray-300 group-hover:text-blue-500 group-hover:translate-x-1 transition-all flex-shrink-0 mt-3" />
                </Link>
              )
            })}
          </div>
        </section>

        {/* 学习建议（琥珀色 50% 毛玻璃） */}
        <section className="bg-amber-100/50 backdrop-blur-md border border-white/50 rounded-xl p-5 animate-fade-in-up">
          <div className="flex items-start gap-4">
            <img src="/首页最下方-学习建议.PNG" alt="" className="h-8 w-auto" />
            <div className="flex-1">
              <h3 className="font-semibold text-gray-900 mb-2">学习建议</h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-sm text-gray-600">
                <p className="flex items-center gap-2"><span className="w-1.5 h-1.5 rounded-full bg-amber-400 flex-shrink-0" /><strong>循序渐进：</strong>先从案例拆解开始</p>
                <p className="flex items-center gap-2"><span className="w-1.5 h-1.5 rounded-full bg-amber-400 flex-shrink-0" /><strong>理论+实践：</strong>功能含理论分析和案例</p>
                <p className="flex items-center gap-2"><span className="w-1.5 h-1.5 rounded-full bg-amber-400 flex-shrink-0" /><strong>自主思考：</strong>系统引导提问不给答案</p>
                <p className="flex items-center gap-2"><span className="w-1.5 h-1.5 rounded-full bg-amber-400 flex-shrink-0" /><strong>定期使用：</strong>坚持使用表达会进步</p>
              </div>
            </div>
          </div>
        </section>

        {/* 底部免责声明（已去掉两张图片） */}
        <div className="text-center pt-2">
          <p className="text-xs text-gray-400">本平台的所有 AI 生成内容仅供学习参考，需学生自主修改完善</p>
        </div>
      </div>
    </div>
  )
}
