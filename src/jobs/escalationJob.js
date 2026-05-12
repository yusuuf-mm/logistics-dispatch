const cron = require('node-cron');
const pool = require('../config/db');

const runEscalationCheck = async () => {
  console.log(`[${new Date().toISOString()}] Running escalation check...`);

  try {
    // Fetch all active deliveries that are not yet escalated
    const { rows: deliveries } = await pool.query(
      `SELECT * FROM deliveries
       WHERE is_escalated = false
       AND status NOT IN ('delivered', 'cancelled', 'escalated')`
    );

    console.log(`Found ${deliveries.length} active deliveries to check`);

    for (const delivery of deliveries) {
      const now = new Date();
      let reason = null;
      let severity = 1;

      // Trigger 1: Overdue by 30 minutes
      if (delivery.eta) {
        const eta = new Date(delivery.eta);
        const overdueMinutes = (now - eta) / (1000 * 60);
        if (overdueMinutes >= 30) {
          reason = 'overdue_by_30_mins';
          severity = 1;
        }
      }

      // Trigger 2: Stale status — no update for 2 hours
      if (!reason && delivery.last_status_update) {
        const lastUpdate = new Date(delivery.last_status_update);
        const staleHours = (now - lastUpdate) / (1000 * 60 * 60);
        if (
          staleHours >= 2 &&
          ['assigned', 'in_transit'].includes(delivery.status)
        ) {
          reason = 'stale_status';
          severity = 2;
        }
      }

      // Trigger 3: Repeated failures
      if (!reason && delivery.failed_attempts >= 2) {
        reason = 'repeated_failure';
        severity = 3;
      }

      // If no trigger matched, skip
      if (!reason) continue;

      // Escalate — wrapped in transaction
      const client = await pool.connect();
      try {
        await client.query('BEGIN');

        // Create escalation record
        const { rows: escalationRows } = await client.query(
          `INSERT INTO escalations (delivery_id, reason, severity, status)
           VALUES ($1, $2, $3, 'open')
           RETURNING *`,
          [delivery.id, reason, severity]
        );

        const escalation = escalationRows[0];

        // Mark delivery as escalated
        await client.query(
          `UPDATE deliveries
           SET is_escalated = true, status = 'escalated'
           WHERE id = $1`,
          [delivery.id]
        );

        // Create notifications based on severity
        const messages = {
          1: `Delivery ${delivery.id} is overdue by 30+ minutes.`,
          2: `Delivery ${delivery.id} has had no status update for 2+ hours.`,
          3: `Delivery ${delivery.id} has failed ${delivery.failed_attempts} times.`,
        };

        const message = messages[severity];

        // Get users to notify based on severity level
        let roleFilter = ['dispatcher'];
        if (severity >= 2) roleFilter.push('operations_manager');
        if (severity >= 3) roleFilter.push('admin');

        const { rows: usersToNotify } = await client.query(
          `SELECT id FROM users WHERE role = ANY($1)`,
          [roleFilter]
        );

        for (const user of usersToNotify) {
          await client.query(
            `INSERT INTO notifications 
             (user_id, escalation_id, message, is_read)
             VALUES ($1, $2, $3, false)`,
            [user.id, escalation.id, message]
          );
        }

        await client.query('COMMIT');
        console.log(`Escalated delivery ${delivery.id} — reason: ${reason}`);
      } catch (err) {
        await client.query('ROLLBACK');
        console.error(`Failed to escalate delivery ${delivery.id}:`, err.message);
      } finally {
        client.release();
      }
    }

    console.log(`[${new Date().toISOString()}] Escalation check complete`);
  } catch (err) {
    console.error('Escalation job error:', err.message);
  }
};

// Run every 5 minutes
const startEscalationJob = () => {
  cron.schedule('*/5 * * * *', runEscalationCheck);
  console.log('Escalation cron job scheduled — runs every 5 minutes');
};

module.exports = { startEscalationJob, runEscalationCheck };
