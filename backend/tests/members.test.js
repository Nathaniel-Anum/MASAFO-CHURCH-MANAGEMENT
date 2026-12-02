const jwt = require('jsonwebtoken');
const request = require('supertest');
const app = require('../src/app');
const { env } = require('../src/config/env');

function memberToken() {
  return jwt.sign({ sub: 'member-test-user', permissions: ['members:view', 'members:create', 'members:edit'] }, env.jwtSecret);
}

describe('member CRUD', () => {
  const email = `member-${Date.now()}@church.test`;
  const payload = {
    lastName: 'Testmember',
    otherNames: 'Church',
    gender: 'FEMALE',
    nationality: 'Ghanaian',
    phoneNumbers: [{ number: '0244000000', label: 'Mobile' }],
    email,
    maritalStatus: 'SINGLE',
    joinDate: '2026-06-20',
    ministry: 'Choir',
    groupIds: [],
    relatives: []
  };
  let memberId;

  it('creates, searches, updates, and deletes a member', async () => {
    const token = memberToken();
    const created = await request(app).post('/api/members').set('Authorization', `Bearer ${token}`).send(payload);

    expect(created.status).toBe(201);
    expect(created.body.data.membershipNumber).toMatch(/^CM-\d{4}-\d{4}$/);
    expect(created.body.data.phoneNumbers).toHaveLength(1);
    memberId = created.body.data.id;

    const listed = await request(app).get('/api/members').query({ search: 'Testmember' }).set('Authorization', `Bearer ${token}`);
    expect(listed.status).toBe(200);
    expect(listed.body.data.some((member) => member.id === memberId)).toBe(true);

    const updated = await request(app).patch(`/api/members/${memberId}`).set('Authorization', `Bearer ${token}`).send({ ...payload, ministry: 'Worship' });
    expect(updated.status).toBe(200);
    expect(updated.body.data.ministry).toBe('Worship');

    const deleted = await request(app).delete(`/api/members/${memberId}`).set('Authorization', `Bearer ${token}`);
    expect(deleted.status).toBe(204);
  });
});
