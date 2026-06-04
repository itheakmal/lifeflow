import jwt from 'jsonwebtoken'
import type { UserRole } from '@prisma/client'
import { env } from './env.js'

const ISSUER = 'lifeflo-api'

export type JwtPayload = {
  sub: string
  role: UserRole
  email: string
}

export function signAccessToken(sub: string, email: string, role: UserRole): string {
  return jwt.sign({ sub, email, role }, env.JWT_SECRET, {
    expiresIn: '7d',
    issuer: ISSUER,
  })
}

export function verifyAccessToken(token: string): JwtPayload {
  const decoded = jwt.verify(token, env.JWT_SECRET, { issuer: ISSUER })
  if (typeof decoded === 'string' || !('sub' in decoded)) {
    throw new Error('Invalid token payload')
  }
  return decoded as JwtPayload
}
