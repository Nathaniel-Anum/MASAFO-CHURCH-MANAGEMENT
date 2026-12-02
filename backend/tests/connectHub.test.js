const jwt = require('jsonwebtoken');
const request = require('supertest');
const app = require('../src/app');
const { env } = require('../src/config/env');

function connectHubToken() {
  return jwt.sign({ sub: 'connect-hub-test-user', permissions: ['dashboard:view'] }, env.jwtSecret);
}

describe('connect hub events and announcements', () => {
  const token = connectHubToken();

  it('creates and filters multi-day events', async () => {
    const created = await request(app)
      .post('/api/events')
      .set('Authorization', `Bearer ${token}`)
      .send({
        title: 'Youth Revival',
        startsAt: '2026-08-12T10:00:00.000Z',
        endsAt: '2026-08-14T18:00:00.000Z',
        notes: 'Three day youth revival'
      });

    expect(created.status).toBe(201);
    expect(created.body.data.title).toBe('Youth Revival');

    const filtered = await request(app)
      .get('/api/events')
      .query({ dateFrom: '2026-08-13', dateTo: '2026-08-13' })
      .set('Authorization', `Bearer ${token}`);

    expect(filtered.status).toBe(200);
    expect(filtered.body.data.some((event) => event.id === created.body.data.id)).toBe(true);
  });

  it('creates and updates announcements', async () => {
    const created = await request(app)
      .post('/api/content/announcements')
      .set('Authorization', `Bearer ${token}`)
      .send({
        title: 'Prayer Week',
        message: 'Join us for prayer all week.',
        startsAt: '2026-09-01T08:00:00.000Z',
        endsAt: '2026-09-07T20:00:00.000Z'
      });

    expect(created.status).toBe(201);
    expect(created.body.data.message).toBe('Join us for prayer all week.');

    const updated = await request(app)
      .patch(`/api/content/announcements/${created.body.data.id}`)
      .set('Authorization', `Bearer ${token}`)
      .send({
        title: 'Prayer and Fasting Week',
        message: 'Join us for prayer and fasting all week.',
        startsAt: '2026-09-01T08:00:00.000Z',
        endsAt: '2026-09-07T20:00:00.000Z'
      });

    expect(updated.status).toBe(200);
    expect(updated.body.data.title).toBe('Prayer and Fasting Week');
  });
});
