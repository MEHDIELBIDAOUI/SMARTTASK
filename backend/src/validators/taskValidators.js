const { z } = require('zod');

const taskStatusEnum = z.enum(['TODO', 'IN_PROGRESS', 'DONE']);
const taskPriorityEnum = z.enum(['LOW', 'MEDIUM', 'HIGH']);

const dueDateSchema = z
  .union([z.string().datetime({ offset: true }), z.string().regex(/^\d{4}-\d{2}-\d{2}$/), z.null(), z.literal('')])
  .optional()
  .transform((val) => {
    if (val === undefined) return undefined;
    if (val === null || val === '') return null;
    return new Date(val);
  });

const createTaskSchema = z.object({
  title: z.string().trim().min(2, 'Le titre de la tâche est requis.').max(200),
  description: z.string().trim().max(4000).optional().nullable(),
  status: taskStatusEnum.optional().default('TODO'),
  priority: taskPriorityEnum.optional().default('MEDIUM'),
  dueDate: dueDateSchema,
  projectId: z.coerce.number().int().positive('Projet associé requis.'),
  assignedToId: z.coerce.number().int().positive().optional().nullable(),
  position: z.coerce.number().int().min(0).optional().default(0),
});

const updateTaskSchema = z.object({
  title: z.string().trim().min(2).max(200).optional(),
  description: z.string().trim().max(4000).optional().nullable(),
  status: taskStatusEnum.optional(),
  priority: taskPriorityEnum.optional(),
  dueDate: dueDateSchema,
  assignedToId: z.coerce.number().int().positive().optional().nullable(),
  position: z.coerce.number().int().min(0).optional(),
});

const updateTaskStatusSchema = z.object({
  status: taskStatusEnum,
  position: z.coerce.number().int().min(0).optional(),
});

const taskQuerySchema = z.object({
  projectId: z.coerce.number().int().positive().optional(),
  status: taskStatusEnum.optional(),
  priority: taskPriorityEnum.optional(),
  assignedToId: z.coerce.number().int().positive().optional(),
  search: z.string().trim().max(120).optional(),
  overdue: z.enum(['true', 'false']).optional(),
  sortBy: z.enum(['dueDate', 'createdAt', 'priority', 'status', 'title', 'position']).optional().default('dueDate'),
  sortOrder: z.enum(['asc', 'desc']).optional().default('asc'),
  page: z.coerce.number().int().min(1).optional().default(1),
  limit: z.coerce.number().int().min(1).max(200).optional().default(20),
});

const createCommentSchema = z.object({
  content: z.string().trim().min(1, 'Le commentaire ne peut pas être vide.').max(2000),
});

const commentParamSchema = z.object({
  id: z.coerce.number().int().positive(),
  commentId: z.coerce.number().int().positive(),
});

module.exports = {
  createTaskSchema,
  updateTaskSchema,
  updateTaskStatusSchema,
  taskQuerySchema,
  createCommentSchema,
  commentParamSchema,
};
