import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { defineConfig, loadEnv } from 'vite'

function resolveApiBase(env: Record<string, string>): string {
  return (
    process.env.VITE_API_BASE_URL ||
    env.VITE_API_BASE_URL ||
    process.env.API_BASE_URL ||
    env.API_BASE_URL ||
    process.env.REACT_APP_API_BASE_URL ||
    env.REACT_APP_API_BASE_URL ||
    'http://127.0.0.1:8000'
  )
}

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '')
  const apiBase = resolveApiBase(env).replace(/\/$/, '')
  const host = process.env.HOST || env.HOST || '127.0.0.1'
  const port = Number(process.env.PORT || env.PORT || 5173)

  return {
    plugins: [react(), tailwindcss()],
    define: {
      'import.meta.env.VITE_API_BASE_URL': JSON.stringify(apiBase),
    },
    server: {
      host,
      port,
    },
    preview: {
      host,
      port,
    },
  }
})
