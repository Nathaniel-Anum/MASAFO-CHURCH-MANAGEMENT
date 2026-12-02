const jwt = require('jsonwebtoken');
const request = require('supertest');
const app = require('../src/app');
const { env } = require('../src/config/env');

function visitorToken() {
  return jwt.sign({ sub: 'visitor-test-user', permissions: ['visitors:view', 'visitors:create'] }, env.jwtSecret);
}

describe('visitor CRUD', () => {
  const token = visitorToken();
  const email = `visitor-${Date.now()}@church.test`;
  const payload = {
    lastName: 'Visitor',
    otherNames: 'Ama',
    visitDate: '2026-07-06',
    residence: 'East Legon',
    nationality: 'Ghana',
    phone: '0244999000',
    email,
    postalAddress: 'P.O. Box 123',
    program: 'Sunday Service',
    church: 'Grace Chapel',
    notes: 'Met after service'
  };
  let visitorId;

  it('creates, lists, updates, and deletes a visitor', async () => {
    const created = await request(app).post('/api/visitors').set('Authorization', `Bearer ${token}`).send(payload);

    expect(created.status).toBe(201);
    expect(created.body.data.firstName).toBe(payload.otherNames);
    expect(created.body.data.visitDate).toContain('2026-07-06');
    expect(created.body.data.program).toBe(payload.program);
    visitorId = created.body.data.id;

    const listed = await request(app).get('/api/visitors').query({ search: email }).set('Authorization', `Bearer ${token}`);
    expect(listed.status).toBe(200);
    expect(listed.body.data.some((visitor) => visitor.id === visitorId)).toBe(true);

    const updated = await request(app).patch(`/api/visitors/${visitorId}`).set('Authorization', `Bearer ${token}`).send({ ...payload, program: 'Bible Study' });
    expect(updated.status).toBe(200);
    expect(updated.body.data.program).toBe('Bible Study');

    const deleted = await request(app).delete(`/api/visitors/${visitorId}`).set('Authorization', `Bearer ${token}`);
    expect(deleted.status).toBe(204);
    visitorId = null;
  });

  afterEach(async () => {
    if (visitorId) {
      await request(app).delete(`/api/visitors/${visitorId}`).set('Authorization', `Bearer ${token}`);
      visitorId = null;
    }
  });
});
