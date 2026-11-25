// This file is the ONE place where errors are turned into replies.
// Why: if each route handled its own errors, some errors would leak odd details
// to the phone. Here every error becomes the same simple JSON shape.

// Express calls this file whenever a route uses next(error) or crashes.
// The four parameters are required: Express only treats it as an error handler
// when all four are present, so "next" stays even though we do not use it.
function errorHandler(error, req, res, next) {
  let statusCode = error.statusCode || 500;
  let message = error.message || 'Something went wrong. Please try again.';

  // The phone sent broken JSON. This is the phone's mistake, so answer 400.
  if (error.type === 'entity.parse.failed') {
    statusCode = 400;
    message = 'The data sent to ReStockly was not valid JSON.';
  }

  // Mongoose refused to save data because a required field was missing or wrong.
  if (error.name === 'ValidationError') {
    statusCode = 400;
    message = 'Some required information is missing or invalid.';
  }

  // Two records tried to use the same unique value, for example the same phone
  // number twice. 409 means "this already exists", which is clearer than a 500.
  if (error.code === 11000) {
    statusCode = 409;
    message = 'This record already exists.';
  }

  // Log the full error so WE can fix it, but never log secrets.
  console.error('[ReStockly] Error on ' + req.method + ' ' + req.originalUrl + ': ' + error.message);

  res.status(statusCode).json({
    success: false,
    message: message
  });
}

module.exports = errorHandler;

