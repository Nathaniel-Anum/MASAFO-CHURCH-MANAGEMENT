const request = require('supertest');
const app = require('../src/app');

describe('auth endpoints', () => {
  it('rejects login requests with invalid email', async () => {
    const response = await request(app)
      .post('/api/auth/login')
      .send({ email: 'not-an-email', password: 'password123' });

    expect(response.status).toBe(400);
    expect(response.body.error.message).toBe('Validation failed');
  });

  it('rejects an unknown email address', async () => {
    const response = await request(app)
      .post('/api/auth/login')
      .send({ email: 'unknown@church.local', password: 'password123' });

    expect(response.status).toBe(401);
    expect(response.body.error.message).toBe('Invalid email or password');
  });

  it('rejects an incorrect password', async () => {
    const response = await request(app)
      .post('/api/auth/login')
      .send({ email: 'admin@church.local', password: 'wrong-password' });

    expect(response.status).toBe(401);
    expect(response.body.error.message).toBe('Invalid email or password');
  });

  it('returns a token for the seeded administrator', async () => {
    const response = await request(app)
      .post('/api/auth/login')
      .send({ email: 'admin@church.local', password: 'AdminPassword123' });

    expect(response.status).toBe(200);
    expect(response.body.data.token).toEqual(expect.any(String));
    expect(response.body.data.user.role).toBe('admin');
  });
});
