require('dotenv').config();
const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');
const cron = require('node-cron');
const { fetchAndCacheData } = require('./services/dataFetcher');
const dataRoutes = require('./routes/data');

const app = express();
const PORT = process.env.PORT || 5000;

// --- Middleware ---
// Enable CORS for your Next.js app (assuming it runs on localhost:3000)
app.use(cors({
  origin: process.env.FE_URL || 'http://localhost:3000',
}));
app.use(express.json());

// --- Database Connection ---
mongoose.connect(process.env.MONGO_URI)
  .then(() => console.log('✅ MongoDB connected successfully!'))
  .catch((err) => console.error('❌ MongoDB connection error:', err));

// --- API Routes ---
app.use('/api/data', dataRoutes);

// --- Health Check Route ---
app.get('/', (req, res) => {
  res.send('MGNREGA Backend Server is running!');
});

// --- Scheduled Data Fetching ---
// Schedule to run at 2:00 AM every day
cron.schedule('0 2 * * *', () => {
  console.log('--- Running scheduled data fetch ---');
  fetchAndCacheData();
}, {
  timezone: "Asia/Kolkata" // Set to your timezone
});

// --- Start Server ---
app.listen(PORT, () => {
  console.log(`🚀 Server running on http://localhost:${PORT}`);
  
  // Optional: Run an initial fetch on server start
  // You might want to remove this in production if the server restarts often
  console.log('--- Running initial data fetch on server start ---');
  fetchAndCacheData();
});
