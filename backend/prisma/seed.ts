import { PrismaClient, Prisma, UserRole, DoctorPresence } from '@prisma/client'
import bcrypt from 'bcryptjs'

const prisma = new PrismaClient()

async function main() {
  const passwordHash = await bcrypt.hash('password123', 10)

  const admin = await prisma.user.upsert({
    where: { email: 'admin@lifeflo.local' },
    update: {},
    create: {
      email: 'admin@lifeflo.local',
      passwordHash,
      displayName: 'System Admin',
      role: UserRole.ADMIN,
      verified: true,
    },
  })

  const patient = await prisma.user.upsert({
    where: { email: 'patient@lifeflo.local' },
    update: {},
    create: {
      email: 'patient@lifeflo.local',
      passwordHash,
      displayName: 'Demo Patient',
      role: UserRole.PATIENT,
      verified: true,
    },
  })

  const donor = await prisma.user.upsert({
    where: { email: 'donor@lifeflo.local' },
    update: {},
    create: {
      email: 'donor@lifeflo.local',
      passwordHash,
      displayName: 'Demo Donor',
      role: UserRole.DONOR,
      verified: true,
    },
  })

  const hospitalUser = await prisma.user.upsert({
    where: { email: 'hospital@lifeflo.local' },
    update: {},
    create: {
      email: 'hospital@lifeflo.local',
      passwordHash,
      displayName: 'City Hospital Desk',
      role: UserRole.HOSPITAL_LAB,
      verified: true,
    },
  })

  const org = await prisma.organization.upsert({
    where: { id: 'seed-org-city-hospital' },
    update: {},
    create: {
      id: 'seed-org-city-hospital',
      name: 'City General Hospital',
      type: 'HOSPITAL',
      address: '100 Medical Plaza',
      lat: new Prisma.Decimal(24.8607),
      lng: new Prisma.Decimal(67.0011),
    },
  })

  await prisma.organizationMember.upsert({
    where: {
      organizationId_userId: { organizationId: org.id, userId: hospitalUser.id },
    },
    update: {},
    create: {
      organizationId: org.id,
      userId: hospitalUser.id,
      roleInOrg: 'coordinator',
    },
  })

  const doctorSeeds = [
    {
      email: "dr.rafay@lifeflo.local",
      name: "Dr. Rafay Nadeem",
      specialty: "Cardiologist",
      years: 12,
      presence: DoctorPresence.ONLINE,
    },
    {
      email: "dr.noman@lifeflo.local",
      name: "Dr. Noman Akhtar",
      specialty: "General Physician",
      years: 8,
      presence: DoctorPresence.ONLINE,
    },
    {
      email: "dr.sumeel@lifeflo.local",
      name: "Dr. Sumeel",
      specialty: "Ophthalmologist",
      years: 15,
      presence: DoctorPresence.OFFLINE,
    },
    {
      email: "dr.fatima@lifeflo.local",
      name: "Dr. Fatima",
      specialty: "Pulmonary Surgeon",
      years: 10,
      presence: DoctorPresence.BUSY,
    },
    {
      email: "dr.ali@lifeflo.local",
      name: "Dr. Ali",
      specialty: "Gastrointestinal",
      years: 6,
      presence: DoctorPresence.ONLINE,
    },
  ] as const;

  for (const d of doctorSeeds) {
    const user = await prisma.user.upsert({
      where: { email: d.email },
      update: { displayName: d.name },
      create: {
        email: d.email,
        passwordHash,
        displayName: d.name,
        role: UserRole.DOCTOR,
        verified: true,
      },
    })
    await prisma.doctor.upsert({
      where: { userId: user.id },
      update: {
        specialty: d.specialty,
        yearsExperience: d.years,
        presence: d.presence,
      },
      create: {
        userId: user.id,
        specialty: d.specialty,
        yearsExperience: d.years,
        presence: d.presence,
      },
    })
  }

  await prisma.platformMetric.deleteMany()
  await prisma.platformMetric.createMany({
    data: [
      { key: 'lives_saved', value: 10 },
      { key: 'transplants', value: 5 },
      { key: 'donors', value: 8 },
    ],
  })

  await prisma.fundCampaign.upsert({
    where: { slug: 'lifeflo-general' },
    update: {},
    create: {
      slug: 'lifeflo-general',
      title: 'General Medical Fund',
      goalAmount: new Prisma.Decimal(20000),
      currency: 'USD',
    },
  })

  const existingAid = await prisma.aidRequest.findFirst({
    where: { patientUserId: patient.id, title: 'Kidney transplant support' },
  })
  if (!existingAid) {
    await prisma.aidRequest.create({
      data: {
        patientUserId: patient.id,
        title: 'Kidney transplant support',
        description: 'Verified patient seeking assistance with surgery costs.',
        amountNeeded: new Prisma.Decimal(12000),
        status: 'UNDER_REVIEW',
      },
    })
  }

  console.log('Seed complete. Demo passwords: password123')
  console.log({ admin: admin.email, patient: patient.email, donor: donor.email, hospital: hospitalUser.email })
}

main()
  .then(() => prisma.$disconnect())
  .catch(async (e) => {
    console.error(e)
    await prisma.$disconnect()
    process.exit(1)
  })
