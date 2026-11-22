// This file prints one short line for every request that arrives.
// Why: when something looks wrong, you can see which address the app called
// and whether the answer was successful.

// Log the method (GET/POST...), the address, and the answer time in milliseconds.
function requestLogger(req, res, next) {
  const startedAt = Date.now();

  // The "finish" event fires once the answer has been sent to the phone.
  res.on('finish', () => {
    const milliseconds = Date.now() - startedAt;
    console.log(
      '[ReStockly] ' + req.method + ' ' + req.originalUrl + ' -> ' + res.statusCode + ' (' + milliseconds + 'ms)'
    );
  });

  // Hand over to the next middleware or to the route itself.
  next();
}

module.exports = requestLogger;
