const jwt = require('jsonwebtoken');
const request = require('supertest');
const app = require('../src/app');
const { env } = require('../src/config/env');

function expenseToken() {
  return jwt.sign({ sub: 'expense-test-user', permissions: ['expenses:view', 'expenses:create'] }, env.jwtSecret);
}

describe('expense CRUD', () => {
  const token = expenseToken();
  let expenseId;

  it('creates, filters, and updates expenses', async () => {
    const created = await request(app)
      .post('/api/finance/expenses')
      .set('Authorization', `Bearer ${token}`)
      .send({
        date: '2026-07-06',
        receiptNumber: `EXP-${Date.now()}`,
        type: 'Utilities',
        amount: 420.5,
        comment: 'Electricity bill'
      });

    expect(created.status).toBe(201);
    expect(created.body.data.type).toBe('Utilities');
    expect(created.body.data.receiptNumber).toContain('EXP-');
    expenseId = created.body.data.id;

    const filtered = await request(app)
      .get('/api/finance/expenses')
      .query({ type: 'Utilities', dateFrom: '2026-07-01', dateTo: '2026-07-31' })
      .set('Authorization', `Bearer ${token}`);

    expect(filtered.status).toBe(200);
    expect(filtered.body.data.some((expense) => expense.id === expenseId)).toBe(true);

    const updated = await request(app)
      .patch(`/api/finance/expenses/${expenseId}`)
      .set('Authorization', `Bearer ${token}`)
      .send({
        date: '2026-07-07',
        receiptNumber: created.body.data.receiptNumber,
        type: 'Maintenance',
        amount: 500,
        comment: 'Generator maintenance'
      });

    expect(updated.status).toBe(200);
    expect(updated.body.data.type).toBe('Maintenance');
    expect(Number(updated.body.data.amount)).toBe(500);
  });
});
