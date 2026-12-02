const express = require('express');
const { dashboardSummary } = require('../../controllers/dashboardController');
const { authenticate, authorize } = require('../../middleware/authMiddleware');
const { asyncHandler } = require('../../utils/asyncHandler');
const { permissions } = require('../../utils/permissions');

const router = express.Router();

router.get('/summary', authenticate, authorize(permissions.dashboardView), asyncHandler(dashboardSummary));

module.exports = router;
