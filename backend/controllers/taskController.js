const Task = require('../models/Task');
const { categories, priorities, statuses } = require('../models/taskOptions');

function escapeRegex(value) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

async function getTasks(req, res) {
  const { search, category, priority, status } = req.query;
  const filters = {};

  if (search !== undefined) {
    if (typeof search !== 'string' || search.length > 100) {
      return res.status(400).json({ message: 'search must be 100 characters or fewer.' });
    }

    if (search.trim()) {
      const expression = new RegExp(escapeRegex(search.trim()), 'i');
      filters.$or = [{ title: expression }, { description: expression }];
    }
  }

  const enumFilters = [
    ['category', category, categories],
    ['priority', priority, priorities],
    ['status', status, statuses],
  ];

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

  const tasks = await Task.find(filters).sort({ createdAt: -1 });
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
  const task = await Task.create(req.body);
  return res.status(201).json({ task });
}

async function updateTask(req, res) {
  const task = await Task.findByIdAndUpdate(req.params.id, req.body, {
    new: true,
    runValidators: true,
  });

  if (!task) {
    return res.status(404).json({ message: 'Task not found.' });
  }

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
