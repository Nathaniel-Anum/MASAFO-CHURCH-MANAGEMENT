const express = require('express');
const { z } = require('zod');
const { prisma } = require('../../config/prisma');
const { authenticate } = require('../../middleware/authMiddleware');
const { validateRequest } = require('../../middleware/validateRequest');
const { asyncHandler } = require('../../utils/asyncHandler');

const router = express.Router();

const announcementSchema = z.object({
  title: z.string().trim().min(1, 'Title is required').max(180),
  message: z.string().trim().min(1, 'Message is required').max(5000),
  startsAt: z.string().datetime(),
  endsAt: z.string().datetime().optional().nullable()
});
const announcementListSchema = z.object({
  query: z.object({
    dateFrom: z.string().date().optional(),
    dateTo: z.string().date().optional()
  }),
  params: z.object({}),
  body: z.object({})
});
const announcementCreateSchema = z.object({ body: announcementSchema, params: z.object({}), query: z.object({}) });
const announcementUpdateSchema = z.object({ body: announcementSchema, params: z.object({ id: z.string().min(1) }), query: z.object({}) });

function buildAnnouncementData(input) {
  return {
    title: input.title,
    body: input.message,
    publishAt: new Date(input.startsAt),
    expiresAt: input.endsAt ? new Date(input.endsAt) : null,
    status: 'PUBLISHED'
  };
}

function endOfDate(date) {
  const value = new Date(date);
  value.setHours(23, 59, 59, 999);
  return value;
}

function announcementWhere(query) {
  if (!query.dateFrom && !query.dateTo) return {};

  const where = {};
  if (query.dateFrom && query.dateTo) {
    const from = new Date(query.dateFrom);
    const to = endOfDate(query.dateTo);
    where.AND = [
      { publishAt: { lte: to } },
      {
        OR: [
          { expiresAt: { gte: from } },
          { expiresAt: null, publishAt: { gte: from } }
        ]
      }
    ];
  } else if (query.dateFrom) {
    where.OR = [
      { expiresAt: { gte: new Date(query.dateFrom) } },
      { expiresAt: null, publishAt: { gte: new Date(query.dateFrom) } }
    ];
  } else if (query.dateTo) {
    where.publishAt = { lte: endOfDate(query.dateTo) };
  }
  return where;
}

function announcementResponse(announcement) {
  return {
    ...announcement,
    message: announcement.body,
    startsAt: announcement.publishAt,
    endsAt: announcement.expiresAt
  };
}

router.get('/announcements', authenticate, validateRequest(announcementListSchema), asyncHandler(async (req, res) => {
  const where = announcementWhere(req.validated.query);
  const [announcements, total] = await Promise.all([
    prisma.announcement.findMany({ where, orderBy: { publishAt: 'desc' } }),
    prisma.announcement.count({ where })
  ]);

  res.json({ data: announcements.map(announcementResponse), meta: { total } });
}));

router.post('/announcements', authenticate, validateRequest(announcementCreateSchema), asyncHandler(async (req, res) => {
  const announcement = await prisma.announcement.create({ data: buildAnnouncementData(req.validated.body) });
  res.status(201).json({ data: announcementResponse(announcement) });
}));

router.patch('/announcements/:id', authenticate, validateRequest(announcementUpdateSchema), asyncHandler(async (req, res) => {
  const announcement = await prisma.announcement.update({
    where: { id: req.params.id },
    data: buildAnnouncementData(req.validated.body)
  });

  res.json({ data: announcementResponse(announcement) });
}));

router.get('/devotions', authenticate, (req, res) => {
  res.json({ data: [], meta: { total: 0 } });
});

router.post('/devotions', authenticate, (req, res) => {
  res.status(201).json({ data: { id: 'pending-db-id', status: 'draft', ...req.body } });
});

module.exports = router;
