const express = require('express');
const { z } = require('zod');
const { prisma } = require('../../config/prisma');
const { authenticate, authorize } = require('../../middleware/authMiddleware');
const { validateRequest } = require('../../middleware/validateRequest');
const { asyncHandler } = require('../../utils/asyncHandler');
const { permissions } = require('../../utils/permissions');

const router = express.Router();

const contributionInclude = { member: true };
const categorySchema = z.enum(['OFFERING', 'THANKSGIVING', 'TITHE', 'PLEDGE', 'WELFARE', 'DONATION', 'DUE', 'OTHER']);
const optionalText = z.string().trim().max(1000).optional().nullable();
const optionalShortText = z.string().trim().max(255).optional().nullable();

const contributionSchema = z.object({
  category: categorySchema,
  date: z.string().date().optional().nullable(),
  amount: z.coerce.number().min(0),
  name: optionalShortText,
  phone: optionalShortText,
  memberId: z.string().min(1).optional().nullable(),
  title: optionalShortText,
  description: optionalText,
  comment: optionalText,
  notes: optionalText,
  dueDate: z.string().date().optional().nullable()
});

const listSchema = z.object({
  query: z.object({
    category: categorySchema.optional(),
    memberId: z.string().min(1).optional(),
    dateFrom: z.string().date().optional(),
    dateTo: z.string().date().optional()
  }),
  params: z.object({}),
  body: z.object({})
});
const createSchema = z.object({ body: contributionSchema, params: z.object({}), query: z.object({}) });
const updateSchema = z.object({ body: contributionSchema, params: z.object({ id: z.string().min(1) }), query: z.object({}) });
const paymentSchema = z.object({
  body: z.object({ amount: z.coerce.number().positive() }),
  params: z.object({ id: z.string().min(1) }),
  query: z.object({})
});
const expenseSchema = z.object({
  date: z.string().date().optional().nullable(),
  receiptNumber: optionalShortText,
  type: z.string().trim().min(1, 'Type of expense is required').max(120),
  amount: z.coerce.number().min(0),
  comment: optionalText
});
const expenseListSchema = z.object({
  query: z.object({
    type: z.string().trim().max(120).optional(),
    dateFrom: z.string().date().optional(),
    dateTo: z.string().date().optional()
  }),
  params: z.object({}),
  body: z.object({})
});
const expenseCreateSchema = z.object({ body: expenseSchema, params: z.object({}), query: z.object({}) });
const expenseUpdateSchema = z.object({ body: expenseSchema, params: z.object({ id: z.string().min(1) }), query: z.object({}) });

function money(value) {
  return Number(value || 0);
}

async function generateReceiptNumber(category, client = prisma) {
  const year = new Date().getFullYear();
  const prefix = `${category.slice(0, 3)}-${year}-`;
  const count = await client.contribution.count({ where: { receiptNumber: { startsWith: prefix } } });

  for (let index = count + 1; index < count + 1000; index += 1) {
    const receiptNumber = `${prefix}${String(index).padStart(5, '0')}`;
    const existing = await client.contribution.findUnique({ where: { receiptNumber } });
    if (!existing) return receiptNumber;
  }

  throw new Error('Unable to generate receipt number.');
}

function contributionWhere(query) {
  const where = { isReversal: false };
  if (query.category) where.category = query.category;
  if (query.memberId) where.memberId = query.memberId;
  if (query.dateFrom || query.dateTo) {
    where.contributionDate = {};
    if (query.dateFrom) where.contributionDate.gte = new Date(query.dateFrom);
    if (query.dateTo) where.contributionDate.lte = new Date(query.dateTo);
  }
  return where;
}

function pledgeStatus(amount, paidAmount) {
  const balance = Math.max(money(amount) - money(paidAmount), 0);
  if (balance <= 0 && money(amount) > 0) return 'FULLY_PAID';
  if (money(paidAmount) > 0) return 'PART_PAID';
  return 'UNPAID';
}

function buildContributionData(input) {
  const category = input.category;
  const isPledge = category === 'PLEDGE';
  const paidAmount = isPledge ? 0 : input.amount;
  const description = input.description || input.comment || input.notes || null;

  return {
    category,
    contributionDate: input.date ? new Date(input.date) : new Date(),
    amount: input.amount,
    paidAmount,
    dueDate: input.dueDate ? new Date(input.dueDate) : null,
    pledgeStatus: isPledge ? pledgeStatus(input.amount, paidAmount) : null,
    contributor: input.name || null,
    phone: input.phone || null,
    memberId: input.memberId || null,
    title: input.title || null,
    description,
    notes: input.notes || input.comment || null,
    paymentMethod: 'CASH'
  };
}

