import type { FastifyPluginAsync } from 'fastify'
import { prisma } from '../lib/prisma.js'

const publicRoutes: FastifyPluginAsync = async (app) => {
  app.get('/public/stats', async () => {
    const metrics = await prisma.platformMetric.findMany()
    const map = Object.fromEntries(metrics.map((m) => [m.key, m.value]))
    return {
      livesSaved: map.lives_saved ?? 0,
      transplants: map.transplants ?? 0,
      donors: map.donors ?? 0,
    }
  })
}

export default publicRoutes
