import type { FastifyPluginAsync } from 'fastify'
import { z } from 'zod'
import { prisma } from '../lib/prisma.js'

const doctorsRoutes: FastifyPluginAsync = async (app) => {
  app.get('/doctors', async (request, reply) => {
    const q = z
      .object({
        specialty: z.string().optional(),
      })
      .safeParse(request.query)

    if (!q.success) {
      return reply.status(400).send({ error: 'Invalid query' })
    }

    const where =
      q.data.specialty && q.data.specialty !== 'All'
        ? { specialty: { contains: q.data.specialty } }
        : {}

    const doctors = await prisma.doctor.findMany({
      where,
      include: {
        user: {
          select: { id: true, email: true, displayName: true, verified: true },
        },
      },
      orderBy: { id: 'asc' },
    })

    return {
      doctors: doctors.map((d) => ({
        id: d.id,
        name: d.user.displayName ?? d.user.email.split('@')[0],
        spec: d.specialty,
        exp: `${d.yearsExperience} Years`,
        status: d.presence,
        userId: d.userId,
      })),
    }
  })
}

export default doctorsRoutes
