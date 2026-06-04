import type { FastifyPluginAsync } from 'fastify'
import { z } from 'zod'
import { Prisma, UserRole } from '@prisma/client'
import { prisma } from '../lib/prisma.js'
import { requireAuth, requireRoles } from '../hooks/auth.js'

const aidRequestsRoutes: FastifyPluginAsync = async (app) => {
  app.post(
    '/aid-requests',
    { preHandler: [requireAuth, requireRoles(UserRole.PATIENT)] },
    async (request, reply) => {
      const body = z
        .object({
          title: z.string().min(3).max(200),
          description: z.string().min(10).max(8000),
          amountNeeded: z.coerce.number().positive().optional(),
        })
        .safeParse(request.body)
      if (!body.success) {
        return reply.status(400).send({ error: 'Invalid body', details: body.error.flatten() })
      }
      const row = await prisma.aidRequest.create({
        data: {
          patientUserId: request.user!.id,
          title: body.data.title,
          description: body.data.description,
          amountNeeded:
            body.data.amountNeeded !== undefined ? new Prisma.Decimal(body.data.amountNeeded) : null,
        },
      })
      return reply.status(201).send({ aidRequest: row })
    },
  )

  app.get('/aid-requests', { preHandler: requireAuth }, async (request, reply) => {
    const user = request.user!
    if (user.role === UserRole.ADMIN) {
      const rows = await prisma.aidRequest.findMany({
        orderBy: { createdAt: 'desc' },
        include: { patient: { select: { id: true, email: true, displayName: true } } },
      })
      return { aidRequests: rows }
    }
    if (user.role === UserRole.PATIENT) {
      const rows = await prisma.aidRequest.findMany({
        where: { patientUserId: user.id },
        orderBy: { createdAt: 'desc' },
      })
      return { aidRequests: rows }
    }
    return reply.status(403).send({ error: 'Forbidden' })
  })
}

export default aidRequestsRoutes
