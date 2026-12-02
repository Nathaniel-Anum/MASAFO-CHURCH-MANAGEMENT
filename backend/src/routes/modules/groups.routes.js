const express = require('express');
const { z } = require('zod');
const { prisma } = require('../../config/prisma');
const { authenticate, authorize } = require('../../middleware/authMiddleware');
const { validateRequest } = require('../../middleware/validateRequest');
const { asyncHandler } = require('../../utils/asyncHandler');
const { permissions } = require('../../utils/permissions');

const router = express.Router();

const groupSchema = z.object({
  name: z.string().trim().min(2, 'Name must be at least 2 characters'),
  type: z.enum(['GROUP', 'MINISTRY']),
  description: z.string().trim().optional().nullable(),
  leaderName: z.string().trim().optional().nullable(),
  meetingSchedule: z.string().trim().optional().nullable()
});
const groupRequestSchema = z.object({ body: groupSchema });

function groupPayload(parsed) {
  return {
    ...parsed,
    description: parsed.description || null,
    leaderName: parsed.leaderName || null,
    meetingSchedule: parsed.meetingSchedule || null
  };
}

router.get('/', authenticate, authorize(permissions.groupsView), asyncHandler(async (req, res) => {
  const where = req.query.type ? { type: String(req.query.type).toUpperCase() } : undefined;
  const groups = await prisma.memberGroup.findMany({
    where,
    include: { _count: { select: { members: true } } },
    orderBy: [{ type: 'asc' }, { name: 'asc' }]
  });
  res.json({ data: groups, meta: { total: groups.length } });
}));

router.post('/', authenticate, authorize(permissions.groupsView), validateRequest(groupRequestSchema), asyncHandler(async (req, res) => {
  try {
    const group = await prisma.memberGroup.create({ data: groupPayload(req.validated.body) });
    return res.status(201).json({ data: group });
  } catch (error) {
    if (error.code === 'P2002') {
      return res.status(409).json({ error: { message: 'A ministry or group with this name already exists.', statusCode: 409 } });
    }

    throw error;
  }
}));

router.patch('/:id', authenticate, authorize(permissions.groupsView), validateRequest(groupRequestSchema), asyncHandler(async (req, res) => {
  try {
    const group = await prisma.memberGroup.update({
      where: { id: req.params.id },
      data: groupPayload(req.validated.body)
    });
    return res.json({ data: group });
  } catch (error) {
    if (error.code === 'P2025') {
      return res.status(404).json({ error: { message: 'Ministry or group not found.', statusCode: 404 } });
    }

    if (error.code === 'P2002') {
      return res.status(409).json({ error: { message: 'A ministry or group with this name already exists.', statusCode: 409 } });
    }

    throw error;
  }
}));

router.delete('/:id', authenticate, authorize(permissions.groupsView), asyncHandler(async (req, res) => {
  try {
    await prisma.memberGroup.delete({ where: { id: req.params.id } });
    return res.status(204).send();
  } catch (error) {
    if (error.code === 'P2025') {
      return res.status(404).json({ error: { message: 'Ministry or group not found.', statusCode: 404 } });
    }

    throw error;
  }
}));

module.exports = router;
