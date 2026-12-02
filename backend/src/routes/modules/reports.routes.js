const express = require('express');
const { authenticate } = require('../../middleware/authMiddleware');

const router = express.Router();

router.get('/:type', authenticate, (req, res) => {
  res.json({
    data: {
      type: req.params.type,
      rows: []
    }
  });
});

module.exports = router;
