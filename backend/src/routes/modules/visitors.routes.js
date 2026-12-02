const express = require('express');
const { z } = require('zod');
const { prisma } = require('../../config/prisma');
const { authenticate, authorize } = require('../../middleware/authMiddleware');
const { validateRequest } = require('../../middleware/validateRequest');
const { asyncHandler } = require('../../utils/asyncHandler');
const { permissions } = require('../../utils/permissions');

const router = express.Router();

const optionalText = z.string().trim().max(255).optional().nullable();
const optionalEmail = z.union([z.string().email(), z.literal('')]).optional().nullable();

const visitorBodySchema = z.object({
  lastName: z.string().trim().min(1).max(100),
  otherNames: z.string().trim().min(1).max(150),
  visitDate: z.string().date(),
  residence: optionalText,
  nationality: z.string().trim().min(1).max(100),
  phone: z.string().trim().min(5).max(30),
  email: optionalEmail,
  postalAddress: optionalText,
  program: z.string().trim().min(1).max(150),
  church: optionalText,
  notes: z.string().trim().max(1000).optional().nullable()
});

const createVisitorSchema = z.object({ body: visitorBodySchema, params: z.object({}), query: z.object({}) });
const updateVisitorSchema = z.object({ body: visitorBodySchema, params: z.object({ id: z.string().min(1) }), query: z.object({}) });

function buildVisitorData(input) {
  return {
    firstName: input.otherNames,
    lastName: input.lastName,
    visitDate: new Date(input.visitDate),
    residence: input.residence || null,
    nationality: input.nationality,
    phone: input.phone,
    email: input.email || null,
    address: input.residence || null,
    postalAddress: input.postalAddress || null,
    program: input.program,
    church: input.church || null,
    notes: input.notes || null
  };
}

router.get('/', authenticate, authorize(permissions.visitorsView), asyncHandler(async (req, res) => {
  const search = req.query.search?.trim();
  const where = search ? {
    OR: [
      { firstName: { contains: search, mode: 'insensitive' } },
      { lastName: { contains: search, mode: 'insensitive' } },
      { phone: { contains: search } },
      { email: { contains: search, mode: 'insensitive' } },
      { program: { contains: search, mode: 'insensitive' } },
      { church: { contains: search, mode: 'insensitive' } }
    ]
  } : {};

  const [visitors, total] = await Promise.all([
    prisma.visitor.findMany({ where, orderBy: [{ visitDate: 'desc' }, { lastName: 'asc' }] }),
    prisma.visitor.count({ where })
  ]);

  res.json({ data: visitors, meta: { total } });
}));

router.post('/', authenticate, authorize(permissions.visitorsCreate), validateRequest(createVisitorSchema), asyncHandler(async (req, res) => {
  const visitor = await prisma.visitor.create({ data: buildVisitorData(req.validated.body) });
  res.status(201).json({ data: visitor });
}));

router.patch('/:id', authenticate, authorize(permissions.visitorsCreate), validateRequest(updateVisitorSchema), asyncHandler(async (req, res) => {
  try {
    const visitor = await prisma.visitor.update({
      where: { id: req.params.id },
      data: buildVisitorData(req.validated.body)
    });

    return res.json({ data: visitor });
  } catch (error) {
    if (error.code === 'P2025') {
      return res.status(404).json({ error: { message: 'Visitor not found', statusCode: 404 } });
    }

    throw error;
  }
}));

router.delete('/:id', authenticate, authorize(permissions.visitorsCreate), asyncHandler(async (req, res) => {
  try {
    await prisma.visitor.delete({ where: { id: req.params.id } });
    return res.status(204).send();
  } catch (error) {
    if (error.code === 'P2025') {
      return res.status(404).json({ error: { message: 'Visitor not found', statusCode: 404 } });
    }

    throw error;
  }
}));

module.exports = router;
