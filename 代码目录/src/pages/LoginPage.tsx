import { useState } from 'react'
import { Eye, EyeOff, LogIn } from 'lucide-react'
import { login, DEMO_ACCOUNT, DEMO_PASSWORD } from '../auth'

interface LoginPageProps {
  onLogin: () => void
}

export const LoginPage: React.FC<LoginPageProps> = ({ onLogin }) => {
  const [account, setAccount] = useState('')
  const [password, setPassword] = useState('')
  const [showPwd, setShowPwd] = useState(false)
  const [error, setError] = useState('')

  const handleSubmit = () => {
    const result = login(account, password)
    if (result.ok) {
      onLogin()
    } else {
      setError(result.error || '登录失败')
    }
  }

  return (
    <div
      className="min-h-screen flex items-center justify-center p-4 relative overflow-hidden"
      style={{ background: 'linear-gradient(135deg, #c2d5f5 0%, #dbe6fa 45%, #eef4ff 100%)' }}
    >
      {/* 装饰光斑 */}
      <div className="absolute -top-24 -right-24 w-96 h-96 rounded-full bg-white/50 blur-2xl" />
      <div className="absolute -bottom-32 -left-20 w-[28rem] h-[28rem] rounded-full bg-blue-200/30 blur-3xl" />

      <div className="relative w-full max-w-md animate-fade-in-up">
        <div className="bg-white/90 backdrop-blur rounded-2xl shadow-2xl border border-white/60 p-8">
          {/* Logo + 标题 */}
          <div className="flex flex-col items-center mb-7">
            <div className="w-16 h-16 rounded-2xl overflow-hidden shadow-lg shadow-blue-200 mb-3">
              <img src="/icon.png" alt="砺声远航" className="w-full h-full object-cover" />
            </div>
            <h1 className="text-xl font-bold text-gray-900 tracking-tight">砺声远航</h1>
            <p className="text-xs text-gray-500 mt-1">国际传播 AI 助学平台</p>
          </div>

          {/* 表单 */}
          <div className="space-y-4">
            <div>
              <label className="block text-xs font-medium text-gray-600 mb-1.5">账号</label>
              <input
                type="text"
                value={account}
                onChange={(e) => { setAccount(e.target.value); setError('') }}
                onKeyDown={(e) => e.key === 'Enter' && handleSubmit()}
                placeholder="请输入账号"
                className="input"
                autoFocus
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-gray-600 mb-1.5">密码</label>
              <div className="relative">
                <input
                  type={showPwd ? 'text' : 'password'}
                  value={password}
                  onChange={(e) => { setPassword(e.target.value); setError('') }}
                  onKeyDown={(e) => e.key === 'Enter' && handleSubmit()}
                  placeholder="请输入密码"
                  className="input pr-10"
                />
                <button
                  type="button"
                  onClick={() => setShowPwd(!showPwd)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600"
                  aria-label={showPwd ? '隐藏密码' : '显示密码'}
                >
                  {showPwd ? <EyeOff size={16} /> : <Eye size={16} />}
                </button>
              </div>
            </div>

            {error && (
              <p className="text-xs text-red-600 bg-red-50 border border-red-100 rounded-lg px-3 py-2">{error}</p>
            )}

            <button onClick={handleSubmit} className="btn-primary btn-lg w-full">
              <LogIn size={16} />
              登 录
            </button>
          </div>
        </div>

        <p className="text-center text-xs text-gray-500 mt-4">
          演示账号：<span className="font-medium text-gray-700">{DEMO_ACCOUNT}</span>　密码：<span className="font-medium text-gray-700">{DEMO_PASSWORD}</span>
        </p>
      </div>
    </div>
  )
}
