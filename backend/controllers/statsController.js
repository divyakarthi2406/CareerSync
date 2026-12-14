const Task = require('../models/Task');
const { categories } = require('../models/taskOptions');

async function getStats(req, res) {
  const [total, pending, inProgress, completed, categoryCounts] = await Promise.all([
    Task.countDocuments(),
    Task.countDocuments({ status: 'Pending' }),
    Task.countDocuments({ status: 'In Progress' }),
    Task.countDocuments({ status: 'Completed' }),
    Task.aggregate([
      { $group: { _id: '$category', count: { $sum: 1 } } },
    ]),
  ]);

  const countsByCategory = new Map(
    categoryCounts.map(({ _id, count }) => [_id, count])
  );
  const categoryStats = categories.map((category) => ({
    category,
    count: countsByCategory.get(category) || 0,
  }));
  const completionPercentage = total === 0 ? 0 : Math.round((completed / total) * 100);

  return res.json({
    total,
    pending,
    inProgress,
    completed,
    completionPercentage,
    categoryStats,
  });
}

module.exports = { getStats };
