const express = require('express');
const { authenticate, authorize } = require('../../middleware/authMiddleware');
const { permissions } = require('../../utils/permissions');

const router = express.Router();

router.get('/sms-balance', authenticate, (req, res) => {
  res.json({ data: { balance: 0, unit: 'credits' } });
});

router.post('/send', authenticate, authorize(permissions.messagesSend), (req, res) => {
  res.status(202).json({ data: { id: 'pending-provider-id', status: 'queued', ...req.body } });
});

module.exports = router;
