'use strict';

require('dotenv').config();

const express        = require('express');
const cors           = require('cors');
const morgan         = require('morgan');
const { testConnection, initializeDatabase } = require('./config/db');
const profileRoutes  = require('./routes/profileRoutes');

const app  = express();
const PORT = process.env.PORT || 3000;

// ─── Middleware ───────────────────────────────────────────────────────────────
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(morgan(process.env.NODE_ENV === 'production' ? 'combined' : 'dev'));

// ─── Health Check ─────────────────────────────────────────────────────────────
app.get('/api/health', (_req, res) => {
  res.status(200).json({
    success: true,
    message: 'GitHub Profile Analyzer API is running.',
    timestamp: new Date().toISOString(),
    version: '1.0.0',
  });
});

// ─── Routes ───────────────────────────────────────────────────────────────────
app.use('/api/profiles', profileRoutes);

// ─── 404 Handler ─────────────────────────────────────────────────────────────
app.use((_req, res) => {
  res.status(404).json({
    success: false,
    error: 'Route not found. Check the README for available endpoints.',
  });
});

// ─── Global Error Handler ─────────────────────────────────────────────────────
// eslint-disable-next-line no-unused-vars
app.use((err, _req, res, _next) => {
  console.error('[Global Error]', err);
  res.status(500).json({
    success: false,
    error: 'An unexpected error occurred.',
  });
});

// ─── Bootstrap ────────────────────────────────────────────────────────────────
(async () => {
  await testConnection();       // 1. Confirm DB is reachable
  await initializeDatabase();   // 2. Create tables if they don't exist yet
  app.listen(PORT, () => {
    console.log(`🚀  Server running at http://localhost:${PORT}`);
    console.log(`    Health:   GET  http://localhost:${PORT}/api/health`);
    console.log(`    Analyze:  POST http://localhost:${PORT}/api/profiles/analyze/:username`);
    console.log(`    List:     GET  http://localhost:${PORT}/api/profiles`);
    console.log(`    Single:   GET  http://localhost:${PORT}/api/profiles/:username`);
    console.log(`    Delete:   DEL  http://localhost:${PORT}/api/profiles/:username`);
  });
})();

module.exports = app;
