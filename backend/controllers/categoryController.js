const mongoose = require('mongoose');
const Category = require('../models/Category');
const Task = require('../models/Task');

async function getCategories(req, res) {
  const categories = await Category.find().sort({ name: 1 }).select('name color createdAt updatedAt');
  return res.json({ categories });
}

async function createCategory(req, res) {
  const name = req.body.name.trim();

  try {
    const category = await Category.create({
      name,
      nameKey: name.toLocaleLowerCase('en-US'),
      color: req.body.color || '#8b75db',
    });

    return res.status(201).json({ category });
  } catch (error) {
    if (error.code === 11000) {
      return res.status(409).json({ message: 'A category with this name already exists.' });
    }

    throw error;
  }
}

async function updateCategory(req, res) {
  const session = await mongoose.startSession();
  let updatedCategory;

  try {
    await session.withTransaction(async () => {
      const category = await Category.findById(req.params.id).session(session);

      if (!category) {
        const error = new Error('Category not found.');
        error.statusCode = 404;
        throw error;
      }

      const previousName = category.name;
      const nextName = req.body.name === undefined ? previousName : req.body.name.trim();

      if (nextName !== previousName) {
        await Task.updateMany(
          { category: previousName },
          { $set: { category: nextName } },
          { session }
        );
        category.name = nextName;
        category.nameKey = nextName.toLocaleLowerCase('en-US');
      }

      if (req.body.color !== undefined) {
        category.color = req.body.color;
      }

      updatedCategory = await category.save({ session });
    });
  } catch (error) {
    if (error.code === 11000) {
      return res.status(409).json({ message: 'A category with this name already exists.' });
    }

    throw error;
  } finally {
    await session.endSession();
  }

  return res.json({ category: updatedCategory });
}

async function deleteCategory(req, res) {
  const category = await Category.findById(req.params.id);

  if (!category) {
    return res.status(404).json({ message: 'Category not found.' });
  }

  const inUse = await Task.exists({ category: category.name });

  if (inUse) {
    return res.status(409).json({
      message: 'This category is used by existing tasks and cannot be deleted.',
    });
  }

  await Category.findByIdAndDelete(category._id);
  return res.json({ message: 'Category deleted successfully.' });
}

module.exports = {
  getCategories,
  createCategory,
  updateCategory,
  deleteCategory,
};
