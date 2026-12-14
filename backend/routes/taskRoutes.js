const express = require('express');
const {
  getTasks,
  getTask,
  createTask,
  updateTask,
  deleteTask,
} = require('../controllers/taskController');
const validateTask = require('../middleware/validateTask');
const validateTaskId = require('../middleware/validateTaskId');

const router = express.Router();

router.param('id', validateTaskId);
router.route('/').get(getTasks).post(validateTask, createTask);
router
  .route('/:id')
  .get(getTask)
  .put(validateTask, updateTask)
  .delete(deleteTask);

module.exports = router;
