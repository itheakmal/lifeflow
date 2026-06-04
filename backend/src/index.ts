import Fastify from 'fastify'
import cors from '@fastify/cors'
import multipart from '@fastify/multipart'
import rateLimit from '@fastify/rate-limit'
import { mkdirSync } from 'node:fs'
import { env } from './lib/env.js'
import healthRoutes from './routes/health.js'
import authRoutes from './routes/auth.js'
import publicRoutes from './routes/public.js'
import donationRoutes from './routes/donations.js'
import fundingRoutes from './routes/funding.js'
import doctorsRoutes from './routes/doctors.js'
import consultationsRoutes from './routes/consultations.js'
import sosRoutes from './routes/sos.js'
import aidRequestsRoutes from './routes/aidRequests.js'
import organizationsRoutes from './routes/organizations.js'
import registryRoutes from './routes/registry.js'
import adminRoutes from './routes/admin.js'
import notificationsRoutes from './routes/notifications.js'

mkdirSync(env.UPLOAD_DIR, { recursive: true })

const app = Fastify({ logger: true })

await app.register(cors, {
  origin: env.CORS_ORIGIN.split(',').map((s) => s.trim()),
  credentials: true,
})

await app.register(multipart, {
  limits: { fileSize: 5 * 1024 * 1024 },
})

await app.register(healthRoutes, { prefix: '/api' })
await app.register(publicRoutes, { prefix: '/api' })
await app.register(doctorsRoutes, { prefix: '/api' })
await app.register(donationRoutes, { prefix: '/api' })
await app.register(fundingRoutes, { prefix: '/api' })
await app.register(consultationsRoutes, { prefix: '/api' })
await app.register(aidRequestsRoutes, { prefix: '/api' })
await app.register(organizationsRoutes, { prefix: '/api' })
await app.register(registryRoutes, { prefix: '/api' })
await app.register(adminRoutes, { prefix: '/api' })
await app.register(notificationsRoutes, { prefix: '/api' })

await app.register(async function authRateLimit(scope) {
  await scope.register(rateLimit, { max: 60, timeWindow: '1 minute' })
  await scope.register(authRoutes)
}, { prefix: '/api' })

await app.register(async function sosRateLimit(scope) {
  await scope.register(rateLimit, { max: 15, timeWindow: '1 minute' })
  await scope.register(sosRoutes)
}, { prefix: '/api' })

app.setErrorHandler((error, request, reply) => {
  request.log.error(error)
  const err = error as NodeJS.ErrnoException & { statusCode?: number }
  const statusCode = typeof err.statusCode === 'number' ? err.statusCode : 500
  reply.status(statusCode).send({
    error: err instanceof Error ? err.message : 'Internal Server Error',
  })
})

const address = await app.listen({ port: env.PORT, host: '0.0.0.0' })
app.log.info(`Listening at ${address}`)
