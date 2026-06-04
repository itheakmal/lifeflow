import type { FastifyPluginAsync } from 'fastify'
import { z } from 'zod'
import { DonationCategory } from '@prisma/client'
import { randomUUID } from 'node:crypto'
import { createWriteStream } from 'node:fs'
import { mkdir, stat } from 'node:fs/promises'
import path from 'node:path'
import { pipeline } from 'node:stream/promises'
import { prisma } from '../lib/prisma.js'
import { env } from '../lib/env.js'
import { requireAuth } from '../hooks/auth.js'

const categorySchema = z.enum(['EQUIPMENT', 'MEDICINE', 'BLOOD', 'ORGAN', 'TISSUE'])

const createDonationJson = z.object({
  category: categorySchema,
  selection: z.string().min(1).max(500),
  details: z.string().min(1).max(5000),
  address: z.string().min(1).max(5000),
  contactPhone: z.string().min(5).max(40),
})

const donationRoutes: FastifyPluginAsync = async (app) => {
  app.get('/donations/mine', { preHandler: requireAuth }, async (request) => {
    const rows = await prisma.donationOffer.findMany({
      where: { userId: request.user!.id },
      orderBy: { createdAt: 'desc' },
      take: 200,
      include: { photo: true },
    })
    return { donations: rows }
  })

  app.get('/donations', async (request, reply) => {
    const q = z
      .object({
        category: categorySchema.optional(),
      })
      .safeParse(request.query)

    if (!q.success) {
      return reply.status(400).send({ error: 'Invalid query', details: q.error.flatten() })
    }

    const where = q.data.category ? { category: q.data.category as DonationCategory } : {}
    const rows = await prisma.donationOffer.findMany({
      where,
      orderBy: { createdAt: 'desc' },
      take: 100,
      include: { photo: true },
    })
    return { donations: rows }
  })

  app.post('/donations', { preHandler: requireAuth }, async (request, reply) => {
    const ct = request.headers['content-type'] ?? ''
    let category: DonationCategory
    let selection: string
    let details: string
    let address: string
    let contactPhone: string
    let photoFileId: string | undefined

    if (ct.includes('multipart/form-data')) {
      const parts = request.parts()
      const fields: Record<string, string> = {}
      for await (const part of parts) {
        if (part.type === 'file' && part.fieldname === 'photo') {
          await mkdir(env.UPLOAD_DIR, { recursive: true })
          const ext = path.extname(part.filename || '') || '.bin'
          const storageKey = `${randomUUID()}${ext}`
          const fullPath = path.join(env.UPLOAD_DIR, storageKey)
          await pipeline(part.file, createWriteStream(fullPath))
          const st = await stat(fullPath)
          const file = await prisma.file.create({
            data: {
              userId: request.user!.id,
              storageKey,
              mimeType: part.mimetype,
              sizeBytes: st.size,
            },
          })
          photoFileId = file.id
        } else if (part.type === 'field') {
          fields[part.fieldname] = String(part.value)
        }
      }
      const parsed = createDonationJson.safeParse({
        category: fields.category,
        selection: fields.selection,
        details: fields.details,
        address: fields.address,
        contactPhone: fields.contactPhone,
      })
      if (!parsed.success) {
        return reply.status(400).send({ error: 'Invalid multipart fields', details: parsed.error.flatten() })
      }
      ;({ category, selection, details, address, contactPhone } = parsed.data)
    } else {
      const parsed = createDonationJson.safeParse(request.body)
      if (!parsed.success) {
        return reply.status(400).send({ error: 'Invalid body', details: parsed.error.flatten() })
      }
      ;({ category, selection, details, address, contactPhone } = parsed.data)
    }

    const donation = await prisma.donationOffer.create({
      data: {
        userId: request.user!.id,
        category,
        selection,
        details,
        address,
        contactPhone,
        photoFileId: photoFileId ?? null,
      },
      include: { photo: true },
    })

    return reply.status(201).send({ donation })
  })
}

export default donationRoutes
