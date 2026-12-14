function errorHandler(error, req, res, next) {
  if (res.headersSent) {
    return next(error);
  }

  if (error.name === 'ValidationError' || error.name === 'CastError') {
    return res.status(400).json({ message: error.message });
  }

  if (error.code === 11000) {
    return res.status(409).json({ message: 'A task with these values already exists.' });
  }

  const statusCode = error.statusCode || error.status || 500;
  const message = statusCode >= 500 ? 'Internal server error.' : error.message;

  return res.status(statusCode).json({ message });
}

module.exports = errorHandler;
