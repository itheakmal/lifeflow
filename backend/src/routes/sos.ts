import type { FastifyPluginAsync } from 'fastify'
import { z } from 'zod'
import { Prisma } from '@prisma/client'
import { prisma } from '../lib/prisma.js'
import { optionalAuth } from '../hooks/auth.js'

const sosBody = z.object({
  lat: z.coerce.number(),
  lng: z.coerce.number(),
})

const sosRoutes: FastifyPluginAsync = async (app) => {
  app.post('/sos/alerts', { preHandler: optionalAuth }, async (request, reply) => {
    const parsed = sosBody.safeParse(request.body)
    if (!parsed.success) {
      return reply.status(400).send({ error: 'Invalid body', details: parsed.error.flatten() })
    }
    const { lat, lng } = parsed.data

    const alert = await prisma.sosAlert.create({
      data: {
        userId: request.user?.id ?? null,
        lat: new Prisma.Decimal(lat),
        lng: new Prisma.Decimal(lng),
      },
    })

    const recipients = await prisma.user.findMany({
      where: { role: { in: ['HOSPITAL_LAB', 'ADMIN'] } },
      select: { id: true },
    })

    await prisma.notification.createMany({
      data: recipients.map((u) => ({
        userId: u.id,
        title: 'SOS emergency alert',
        body: `New SOS alert ${alert.id} at coordinates ${lat}, ${lng}.`,
        meta: { sosAlertId: alert.id, lat, lng },
      })),
    })

    return reply.status(201).send({ alertId: alert.id, status: alert.status })
  })
}

export default sosRoutes
