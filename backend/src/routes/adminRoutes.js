const express = require('express');
const {
  getAdminStats,
  updateUserStatus,
  updateUserRole,
  listActivities,
} = require('../controllers/adminController');
const authenticate = require('../middleware/auth');
const authorize = require('../middleware/rbac');
const validate = require('../middleware/validate');
const { idParamSchema, updateStatusSchema, updateRoleSchema } = require('../validators/authValidators');

const router = express.Router();

router.use(authenticate, authorize('ADMIN'));

router.get('/stats', getAdminStats);
router.get('/activities', listActivities);
router.patch('/users/:id/status', validate(idParamSchema, 'params'), validate(updateStatusSchema), updateUserStatus);
router.patch('/users/:id/role', validate(idParamSchema, 'params'), validate(updateRoleSchema), updateUserRole);

module.exports = router;
