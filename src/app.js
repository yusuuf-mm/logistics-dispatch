const express = require('express');
require('dotenv').config();
const app = express();

app.use(express.json());

// Routes (we add these next)
app.get('/', (req, res) => res.json({ 
  message: 'Logistics Dispatch API running' 
}));

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
});

module.exports = app;
