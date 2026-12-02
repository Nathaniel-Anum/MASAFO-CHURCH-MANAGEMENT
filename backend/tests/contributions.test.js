const jwt = require('jsonwebtoken');
const request = require('supertest');
const app = require('../src/app');
const { env } = require('../src/config/env');

function contributionToken() {
  return jwt.sign({ sub: 'contribution-test-user', permissions: ['contributions:view', 'contributions:create'] }, env.jwtSecret);
}

describe('contribution CRUD and pledge confirmation', () => {
  const token = contributionToken();
  let pledgeId;

  it('creates contributions with receipts and confirms pledge payments', async () => {
    const thanksgiving = await request(app)
      .post('/api/finance/contributions')
      .set('Authorization', `Bearer ${token}`)
      .send({
        category: 'THANKSGIVING',
        date: '2026-07-06',
        name: 'Ama Mensah',
        phone: '0244000000',
        description: 'Thanksgiving seed',
        amount: 250
      });

    expect(thanksgiving.status).toBe(201);
    expect(thanksgiving.body.data.receiptNumber).toMatch(/^THA-\d{4}-\d{5}$/);

    const pledge = await request(app)
      .post('/api/finance/contributions')
      .set('Authorization', `Bearer ${token}`)
      .send({
        category: 'PLEDGE',
        date: '2026-07-06',
        name: 'Kojo Mensah',
        phone: '0244111000',
        amount: 1000,
        dueDate: '2026-08-06',
        description: 'Building pledge'
      });

    expect(pledge.status).toBe(201);
    expect(pledge.body.data.pledgeStatus).toBe('UNPAID');
    pledgeId = pledge.body.data.id;

    const partPayment = await request(app)
      .post(`/api/finance/contributions/${pledgeId}/payments`)
      .set('Authorization', `Bearer ${token}`)
      .send({ amount: 300 });

    expect(partPayment.status).toBe(200);
    expect(partPayment.body.data.pledgeStatus).toBe('PART_PAID');
    expect(Number(partPayment.body.data.paidAmount)).toBe(300);

    const fullPayment = await request(app)
      .post(`/api/finance/contributions/${pledgeId}/payments`)
      .set('Authorization', `Bearer ${token}`)
      .send({ amount: 700 });

    expect(fullPayment.status).toBe(200);
    expect(fullPayment.body.data.pledgeStatus).toBe('FULLY_PAID');
    expect(Number(fullPayment.body.data.paidAmount)).toBe(1000);
  });
});
