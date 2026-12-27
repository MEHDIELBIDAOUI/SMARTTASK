const express = require('express');
const {
  listTasks,
  getTaskById,
  createTask,
  updateTask,
  updateTaskStatus,
  deleteTask,
} = require('../controllers/taskController');
const { listComments, addComment, deleteComment } = require('../controllers/commentController');
const authenticate = require('../middleware/auth');
const validate = require('../middleware/validate');
const { idParamSchema } = require('../validators/authValidators');
const {
  createTaskSchema,
  updateTaskSchema,
  updateTaskStatusSchema,
  taskQuerySchema,
  createCommentSchema,
  commentParamSchema,
} = require('../validators/taskValidators');

const router = express.Router();

router.use(authenticate);

router.get('/', validate(taskQuerySchema, 'query'), listTasks);
router.get('/:id', validate(idParamSchema, 'params'), getTaskById);
router.post('/', validate(createTaskSchema), createTask);
router.put('/:id', validate(idParamSchema, 'params'), validate(updateTaskSchema), updateTask);
router.patch('/:id/status', validate(idParamSchema, 'params'), validate(updateTaskStatusSchema), updateTaskStatus);
router.delete('/:id', validate(idParamSchema, 'params'), deleteTask);

router.get('/:id/comments', validate(idParamSchema, 'params'), listComments);
router.post('/:id/comments', validate(idParamSchema, 'params'), validate(createCommentSchema), addComment);
router.delete('/:id/comments/:commentId', validate(commentParamSchema, 'params'), deleteComment);

module.exports = router;
