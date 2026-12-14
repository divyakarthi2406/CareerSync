const Category = require('../models/Category');
const { priorities, statuses } = require('../models/taskOptions');

const allowedFields = new Set([
  'title',
  'description',
  'category',
  'priority',
  'status',
  'dueDate',
]);

async function validateTask(req, res, next) {
  try {
    const { body } = req;
    const isCreate = req.method === 'POST';

    if (!body || typeof body !== 'object' || Array.isArray(body)) {
      return res.status(400).json({ message: 'Request body must be a JSON object.' });
    }

    const unknownFields = Object.keys(body).filter((field) => !allowedFields.has(field));
    if (unknownFields.length > 0) {
      return res.status(400).json({
        message: `Unsupported field: ${unknownFields[0]}.`,
      });
    }

    if (isCreate && (typeof body.title !== 'string' || !body.title.trim())) {
      return res.status(400).json({ message: 'Title is required.' });
    }

    if (!isCreate && Object.keys(body).length === 0) {
      return res.status(400).json({ message: 'At least one task field is required.' });
    }

    if (body.title !== undefined) {
      if (typeof body.title !== 'string' || !body.title.trim()) {
        return res.status(400).json({ message: 'Title must be a non-empty string.' });
      }

      if (body.title.trim().length > 200) {
        return res.status(400).json({ message: 'Title must be 200 characters or fewer.' });
      }

      body.title = body.title.trim();
    }

    if (body.description !== undefined) {
      if (typeof body.description !== 'string') {
        return res.status(400).json({ message: 'Description must be a string.' });
      }

      if (body.description.length > 2000) {
        return res.status(400).json({ message: 'Description must be 2000 characters or fewer.' });
      }

      body.description = body.description.trim();
    }

    if (body.category !== undefined) {
      if (typeof body.category !== 'string' || !body.category.trim()) {
        return res.status(400).json({ message: 'category must be a non-empty category name.' });
      }

      const category = await Category.findOne({
        nameKey: body.category.trim().toLocaleLowerCase('en-US'),
      });

      if (!category) {
        return res.status(400).json({ message: 'Select an existing category.' });
      }

      body.category = category.name;
    }

    const enumFields = [['priority', priorities], ['status', statuses]];

    for (const [field, values] of enumFields) {
      if (body[field] !== undefined && !values.includes(body[field])) {
        return res.status(400).json({
          message: `${field} must be one of: ${values.join(', ')}.`,
        });
      }
    }

    if (body.dueDate !== undefined && body.dueDate !== null) {
      if (
        typeof body.dueDate !== 'string' ||
        Number.isNaN(Date.parse(body.dueDate))
      ) {
        return res.status(400).json({ message: 'dueDate must be a valid date or null.' });
      }
    }

    return next();
  } catch (error) {
    return next(error);
  }
}

module.exports = validateTask;
