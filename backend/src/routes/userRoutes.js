const express = require('express');
const { listUsers, updateProfile, changePassword } = require('../controllers/userController');
const authenticate = require('../middleware/auth');
const validate = require('../middleware/validate');
const { updateProfileSchema, changePasswordSchema } = require('../validators/authValidators');

const router = express.Router();

router.use(authenticate);

router.get('/', listUsers);
router.put('/me', validate(updateProfileSchema), updateProfile);
router.put('/me/password', validate(changePasswordSchema), changePassword);

module.exports = router;
