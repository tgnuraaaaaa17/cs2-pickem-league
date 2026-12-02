import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { loadEnv } from 'vite'
import { handleMatchRequest } from './api/_shared/matchesHandler'
import scoreHandler from './api/cron/score'
import predictionsHandler from './api/predictions'

function localApi(token: string | undefined) {
  return {
    name: 'pickem-local-api',
    configureServer(server: any) {
      server.middlewares.use('/api/matches', (req: any, res: any, next: () => void) => {
        if (req.method !== 'GET') return next()
        req.url = `/api/matches${req.url || ''}`
        return handleMatchRequest(req, {
          status(code: number) { res.statusCode = code; return this },
          json(data: unknown) { res.setHeader('Content-Type', 'application/json'); res.end(JSON.stringify(data)); return data },
        }, token)
      })
      server.middlewares.use('/api/cron/score', (req: any, res: any, next: () => void) => {
        if (req.method !== 'GET' && req.method !== 'POST') return next()
        return scoreHandler(req, {
          status(code: number) { res.statusCode = code; return this },
          json(data: unknown) { res.setHeader('Content-Type', 'application/json'); res.end(JSON.stringify(data)); return data },
        })
      })
      server.middlewares.use('/api/predictions', async (req: any, res: any, next: () => void) => {
        if (!['POST', 'PATCH', 'DELETE'].includes(req.method)) return next()
        try {
          let raw = ''
          for await (const chunk of req) {
            raw += Buffer.isBuffer(chunk) ? chunk.toString('utf8') : String(chunk)
            if (raw.length > 16_384) return res.status(413).end()
          }
          req.body = raw ? JSON.parse(raw) : {}
        } catch {
          res.statusCode = 400
          res.setHeader('Content-Type', 'application/json')
          return res.end(JSON.stringify({ error: 'Invalid JSON request body.' }))
        }
        return predictionsHandler(req, {
          status(code: number) { res.statusCode = code; return this },
          json(data: unknown) { res.setHeader('Content-Type', 'application/json'); res.end(JSON.stringify(data)); return data },
        })
      })
    },
  }
}

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '')
  for (const key of ['PANDASCORE_TOKEN', 'FIREBASE_SERVICE_ACCOUNT_JSON', 'CRON_SECRET']) {
    if (env[key]) process.env[key] = env[key]
  }
  return {
    plugins: [react(), tailwindcss(), localApi(env.PANDASCORE_TOKEN)],
    build: {
      rollupOptions: {
        output: {
          manualChunks(id) {
            if (!id.includes('/node_modules/')) return
            if (id.includes('/firebase/') || id.includes('/@firebase/')) return 'firebase-vendor'
            if (id.includes('/react-router') || id.includes('/@remix-run/')) return 'router-vendor'
            if (id.includes('/react/') || id.includes('/react-dom/') || id.includes('/scheduler/')) return 'react-vendor'
          },
        },
      },
    },
  }
})
