const express = require('express');
require('dotenv').config();
require('./config/db');

const app = express();
app.use(express.json());

// Routes
const deliveryRoutes = require('./routes/deliveries');
const escalationRoutes = require('./routes/escalations');
const notificationRoutes = require('./routes/notifications');

app.use('/api/deliveries', deliveryRoutes);
app.use('/api/escalations', escalationRoutes);
app.use('/api/notifications', notificationRoutes);

app.get('/', (req, res) => res.json({
  message: 'Logistics Dispatch API running'
}));

// Start cron job
const { startEscalationJob } = require('./jobs/escalationJob');
startEscalationJob();

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
});

// TEMP: Manual trigger for testing — remove before production
const { runEscalationCheck } = require('./jobs/escalationJob');
app.post('/api/test/run-escalation', async (req, res) => {
  await runEscalationCheck();
  res.json({ message: 'Escalation check triggered manually' });
});

module.exports = app;
