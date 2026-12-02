const { getDashboardSummary } = require('../services/dashboardService');

async function dashboardSummary(req, res) {
  const summary = await getDashboardSummary();
  res.json({ data: summary });
}

module.exports = { dashboardSummary };
