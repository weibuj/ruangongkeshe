import { useState } from 'react'
import { BrowserRouter, Routes, Route } from 'react-router-dom'
import { Layout } from './components/Layout'
import { HomePage } from './pages/HomePage'
import { WorkshopPage } from './pages/WorkshopPage'
import { CasesPage } from './pages/CasesPage'
import { QaPage } from './pages/QaPage'
import { ScaffoldWritingPage } from './pages/ScaffoldWritingPage'
import { ProfilePage } from './pages/ProfilePage'
import { LoginPage } from './pages/LoginPage'
import { isLoggedIn, logout } from './auth'
import './index.css'

function App() {
  const [loggedIn, setLoggedIn] = useState(() => isLoggedIn())

  const handleLogin = () => setLoggedIn(true)
  const handleLogout = () => {
    logout()
    setLoggedIn(false)
  }

  // 未登录：先显示登录页
  if (!loggedIn) {
    return <LoginPage onLogin={handleLogin} />
  }

  // 已登录：进入主应用
  return (
    <BrowserRouter>
      <Layout onLogout={handleLogout}>
        <Routes>
          <Route path="/" element={<HomePage />} />
          <Route path="/workshop" element={<WorkshopPage />} />
          <Route path="/cases" element={<CasesPage />} />
          <Route path="/qa" element={<QaPage />} />
          <Route path="/scaffold" element={<ScaffoldWritingPage />} />
          <Route path="/profile" element={<ProfilePage />} />
        </Routes>
      </Layout>
    </BrowserRouter>
  )
}

export default App
