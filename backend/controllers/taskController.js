const Task = require('../models/Task');
const Category = require('../models/Category');
const { priorities, statuses } = require('../models/taskOptions');

function escapeRegex(value) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

async function getTasks(req, res) {
  const { search, category, priority, status, sort = 'createdAt', order } = req.query;
  const filters = {};

  if (!['createdAt', 'dueDate', 'priority'].includes(sort)) {
    return res.status(400).json({ message: 'sort must be createdAt, dueDate, or priority.' });
  }

  if (order !== undefined && !['asc', 'desc'].includes(order)) {
    return res.status(400).json({ message: 'order must be asc or desc.' });
  }

  if (search !== undefined) {
    if (typeof search !== 'string' || search.length > 100) {
      return res.status(400).json({ message: 'search must be 100 characters or fewer.' });
    }

    if (search.trim()) {
      const expression = new RegExp(escapeRegex(search.trim()), 'i');
      filters.$or = [{ title: expression }, { description: expression }];
    }
  }

  if (category !== undefined) {
    if (typeof category !== 'string' || !category.trim()) {
      return res.status(400).json({ message: 'Invalid category filter.' });
    }

    const foundCategory = await Category.findOne({
      nameKey: category.trim().toLocaleLowerCase('en-US'),
    });

    if (!foundCategory) {
      return res.status(400).json({ message: 'Select an existing category filter.' });
    }

    filters.category = foundCategory.name;
  }

  const enumFilters = [['priority', priority, priorities], ['status', status, statuses]];

  for (const [field, value, allowedValues] of enumFilters) {
    if (value !== undefined) {
      if (typeof value !== 'string' || !allowedValues.includes(value)) {
        return res.status(400).json({
          message: `Invalid ${field} filter. Allowed values: ${allowedValues.join(', ')}.`,
        });
      }

      filters[field] = value;
    }
  }

  const direction = order === 'asc' ? 1 : -1;
  let tasks;

  if (sort === 'priority') {
    const priorityRanks = { Low: 1, Medium: 2, High: 3 };
    tasks = await Task.aggregate([
      { $match: filters },
      { $addFields: { priorityRank: { $switch: {
        branches: Object.entries(priorityRanks).map(([value, rank]) => ({
          case: { $eq: ['$priority', value] },
          then: rank,
        })),
        default: 0,
      } } } },
      { $sort: { priorityRank: direction, createdAt: -1 } },
      { $project: { priorityRank: 0 } },
    ]);
  } else {
    const sortDirection = order ? direction : sort === 'dueDate' ? 1 : -1;
    tasks = await Task.find(filters).sort({ [sort]: sortDirection, createdAt: -1 });
  }

  return res.json({ tasks });
}

async function getTask(req, res) {
  const task = await Task.findById(req.params.id);

  if (!task) {
    return res.status(404).json({ message: 'Task not found.' });
  }

  return res.json({ task });
}

async function createTask(req, res) {
  const taskData = { ...req.body };
  if (taskData.status === 'Completed') {
    taskData.completedAt = new Date();
  }
  const task = await Task.create(taskData);
  return res.status(201).json({ task });
}

async function updateTask(req, res) {
  const task = await Task.findById(req.params.id);

  if (!task) {
    return res.status(404).json({ message: 'Task not found.' });
  }

  const wasCompleted = task.status === 'Completed';
  Object.assign(task, req.body);

  if (task.status === 'Completed' && !wasCompleted) {
    task.completedAt = new Date();
  } else if (task.status !== 'Completed' && wasCompleted) {
    task.completedAt = null;
  }

  await task.save();
  return res.json({ task });
}

async function deleteTask(req, res) {
  const task = await Task.findByIdAndDelete(req.params.id);

  if (!task) {
    return res.status(404).json({ message: 'Task not found.' });
  }

  return res.json({ message: 'Task deleted successfully.' });
}

module.exports = {
  getTasks,
  getTask,
  createTask,
  updateTask,
  deleteTask,
};
