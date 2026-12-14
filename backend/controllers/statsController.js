const Category = require('../models/Category');
const Task = require('../models/Task');

function utcDayStart(date) {
  return new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate()));
}

function dateKey(date) {
  return date.toISOString().slice(0, 10);
}

async function getStats(req, res) {
  const today = utcDayStart(new Date());
  const tomorrow = new Date(today);
  tomorrow.setUTCDate(tomorrow.getUTCDate() + 1);
  const weekStart = new Date(today);
  weekStart.setUTCDate(weekStart.getUTCDate() - 6);
  const upcomingEnd = new Date(tomorrow);
  upcomingEnd.setUTCDate(upcomingEnd.getUTCDate() + 7);

  const [
    statusCounts,
    categoryCounts,
    categories,
    overdue,
    dueToday,
    upcomingDeadlines,
    weeklyCounts,
  ] = await Promise.all([
    Task.aggregate([
      { $group: { _id: '$status', count: { $sum: 1 } } },
    ]),
    Task.aggregate([
      {
        $group: {
          _id: '$category',
          total: { $sum: 1 },
          completed: {
            $sum: { $cond: [{ $eq: ['$status', 'Completed'] }, 1, 0] },
          },
        },
      },
    ]),
    Category.find().select('name color'),
    Task.countDocuments({
      status: { $ne: 'Completed' },
      dueDate: { $lt: today },
    }),
    Task.countDocuments({
      status: { $ne: 'Completed' },
      dueDate: { $gte: today, $lt: tomorrow },
    }),
    Task.find({
      status: { $ne: 'Completed' },
      dueDate: { $gte: today, $lt: upcomingEnd },
    })
      .sort({ dueDate: 1 })
      .limit(8)
      .select('title category priority status dueDate'),
    Task.aggregate([
      {
        $match: {
          status: 'Completed',
          completedAt: { $gte: weekStart, $lt: tomorrow },
        },
      },
      {
        $group: {
          _id: {
            $dateToString: { format: '%Y-%m-%d', date: '$completedAt', timezone: 'UTC' },
          },
          count: { $sum: 1 },
        },
      },
    ]),
  ]);

  const countByStatus = new Map(statusCounts.map(({ _id, count }) => [_id, count]));
  const total = statusCounts.reduce((sum, item) => sum + item.count, 0);
  const pending = countByStatus.get('Pending') || 0;
  const inProgress = countByStatus.get('In Progress') || 0;
  const completed = countByStatus.get('Completed') || 0;
  const groupedByCategory = new Map(categoryCounts.map(({ _id, ...counts }) => [_id, counts]));
  const categoryStats = categories.map((category) => {
    const counts = groupedByCategory.get(category.name) || { total: 0, completed: 0 };
    groupedByCategory.delete(category.name);
    return {
      category: category.name,
      color: category.color,
      count: counts.total,
      total: counts.total,
      completed: counts.completed,
      completionPercentage: counts.total ? Math.round((counts.completed / counts.total) * 100) : 0,
    };
  });
  for (const [name, counts] of groupedByCategory) {
    categoryStats.push({
      category: name,
      color: '#9695aa',
      count: counts.total,
      total: counts.total,
      completed: counts.completed,
      completionPercentage: counts.total ? Math.round((counts.completed / counts.total) * 100) : 0,
    });
  }
  const weeklyCountByDate = new Map(weeklyCounts.map(({ _id, count }) => [_id, count]));
  const weeklyProductivity = Array.from({ length: 7 }, (_, index) => {
    const date = new Date(weekStart);
    date.setUTCDate(date.getUTCDate() + index);
    return {
      date: dateKey(date),
      label: new Intl.DateTimeFormat('en', { weekday: 'short', timeZone: 'UTC' }).format(date),
      completed: weeklyCountByDate.get(dateKey(date)) || 0,
    };
  });

  return res.json({
    today: dateKey(today),
    total,
    pending,
    inProgress,
    completed,
    completionPercentage: total === 0 ? 0 : Math.round((completed / total) * 100),
    overdue,
    dueToday,
    upcomingDeadlines,
    statusDistribution: [
      { status: 'Pending', count: pending },
      { status: 'In Progress', count: inProgress },
      { status: 'Completed', count: completed },
    ],
    categoryStats,
    weeklyProductivity,
  });
}

module.exports = { getStats };
