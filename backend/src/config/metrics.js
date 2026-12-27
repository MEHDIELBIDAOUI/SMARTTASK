const client = require('prom-client');

const register = new client.Registry();
client.collectDefaultMetrics({ register, prefix: 'smarttask_' });

const httpRequestsTotal = new client.Counter({
  name: 'smarttask_http_requests_total',
  help: 'Nombre total de requêtes HTTP reçues',
  labelNames: ['method', 'route', 'status_code'],
  registers: [register],
});

const httpRequestDurationSeconds = new client.Histogram({
  name: 'smarttask_http_request_duration_seconds',
  help: 'Durée des requêtes HTTP en secondes',
  labelNames: ['method', 'route', 'status_code'],
  buckets: [0.01, 0.05, 0.1, 0.2, 0.3, 0.5, 1, 2, 5],
  registers: [register],
});

const authEventsTotal = new client.Counter({
  name: 'smarttask_auth_events_total',
  help: 'Nombre d’événements d’authentification',
  labelNames: ['event', 'status'],
  registers: [register],
});

const taskOperationsTotal = new client.Counter({
  name: 'smarttask_task_operations_total',
  help: 'Nombre d’opérations métier sur les tâches',
  labelNames: ['operation'],
  registers: [register],
});

module.exports = {
  register,
  httpRequestsTotal,
  httpRequestDurationSeconds,
  authEventsTotal,
  taskOperationsTotal,
};