function expenseWhere(query) {
  const where = {};
  if (query.type) where.category = query.type;
  if (query.dateFrom || query.dateTo) {
    where.expenseDate = {};
    if (query.dateFrom) where.expenseDate.gte = new Date(query.dateFrom);
    if (query.dateTo) where.expenseDate.lte = new Date(query.dateTo);
  }
  return where;
}

function buildExpenseData(input) {
  return {
    title: input.type,
    category: input.type,
    amount: input.amount,
    expenseDate: input.date ? new Date(input.date) : new Date(),
    description: input.comment || null,
    receiptUrl: input.receiptNumber || null,
    paymentMethod: 'CASH',
    status: 'PAID'
  };
}

function expenseResponse(expense) {
  return {
    ...expense,
    type: expense.category,
    comment: expense.description,
    receiptNumber: expense.receiptUrl
  };
}

router.get('/contributions', authenticate, authorize(permissions.contributionsView), validateRequest(listSchema), asyncHandler(async (req, res) => {
  const where = contributionWhere(req.validated.query);
  const [contributions, total] = await Promise.all([
    prisma.contribution.findMany({ where, include: contributionInclude, orderBy: { contributionDate: 'desc' } }),
    prisma.contribution.count({ where })
  ]);

  res.json({ data: contributions, meta: { total } });
}));

router.post('/contributions', authenticate, authorize(permissions.contributionsCreate), validateRequest(createSchema), asyncHandler(async (req, res) => {
  const data = buildContributionData(req.validated.body);
  const contribution = await prisma.contribution.create({
    data: {
      ...data,
      receiptNumber: await generateReceiptNumber(data.category)
    },
    include: contributionInclude
  });

  res.status(201).json({ data: contribution });
}));

router.patch('/contributions/:id', authenticate, authorize(permissions.contributionsCreate), validateRequest(updateSchema), asyncHandler(async (req, res) => {
  const data = buildContributionData(req.validated.body);
  const contribution = await prisma.contribution.update({
    where: { id: req.params.id },
    data,
    include: contributionInclude
  });

  res.json({ data: contribution });
}));

router.post('/contributions/:id/payments', authenticate, authorize(permissions.contributionsCreate), validateRequest(paymentSchema), asyncHandler(async (req, res) => {
  const existing = await prisma.contribution.findUnique({ where: { id: req.params.id } });
  if (!existing) return res.status(404).json({ error: { message: 'Contribution not found', statusCode: 404 } });
  if (existing.category !== 'PLEDGE') return res.status(400).json({ error: { message: 'Only pledges can receive confirmed payments.', statusCode: 400 } });

  const nextPaidAmount = Math.min(money(existing.paidAmount) + req.validated.body.amount, money(existing.amount));
  const contribution = await prisma.contribution.update({
    where: { id: req.params.id },
    data: {
      paidAmount: nextPaidAmount,
      pledgeStatus: pledgeStatus(existing.amount, nextPaidAmount)
    },
    include: contributionInclude
  });

  return res.json({ data: contribution });
}));

router.get('/expenses', authenticate, authorize(permissions.expensesView), validateRequest(expenseListSchema), asyncHandler(async (req, res) => {
  const where = expenseWhere(req.validated.query);
  const [expenses, total] = await Promise.all([
    prisma.expense.findMany({ where, orderBy: { expenseDate: 'desc' } }),
    prisma.expense.count({ where })
  ]);

  res.json({ data: expenses.map(expenseResponse), meta: { total } });
}));

router.post('/expenses', authenticate, authorize(permissions.expensesCreate), validateRequest(expenseCreateSchema), asyncHandler(async (req, res) => {
  const expense = await prisma.expense.create({ data: buildExpenseData(req.validated.body) });
  res.status(201).json({ data: expenseResponse(expense) });
}));

router.patch('/expenses/:id', authenticate, authorize(permissions.expensesCreate), validateRequest(expenseUpdateSchema), asyncHandler(async (req, res) => {
  const expense = await prisma.expense.update({
    where: { id: req.params.id },
    data: buildExpenseData(req.validated.body)
  });

  res.json({ data: expenseResponse(expense) });
}));

module.exports = router;
