import type { FastifyPluginAsync } from 'fastify'
import { z } from 'zod'
import {
  UserRole,
  DonationCategory,
  DonationOfferStatus,
  AidRequestStatus,
  DoctorPresence,
  Prisma,
} from '@prisma/client'
import { prisma } from '../lib/prisma.js'
import { requireAuth, requireRoles } from '../hooks/auth.js'
import { hashPassword } from '../lib/password.js'
import { toSafeUser } from '../lib/user.js'
import { writeAudit } from '../lib/audit.js'

const adminOnly = [requireAuth, requireRoles(UserRole.ADMIN)]

const createUserBody = z.object({
  email: z.string().email(),
  password: z.string().min(8),
  displayName: z.string().min(1).max(120).optional(),
  role: z.enum([UserRole.DONOR, UserRole.PATIENT, UserRole.DOCTOR, UserRole.HOSPITAL_LAB]),
  verified: z.boolean().default(true),
})

const createDoctorBody = z.object({
  email: z.string().email(),
  password: z.string().min(8),
  displayName: z.string().min(1).max(120),
  specialty: z.string().min(2).max(120),
  yearsExperience: z.coerce.number().int().min(0).max(60).default(0),
  presence: z.nativeEnum(DoctorPresence).default(DoctorPresence.OFFLINE),
})

const createDonationBody = z.object({
  donorEmail: z.string().email().optional(),
  userId: z.string().optional(),
  category: z.nativeEnum(DonationCategory),
  selection: z.string().min(1).max(500),
  details: z.string().min(1).max(5000),
  address: z.string().min(1).max(5000),
  contactPhone: z.string().min(5).max(40),
})

const createCampaignBody = z.object({
  slug: z.string().min(2).max(80).regex(/^[a-z0-9-]+$/),
  title: z.string().min(2).max(200),
  goalAmount: z.coerce.number().positive(),
  currency: z.string().length(3).default('USD'),
})

