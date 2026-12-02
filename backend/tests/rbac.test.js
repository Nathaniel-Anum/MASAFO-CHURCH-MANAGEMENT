const jwt = require('jsonwebtoken');
const request = require('supertest');
const app = require('../src/app');
const { env } = require('../src/config/env');

function tokenWithPermissions(permissions) {
  return jwt.sign({ sub: 'test-user', permissions }, env.jwtSecret);
}

describe('role based access control', () => {
  it('requires authentication for dashboard summary', async () => {
    const response = await request(app).get('/api/dashboard/summary');

    expect(response.status).toBe(401);
  });

  it('denies dashboard summary without dashboard permission', async () => {
    const token = tokenWithPermissions([]);

    const response = await request(app)
      .get('/api/dashboard/summary')
      .set('Authorization', `Bearer ${token}`);

    expect(response.status).toBe(403);
  });

  it('allows dashboard summary with dashboard permission', async () => {
    const token = tokenWithPermissions(['dashboard:view']);

    const response = await request(app)
      .get('/api/dashboard/summary')
      .set('Authorization', `Bearer ${token}`);

    expect(response.status).toBe(200);
    expect(response.body.data.messaging.smsCreditBalance).toBe(0);
  });
});
