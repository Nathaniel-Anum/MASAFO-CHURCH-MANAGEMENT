const express = require('express');
const { z } = require('zod');
const { prisma } = require('../../config/prisma');
const { authenticate } = require('../../middleware/authMiddleware');
const { validateRequest } = require('../../middleware/validateRequest');
const { asyncHandler } = require('../../utils/asyncHandler');

const router = express.Router();

const eventSchema = z.object({
  title: z.string().trim().min(1, 'Title is required').max(180),
  startsAt: z.string().datetime(),
  endsAt: z.string().datetime().optional().nullable(),
  notes: z.string().trim().max(2000).optional().nullable()
});
const listSchema = z.object({
  query: z.object({
    dateFrom: z.string().date().optional(),
    dateTo: z.string().date().optional()
  }),
  params: z.object({}),
  body: z.object({})
});
const createSchema = z.object({ body: eventSchema, params: z.object({}), query: z.object({}) });
const updateSchema = z.object({ body: eventSchema, params: z.object({ id: z.string().min(1) }), query: z.object({}) });

function buildEventData(input) {
  return {
    title: input.title,
    startsAt: new Date(input.startsAt),
    endsAt: input.endsAt ? new Date(input.endsAt) : null,
    description: input.notes || null
  };
}

function endOfDate(date) {
  const value = new Date(date);
  value.setHours(23, 59, 59, 999);
  return value;
}

function eventWhere(query) {
  if (!query.dateFrom && !query.dateTo) return {};

  const where = {};
  if (query.dateFrom && query.dateTo) {
    const from = new Date(query.dateFrom);
    const to = endOfDate(query.dateTo);
    where.AND = [
      { startsAt: { lte: to } },
      {
        OR: [
          { endsAt: { gte: from } },
          { endsAt: null, startsAt: { gte: from } }
        ]
      }
    ];
  } else if (query.dateFrom) {
    where.OR = [
      { endsAt: { gte: new Date(query.dateFrom) } },
      { endsAt: null, startsAt: { gte: new Date(query.dateFrom) } }
    ];
  } else if (query.dateTo) {
    where.startsAt = { lte: endOfDate(query.dateTo) };
  }
  return where;
}

function eventResponse(event) {
  return {
    ...event,
    notes: event.description
  };
}

router.get('/', authenticate, validateRequest(listSchema), asyncHandler(async (req, res) => {
  const where = eventWhere(req.validated.query);
  const [events, total] = await Promise.all([
    prisma.event.findMany({ where, orderBy: { startsAt: 'asc' } }),
    prisma.event.count({ where })
  ]);

  res.json({ data: events.map(eventResponse), meta: { total } });
}));

router.post('/', authenticate, validateRequest(createSchema), asyncHandler(async (req, res) => {
  const event = await prisma.event.create({ data: buildEventData(req.validated.body) });
  res.status(201).json({ data: eventResponse(event) });
}));

router.patch('/:id', authenticate, validateRequest(updateSchema), asyncHandler(async (req, res) => {
  const event = await prisma.event.update({
    where: { id: req.params.id },
    data: buildEventData(req.validated.body)
  });

  res.json({ data: eventResponse(event) });
}));

module.exports = router;
