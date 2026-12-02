const express = require('express');
const { z } = require('zod');
const { prisma } = require('../../config/prisma');
const { authenticate, authorize } = require('../../middleware/authMiddleware');
const { validateRequest } = require('../../middleware/validateRequest');
const { asyncHandler } = require('../../utils/asyncHandler');
const { permissions } = require('../../utils/permissions');

const router = express.Router();

const memberInclude = {
  phoneNumbers: { orderBy: { number: 'asc' } },
  groupMemberships: { include: { group: true }, orderBy: { joinedAt: 'asc' } },
  relativesFrom: { include: { relativeMember: true }, orderBy: { createdAt: 'asc' } }
};

const optionalText = z.string().trim().max(255).optional().nullable();
const optionalEmail = z.union([z.string().email(), z.literal('')]).optional().nullable();

const memberBodySchema = z.object({
  lastName: z.string().trim().min(1).max(100),
  otherNames: z.string().trim().min(1).max(150),
  gender: z.enum(['MALE', 'FEMALE']),
  dateOfBirth: z.string().date().optional().nullable(),
  nationality: z.string().trim().min(1).max(100),
  phoneNumbers: z.array(z.object({ number: z.string().trim().min(5).max(30), label: optionalText })).min(1),
  email: optionalEmail,
  tribe: optionalText,
  hometown: optionalText,
  maritalStatus: z.enum(['SINGLE', 'MARRIED', 'DIVORCED', 'WIDOWED', 'SEPARATED']),
  joinDate: z.string().date(),
  ministry: z.string().trim().min(1).max(150),
  groupIds: z.array(z.string().min(1)).default([]),
  occupation: optionalText,
  placeOfWork: optionalText,
  educationalLevel: optionalText,
  profilePhotoUrl: z.string().max(1_000_000).optional().nullable(),
  relatives: z.array(z.object({ relativeMemberId: z.string().min(1), relationship: z.string().trim().min(1).max(100) })).default([])
});

const createMemberSchema = z.object({ body: memberBodySchema, params: z.object({}), query: z.object({}) });
const updateMemberSchema = z.object({ body: memberBodySchema, params: z.object({ id: z.string().min(1) }), query: z.object({}) });

async function generateMembershipNumber(client = prisma) {
  const year = new Date().getFullYear();
  const prefix = `CM-${year}-`;
  const createdThisYear = await client.member.count({
    where: {
      membershipNumber: { startsWith: prefix }
    }
  });

  for (let index = createdThisYear + 1; index < createdThisYear + 1000; index += 1) {
    const membershipNumber = `${prefix}${String(index).padStart(4, '0')}`;
    const existingMember = await client.member.findUnique({ where: { membershipNumber } });

    if (!existingMember) return membershipNumber;
  }

  throw new Error('Unable to generate a membership number.');
}

function buildMemberData(input) {
  const uniquePhones = [...new Map(input.phoneNumbers.map((phone) => [phone.number, phone])).values()];
  const uniqueGroups = [...new Set(input.groupIds)];
  const uniqueRelatives = [...new Map(input.relatives.map((relative) => [relative.relativeMemberId, relative])).values()];

  return {
    firstName: input.otherNames,
    otherNames: input.otherNames,
    lastName: input.lastName,
    gender: input.gender,
    dateOfBirth: input.dateOfBirth ? new Date(input.dateOfBirth) : null,
    phone: uniquePhones[0]?.number || null,
    email: input.email || null,
    nationality: input.nationality,
    tribe: input.tribe || null,
    hometown: input.hometown || null,
    maritalStatus: input.maritalStatus,
    ministry: input.ministry,
    joinDate: new Date(input.joinDate),
    occupation: input.occupation || null,
    placeOfWork: input.placeOfWork || null,
    educationalLevel: input.educationalLevel || null,
    profilePhotoUrl: input.profilePhotoUrl || null,
    phoneNumbers: { create: uniquePhones.map((phone) => ({ number: phone.number, label: phone.label || null })) },
    groupMemberships: { create: uniqueGroups.map((groupId) => ({ groupId })) },
    relativesFrom: { create: uniqueRelatives.map((relative) => ({ relativeMemberId: relative.relativeMemberId, relationship: relative.relationship })) }
  };
}

router.get('/', authenticate, authorize(permissions.membersView), asyncHandler(async (req, res) => {
  const search = req.query.search?.trim();
  const where = search ? {
    OR: [
      { firstName: { contains: search, mode: 'insensitive' } },
      { membershipNumber: { contains: search, mode: 'insensitive' } },
      { otherNames: { contains: search, mode: 'insensitive' } },
      { lastName: { contains: search, mode: 'insensitive' } },
      { email: { contains: search, mode: 'insensitive' } },
      { phoneNumbers: { some: { number: { contains: search } } } }
    ]
  } : {};
  const [members, total] = await Promise.all([
    prisma.member.findMany({ where, include: memberInclude, orderBy: [{ lastName: 'asc' }, { firstName: 'asc' }] }),
    prisma.member.count({ where })
  ]);

  res.json({ data: members, meta: { total } });
}));

router.get('/lookup', authenticate, authorize(permissions.membersView), asyncHandler(async (req, res) => {
  const search = req.query.search?.trim() || '';
  const members = await prisma.member.findMany({
    where: search ? { OR: [{ firstName: { contains: search, mode: 'insensitive' } }, { lastName: { contains: search, mode: 'insensitive' } }] } : {},
    select: { id: true, firstName: true, otherNames: true, lastName: true },
    take: 20,
    orderBy: [{ lastName: 'asc' }, { firstName: 'asc' }]
  });
  res.json({ data: members });
}));

router.get('/:id', authenticate, authorize(permissions.membersView), asyncHandler(async (req, res) => {
  const member = await prisma.member.findUnique({ where: { id: req.params.id }, include: memberInclude });
  if (!member) return res.status(404).json({ error: { message: 'Member not found', statusCode: 404 } });
  return res.json({ data: member });
}));

router.post('/', authenticate, authorize(permissions.membersCreate), validateRequest(createMemberSchema), asyncHandler(async (req, res) => {
  const member = await prisma.member.create({
    data: {
      ...buildMemberData(req.validated.body),
      membershipNumber: await generateMembershipNumber()
    },
    include: memberInclude
  });
  res.status(201).json({ data: member });
}));

router.patch('/:id', authenticate, authorize(permissions.membersEdit), validateRequest(updateMemberSchema), asyncHandler(async (req, res) => {
  const input = req.validated.body;
  const data = buildMemberData(input);
  const member = await prisma.member.update({
    where: { id: req.params.id },
    data: {
      ...data,
      phoneNumbers: { deleteMany: {}, create: data.phoneNumbers.create },
      groupMemberships: { deleteMany: {}, create: data.groupMemberships.create },
      relativesFrom: { deleteMany: {}, create: data.relativesFrom.create }
    },
    include: memberInclude
  });
  res.json({ data: member });
}));

router.delete('/:id', authenticate, authorize(permissions.membersEdit), asyncHandler(async (req, res) => {
  await prisma.member.delete({ where: { id: req.params.id } });
  res.status(204).send();
}));

module.exports = router;
