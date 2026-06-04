import type { SafeUser } from './lib/user.js'

declare module 'fastify' {
  interface FastifyRequest {
    user?: SafeUser
  }
}

export {}
