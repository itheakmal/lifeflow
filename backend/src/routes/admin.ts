import type { FastifyPluginAsync } from 'fastify'
import { z } from 'zod'
import { prisma } from '../lib/prisma.js'
import { requireAuth, requireRoles } from '../hooks/auth.js'
import { UserRole } from '@prisma/client'
import { toSafeUser } from '../lib/user.js'

const adminRoutes: FastifyPluginAsync = async (app) => {
  app.get('/admin/users', { preHandler: [requireAuth, requireRoles(UserRole.ADMIN)] }, async () => {
    const users = await prisma.user.findMany({
      orderBy: { createdAt: 'desc' },
      take: 200,
    })
    return { users: users.map(toSafeUser) }
  })

  app.patch(
    '/admin/users/:id/verify',
    { preHandler: [requireAuth, requireRoles(UserRole.ADMIN)] },
    async (request, reply) => {
      const id = (request.params as { id: string }).id
      const body = z.object({ verified: z.boolean() }).safeParse(request.body)
      if (!body.success) {
        return reply.status(400).send({ error: 'Invalid body', details: body.error.flatten() })
      }
      const user = await prisma.user.update({
        where: { id },
        data: { verified: body.data.verified },
      })
      await prisma.auditEvent.create({
        data: {
          actorUserId: request.user!.id,
          action: 'user.verify',
          entity: 'User',
          entityId: id,
          meta: { verified: body.data.verified },
        },
      })
      return { user: toSafeUser(user) }
    },
  )

  app.get('/admin/notifications', { preHandler: [requireAuth, requireRoles(UserRole.ADMIN)] }, async (request) => {
    const rows = await prisma.notification.findMany({
      where: { userId: request.user!.id },
      orderBy: { createdAt: 'desc' },
      take: 100,
    })
    return { notifications: rows }
  })
}

export default adminRoutes
