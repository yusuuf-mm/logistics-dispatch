const express = require('express');
const router = express.Router();
const {
  createDelivery,
  getDeliveries,
  getDelivery,
  updateDeliveryStatus,
  recordFailedAttempt
} = require('../controllers/deliveryController');

router.post('/', createDelivery);
router.get('/', getDeliveries);
router.get('/:id', getDelivery);
router.patch('/:id/status', updateDeliveryStatus);
router.patch('/:id/failed-attempt', recordFailedAttempt);

module.exports = router;
