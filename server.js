require('dotenv').config();
const express = require('express');
const cors = require('cors');
const connectDB = require('./config/db');

const productRoutes = require('./routes/products');
const adminRoutes = require('./routes/admin');
const paymentRoutes = require('./routes/payment');
const orderRoutes = require('./routes/orders');
const customerRoutes = require('./routes/customers');
const setupRoutes = require('./routes/setup');

const app = express();

connectDB();

app.use(
  cors({
    origin: process.env.FRONTEND_URL || '*',
  })
);
app.use(express.json());

// Health check — used by UptimeRobot to keep Render awake, same pattern as BistalPower
app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', brand: 'Abbéa Skins', time: new Date().toISOString() });
});

app.use('/api/products', productRoutes);
app.use('/api/admin', adminRoutes);
app.use('/api/payment', paymentRoutes);
app.use('/api/orders', orderRoutes);
app.use('/api/customers', customerRoutes);
app.use('/api/setup', setupRoutes);

app.use((req, res) => {
  res.status(404).json({ message: 'Route not found.' });
});

const PORT = process.env.PORT || 8080;
app.listen(PORT, () => {
  console.log(`Abbéa Skins API running on port ${PORT}`);
});
