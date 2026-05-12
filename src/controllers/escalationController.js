const pool = require('../config/db');

// Get all escalations with filtering and pagination
const getEscalations = async (req, res) => {
  const { status, page = 1, limit = 20 } = req.query;
  const offset = (page - 1) * limit;

  try {
    let query = `SELECT * FROM escalations`;
    const params = [];

    if (status) {
      params.push(status);
      query += ` WHERE status = $1`;
    }

    query += ` ORDER BY created_at DESC LIMIT $${params.length + 1} OFFSET $${params.length + 2}`;
    params.push(limit, offset);

    const result = await pool.query(query, params);
    res.json(result.rows);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

// Get escalation by delivery ID
const getEscalationByDelivery = async (req, res) => {
  const { deliveryId } = req.params;
  try {
    const result = await pool.query(
      `SELECT * FROM escalations WHERE delivery_id = $1`,
      [deliveryId]
    );
    if (!result.rows.length) {
      return res.status(404).json({ error: 'No escalation found for this delivery' });
    }
    res.json(result.rows);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

// Resolve escalation
const resolveEscalation = async (req, res) => {
  const { id } = req.params;
  const { resolved_by, note } = req.body;

  try {
    const result = await pool.query(
      `UPDATE escalations
       SET status = 'resolved',
           resolved_by = $1,
           resolution_note = $2
       WHERE id = $3
       RETURNING *`,
      [resolved_by, note, id]
    );
    if (!result.rows.length) {
      return res.status(404).json({ error: 'Escalation not found' });
    }
    res.json(result.rows[0]);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

module.exports = {
  getEscalations,
  getEscalationByDelivery,
  resolveEscalation
};
