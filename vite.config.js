import { defineConfig, loadEnv } from 'vite'
import react from '@vitejs/plugin-react'
import basicSsl from '@vitejs/plugin-basic-ssl'
import { readFileSync } from 'node:fs'
import { Agent } from 'node:https'

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), 'ADMIN_BACKEND_')
  const target = env.ADMIN_BACKEND_ORIGIN || 'http://localhost:3001'
  const url = new URL(target)
  if (!['http:', 'https:'].includes(url.protocol) || url.pathname !== '/' ||
      url.search || url.hash || url.username || url.password) {
    throw new Error('ADMIN_BACKEND_ORIGIN должен содержать только протокол, хост и порт без /api')
  }
  const remote = env.ADMIN_BACKEND_TLS === 'true'
  if (remote && url.protocol !== 'https:') throw new Error('Для TPU требуется https://')
  const proxy = { target: url.origin, changeOrigin: true }
  if (remote) {
    proxy.agent = new Agent({
      ca: readFileSync(new URL('./tpu-api.crt', import.meta.url)),
      servername: 'tpu-api.internal',
    })
  }
  return {
    plugins: [react(), basicSsl()],
    base: '/siblions/',
    server: {
      https: true,
      port: 5173,
      host: 'localhost',
      proxy: {
        '/api': remote ? {
          ...proxy,
          rewrite: path => path.replace(/^\/api\b/, '/admin-api'),
          // Браузер обращается к /api/, включая вход, обновление и выход.
          cookiePathRewrite: { '/admin-api/': '/api/' },
        } : proxy,
        '/uploads': { ...proxy },
      },
    },
  }
})
