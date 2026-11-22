// This file answers "is the ReStockly backend alive and healthy?".
// Why: the mobile app and our own tests can call it to check that the server
// is reachable, and it also tells us whether MongoDB is connected.

const mongoose = require('mongoose');
const { getDatabaseStatus } = require('../config/database');
const { nodeEnv } = require('../config/env');
const packageInfo = require('../../package.json');

// Reply with a small status report. Status 200 means everything responded.
function getHealth(req, res) {
  res.status(200).json({
    success: true,
    message: 'ReStockly backend is running',
    service: 'ReStockly API',
    version: packageInfo.version,
    environment: nodeEnv,
    database: getDatabaseStatus(),
    databaseName: mongoose.connection.name || null,
    time: new Date().toISOString()
  });
}

module.exports = { getHealth };
