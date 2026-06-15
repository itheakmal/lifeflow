import { Prisma } from '@prisma/client'
import { prisma } from './prisma.js'

export async function writeAudit(
  actorUserId: string,
  action: string,
  entity: string,
  entityId?: string,
  meta?: unknown,
) {
  await prisma.auditEvent.create({
    data: {
      actorUserId,
      action,
      entity,
      entityId: entityId ?? null,
      meta: meta === undefined ? undefined : (meta as Prisma.InputJsonValue),
    },
  })
}
