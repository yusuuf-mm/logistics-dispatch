const express = require('express');
const router = express.Router();
const {
  getEscalations,
  getEscalationByDelivery,
  resolveEscalation
} = require('../controllers/escalationController');

router.get('/', getEscalations);
router.get('/:deliveryId', getEscalationByDelivery);
router.patch('/:id/resolve', resolveEscalation);

module.exports = router;
