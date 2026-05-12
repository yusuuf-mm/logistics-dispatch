const pool = require('../config/db');

// Create delivery
const createDelivery = async (req, res) => {
  const { driver_id, dispatcher_id, eta } = req.body;
  try {
    const result = await pool.query(
      `INSERT INTO deliveries (driver_id, dispatcher_id, eta, status, last_status_update)
       VALUES ($1, $2, $3, 'pending', NOW())
       RETURNING *`,
      [driver_id, dispatcher_id, eta]
    );
    res.status(201).json(result.rows[0]);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

// Get all deliveries
const getDeliveries = async (req, res) => {
  try {
    const result = await pool.query(
      `SELECT * FROM deliveries ORDER BY created_at DESC`
    );
    res.json(result.rows);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

// Get single delivery
const getDelivery = async (req, res) => {
  const { id } = req.params;
  try {
    const result = await pool.query(
      `SELECT * FROM deliveries WHERE id = $1`,
      [id]
    );
    if (!result.rows.length) {
      return res.status(404).json({ error: 'Delivery not found' });
    }
    res.json(result.rows[0]);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

// Update delivery status
const updateDeliveryStatus = async (req, res) => {
  const { id } = req.params;
  const { status } = req.body;

  const validStatuses = [
    'pending', 'assigned', 'in_transit',
    'delayed', 'escalated', 'delivered',
    'failed', 'cancelled'
  ];

  if (!validStatuses.includes(status)) {
    return res.status(400).json({ error: 'Invalid status' });
  }

  try {
    const result = await pool.query(
      `UPDATE deliveries 
       SET status = $1, last_status_update = NOW()
       WHERE id = $2
       RETURNING *`,
      [status, id]
    );
    if (!result.rows.length) {
      return res.status(404).json({ error: 'Delivery not found' });
    }
    res.json(result.rows[0]);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

// Record failed attempt
const recordFailedAttempt = async (req, res) => {
  const { id } = req.params;
  try {
    const result = await pool.query(
      `UPDATE deliveries
       SET failed_attempts = failed_attempts + 1,
           status = 'failed',
           last_status_update = NOW()
       WHERE id = $1
       RETURNING *`,
      [id]
    );
    if (!result.rows.length) {
      return res.status(404).json({ error: 'Delivery not found' });
    }
    res.json(result.rows[0]);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

module.exports = {
  createDelivery,
  getDeliveries,
  getDelivery,
  updateDeliveryStatus,
  recordFailedAttempt
};
