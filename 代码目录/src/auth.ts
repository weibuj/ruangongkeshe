// 登录 / 用户信息统一在这里维护。
// 现在用固定的演示账号；以后接 SQL 后，把 login() 改成调用后端登录接口即可，
// 其余（记住登录、退出、读取当前用户）都不用动。

export interface UserInfo {
  name: string
  subtitle: string
}

export const DEMO_ACCOUNT = 'admin'
export const DEMO_PASSWORD = '123456'

// 演示账号 → 用户信息。接 SQL 后这里改成后端返回的真实用户。
export const DEMO_USERS: Record<string, UserInfo> = {
  [DEMO_ACCOUNT]: { name: '管理员', subtitle: '演示账号' },
}

const USER_KEY = 'lsqh_user'
const LOGIN_KEY = 'lsqh_logged_in'

/** 校验账号密码，成功后写入本地登录态。返回 ok 或错误信息。 */
export function login(account: string, password: string): { ok: boolean; error?: string } {
  const user = DEMO_USERS[account.trim()]
  if (user && password === DEMO_PASSWORD) {
    localStorage.setItem(LOGIN_KEY, 'true')
    localStorage.setItem(USER_KEY, JSON.stringify(user))
    return { ok: true }
  }
  return { ok: false, error: `账号或密码错误（演示账号 ${DEMO_ACCOUNT} / ${DEMO_PASSWORD}）` }
}

export function isLoggedIn(): boolean {
  return localStorage.getItem(LOGIN_KEY) === 'true'
}

/** 读取当前登录用户信息，供界面显示姓名/身份。 */
export function getCurrentUser(): UserInfo {
  try {
    const raw = localStorage.getItem(USER_KEY)
    if (raw) return JSON.parse(raw) as UserInfo
  } catch {
    /* 忽略解析错误 */
  }
  return { name: '未登录', subtitle: '' }
}

export function logout() {
  localStorage.removeItem(LOGIN_KEY)
  localStorage.removeItem(USER_KEY)
}
