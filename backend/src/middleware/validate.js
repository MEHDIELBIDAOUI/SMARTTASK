const AppError = require('../utils/AppError');

const validate = (schema, target = 'body') => (req, _res, next) => {
  const result = schema.safeParse(req[target]);
  if (!result.success) {
    const details = result.error.issues.map((issue) => ({
      field: issue.path.join('.'),
      message: issue.message,
    }));
    return next(new AppError(400, 'Données de requête invalides.', details));
  }
  req[target] = result.data;
  return next();
};

module.exports = validate;
