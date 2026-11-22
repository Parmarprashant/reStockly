// This file connects the backend to MongoDB.
// Why: the internet and the database can be slow or down, so we try again and
// again instead of crashing the whole server on the first failure.

const mongoose = require('mongoose');
const { mongoUri, mongoRetrySeconds } = require('./env');

// Mongoose numbers describe the connection. These labels make logs readable.
const CONNECTION_STATES = ['disconnected', 'connected', 'connecting', 'disconnecting'];

let attemptNumber = 0;

// Wait for a number of seconds. Used between failed connection attempts.
function wait(seconds) {
  return new Promise((resolve) => setTimeout(resolve, seconds * 1000));
}

// Give a simple word for the current connection state, used by the /health route.
function getDatabaseStatus() {
  return CONNECTION_STATES[mongoose.connection.readyState] || 'unknown';
}

// Keep trying to connect to MongoDB until it works, waiting between attempts.
async function connectToDatabase() {
  while (true) {
    attemptNumber = attemptNumber + 1;
    try {
      await mongoose.connect(mongoUri, { serverSelectionTimeoutMS: 5000 });
      console.log('[ReStockly] MongoDB connected to database: ' + mongoose.connection.name);
      return;
    } catch (error) {
      console.error('[ReStockly] MongoDB attempt ' + attemptNumber + ' failed: ' + error.message);
      console.log('[ReStockly] Trying again in ' + mongoRetrySeconds + ' seconds...');
      await wait(mongoRetrySeconds);
    }
  }
}

module.exports = { connectToDatabase, getDatabaseStatus };
