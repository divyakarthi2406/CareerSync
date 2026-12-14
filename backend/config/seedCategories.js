const Category = require('../models/Category');

const defaultCategories = [
  { name: 'DSA', color: '#9b7cf2' },
  { name: 'SQL', color: '#75a9e8' },
  { name: 'LeetCode', color: '#e5a56d' },
  { name: 'Aptitude', color: '#68c99e' },
  { name: 'GATE', color: '#dc8caf' },
  { name: 'Other', color: '#9695aa' },
];

async function seedCategories() {
  const operations = defaultCategories.map(({ name, color }) => ({
    updateOne: {
      filter: { nameKey: name.toLocaleLowerCase('en-US') },
      update: {
        $setOnInsert: {
          name,
          nameKey: name.toLocaleLowerCase('en-US'),
          color,
        },
      },
      upsert: true,
    },
  }));

  await Category.bulkWrite(operations);
}

module.exports = seedCategories;
