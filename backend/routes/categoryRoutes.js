const express = require('express');
const mongoose = require('mongoose');
const {
  getCategories,
  createCategory,
  updateCategory,
  deleteCategory,
} = require('../controllers/categoryController');
const validateCategory = require('../middleware/validateCategory');

const router = express.Router();

router.param('id', (req, res, next, id) => {
  if (!mongoose.isValidObjectId(id)) {
    return res.status(400).json({ message: 'Invalid category ID.' });
  }

  return next();
});

router.route('/').get(getCategories).post(validateCategory, createCategory);
router
  .route('/:id')
  .put(validateCategory, updateCategory)
  .delete(deleteCategory);

module.exports = router;
