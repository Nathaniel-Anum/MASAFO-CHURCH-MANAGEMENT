const express = require('express');
const authRoutes = require('./modules/auth.routes');
const dashboardRoutes = require('./modules/dashboard.routes');
const memberRoutes = require('./modules/members.routes');
const visitorRoutes = require('./modules/visitors.routes');
const groupRoutes = require('./modules/groups.routes');
const attendanceRoutes = require('./modules/attendance.routes');
const financeRoutes = require('./modules/finance.routes');
const messageRoutes = require('./modules/messages.routes');
const eventRoutes = require('./modules/events.routes');
const contentRoutes = require('./modules/content.routes');
const reportRoutes = require('./modules/reports.routes');
const userRoutes = require('./modules/users.routes');

const router = express.Router();

router.get('/health', (req, res) => {
  res.json({ status: 'ok', service: 'church-management-api' });
});

router.use('/auth', authRoutes);
router.use('/dashboard', dashboardRoutes);
router.use('/members', memberRoutes);
router.use('/visitors', visitorRoutes);
router.use('/groups', groupRoutes);
router.use('/attendance', attendanceRoutes);
router.use('/finance', financeRoutes);
router.use('/messages', messageRoutes);
router.use('/events', eventRoutes);
router.use('/content', contentRoutes);
router.use('/reports', reportRoutes);
router.use('/users', userRoutes);

module.exports = router;
