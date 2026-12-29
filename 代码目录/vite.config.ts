import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

export default defineConfig({
  plugins: [react()],
  server: {
    port: 5173,
    open: true,
    proxy: {
      // 开发环境：把 /api 转发到本机 server.mjs（默认 3000 端口），
      // 由 server.mjs 完成鉴权注入 + func→flow_id 映射，前端不带任何密钥。
      '/api': {
        target: 'http://localhost:3000',
        changeOrigin: true,
      },
    },
  },
})
