// This file starts the ReStockly backend.
// Why: it opens the network port FIRST, then connects to MongoDB in the
// background. That way /health answers immediately even if MongoDB is down,
// which makes it easy to test while you are still learning.

const app = require('./app');
const { connectToDatabase } = require('./config/database');
const { port, nodeEnv } = require('./config/env');

// Open the port and tell the developer where to find the server.
const server = app.listen(port, () => {
  console.log('[ReStockly] Backend running in ' + nodeEnv + ' mode');
  console.log('[ReStockly] Health check: http://localhost:' + port + '/health');
});

// Connect to MongoDB, but do NOT wait for it: retries happen in the background.
connectToDatabase();

// Close the server nicely when you press Ctrl+C, so the port is freed.
function shutDown(signal) {
  console.log('[ReStockly] ' + signal + ' received. Closing server...');
  server.close(() => {
    console.log('[ReStockly] Server closed.');
    process.exit(0);
  });
}

process.on('SIGINT', () => shutDown('SIGINT'));
process.on('SIGTERM', () => shutDown('SIGTERM'));
