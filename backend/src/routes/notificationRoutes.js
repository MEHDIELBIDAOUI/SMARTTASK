const express = require('express');
const {
  listNotifications,
  markAsRead,
  markAllAsRead,
  deleteNotification,
} = require('../controllers/notificationController');
const authenticate = require('../middleware/auth');
const validate = require('../middleware/validate');
const { idParamSchema } = require('../validators/authValidators');

const router = express.Router();

router.use(authenticate);

router.get('/', listNotifications);
router.patch('/read-all', markAllAsRead);
router.patch('/:id/read', validate(idParamSchema, 'params'), markAsRead);
router.delete('/:id', validate(idParamSchema, 'params'), deleteNotification);

module.exports = router;
