import type { FastifyReply, FastifyRequest } from 'fastify'
import { prisma } from '../lib/prisma.js'
import { verifyAccessToken } from '../lib/jwt.js'

export async function requireAuth(request: FastifyRequest, reply: FastifyReply) {
  const header = request.headers.authorization
  if (!header?.startsWith('Bearer ')) {
    return reply.status(401).send({ error: 'Missing Authorization bearer token' })
  }
  const token = header.slice('Bearer '.length).trim()
  try {
    const payload = verifyAccessToken(token)
    const user = await prisma.user.findUnique({ where: { id: payload.sub } })
    if (!user) {
      return reply.status(401).send({ error: 'User not found' })
    }
    const { passwordHash: _, ...safe } = user
    request.user = safe
  } catch {
    return reply.status(401).send({ error: 'Invalid or expired token' })
  }
}

export async function optionalAuth(request: FastifyRequest, _reply: FastifyReply) {
  const header = request.headers.authorization
  if (!header?.startsWith('Bearer ')) return
  const token = header.slice('Bearer '.length).trim()
  try {
    const payload = verifyAccessToken(token)
    const user = await prisma.user.findUnique({ where: { id: payload.sub } })
    if (user) {
      const { passwordHash: _, ...safe } = user
      request.user = safe
    }
  } catch {
    /* ignore */
  }
}

export function requireRoles(...roles: string[]) {
  return async function roleGuard(request: FastifyRequest, reply: FastifyReply) {
    if (!request.user) {
      return reply.status(401).send({ error: 'Unauthorized' })
    }
    if (!roles.includes(request.user.role)) {
      return reply.status(403).send({ error: 'Forbidden' })
    }
  }
}
