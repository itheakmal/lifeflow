import type { FastifyPluginAsync } from 'fastify'
import { z } from 'zod'
import { Prisma, UserRole } from '@prisma/client'
import { prisma } from '../lib/prisma.js'
import { requireAuth, requireRoles } from '../hooks/auth.js'

const organizationsRoutes: FastifyPluginAsync = async (app) => {
  app.get('/organizations', async () => {
    const orgs = await prisma.organization.findMany({
      orderBy: { name: 'asc' },
      select: {
        id: true,
        name: true,
        type: true,
        address: true,
        lat: true,
        lng: true,
      },
    })
    return { organizations: orgs }
  })

  app.post(
    '/organizations',
    { preHandler: [requireAuth, requireRoles(UserRole.ADMIN)] },
    async (request, reply) => {
      const body = z
        .object({
          name: z.string().min(2).max(200),
          type: z.enum(['HOSPITAL', 'LAB']),
          address: z.string().optional(),
          lat: z.number().optional(),
          lng: z.number().optional(),
        })
        .safeParse(request.body)
      if (!body.success) {
        return reply.status(400).send({ error: 'Invalid body', details: body.error.flatten() })
      }
      const org = await prisma.organization.create({
        data: {
          name: body.data.name,
          type: body.data.type,
          address: body.data.address ?? null,
          lat:
            body.data.lat !== undefined && body.data.lng !== undefined
              ? new Prisma.Decimal(body.data.lat)
              : null,
          lng:
            body.data.lat !== undefined && body.data.lng !== undefined
              ? new Prisma.Decimal(body.data.lng)
              : null,
        },
      })
      return reply.status(201).send({ organization: org })
    },
  )

  app.post(
    '/organizations/:id/members',
    { preHandler: [requireAuth, requireRoles(UserRole.ADMIN)] },
    async (request, reply) => {
      const orgId = (request.params as { id: string }).id
      const body = z
        .object({
          email: z.string().email(),
          roleInOrg: z.string().max(80).default('staff'),
        })
        .safeParse(request.body)
      if (!body.success) {
        return reply.status(400).send({ error: 'Invalid body', details: body.error.flatten() })
      }
      const org = await prisma.organization.findUnique({ where: { id: orgId } })
      if (!org) return reply.status(404).send({ error: 'Organization not found' })
      const user = await prisma.user.findUnique({ where: { email: body.data.email.toLowerCase() } })
      if (!user) return reply.status(404).send({ error: 'User not found' })
      await prisma.user.update({
        where: { id: user.id },
        data: { role: UserRole.HOSPITAL_LAB },
      })
      const member = await prisma.organizationMember.upsert({
        where: {
          organizationId_userId: { organizationId: orgId, userId: user.id },
        },
        create: {
          organizationId: orgId,
          userId: user.id,
          roleInOrg: body.data.roleInOrg,
        },
        update: { roleInOrg: body.data.roleInOrg },
      })
      return reply.status(201).send({ member })
    },
  )
}

export default organizationsRoutes
