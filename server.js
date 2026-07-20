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

// Accept the real domain with or without "www.", plus the Render frontend
// URL as a fallback — a single exact-match FRONTEND_URL is too brittle,
// since hosts commonly serve both www and non-www as separate origins.
const configuredUrl = (process.env.FRONTEND_URL || '').replace(/\/$/, '');
const allowedOrigins = new Set(
  [
    configuredUrl,
    configuredUrl.replace('https://', 'https://www.'),
    configuredUrl.replace('https://www.', 'https://'),
    'https://abbea-skins-frontend.onrender.com',
  ].filter(Boolean)
);

app.use(
  cors({
    origin: (origin, callback) => {
      // No origin (e.g. Postman, curl, server-to-server) or an allowed one — let it through.
      if (!origin || !configuredUrl || configuredUrl === '*' || allowedOrigins.has(origin)) {
        return callback(null, true);
      }
      callback(new Error('Not allowed by CORS'));
    },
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
