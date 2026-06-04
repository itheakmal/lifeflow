import type { FastifyPluginAsync } from 'fastify'
import { z } from 'zod'
import { UserRole } from '@prisma/client'
import { prisma } from '../lib/prisma.js'
import { hashPassword, verifyPassword } from '../lib/password.js'
import { signAccessToken } from '../lib/jwt.js'
import { toSafeUser } from '../lib/user.js'
import { requireAuth } from '../hooks/auth.js'

const registerBody = z.object({
  email: z.string().email(),
  password: z.string().min(8),
  displayName: z.string().min(1).max(120).optional(),
  role: z.nativeEnum(UserRole).default(UserRole.DONOR),
})

const loginBody = z.object({
  email: z.string().email(),
  password: z.string().min(1),
})

const authRoutes: FastifyPluginAsync = async (app) => {
  app.post('/auth/register', async (request, reply) => {
    const parsed = registerBody.safeParse(request.body)
    if (!parsed.success) {
      return reply.status(400).send({ error: 'Invalid body', details: parsed.error.flatten() })
    }
    const { email, password, displayName, role } = parsed.data

    if (role === UserRole.ADMIN || role === UserRole.HOSPITAL_LAB) {
      return reply.status(403).send({ error: 'This role cannot self-register' })
    }

    const existing = await prisma.user.findUnique({ where: { email: email.toLowerCase() } })
    if (existing) {
      return reply.status(409).send({ error: 'Email already registered' })
    }

    const passwordHash = await hashPassword(password)
    const user = await prisma.user.create({
      data: {
        email: email.toLowerCase(),
        passwordHash,
        displayName: displayName ?? null,
        role,
      },
    })

    if (role === UserRole.DOCTOR) {
      await prisma.doctor.create({
        data: {
          userId: user.id,
          specialty: 'General',
          yearsExperience: 0,
          presence: 'OFFLINE',
        },
      })
    }

    const token = signAccessToken(user.id, user.email, user.role)
    return reply.status(201).send({ token, user: toSafeUser(user) })
  })

  app.post('/auth/login', async (request, reply) => {
    const parsed = loginBody.safeParse(request.body)
    if (!parsed.success) {
      return reply.status(400).send({ error: 'Invalid body', details: parsed.error.flatten() })
    }
    const { email, password } = parsed.data
    const user = await prisma.user.findUnique({ where: { email: email.toLowerCase() } })
    if (!user || !(await verifyPassword(password, user.passwordHash))) {
      return reply.status(401).send({ error: 'Invalid email or password' })
    }
    const token = signAccessToken(user.id, user.email, user.role)
    return { token, user: toSafeUser(user) }
  })

  app.get('/auth/me', { preHandler: requireAuth }, async (request) => {
    return { user: request.user }
  })
}

export default authRoutes