const adminRoutes: FastifyPluginAsync = async (app) => {
  app.get('/admin/stats', { preHandler: adminOnly }, async () => {
    const [users, donations, contributions, aidOpen, campaigns, doctors] = await Promise.all([
      prisma.user.groupBy({ by: ['role'], _count: { id: true } }),
      prisma.donationOffer.count(),
      prisma.fundContribution.aggregate({
        where: { paymentStatus: 'COMPLETED' },
        _sum: { amount: true },
        _count: { id: true },
      }),
      prisma.aidRequest.count({ where: { status: { not: 'CLOSED' } } }),
      prisma.fundCampaign.count(),
      prisma.doctor.count(),
    ])
    const usersByRole = Object.fromEntries(users.map((u) => [u.role, u._count.id]))
    return {
      usersByRole,
      donationOffers: donations,
      fundContributions: contributions._count.id,
      fundRaisedTotal: contributions._sum.amount?.toString() ?? '0',
      openAidRequests: aidOpen,
      campaigns,
      doctors,
    }
  })

  app.get('/admin/users', { preHandler: adminOnly }, async (request) => {
    const q = z.object({ role: z.nativeEnum(UserRole).optional() }).safeParse(request.query)
    const where = q.success && q.data.role ? { role: q.data.role } : {}
    const users = await prisma.user.findMany({
      where,
      orderBy: { createdAt: 'desc' },
      take: 300,
      include: {
        doctorProfile: {
          select: { id: true, specialty: true, yearsExperience: true, presence: true },
        },
      },
    })
    return { users: users.map((u) => ({ ...toSafeUser(u), doctorProfile: u.doctorProfile })) }
  })

  app.get('/admin/users/:id', { preHandler: adminOnly }, async (request, reply) => {
    const id = (request.params as { id: string }).id
    const user = await prisma.user.findUnique({
      where: { id },
      include: {
        doctorProfile: {
          select: { id: true, specialty: true, yearsExperience: true, presence: true },
        },
      },
    })
    if (!user) return reply.status(404).send({ error: 'User not found' })
    return { user: { ...toSafeUser(user), doctorProfile: user.doctorProfile } }
  })

  app.post('/admin/users', { preHandler: adminOnly }, async (request, reply) => {
    const parsed = createUserBody.safeParse(request.body)
    if (!parsed.success) {
      return reply.status(400).send({ error: 'Invalid body', details: parsed.error.flatten() })
    }
    const { email, password, displayName, role, verified } = parsed.data
    const existing = await prisma.user.findUnique({ where: { email: email.toLowerCase() } })
    if (existing) return reply.status(409).send({ error: 'Email already registered' })

    const user = await prisma.user.create({
      data: {
        email: email.toLowerCase(),
        passwordHash: await hashPassword(password),
        displayName: displayName ?? null,
        role,
        verified,
      },
    })
    if (role === UserRole.DOCTOR) {
      await prisma.doctor.create({
        data: { userId: user.id, specialty: 'General', yearsExperience: 0, presence: 'OFFLINE' },
      })
    }
    await writeAudit(request.user!.id, 'user.create', 'User', user.id, { role })
    return reply.status(201).send({ user: toSafeUser(user) })
  })

  app.patch(
    '/admin/users/:id',
    { preHandler: adminOnly },
    async (request, reply) => {
      const id = (request.params as { id: string }).id
      const body = z
        .object({
          email: z.string().email().optional(),
          password: z.string().min(8).optional(),
          displayName: z.string().max(120).nullable().optional(),
          verified: z.boolean().optional(),
          role: z.nativeEnum(UserRole).optional(),
          doctor: z
            .object({
              specialty: z.string().min(2).max(120).optional(),
              yearsExperience: z.coerce.number().int().min(0).max(60).optional(),
              presence: z.nativeEnum(DoctorPresence).optional(),
            })
            .optional(),
        })
        .safeParse(request.body)
      if (!body.success) {
        return reply.status(400).send({ error: 'Invalid body', details: body.error.flatten() })
      }

      const existing = await prisma.user.findUnique({
        where: { id },
        include: { doctorProfile: true },
      })
      if (!existing) return reply.status(404).send({ error: 'User not found' })

      if (id === request.user!.id && body.data.role && body.data.role !== UserRole.ADMIN) {
        return reply.status(400).send({ error: 'Cannot demote your own admin account' })
      }

      if (body.data.email && body.data.email.toLowerCase() !== existing.email) {
        const clash = await prisma.user.findUnique({
          where: { email: body.data.email.toLowerCase() },
        })
        if (clash) return reply.status(409).send({ error: 'Email already in use' })
      }

      const userData: Prisma.UserUpdateInput = {}
      if (body.data.email) userData.email = body.data.email.toLowerCase()
      if (body.data.password) userData.passwordHash = await hashPassword(body.data.password)
      if (body.data.displayName !== undefined) {
        userData.displayName = body.data.displayName?.trim() ? body.data.displayName.trim() : null
      }
      if (body.data.verified !== undefined) userData.verified = body.data.verified
      if (body.data.role) userData.role = body.data.role

      const effectiveRole = body.data.role ?? existing.role

      await prisma.$transaction(async (tx) => {
        await tx.user.update({ where: { id }, data: userData })

        if (effectiveRole === UserRole.DOCTOR) {
          const doc = body.data.doctor
          if (existing.doctorProfile) {
            if (doc && Object.keys(doc).length > 0) {
              await tx.doctor.update({ where: { userId: id }, data: doc })
            }
          } else {
            await tx.doctor.create({
              data: {
                userId: id,
                specialty: doc?.specialty ?? 'General',
                yearsExperience: doc?.yearsExperience ?? 0,
                presence: doc?.presence ?? DoctorPresence.OFFLINE,
              },
            })
          }
        }
      })

      const updated = await prisma.user.findUnique({
        where: { id },
        include: {
          doctorProfile: {
            select: { id: true, specialty: true, yearsExperience: true, presence: true },
          },
        },
      })
      await writeAudit(request.user!.id, 'user.update', 'User', id, {
        email: body.data.email,
        role: body.data.role,
        verified: body.data.verified,
        doctor: body.data.doctor,
        passwordReset: !!body.data.password,
      })
      return { user: { ...toSafeUser(updated!), doctorProfile: updated!.doctorProfile } }
    },
  )

  app.patch(
    '/admin/users/:id/verify',
    { preHandler: adminOnly },
    async (request, reply) => {
      const id = (request.params as { id: string }).id
      const body = z.object({ verified: z.boolean() }).safeParse(request.body)
      if (!body.success) {
        return reply.status(400).send({ error: 'Invalid body', details: body.error.flatten() })
      }
      const user = await prisma.user.update({
        where: { id },
        data: { verified: body.data.verified },
      })
      await writeAudit(request.user!.id, 'user.verify', 'User', id, body.data)
      return { user: toSafeUser(user) }
    },
  )

  app.get('/admin/doctors', { preHandler: adminOnly }, async () => {
    const doctors = await prisma.doctor.findMany({
      include: {
        user: { select: { id: true, email: true, displayName: true, verified: true, createdAt: true } },
      },
      orderBy: { id: 'asc' },
    })
    return { doctors }
  })

  app.post('/admin/doctors', { preHandler: adminOnly }, async (request, reply) => {
    const parsed = createDoctorBody.safeParse(request.body)
    if (!parsed.success) {
      return reply.status(400).send({ error: 'Invalid body', details: parsed.error.flatten() })
    }
    const { email, password, displayName, specialty, yearsExperience, presence } = parsed.data
    const existing = await prisma.user.findUnique({ where: { email: email.toLowerCase() } })
    if (existing) return reply.status(409).send({ error: 'Email already registered' })

    const user = await prisma.user.create({
      data: {
        email: email.toLowerCase(),
        passwordHash: await hashPassword(password),
        displayName,
        role: UserRole.DOCTOR,
        verified: true,
      },
    })
    const doctor = await prisma.doctor.create({
      data: { userId: user.id, specialty, yearsExperience, presence },
    })
    await writeAudit(request.user!.id, 'doctor.create', 'Doctor', doctor.id, { email })
    return reply.status(201).send({ doctor, user: toSafeUser(user) })
  })

  app.patch('/admin/doctors/:id', { preHandler: adminOnly }, async (request, reply) => {
    const id = (request.params as { id: string }).id
    const body = z
      .object({
        specialty: z.string().min(2).max(120).optional(),
        yearsExperience: z.coerce.number().int().min(0).max(60).optional(),
        presence: z.nativeEnum(DoctorPresence).optional(),
      })
      .safeParse(request.body)
    if (!body.success) {
      return reply.status(400).send({ error: 'Invalid body', details: body.error.flatten() })
    }
    const doctor = await prisma.doctor.update({ where: { id }, data: body.data })
    await writeAudit(request.user!.id, 'doctor.update', 'Doctor', id, body.data)
    return { doctor }
  })

  app.get('/admin/donations', { preHandler: adminOnly }, async (request) => {
    const q = z.object({ category: z.nativeEnum(DonationCategory).optional() }).safeParse(request.query)
    const where = q.success && q.data.category ? { category: q.data.category } : {}
    const donations = await prisma.donationOffer.findMany({
      where,
      orderBy: { createdAt: 'desc' },
      take: 300,
      include: {
        user: { select: { id: true, email: true, displayName: true, role: true } },
      },
    })
    return { donations }
  })

  app.post('/admin/donations', { preHandler: adminOnly }, async (request, reply) => {
    const parsed = createDonationBody.safeParse(request.body)
    if (!parsed.success) {
      return reply.status(400).send({ error: 'Invalid body', details: parsed.error.flatten() })
    }
    let userId: string | null = parsed.data.userId ?? null
    if (parsed.data.donorEmail) {
      const donor = await prisma.user.findUnique({ where: { email: parsed.data.donorEmail.toLowerCase() } })
      if (!donor) return reply.status(404).send({ error: 'Donor user not found for email' })
      userId = donor.id
    }
    const { category, selection, details, address, contactPhone } = parsed.data
    const donation = await prisma.donationOffer.create({
      data: { userId, category, selection, details, address, contactPhone },
    })
    await writeAudit(request.user!.id, 'donation.create', 'DonationOffer', donation.id, { category })
    return reply.status(201).send({ donation })
  })

  app.patch('/admin/donations/:id', { preHandler: adminOnly }, async (request, reply) => {
    const id = (request.params as { id: string }).id
    const body = z.object({ status: z.nativeEnum(DonationOfferStatus) }).safeParse(request.body)
    if (!body.success) {
      return reply.status(400).send({ error: 'Invalid body', details: body.error.flatten() })
    }
    const donation = await prisma.donationOffer.update({
      where: { id },
      data: { status: body.data.status },
    })
    await writeAudit(request.user!.id, 'donation.update', 'DonationOffer', id, body.data)
    return { donation }
  })

  app.get('/admin/funding/campaigns', { preHandler: adminOnly }, async () => {
    const campaigns = await prisma.fundCampaign.findMany({ orderBy: { createdAt: 'desc' } })
    const withTotals = await Promise.all(
      campaigns.map(async (c) => {
        const sum = await prisma.fundContribution.aggregate({
          where: { campaignId: c.id, paymentStatus: 'COMPLETED' },
          _sum: { amount: true },
        })
        return { ...c, raisedAmount: sum._sum.amount?.toString() ?? '0' }
      }),
    )
    return { campaigns: withTotals }
  })

  app.post('/admin/funding/campaigns', { preHandler: adminOnly }, async (request, reply) => {
    const parsed = createCampaignBody.safeParse(request.body)
    if (!parsed.success) {
      return reply.status(400).send({ error: 'Invalid body', details: parsed.error.flatten() })
    }
    const campaign = await prisma.fundCampaign.create({
      data: {
        slug: parsed.data.slug,
        title: parsed.data.title,
        goalAmount: new Prisma.Decimal(parsed.data.goalAmount),
        currency: parsed.data.currency,
      },
    })
    await writeAudit(request.user!.id, 'campaign.create', 'FundCampaign', campaign.id, parsed.data)
    return reply.status(201).send({ campaign })
  })

  app.patch('/admin/funding/campaigns/:id', { preHandler: adminOnly }, async (request, reply) => {
    const id = (request.params as { id: string }).id
    const body = z
      .object({
        title: z.string().min(2).max(200).optional(),
        goalAmount: z.coerce.number().positive().optional(),
        currency: z.string().length(3).optional(),
      })
      .safeParse(request.body)
    if (!body.success) {
      return reply.status(400).send({ error: 'Invalid body', details: body.error.flatten() })
    }
    const data: Prisma.FundCampaignUpdateInput = {}
    if (body.data.title) data.title = body.data.title
    if (body.data.goalAmount !== undefined) data.goalAmount = new Prisma.Decimal(body.data.goalAmount)
    if (body.data.currency) data.currency = body.data.currency
    const campaign = await prisma.fundCampaign.update({ where: { id }, data })
    await writeAudit(request.user!.id, 'campaign.update', 'FundCampaign', id, body.data)
    return { campaign }
  })

  app.get('/admin/funding/contributions', { preHandler: adminOnly }, async () => {
    const contributions = await prisma.fundContribution.findMany({
      orderBy: { createdAt: 'desc' },
      take: 200,
      include: {
        user: { select: { email: true, displayName: true } },
        campaign: { select: { slug: true, title: true } },
      },
    })
    return { contributions }
  })

  app.get('/admin/aid-requests', { preHandler: adminOnly }, async () => {
    const aidRequests = await prisma.aidRequest.findMany({
      orderBy: { createdAt: 'desc' },
      include: { patient: { select: { email: true, displayName: true } } },
    })
    return { aidRequests }
  })

  app.patch('/admin/aid-requests/:id', { preHandler: adminOnly }, async (request, reply) => {
    const id = (request.params as { id: string }).id
    const body = z.object({ status: z.nativeEnum(AidRequestStatus) }).safeParse(request.body)
    if (!body.success) {
      return reply.status(400).send({ error: 'Invalid body', details: body.error.flatten() })
    }
    const aidRequest = await prisma.aidRequest.update({
      where: { id },
      data: { status: body.data.status },
    })
    await writeAudit(request.user!.id, 'aid_request.update', 'AidRequest', id, body.data)
    return { aidRequest }
  })

  app.get('/admin/audit-events', { preHandler: adminOnly }, async () => {
    const events = await prisma.auditEvent.findMany({
      orderBy: { createdAt: 'desc' },
      take: 100,
      include: { actor: { select: { email: true, displayName: true } } },
    })
    return { events }
  })
}

export default adminRoutes
