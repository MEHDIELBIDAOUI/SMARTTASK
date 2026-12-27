const { httpRequestsTotal, httpRequestDurationSeconds } = require('../config/metrics');
const logger = require('../config/logger');

const metricsMiddleware = (req, res, next) => {
  if (req.path === '/metrics' || req.path.startsWith('/health')) {
    return next();
  }

  const start = process.hrtime.bigint();

  res.on('finish', () => {
    const durationSec = Number(process.hrtime.bigint() - start) / 1e9;
    const route = req.route ? `${req.baseUrl}${req.route.path}` : req.baseUrl || req.path;
    const labels = {
      method: req.method,
      route,
      status_code: String(res.statusCode),
    };

    httpRequestsTotal.inc(labels);
    httpRequestDurationSeconds.observe(labels, durationSec);

    logger.info({
      method: req.method,
      path: req.originalUrl,
      statusCode: res.statusCode,
      durationMs: Math.round(durationSec * 1000),
      userId: req.user?.id || null,
    }, 'http_request');
  });

  return next();
};

module.exports = metricsMiddleware;
