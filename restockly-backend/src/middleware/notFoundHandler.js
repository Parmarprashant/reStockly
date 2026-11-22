// This file answers requests for addresses we do not have.
// Why: without it, an unknown address would hang or return confusing HTML.
// A shopkeeper's app should always get a clear JSON message with status 404.

// Runs only when no route matched the requested address.
function notFoundHandler(req, res) {
  res.status(404).json({
    success: false,
    message: 'This address does not exist on the ReStockly server: ' + req.method + ' ' + req.originalUrl
  });
}

module.exports = notFoundHandler;
