const express = require('express');
const { authenticate, authorize } = require('../../middleware/authMiddleware');
const { permissions } = require('../../utils/permissions');

const router = express.Router();

router.get('/', authenticate, authorize(permissions.usersManage), (req, res) => {
  res.json({ data: [], meta: { total: 0 } });
});

router.get('/roles', authenticate, authorize(permissions.usersManage), (req, res) => {
  res.json({
    data: [
      'admin',
      'pastor',
      'finance_officer',
      'secretary',
      'group_leader',
      'attendance_officer',
      'content_manager',
      'viewer'
    ]
  });
});

module.exports = router;
