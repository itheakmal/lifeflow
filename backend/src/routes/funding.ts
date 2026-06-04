import type { FastifyPluginAsync } from 'fastify'
import { z } from 'zod'
import { Prisma } from '@prisma/client'
import { prisma } from '../lib/prisma.js'
import { optionalAuth, requireAuth } from '../hooks/auth.js'

const contributeBody = z.object({
  amount: z.coerce.number().positive(),
  currency: z.string().length(3).default('USD'),
  causeKey: z.string().min(1).max(200),
  paymentMethod: z.enum(['card', 'paypal', 'other']),
  campaignSlug: z.string().optional(),
})

const fundingRoutes: FastifyPluginAsync = async (app) => {
  app.get('/funding/contributions/mine', { preHandler: requireAuth }, async (request) => {
    const rows = await prisma.fundContribution.findMany({
      where: { userId: request.user!.id },
      orderBy: { createdAt: 'desc' },
      take: 100,
      include: { campaign: { select: { slug: true, title: true } } },
    })
    return { contributions: rows }
  })

  app.get('/funding/campaigns', async () => {
    const campaigns = await prisma.fundCampaign.findMany({
      orderBy: { createdAt: 'desc' },
      include: {
        _count: { select: { contributions: true } },
      },
    })
    const withTotals = await Promise.all(
      campaigns.map(async (c) => {
        const sum = await prisma.fundContribution.aggregate({
          where: { campaignId: c.id, paymentStatus: 'COMPLETED' },
          _sum: { amount: true },
        })
        return {
          ...c,
          raisedAmount: sum._sum.amount?.toString() ?? '0',
          contributionCount: c._count.contributions,
        }
      }),
    )
    return { campaigns: withTotals }
  })

  app.post('/funding/contributions', { preHandler: optionalAuth }, async (request, reply) => {
    const parsed = contributeBody.safeParse(request.body)
    if (!parsed.success) {
      return reply.status(400).send({ error: 'Invalid body', details: parsed.error.flatten() })
    }
    const { amount, currency, causeKey, paymentMethod, campaignSlug } = parsed.data

    let campaignId: string | null = null
    if (campaignSlug) {
      const campaign = await prisma.fundCampaign.findUnique({ where: { slug: campaignSlug } })
      if (!campaign) {
        return reply.status(404).send({ error: 'Campaign not found' })
      }
      campaignId = campaign.id
    }

    const contribution = await prisma.fundContribution.create({
      data: {
        userId: request.user?.id ?? null,
        campaignId,
        amount: new Prisma.Decimal(amount),
        currency,
        causeKey,
        paymentMethod,
        paymentStatus: 'COMPLETED',
        providerRef: `mock_${Date.now()}`,
      },
    })

    return reply.status(201).send({ contribution })
  })
}

export default fundingRoutes
