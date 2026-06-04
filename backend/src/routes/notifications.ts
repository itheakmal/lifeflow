import type { FastifyPluginAsync } from 'fastify'
import { prisma } from '../lib/prisma.js'
import { requireAuth } from '../hooks/auth.js'

const notificationsRoutes: FastifyPluginAsync = async (app) => {
  app.get('/notifications', { preHandler: requireAuth }, async (request) => {
    const rows = await prisma.notification.findMany({
      where: { userId: request.user!.id },
      orderBy: { createdAt: 'desc' },
      take: 100,
    })
    return { notifications: rows }
  })

  app.delete('/notifications/:id', { preHandler: requireAuth }, async (request, reply) => {
    const id = (request.params as { id: string }).id
    const result = await prisma.notification.deleteMany({
      where: { id, userId: request.user!.id },
    })
    if (result.count === 0) {
      return reply.status(404).send({ error: 'Notification not found' })
    }
    return reply.status(204).send()
  })
}

export default notificationsRoutes
