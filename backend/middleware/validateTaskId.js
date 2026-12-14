const mongoose = require('mongoose');

function validateTaskId(req, res, next, id) {
  const isObjectId = /^[a-f\d]{24}$/i.test(id) && mongoose.isValidObjectId(id);

  if (!isObjectId) {
    return res.status(400).json({ message: 'Invalid task ID.' });
  }

  return next();
}

module.exports = validateTaskId;
