const express = require('express');
const {
  listProjects,
  getProjectById,
  createProject,
  updateProject,
  deleteProject,
  addMember,
  removeMember,
} = require('../controllers/projectController');
const authenticate = require('../middleware/auth');
const authorize = require('../middleware/rbac');
const validate = require('../middleware/validate');
const { idParamSchema } = require('../validators/authValidators');
const {
  createProjectSchema,
  updateProjectSchema,
  addMemberSchema,
  memberParamSchema,
} = require('../validators/projectValidators');

const router = express.Router();

router.use(authenticate);

router.get('/', listProjects);
router.get('/:id', validate(idParamSchema, 'params'), getProjectById);
router.post('/', authorize('ADMIN', 'MANAGER'), validate(createProjectSchema), createProject);
router.put(
  '/:id',
  validate(idParamSchema, 'params'),
  authorize('ADMIN', 'MANAGER'),
  validate(updateProjectSchema),
  updateProject
);
router.delete(
  '/:id',
  validate(idParamSchema, 'params'),
  authorize('ADMIN', 'MANAGER'),
  deleteProject
);
router.post(
  '/:id/members',
  validate(idParamSchema, 'params'),
  authorize('ADMIN', 'MANAGER'),
  validate(addMemberSchema),
  addMember
);
router.delete(
  '/:id/members/:userId',
  validate(memberParamSchema, 'params'),
  authorize('ADMIN', 'MANAGER'),
  removeMember
);

module.exports = router;
