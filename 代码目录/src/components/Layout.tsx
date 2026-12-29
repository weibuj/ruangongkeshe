import { ReactNode, useState } from 'react'
import { Link, useLocation } from 'react-router-dom'
import { getCurrentUser } from '../auth'
import {
  LayoutDashboard, BookOpen, Brain, MessageCircle,
  TrendingUp, PenTool, ChevronLeft,
  LogOut, Bell,
} from 'lucide-react'

interface LayoutProps { children: ReactNode; onLogout?: () => void }

export const Layout: React.FC<LayoutProps> = ({ children, onLogout }) => {
  const [collapsed, setCollapsed] = useState(false)
  const location = useLocation()
  const user = getCurrentUser()

  const isActive = (path: string) => {
    if (path === '/') return location.pathname === '/'
    if (path === '/workshop') return location.pathname === '/workshop'
    return location.pathname.startsWith(path)
  }

  const navItems = [
    { label: '首页', path: '/', icon: LayoutDashboard },
    { label: '习作工坊', path: '/workshop', icon: PenTool },
    { label: '案例研学', path: '/cases', icon: BookOpen },
    { label: '脚手架写作', path: '/scaffold', icon: Brain },
    { label: '智能答疑', path: '/qa', icon: MessageCircle },
    { label: '学情中心', path: '/profile', icon: TrendingUp },
  ]

  return (
    <div className="flex h-screen overflow-hidden bg-[#e2e6ee]">
      <div className="bg-texture-overlay" />
      {/* 侧边栏 */}
      <aside className={`${collapsed ? 'w-[72px]' : 'w-[240px]'} bg-white border-r border-gray-100 flex flex-col flex-shrink-0 z-20 shadow-[2px_0_12px_rgba(0,0,0,0.04)] transition-all duration-300`}>
        {/* Logo */}
        <div className="h-14 flex items-center px-4 border-b border-gray-100">
          <Link to="/" className="flex items-center gap-2.5 w-full">
            <div className="w-8 h-8 rounded-lg overflow-hidden flex-shrink-0 shadow-sm">
              <img src="/icon.png" alt="砺声远航" className="w-full h-full object-cover" />
            </div>
            <div className={`flex-1 min-w-0 leading-tight overflow-hidden transition-all duration-300 ${collapsed ? 'w-0 opacity-0' : 'w-auto opacity-100'}`}>
              <div className="font-bold text-gray-900 text-[15px] whitespace-nowrap tracking-tight">砺声远航</div>
              <div className="text-[9px] text-gray-400 tracking-wide whitespace-nowrap">voice beyond borders</div>
            </div>
          </Link>
        </div>

        {/* 导航 */}
        <nav className="flex-1 py-4 px-3 space-y-0.5 overflow-y-auto">
          {!collapsed && <p className="px-3 pt-1 pb-2 text-[10px] font-semibold text-gray-400 uppercase tracking-wider">主导航</p>}
          {navItems.map((item) => {
            const Icon = item.icon
            const active = isActive(item.path)
            return (
              <Link key={item.path} to={item.path}
                className={`relative flex items-center rounded-xl transition-all duration-200 group
                  ${collapsed ? 'justify-center px-0 py-2.5' : 'px-3 py-2.5 gap-3'}
                  ${active ? 'bg-blue-50 text-blue-700' : 'text-gray-500 hover:bg-gray-50 hover:text-gray-800'}`}
                title={collapsed ? item.label : undefined}>
                {active && <div className="absolute left-0 top-1/2 -translate-y-1/2 w-[3px] h-5 bg-blue-600 rounded-r-full" />}
                <div className={`flex items-center justify-center flex-shrink-0 transition-all duration-200
                  ${collapsed ? 'w-9 h-9 rounded-xl' : 'w-8 h-8 rounded-lg'}
                  ${active ? 'bg-blue-100/70 text-blue-600' : 'text-blue-500/80 group-hover:text-blue-600 group-hover:bg-blue-50'}`}>
                  <Icon size={collapsed ? 20 : 18} />
                </div>
                <span className={`text-[13px] font-medium whitespace-nowrap overflow-hidden transition-all duration-300 ${collapsed ? 'w-0 opacity-0' : 'w-auto opacity-100'}`}>{item.label}</span>
                {active && !collapsed && <div className="ml-auto w-1.5 h-1.5 rounded-full bg-blue-600 flex-shrink-0" />}
              </Link>
            )
          })}
        </nav>

        {/* 底部 */}
        <div className="border-t border-gray-100 p-3 space-y-2">
          {!collapsed && (
            <div className="flex items-center gap-2.5 px-1 py-1.5">
              <div className="w-8 h-8 rounded-full overflow-hidden ring-2 ring-gray-100 flex-shrink-0">
                <img src="/avatar.png" alt={user.name} className="w-full h-full object-cover" />
              </div>
              <div className="flex-1 min-w-0 leading-tight">
                <p className="text-[12px] font-medium text-gray-900 truncate">{user.name}</p>
                <p className="text-[10px] text-gray-400">{user.subtitle}</p>
              </div>
              <button onClick={onLogout} className="p-1.5 text-gray-400 hover:text-red-500 hover:bg-red-50 rounded-lg transition-colors" title="退出登录"
                onMouseEnter={e => (e.currentTarget as HTMLElement).style.color = 'var(--danger)'}
                onMouseLeave={e => (e.currentTarget as HTMLElement).style.color = ''}>
                <LogOut size={14} />
              </button>
            </div>
          )}
          <button onClick={() => setCollapsed(!collapsed)}
            className="w-full flex items-center justify-center gap-2 py-2 text-gray-400 hover:text-gray-600 hover:bg-gray-50 rounded-lg transition-all group">
            <ChevronLeft size={16} className={`transition-transform duration-300 group-hover:text-gray-500 ${collapsed ? 'rotate-180' : ''}`} />
            <span className={`text-xs overflow-hidden transition-all duration-300 ${collapsed ? 'w-0 opacity-0' : 'w-auto opacity-100'}`}>收起菜单</span>
          </button>
        </div>
      </aside>

      {/* 主区域 */}
      <div className="flex-1 flex flex-col min-w-0 overflow-hidden relative z-10">
        <header className="h-14 bg-white border-b border-gray-100 flex items-center justify-end px-5 flex-shrink-0 z-10">
          <div className="flex items-center gap-1">
            <button className="relative p-2 text-gray-400 hover:text-gray-600 hover:bg-gray-50 rounded-lg transition-colors">
              <Bell size={17} />
              <span className="absolute top-1.5 right-1.5 w-2 h-2 bg-red-500 rounded-full border-2 border-white animate-pulse" />
            </button>
            <div className="flex items-center gap-2.5 pl-2 ml-1 border-l border-gray-200">
              <div className="hidden sm:block text-right leading-tight">
                <p className="text-[13px] font-medium text-gray-900">{user.name}</p>
                <p className="text-[11px] text-gray-400">{user.subtitle}</p>
              </div>
              <div className="w-8 h-8 rounded-full overflow-hidden ring-2 ring-gray-100 hover:ring-blue-200 transition-all flex-shrink-0">
                <img src="/avatar.png" alt={user.name} className="w-full h-full object-cover" />
              </div>
            </div>
          </div>
        </header>
        <main className="flex-1 overflow-auto">
          <div className="p-6">{children}</div>
        </main>
      </div>
    </div>
  )
}
