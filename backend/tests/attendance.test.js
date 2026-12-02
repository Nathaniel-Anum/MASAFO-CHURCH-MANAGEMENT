const jwt = require('jsonwebtoken');
const request = require('supertest');
const app = require('../src/app');
const { env } = require('../src/config/env');

function attendanceToken() {
  return jwt.sign({
    sub: 'attendance-test-user',
    permissions: ['attendance:view', 'attendance:create', 'members:view', 'members:create', 'members:edit']
  }, env.jwtSecret);
}

describe('attendance CRUD', () => {
  const token = attendanceToken();
  const email = `attendance-member-${Date.now()}@church.test`;
  let memberId;
  let sessionId;

  it('creates, filters, updates, and deletes attendance sessions with member records', async () => {
    const member = await request(app)
      .post('/api/members')
      .set('Authorization', `Bearer ${token}`)
      .send({
        lastName: 'Attendance',
        otherNames: 'Member',
        gender: 'MALE',
        nationality: 'Ghana',
        phoneNumbers: [{ number: '0244888000', label: 'Mobile' }],
        email,
        maritalStatus: 'SINGLE',
        joinDate: '2026-07-01',
        ministry: 'Choir',
        groupIds: [],
        relatives: []
      });

    expect(member.status).toBe(201);
    memberId = member.body.data.id;

    const created = await request(app)
      .post('/api/attendance/sessions')
      .set('Authorization', `Bearer ${token}`)
      .send({
        sessionDate: '2026-07-06',
        description: 'Sunday Service',
        headCount: 120,
        comments: 'Strong attendance',
        type: 'SERVICE',
        memberAttendance: [{ memberId, present: true, notes: 'Sat in front row' }]
      });

    expect(created.status).toBe(201);
    expect(created.body.data.description).toBe('Sunday Service');
    expect(created.body.data.records).toHaveLength(1);
    sessionId = created.body.data.id;

    const filtered = await request(app)
      .get('/api/attendance')
      .query({ type: 'SERVICE', dateFrom: '2026-07-01', dateTo: '2026-07-31' })
      .set('Authorization', `Bearer ${token}`);

    expect(filtered.status).toBe(200);
    expect(filtered.body.data.some((session) => session.id === sessionId)).toBe(true);

    const updated = await request(app)
      .patch(`/api/attendance/sessions/${sessionId}`)
      .set('Authorization', `Bearer ${token}`)
      .send({
        sessionDate: '2026-07-06',
        description: 'Sunday Celebration',
        headCount: 135,
        comments: '',
        type: 'SERVICE',
        memberAttendance: [{ memberId, present: false, notes: '' }]
      });

    expect(updated.status).toBe(200);
    expect(updated.body.data.description).toBe('Sunday Celebration');
    expect(updated.body.data.records[0].present).toBe(false);

    const deleted = await request(app).delete(`/api/attendance/sessions/${sessionId}`).set('Authorization', `Bearer ${token}`);
    expect(deleted.status).toBe(204);
    sessionId = null;
  });

  afterEach(async () => {
    if (sessionId) {
      await request(app).delete(`/api/attendance/sessions/${sessionId}`).set('Authorization', `Bearer ${token}`);
      sessionId = null;
    }

    if (memberId) {
      await request(app).delete(`/api/members/${memberId}`).set('Authorization', `Bearer ${token}`);
      memberId = null;
    }
  });
});
