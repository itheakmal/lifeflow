import type { FastifyPluginAsync } from 'fastify'
import { z } from 'zod'
import { UserRole, type Consultation } from '@prisma/client'
import { prisma } from '../lib/prisma.js'
import { requireAuth, requireRoles } from '../hooks/auth.js'

function displayName(u: { displayName: string | null; email: string } | null | undefined): string {
  if (!u) return 'Someone'
  return u.displayName?.trim() || u.email.split('@')[0] || u.email
}

function previewText(text: string, max = 180): string {
  const t = text.trim()
  return t.length <= max ? t : `${t.slice(0, max - 1)}…`
}

const consultationsRoutes: FastifyPluginAsync = async (app) => {
  app.post(
    '/consultations',
    { preHandler: [requireAuth, requireRoles(UserRole.PATIENT)] },
    async (request, reply) => {
      const body = z.object({ doctorId: z.string().min(1) }).safeParse(request.body)
      if (!body.success) {
        return reply.status(400).send({ error: 'Invalid body', details: body.error.flatten() })
      }
      const doctor = await prisma.doctor.findUnique({ where: { id: body.data.doctorId } })
      if (!doctor) {
        return reply.status(404).send({ error: 'Doctor not found' })
      }
      const consultation = await prisma.consultation.create({
        data: {
          patientUserId: request.user!.id,
          doctorId: doctor.id,
        },
      })
      await prisma.consultationMessage.create({
        data: {
          consultationId: consultation.id,
          senderType: 'SYSTEM',
          body: 'This is a secure private consultation.',
        },
      })
      const doctorUser = await prisma.user.findUnique({ where: { id: doctor.userId } })
      const docName = doctorUser?.displayName ?? doctorUser?.email ?? 'Doctor'
      await prisma.consultationMessage.create({
        data: {
          consultationId: consultation.id,
          senderType: 'DOCTOR',
          body: `Hello! I am ${docName}. How can I help you today?`,
        },
      })

      const patientUser = await prisma.user.findUnique({ where: { id: request.user!.id } })
      const patientLabel = displayName(patientUser)
      await prisma.notification.create({
        data: {
          userId: doctor.userId,
          title: 'New consultation',
          body: `${patientLabel} started a consultation with you. Open My dashboard → Consultations to reply.`,
          meta: { type: 'consultation_started', consultationId: consultation.id },
        },
      })

      return reply.status(201).send({ consultationId: consultation.id })
    },
  )

  app.get('/consultations', { preHandler: requireAuth }, async (request, _reply) => {
    const user = request.user!
    if (user.role === UserRole.PATIENT || user.role === UserRole.ADMIN) {
      const list = await prisma.consultation.findMany({
        where: user.role === UserRole.ADMIN ? {} : { patientUserId: user.id },
        include: {
          doctor: { include: { user: { select: { displayName: true, email: true } } } },
        },
        orderBy: { updatedAt: 'desc' },
      })
      return { consultations: list }
    }
    if (user.role === UserRole.DOCTOR) {
      const doc = await prisma.doctor.findUnique({ where: { userId: user.id } })
      if (!doc) return { consultations: [] }
      const list = await prisma.consultation.findMany({
        where: { doctorId: doc.id },
        include: {
          patient: { select: { id: true, email: true, displayName: true } },
        },
        orderBy: { updatedAt: 'desc' },
      })
      return { consultations: list }
    }
    return { consultations: [] }
  })

  app.get('/consultations/:id', { preHandler: requireAuth }, async (request, reply) => {
    const id = (request.params as { id: string }).id
    const c = await prisma.consultation.findUnique({
      where: { id },
      include: {
        doctor: { include: { user: { select: { displayName: true, email: true } } } },
        patient: { select: { id: true, email: true, displayName: true } },
      },
    })
    if (!c) return reply.status(404).send({ error: 'Not found' })
    const allowed = await canAccessConsultation(request.user!.id, request.user!.role, c)
    if (!allowed) return reply.status(403).send({ error: 'Forbidden' })
    return { consultation: c }
  })

  app.get('/consultations/:id/messages', { preHandler: requireAuth }, async (request, reply) => {
    const id = (request.params as { id: string }).id
    const c = await prisma.consultation.findUnique({ where: { id } })
    if (!c) return reply.status(404).send({ error: 'Not found' })
    const allowed = await canAccessConsultation(request.user!.id, request.user!.role, c)
    if (!allowed) return reply.status(403).send({ error: 'Forbidden' })
    const messages = await prisma.consultationMessage.findMany({
      where: { consultationId: id },
      orderBy: { createdAt: 'asc' },
    })
    return { messages }
  })

  app.post('/consultations/:id/messages', { preHandler: requireAuth }, async (request, reply) => {
    const id = (request.params as { id: string }).id
    const body = z.object({ text: z.string().min(1).max(8000) }).safeParse(request.body)
    if (!body.success) {
      return reply.status(400).send({ error: 'Invalid body', details: body.error.flatten() })
    }
    const c = await prisma.consultation.findUnique({
      where: { id },
      include: {
        doctor: { include: { user: { select: { id: true, displayName: true, email: true } } } },
        patient: { select: { id: true, displayName: true, email: true } },
      },
    })
    if (!c) return reply.status(404).send({ error: 'Not found' })

    const user = request.user!
    let senderType: 'PATIENT' | 'DOCTOR' | 'SYSTEM'
    if (user.role === UserRole.ADMIN) {
      senderType = 'SYSTEM'
    } else if (user.role === UserRole.DOCTOR && c.doctor.userId === user.id) {
      senderType = 'DOCTOR'
    } else if (user.role === UserRole.PATIENT && c.patientUserId === user.id) {
      senderType = 'PATIENT'
    } else {
      return reply.status(403).send({ error: 'Forbidden' })
    }

    const plainBody = body.data.text
    const msg = await prisma.consultationMessage.create({
      data: {
        consultationId: id,
        senderType,
        body: plainBody,
      },
    })
    await prisma.consultation.update({ where: { id }, data: { updatedAt: new Date() } })

    const snippet = previewText(plainBody)
    const patientLabel = displayName(c.patient)
    const doctorLabel = displayName(c.doctor.user)

    if (senderType === 'PATIENT') {
      await prisma.notification.create({
        data: {
          userId: c.doctor.userId,
          title: 'New message from patient',
          body: `${patientLabel}: ${snippet}`,
          meta: { type: 'chat_message', consultationId: id, messageId: msg.id },
        },
      })
    } else if (senderType === 'DOCTOR') {
      await prisma.notification.create({
        data: {
          userId: c.patientUserId,
          title: 'New reply from your doctor',
          body: `${doctorLabel}: ${snippet}`,
          meta: { type: 'chat_message', consultationId: id, messageId: msg.id },
        },
      })
    } else if (senderType === 'SYSTEM' && user.role === UserRole.ADMIN) {
      await prisma.notification.create({
        data: {
          userId: c.patientUserId,
          title: 'Consultation update',
          body: snippet,
          meta: { type: 'chat_message', consultationId: id, messageId: msg.id },
        },
      })
      await prisma.notification.create({
        data: {
          userId: c.doctor.userId,
          title: 'Consultation update',
          body: snippet,
          meta: { type: 'chat_message', consultationId: id, messageId: msg.id },
        },
      })
    }

    return reply.status(201).send({ message: msg })
  })
}

async function canAccessConsultation(
  userId: string,
  role: UserRole,
  c: Pick<Consultation, 'patientUserId' | 'doctorId'>,
) {
  if (role === UserRole.ADMIN) return true
  if (role === UserRole.PATIENT && c.patientUserId === userId) return true
  if (role === UserRole.DOCTOR) {
    const doc = await prisma.doctor.findUnique({ where: { userId } })
    return !!doc && doc.id === c.doctorId
  }
  return false
}

export default consultationsRoutes
