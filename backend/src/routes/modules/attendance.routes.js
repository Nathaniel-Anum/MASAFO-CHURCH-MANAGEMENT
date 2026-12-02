const express = require('express');
const { z } = require('zod');
const { prisma } = require('../../config/prisma');
const { authenticate, authorize } = require('../../middleware/authMiddleware');
const { validateRequest } = require('../../middleware/validateRequest');
const { asyncHandler } = require('../../utils/asyncHandler');
const { permissions } = require('../../utils/permissions');

const router = express.Router();

const attendanceInclude = {
  records: {
    include: { member: true },
    orderBy: { createdAt: 'asc' }
  },
  group: true
};

const optionalText = z.string().trim().max(1000).optional().nullable();
const attendanceBodySchema = z.object({
  sessionDate: z.string().date().optional().nullable(),
  description: optionalText,
  headCount: z.coerce.number().int().min(0).optional().nullable(),
  comments: optionalText,
  type: z.enum(['SERVICE', 'GROUP', 'EVENT']).optional().nullable(),
  groupId: z.string().min(1).optional().nullable(),
  memberAttendance: z.array(z.object({
    memberId: z.string().min(1),
    present: z.boolean().default(true),
    notes: optionalText
  })).default([])
});

const listSchema = z.object({
  query: z.object({
    type: z.enum(['SERVICE', 'GROUP', 'EVENT']).optional(),
    dateFrom: z.string().date().optional(),
    dateTo: z.string().date().optional()
  }),
  params: z.object({}),
  body: z.object({})
});
const createAttendanceSchema = z.object({ body: attendanceBodySchema, params: z.object({}), query: z.object({}) });
const updateAttendanceSchema = z.object({ body: attendanceBodySchema, params: z.object({ id: z.string().min(1) }), query: z.object({}) });

function toDate(value) {
  return value ? new Date(value) : new Date();
}

function normalizedMemberRecords(records) {
  return [...new Map(records.map((record) => [record.memberId, record])).values()]
    .map((record) => ({ memberId: record.memberId, present: record.present, notes: record.notes || null }));
}

function buildAttendanceData(input) {
  const description = input.description || null;

  return {
    title: description || 'Attendance Session',
    description,
    type: input.type || 'SERVICE',
    sessionDate: toDate(input.sessionDate),
    groupId: input.groupId || null,
    totalCount: input.headCount ?? null,
    comments: input.comments || null,
    records: { create: normalizedMemberRecords(input.memberAttendance || []) }
  };
}

function attendanceWhere(query) {
  const where = {};

  if (query.type) where.type = query.type;
  if (query.dateFrom || query.dateTo) {
    where.sessionDate = {};
    if (query.dateFrom) where.sessionDate.gte = new Date(query.dateFrom);
    if (query.dateTo) where.sessionDate.lte = new Date(query.dateTo);
  }

  return where;
}

router.get('/', authenticate, authorize(permissions.attendanceView), validateRequest(listSchema), asyncHandler(async (req, res) => {
  const where = attendanceWhere(req.validated.query);
  const [sessions, total] = await Promise.all([
    prisma.attendanceSession.findMany({ where, include: attendanceInclude, orderBy: { sessionDate: 'desc' } }),
    prisma.attendanceSession.count({ where })
  ]);

  res.json({ data: sessions, meta: { total } });
}));

router.post('/sessions', authenticate, authorize(permissions.attendanceCreate), validateRequest(createAttendanceSchema), asyncHandler(async (req, res) => {
  const session = await prisma.attendanceSession.create({
    data: buildAttendanceData(req.validated.body),
    include: attendanceInclude
  });

  res.status(201).json({ data: session });
}));

router.patch('/sessions/:id', authenticate, authorize(permissions.attendanceCreate), validateRequest(updateAttendanceSchema), asyncHandler(async (req, res) => {
  const data = buildAttendanceData(req.validated.body);

  try {
    const session = await prisma.attendanceSession.update({
      where: { id: req.params.id },
      data: {
        ...data,
        records: { deleteMany: {}, create: data.records.create }
      },
      include: attendanceInclude
    });

    return res.json({ data: session });
  } catch (error) {
    if (error.code === 'P2025') {
      return res.status(404).json({ error: { message: 'Attendance session not found', statusCode: 404 } });
    }

    throw error;
  }
}));

router.delete('/sessions/:id', authenticate, authorize(permissions.attendanceCreate), asyncHandler(async (req, res) => {
  try {
    await prisma.attendanceSession.delete({ where: { id: req.params.id } });
    return res.status(204).send();
  } catch (error) {
    if (error.code === 'P2025') {
      return res.status(404).json({ error: { message: 'Attendance session not found', statusCode: 404 } });
    }

    throw error;
  }
}));

module.exports = router;
