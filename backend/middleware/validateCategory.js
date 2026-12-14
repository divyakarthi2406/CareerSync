const Category = require('../models/Category');

const allowedFields = new Set(['name', 'color']);

async function validateCategory(req, res, next) {
  const { body } = req;

  if (!body || typeof body !== 'object' || Array.isArray(body)) {
    return res.status(400).json({ message: 'Request body must be a JSON object.' });
  }

  const unknownFields = Object.keys(body).filter((field) => !allowedFields.has(field));
  if (unknownFields.length) {
    return res.status(400).json({ message: `Unsupported field: ${unknownFields[0]}.` });
  }

  if (req.method === 'POST' && (typeof body.name !== 'string' || !body.name.trim())) {
    return res.status(400).json({ message: 'Category name is required.' });
  }

  if (req.method === 'PUT' && Object.keys(body).length === 0) {
    return res.status(400).json({ message: 'Provide a category name or color to update.' });
  }

  if (body.name !== undefined) {
    if (typeof body.name !== 'string' || !body.name.trim() || body.name.trim().length > 50) {
      return res.status(400).json({ message: 'Category name must contain 1 to 50 characters.' });
    }

    body.name = body.name.trim();
    const duplicate = await Category.findOne({
      nameKey: body.name.toLocaleLowerCase('en-US'),
      _id: { $ne: req.params.id || null },
    });

    if (duplicate) {
      return res.status(409).json({ message: 'A category with this name already exists.' });
    }
  }

  if (body.color !== undefined && (typeof body.color !== 'string' || !/^#[0-9a-fA-F]{6}$/.test(body.color))) {
    return res.status(400).json({ message: 'Category color must be a six-digit hex color.' });
  }

  return next();
}

module.exports = validateCategory;
