const jwt = require('jsonwebtoken');
const request = require('supertest');
const app = require('../src/app');
const { env } = require('../src/config/env');

function groupsToken() {
  return jwt.sign({ sub: 'group-test-user', permissions: ['groups:view'] }, env.jwtSecret);
}

describe('member group and ministry CRUD', () => {
  const token = groupsToken();
  const unique = Date.now();
  let ministryId;
  let groupId;

  it('creates, lists, updates, and deletes ministries and groups', async () => {
    const ministry = await request(app)
      .post('/api/groups')
      .set('Authorization', `Bearer ${token}`)
      .send({ name: `Choir ${unique}`, type: 'MINISTRY', leaderName: 'Aba Mensah' });

    expect(ministry.status).toBe(201);
    expect(ministry.body.data.type).toBe('MINISTRY');
    ministryId = ministry.body.data.id;

    const group = await request(app)
      .post('/api/groups')
      .set('Authorization', `Bearer ${token}`)
      .send({ name: `Young Adults ${unique}`, type: 'GROUP', meetingSchedule: 'Fridays' });

    expect(group.status).toBe(201);
    expect(group.body.data.type).toBe('GROUP');
    groupId = group.body.data.id;

    const ministries = await request(app).get('/api/groups').query({ type: 'MINISTRY' }).set('Authorization', `Bearer ${token}`);
    expect(ministries.status).toBe(200);
    expect(ministries.body.data.some((item) => item.id === ministryId)).toBe(true);
    expect(ministries.body.data.every((item) => item.type === 'MINISTRY')).toBe(true);

    const updated = await request(app)
      .patch(`/api/groups/${groupId}`)
      .set('Authorization', `Bearer ${token}`)
      .send({ name: `Young Adults Updated ${unique}`, type: 'GROUP', description: 'Small group' });

    expect(updated.status).toBe(200);
    expect(updated.body.data.name).toBe(`Young Adults Updated ${unique}`);

    const deletedGroup = await request(app).delete(`/api/groups/${groupId}`).set('Authorization', `Bearer ${token}`);
    expect(deletedGroup.status).toBe(204);
    groupId = null;

    const deletedMinistry = await request(app).delete(`/api/groups/${ministryId}`).set('Authorization', `Bearer ${token}`);
    expect(deletedMinistry.status).toBe(204);
    ministryId = null;
  });

  afterEach(async () => {
    if (groupId) {
      await request(app).delete(`/api/groups/${groupId}`).set('Authorization', `Bearer ${token}`);
      groupId = null;
    }

    if (ministryId) {
      await request(app).delete(`/api/groups/${ministryId}`).set('Authorization', `Bearer ${token}`);
      ministryId = null;
    }
  });
});
