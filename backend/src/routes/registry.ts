import type { FastifyPluginAsync } from 'fastify'
import { UserRole } from '@prisma/client'
import { prisma } from '../lib/prisma.js'
import { requireAuth, requireRoles } from '../hooks/auth.js'

const registryRoutes: FastifyPluginAsync = async (app) => {
  app.get(
    '/registry/blood-donors',
    { preHandler: [requireAuth, requireRoles(UserRole.HOSPITAL_LAB, UserRole.ADMIN)] },
    async () => {
      const rows = await prisma.donationOffer.findMany({
        where: { category: 'BLOOD', status: { not: 'CANCELLED' } },
        orderBy: { createdAt: 'desc' },
        take: 500,
        select: {
          id: true,
          selection: true,
          contactPhone: true,
          address: true,
          details: true,
          createdAt: true,
          user: { select: { id: true, email: true, displayName: true, verified: true } },
        },
      })
      return { donors: rows }
    },
  )
}

export default registryRoutes
